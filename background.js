/*
 * background.js - MV3 Service Worker
 * Synthesizes community fixes:
 *  - On-demand DNR UA spoofing (disabled by default, auto-rollback on error)
 *  - Scoped to /uplevelingstep/*, /_/IdvUplevelingUi/*, /_/AalUplevelingUi/*, /devicephoneverification/*, and /challenge/iap*idv_xdevice=1*
 *  - Strips all 11 Sec-CH-UA* Client Hint headers
 *  - 15s fetch timeout, HTTP status diagnostics, resilient token/UUID/plt extraction
 */
importScripts("parser.js");

const IPAD_MINI_UA =
  "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

const CLIENT_HINT_HEADERS = [
  "Sec-CH-UA",
  "Sec-CH-UA-Mobile",
  "Sec-CH-UA-Platform",
  "Sec-CH-UA-Platform-Version",
  "Sec-CH-UA-Model",
  "Sec-CH-UA-Full-Version",
  "Sec-CH-UA-Full-Version-List",
  "Sec-CH-UA-Arch",
  "Sec-CH-UA-Bitness",
  "Sec-CH-UA-WoW64",
  "Sec-CH-UA-Form-Factors"
];

const SCOPED_RESOURCE_TYPES = ["main_frame", "sub_frame", "xmlhttprequest", "other"];
const RULE_IDS = [1, 2, 3, 4, 5];
const FETCH_TIMEOUT_MS = 15000;
const SPOOF_TTL_MS = 15 * 60 * 1000;

function uaRule(id, priority, ua, urlFilter) {
  return {
    id,
    priority,
    action: {
      type: "modifyHeaders",
      requestHeaders: [
        { header: "User-Agent", operation: "set", value: ua },
        ...CLIENT_HINT_HEADERS.map(header => ({ header, operation: "remove" }))
      ]
    },
    condition: {
      urlFilter,
      resourceTypes: SCOPED_RESOURCE_TYPES
    }
  };
}

function buildRules() {
  return [
    uaRule(1, 1, IPAD_MINI_UA, "||accounts.google.com/uplevelingstep/*"),
    uaRule(2, 1, IPAD_MINI_UA, "||accounts.google.com/_/IdvUplevelingUi/*"),
    uaRule(3, 1, IPAD_MINI_UA, "||accounts.google.com/_/AalUplevelingUi/*"),
    uaRule(4, 1, IPAD_MINI_UA, "||accounts.google.com/v3/signin/challenge/iap*idv_xdevice=1*"),
    uaRule(5, 10, IPHONE_UA, "||accounts.google.com/devicephoneverification/*")
  ];
}

async function applySpoof(enabled) {
  const nextState = Boolean(enabled);
  await chrome.storage.local.set({
    spoofEnabled: nextState,
    spoofEnabledAt: nextState ? Date.now() : 0
  });
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: RULE_IDS,
    addRules: nextState ? buildRules() : []
  });
}

async function isSpoofExpired(savedState) {
  if (!savedState || !savedState.spoofEnabled) return false;
  const enabledAt = Number(savedState.spoofEnabledAt || 0);
  return enabledAt > 0 && Date.now() - enabledAt > SPOOF_TTL_MS;
}

async function restoreSpoofState() {
  try {
    const saved = await chrome.storage.local.get(["spoofEnabled", "spoofEnabledAt"]);
    const active = Boolean(saved && saved.spoofEnabled) && !(await isSpoofExpired(saved));
    await applySpoof(active);
  } catch (e) {
    /* Ignore transient storage/permission errors during early startup */
  }
}

const initPromise = restoreSpoofState();
chrome.runtime.onInstalled.addListener(restoreSpoofState);
chrome.runtime.onStartup.addListener(restoreSpoofState);

if (chrome.action && chrome.action.onClicked) {
  chrome.action.onClicked.addListener(tab => {
    if (!tab || !tab.id || !chrome.tabs || !chrome.tabs.sendMessage) return;
    chrome.tabs.sendMessage(tab.id, { action: "reopenPanel" }).catch(() => {});
  });
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || !msg.action) return false;

  if (msg.action === "downgradeQr") {
    handleDowngrade(msg.qrUrl, msg.pageUrl, msg.pageTl)
      .then(sendResponse)
      .catch(err => {
        sendResponse({
          ok: false,
          error: String((err && err.message) || err),
          diagnostics: (err && err.diagnostics) || null
        });
      });
    return true;
  }

  if (msg.action === "setSpoof") {
    initPromise
      .then(() => applySpoof(Boolean(msg.enabled)))
      .then(() => sendResponse({ ok: true, spoofEnabled: Boolean(msg.enabled) }))
      .catch(err => sendResponse({ ok: false, error: String((err && err.message) || err) }));
    return true;
  }

  if (msg.action === "getState") {
    initPromise
      .then(async () => {
        const saved = await chrome.storage.local.get(["spoofEnabled", "spoofEnabledAt"]);
        if (await isSpoofExpired(saved)) {
          await applySpoof(false);
          return false;
        }
        return Boolean(saved && saved.spoofEnabled);
      })
      .then(spoofEnabled => sendResponse({ ok: true, spoofEnabled }))
      .catch(() => sendResponse({ ok: true, spoofEnabled: false }));
    return true;
  }

  return false;
});

