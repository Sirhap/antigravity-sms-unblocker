/*
 * test/harness.js - Universal test suite for parser.js, url_helper.js, and background.js
 * Runs under both Node.js (`node test/harness.js`) and headless browser (`test/test_runner.html`).
 */
(function (root) {
  "use strict";

  async function runAllTests(deps) {
    const QRParser = deps.QRParser;
    const QRUrlHelper = deps.QRUrlHelper;
    const loadBackground = deps.loadBackground;

    const results = [];
    let passed = 0;
    let failed = 0;

    function check(name, condition, detail) {
      if (condition) {
        passed++;
        results.push({ ok: true, name });
      } else {
        failed++;
        results.push({ ok: false, name, detail: detail || "" });
      }
    }

    function sendMessage(listeners, msg) {
      return new Promise(resolve => listeners.message(msg, {}, resolve));
    }

    // 1. parser.js tests
    const classic = [
      '{"SNlM0e":"AT_1234567890abcdef","Qzxixc":"DSH_abc123"}',
      "AF_initDataCallback({key:'ds:0',data:['ADG-TL123456']});"
    ].join("\n");
    const t1 = QRParser.extractTokens(classic);
    check("parser: classic SNlM0e/Qzxixc/TL", t1.ok && t1.tl === "ADG-TL123456", JSON.stringify(t1));

    const escaped =
      "{\\u0022SNlM0e\\u0022:\\u0022AT_1234567890abcdef\\u0022,\\u0022Qzxixc\\u0022:\\u0022DSH_abc123\\u0022}\\ntl=\\u0027ADG-TL123456\\u0027";
    const t2 = QRParser.extractTokens(escaped);
    check("parser: escaped unicode tokens", t2.ok && t2.at === "AT_1234567890abcdef", JSON.stringify(t2));

    const ds0Err =
      "AF_initDataCallback({key: 'ds:0', isError: true, data: [9], errorHasStatus: true});";
    const tErr = QRParser.extractTokens(ds0Err);
    check("parser: detect ds:0 error [9]", !tErr.ok && tErr.ds0Error === "9", JSON.stringify(tErr));

    const pltOnly = '{"SNlM0e":"AT_1234567890abcdef","Qzxixc":"DSH_abc123"}';
    const tPlt = QRParser.extractTokens(pltOnly, {
      finalUrl: "https://accounts.google.com/devicephoneverification/begin?plt=PLT_XYZ987654"
    });
    check("parser: plt fallback when tl absent", tPlt.ok && tPlt.plt === "PLT_XYZ987654" && tPlt.tl === "PLT_XYZ987654", JSON.stringify(tPlt));

    const shortHtmlEscaped =
      '<script>var url="https:\\/\\/accounts.google.com\\/devicephoneverification\\/begin?dsh=DSH_1\\u0026tl=ADG-123\\u0026plt=PLT_1";</script>';
    const resolvedShort = QRParser.extractShortVerifyTarget(shortHtmlEscaped, "https://g.co/verify/abc");
    check(
      "parser: decode escaped short verify URL",
      resolvedShort === "https://accounts.google.com/devicephoneverification/begin?dsh=DSH_1&tl=ADG-123&plt=PLT_1",
      resolvedShort
    );

    const uuidFound = QRParser.extractUuid(["no uuid", "https://accounts.google.com/consent?id=123e4567-e89b-12d3-a456-426614174000", ""]);
    check("parser: extractUuid across candidates", uuidFound === "123e4567-e89b-12d3-a456-426614174000", uuidFound);

    const diagBlocked = QRParser.diagnostics(
      "<html>This browser or app may not be secure token=ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890</html>",
      QRParser.extractTokens("This browser or app may not be secure"),
      { status: 200 }
    );
    check("parser: security block hint & redaction", diagBlocked.hints.length > 0 && diagBlocked.excerpt.indexOf("<redacted>") !== -1, JSON.stringify(diagBlocked));

    // 2. url_helper.js tests
    const csPage =
      "https://accounts.google.com/v3/signin/challenge/iap/qrcode?TL=ADG-PAGE99&continue=" +
      encodeURIComponent("https://accounts.google.com/uplevelingstep/selection?authuser=&flowName=GlifWebSignIn");
    const pageTl = QRUrlHelper.extractPageTl(csPage, "");
    check("urlHelper: extractPageTl from URL", pageTl === "ADG-PAGE99", pageTl);

    const rCloud = QRUrlHelper.analyzeRedirectTarget(csPage, pageTl);
    check(
      "urlHelper: uplevelingstep continue preserves TL, authuser=0, idv_xdevice=1",
      rCloud.supported &&
        rCloud.targetUrl.indexOf("https://accounts.google.com/uplevelingstep/selection") === 0 &&
        rCloud.targetUrl.indexOf("TL=ADG-PAGE99") !== -1 &&
        rCloud.targetUrl.indexOf("authuser=0") !== -1 &&
        rCloud.targetUrl.indexOf("idv_xdevice=1") !== -1,
      JSON.stringify(rCloud)
    );

    const gmailPage =
      "https://accounts.google.com/v3/signin/challenge/iap/qrcode?continue=" +
      encodeURIComponent("https://mail.google.com/mail/u/0/");
    const rMail = QRUrlHelper.analyzeRedirectTarget(gmailPage, null);
    check(
      "urlHelper: reject non-uplevelingstep continue while preparing optional fallback",
      !rMail.supported &&
        rMail.kind === "non_uplevelingstep" &&
        rMail.targetUrl.indexOf("/v3/signin/challenge/iap?") !== -1 &&
        rMail.targetUrl.indexOf("idv_xdevice=1") !== -1,
      JSON.stringify(rMail)
    );

    check(
      "urlHelper: normalizeQrInput bare g.co/verify",
      QRUrlHelper.normalizeQrInput("  g.co/verify/Test123  ") === "https://g.co/verify/Test123"
    );

    // 3. background.js DNR state machine & full downgrade RPC tests
    const bgDefault = await loadBackground(false, async () => {
      throw new TypeError("Network error");
    });
    check("background: spoof OFF by default (0 rules)", bgDefault.getRules().length === 0, String(bgDefault.getRules().length));

    await sendMessage(bgDefault.listeners, { action: "setSpoof", enabled: true });
    const activeRules = bgDefault.getRules();
    check("background: setSpoof(true) installs 5 scoped rules", activeRules.length === 5, String(activeRules.length));
    check(
      "background: includes AalUplevelingUi rule",
      activeRules.some(r => r.condition.urlFilter === "||accounts.google.com/_/AalUplevelingUi/*")
    );
    check(
      "background: includes idv_xdevice=1 scoped challenge/iap rule",
      activeRules.some(r => r.condition.urlFilter === "||accounts.google.com/v3/signin/challenge/iap*idv_xdevice=1*")
    );
    check(
      "background: strips 11 Client Hint headers",
      activeRules[0].action.requestHeaders.filter(h => h.operation === "remove").length === 11
    );

    const failRes = await sendMessage(bgDefault.listeners, {
      action: "downgradeQr",
      qrUrl: "https://g.co/verify/abc",
      pageUrl: csPage
    });
    check("background: network error returns readable error & rolls back spoof", !failRes.ok && bgDefault.getRules().length === 0 && bgDefault.stored.spoofEnabled === false, JSON.stringify(failRes));

    // Full mock happy path (even when consent lacks UUID -> uses fallback UUID!)
    const mockFetch = async (url, init) => {
      if (url.indexOf("g.co/verify/ok") !== -1) {
        return {
          ok: true,
          status: 200,
          url: "https://g.co/verify/ok",
          text: async () => '<a href="https://accounts.google.com/devicephoneverification/begin?plt=PLT_999">go</a>'
        };
      }
      if (url.indexOf("devicephoneverification/begin") !== -1) {
        return {
          ok: true,
          status: 200,
          url: "https://accounts.google.com/devicephoneverification/begin?plt=PLT_999",
          text: async () => '{"SNlM0e":"AT_MOCK_1234567890","Qzxixc":"DSH_MOCK_999"}'
        };
      }
      if (url.indexOf("rpcids=MypxBd") !== -1) {
        return { ok: true, status: 200, url, text: async () => ')]}\'\n[["wrb.fr","MypxBd","[1]"]]' };
      }
      if (url.indexOf("devicephoneverification/consent") !== -1) {
        return { ok: true, status: 200, url, text: async () => "<html>consent page without uuid</html>" };
      }
      if (url.indexOf("rpcids=YDtwf") !== -1) {
        return { ok: true, status: 200, url, text: async () => ')]}\'\n[["wrb.fr","YDtwf","[3,null,4]"]]' };
      }
      return { ok: false, status: 404, url, text: async () => "not found" };
    };

    const bgHappy = await loadBackground(false, mockFetch);
    const okRes = await sendMessage(bgHappy.listeners, {
      action: "downgradeQr",
      qrUrl: "g.co/verify/ok",
      pageUrl: csPage,
      pageTl: "ADG-PAGE99"
    });
    check(
      "background: full downgrade succeeds with plt + fallback UUID + [3,null,4] & keeps spoof active",
      okRes.ok &&
        okRes.fallbackDetected &&
        okRes.usedFallbackUuid &&
        okRes.tokens.at === "<redacted>" &&
        bgHappy.getRules().length === 5,
      JSON.stringify(okRes)
    );

    // Non-[3,null,4] response must auto-rollback spoof
    const mockNoFallback = async (url, init) => {
      if (url.indexOf("rpcids=YDtwf") !== -1) {
        return { ok: true, status: 200, url, text: async () => ')]}\'\n[["wrb.fr","YDtwf","[1,null,0]"]]' };
      }
      return mockFetch(url, init);
    };
    const bgNoFb = await loadBackground(false, mockNoFallback);
    const noFbRes = await sendMessage(bgNoFb.listeners, {
      action: "downgradeQr",
      qrUrl: "https://g.co/verify/ok",
      pageUrl: csPage
    });
    check(
      "background: non-[3,null,4] response rolls back spoof automatically",
      noFbRes.ok && !noFbRes.fallbackDetected && bgNoFb.getRules().length === 0,
      JSON.stringify(noFbRes)
    );

    // 15-minute TTL auto-expiry test
    const expiredBg = await loadBackground(
      { spoofEnabled: true, spoofEnabledAt: Date.now() - 16 * 60 * 1000 },
      mockFetch
    );
    const expiredState = await sendMessage(expiredBg.listeners, { action: "getState" });
    check(
      "background: expired spoof TTL auto-resets to false",
      expiredState.spoofEnabled === false && expiredBg.getRules().length === 0,
      JSON.stringify(expiredState)
    );

    return { passed, failed, results };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { runAllTests };
    if (require.main === module) {
      const fs = require("fs");
      const vm = require("vm");
      const path = require("path");
      const rootDir = path.resolve(__dirname, "..");
      const QRParser = require(path.join(rootDir, "parser.js"));
      const QRUrlHelper = require(path.join(rootDir, "url_helper.js"));

      async function loadBackgroundNode(initialState, fetchImpl) {
        let rules = [];
        const stored =
          initialState && typeof initialState === "object"
            ? Object.assign({}, initialState)
            : { spoofEnabled: Boolean(initialState), spoofEnabledAt: initialState ? Date.now() : 0 };
        const listeners = {};
        const chromeMock = {
          storage: {
            local: {
              get: async keys => {
                const out = {};
                const list = Array.isArray(keys) ? keys : [keys];
                list.forEach(k => { out[k] = stored[k]; });
                return out;
              },
              set: async obj => Object.assign(stored, obj)
            }
          },
          declarativeNetRequest: {
            updateDynamicRules: async ({ removeRuleIds, addRules }) => {
              rules = rules.filter(r => !removeRuleIds.includes(r.id)).concat(addRules || []);
            }
          },
          runtime: {
            onInstalled: { addListener() {} },
            onStartup: { addListener() {} },
            onMessage: { addListener(fn) { listeners.message = fn; } }
          }
        };
        const context = {
          chrome: chromeMock,
          console,
          setTimeout,
          clearTimeout,
          AbortController,
          URL,
          URLSearchParams,
          Promise,
          JSON,
          Date,
          crypto: require("crypto").webcrypto,
          fetch: fetchImpl,
          importScripts() { context.QRParser = QRParser; }
        };
        vm.createContext(context);
        vm.runInContext(fs.readFileSync(path.join(rootDir, "background.js"), "utf8"), context);
        await new Promise(r => setTimeout(r, 10));
        return { listeners, stored, getRules: () => rules };
      }

      runAllTests({ QRParser, QRUrlHelper, loadBackground: loadBackgroundNode }).then(summary => {
        summary.results.forEach(r => console.log((r.ok ? "PASS  " : "FAIL  ") + r.name + (r.detail ? " -> " + r.detail : "")));
        console.log("\n" + summary.passed + " passed, " + summary.failed + " failed");
        process.exit(summary.failed ? 1 : 0);
      });
    }
  } else {
    root.QRTestHarness = { runAllTests };
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