async function fetchText(url, init, label) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(
      url,
      Object.assign({ credentials: "include", signal: controller.signal }, init || {})
    );
    const text = await resp.text();
    if (!resp.ok) {
      const err = new Error(label + " trả về HTTP " + resp.status);
      err.diagnostics = {
        status: resp.status,
        finalUrl: resp.url || url,
        excerpt: QRParser.safeExcerpt(text)
      };
      throw err;
    }
    return { text, url: resp.url || url, status: resp.status };
  } catch (e) {
    if (e && e.name === "AbortError") {
      throw new Error(label + " quá thời gian chờ (15 giây). Hãy kiểm tra kết nối mạng hoặc proxy.");
    }
    if (e instanceof TypeError && !e.diagnostics) {
      throw new Error(
        label + " lỗi kết nối (Failed to fetch): có thể do proxy chặn, mất mạng hoặc trình duyệt chặn CORS/quyền trang."
      );
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

async function callRpc(rpcid, payload, sourcePath, tokens) {
  const query = new URLSearchParams({
    rpcids: rpcid,
    "source-path": sourcePath,
    hl: "en",
    rt: "c"
  });
  const tlOrPlt = tokens.tl || tokens.plt;
  if (tlOrPlt) {
    query.set("tl", tlOrPlt);
  }

  const url =
    "https://accounts.google.com/devicephoneverification/_/DevicePhoneVerificationUi/data/batchexecute?" +
    query.toString();
  const body = new URLSearchParams({
    "f.req": JSON.stringify([[[rpcid, JSON.stringify(payload), null, "generic"]]]),
    at: tokens.at
  });

  const res = await fetchText(
    url,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: body.toString()
    },
    "RPC " + rpcid
  );
  return res.text;
}

function generateFallbackUuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, ch => {
    const r = (Math.random() * 16) | 0;
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function handleDowngrade(qrUrl, pageUrl, pageTl) {
  await initPromise;
  // Enable scoped mobile UA rules only while executing the mobile verification RPC sequence
  await applySpoof(true);

  const warnings = [];
  try {
    let targetUrl = String(qrUrl || "").trim();
    if (!targetUrl) {
      throw new Error("Không có URL mã QR hợp lệ.");
    }
    if (/^g\.co\/verify\//i.test(targetUrl)) {
      targetUrl = "https://" + targetUrl;
    }

    if (/g\.co\/verify\//i.test(targetUrl)) {
      const shortRes = await fetchText(targetUrl, {}, "Giải mã link rút gọn g.co");
      const resolved = QRParser.extractShortVerifyTarget(shortRes.text, shortRes.url);
      targetUrl = resolved || shortRes.url || targetUrl;
    }

    const initRes = await fetchText(targetUrl, {}, "Trang khởi tạo QR");
    const tokens = QRParser.extractTokens(initRes.text, {
      pageUrl,
      finalUrl: initRes.url,
      targetUrl,
      qrUrl,
      pageTl
    });

    if (!tokens.ok) {
      const diag = QRParser.diagnostics(initRes.text, tokens, {
        status: initRes.status,
        finalUrl: initRes.url
      });
      await applySpoof(false);
      const errMsg = tokens.ds0Error === "9"
        ? "Phiên QR đã hết hạn (ds:0 error [9]). Hãy quay lại Cloud Console bấm Verify để lấy mã QR mới."
        : "Không trích xuất được tham số QR (" +
          ["at", "dsh", "tl/plt"]
            .filter(k => (k === "tl/plt" ? !tokens.tl && !tokens.plt : !tokens[k]))
            .join(" / ") +
          " bị thiếu).";
      return {
        ok: false,
        error: errMsg,
        diagnostics: diag
      };
    }

    let mypxResp = "";
    try {
      mypxResp = await callRpc(
        "MypxBd",
        [tokens.tl || null, tokens.dsh, false, null, null, false, null, null, "browser"],
        "/devicephoneverification/initiate",
        tokens
      );
    } catch (e) {
      warnings.push("MypxBd cảnh báo: " + String((e && e.message) || e));
    }

    const consentQuery = new URLSearchParams({
      flow: "browser",
      dsh: tokens.dsh,
      hl: "en"
    });
    if (tokens.plt) consentQuery.set("plt", tokens.plt);
    if (tokens.tl) consentQuery.set("tl", tokens.tl);
    const consentUrl = "https://accounts.google.com/devicephoneverification/consent?" + consentQuery.toString();

    let consentHtml = "";
    let consentFinalUrl = consentUrl;
    try {
      const consentRes = await fetchText(consentUrl, {}, "Trang consent");
      consentHtml = consentRes.text;
      consentFinalUrl = consentRes.url;
    } catch (e) {
      warnings.push("Consent cảnh báo: " + String((e && e.message) || e));
    }

    let rid = QRParser.extractUuid([consentHtml, consentFinalUrl, mypxResp]);
    let usedFallbackUuid = false;
    if (!rid) {
      rid = generateFallbackUuid();
      usedFallbackUuid = true;
      warnings.push("Không thấy UUID từ consent, đã dùng UUID dự phòng.");
    }

    const ydResp = await callRpc(
      "YDtwf",
      [null, rid, tokens.dsh, 7, null, tokens.tl || null, false],
      "/devicephoneverification/modacintro",
      tokens
    );

    const fallbackDetected = QRParser.FALLBACK_STATUS_PATTERN.test(ydResp);
    if (!fallbackDetected) {
      // Roll back spoof so user's browser isn't left in mobile UA if fallback didn't lock
      await applySpoof(false);
    }

    return {
      ok: true,
      rid,
      usedFallbackUuid,
      fallbackDetected,
      ydResp,
      warnings,
      tokens: {
        at: "<redacted>",
        dsh: tokens.dsh,
        tl: tokens.tl,
        plt: tokens.plt,
        source: tokens.source
      },
      diagnostics: fallbackDetected
        ? null
        : QRParser.diagnostics(ydResp, tokens, { finalUrl: consentFinalUrl })
    };
  } catch (err) {
    await applySpoof(false);
    throw err;
  }
}
