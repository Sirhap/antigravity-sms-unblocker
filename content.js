/*
 * content.js - SPA-aware draggable & collapsible helper panel
 * Combines:
 *  - SPA remounting across pushState/replaceState/popstate + periodic check (davidzhang12138)
 *  - Draggable header + collapsible body + copyable diagnostics + manual QR paste (wplleo + davidzhang12138)
 *  - Multilingual Cloud Shell Verify polling (Dgkncn)
 *  - SVG/canvas/img QR BarcodeDetector + strict continue URL check with optional forced fallback (giauphan + wplleo)
 *  - Safe optional SMS selection helper & phone input auto-focus on /uplevelingstep/selection
 */
(() => {
  "use strict";

  const PANEL_ID = "google-qr-sms-unified-panel";
  let currentMode = "";
  let currentUrlKey = "";
  let panel = null;
  let headerTitleEl = null;
  let foldBtn = null;
  let closeBtn = null;
  let bodyEl = null;
  let statusEl = null;
  let spoofBadgeEl = null;
  let mainBtn = null;
  let smsBtn = null;
  let forceBtn = null;
  let restoreBtn = null;
  let copyBtn = null;
  let advancedBtn = null;
  let advancedBox = null;
  let manualInput = null;
  let collapsed = false;
  let lastError = null;
  let lastForceTarget = "";
  let consolePollTimer = null;
  let focusedPhoneOnce = false;
  let domObserver = null;
  let domMutDebounce = null;
  let cleanupAttempted = false;
  let lastSigninCheckedKey = "";

  function detectMode() {
    const host = location.hostname;
    const path = location.pathname;
    if (host === "myaccount.google.com") return "account_cleanup";
    if (host === "console.cloud.google.com") return "cloud";
    if (host === "accounts.google.com") {
      if (path.indexOf("/challenge/iap/qrcode") !== -1) return "qr";
      if (path.indexOf("/uplevelingstep/") !== -1 || path.indexOf("/challenge/iap") !== -1) {
        return "flow";
      }
      if (path.indexOf("/v3/signin/") !== -1) {
        return "signin_check";
      }
    }
    return "";
  }

  function sendMessageSafe(payload) {
    if (!chrome || !chrome.runtime || !chrome.runtime.id || !chrome.runtime.sendMessage) {
      return Promise.reject(
        new Error("Extension vừa được tải lại. Hãy nhấn F5 làm mới trang này rồi thử lại.")
      );
    }
    return chrome.runtime.sendMessage(payload).catch(err => {
      const msg = String((err && err.message) || err || "");
      if (msg.indexOf("Extension context invalidated") !== -1) {
        throw new Error("Extension vừa được cập nhật/tải lại. Hãy nhấn F5 làm mới trang này.");
      }
      throw err;
    });
  }

  function makeButton(text, css) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.style.cssText =
      "border:none;padding:8px 10px;border-radius:6px;font-weight:600;cursor:pointer;font-size:12px;width:100%;text-align:center;" +
      (css || "");
    return b;
  }

  function makeDraggable(el, handle) {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;

    handle.style.cursor = "move";
    handle.style.userSelect = "none";

    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0 || event.target === foldBtn || event.target === closeBtn) return;
      const rect = el.getBoundingClientRect();
      el.style.left = rect.left + "px";
      el.style.top = rect.top + "px";
      el.style.right = "auto";
      el.style.bottom = "auto";
      startX = event.clientX;
      startY = event.clientY;
      startLeft = rect.left;
      startTop = rect.top;
      dragging = true;
      moved = false;
      try {
        handle.setPointerCapture(event.pointerId);
      } catch (_) {}
    });

    handle.addEventListener("pointermove", event => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      const maxLeft = Math.max(0, window.innerWidth - el.offsetWidth);
      const maxTop = Math.max(0, window.innerHeight - el.offsetHeight);
      el.style.left = Math.min(maxLeft, Math.max(0, startLeft + dx)) + "px";
      el.style.top = Math.min(maxTop, Math.max(0, startTop + dy)) + "px";
    });

    const stop = () => {
      dragging = false;
    };
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
    handle.addEventListener(
      "click",
      e => {
        if (moved) {
          moved = false;
          e.stopPropagation();
        }
      },
      true
    );
  }

  function applyCollapse() {
    if (!bodyEl || !foldBtn) return;
    bodyEl.style.display = collapsed ? "none" : "flex";
    foldBtn.textContent = collapsed ? "+" : "−";
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function showError(message, diagnostics) {
    lastError = {
      message,
      diagnostics: diagnostics || null,
      url: location.href,
      time: new Date().toISOString()
    };
    if (copyBtn) copyBtn.style.display = "block";
    const hintsText =
      diagnostics && Array.isArray(diagnostics.hints) && diagnostics.hints.length > 0
        ? "\n• " + diagnostics.hints.join("\n• ")
        : "";
    setStatus("❌ " + message + hintsText);
  }

  function refreshSpoofBadge() {
    sendMessageSafe({ action: "getState" })
      .then(state => {
        const enabled = Boolean(state && state.spoofEnabled);
        if (spoofBadgeEl) {
          spoofBadgeEl.textContent = enabled ? "UA: iPad Mini (Đang bật)" : "UA: Gốc (Mặc định)";
          spoofBadgeEl.style.background = enabled
            ? "rgba(251, 188, 4, 0.25)"
            : "rgba(255, 255, 255, 0.16)";
        }
        if (restoreBtn) {
          restoreBtn.style.display = enabled ? "block" : "none";
        }
        if (currentMode === "flow" && statusEl && !lastError) {
          statusEl.textContent = enabled
            ? "Đang ở luồng xác minh với UA iPad Mini. Xong việc bấm nút bên dưới để khôi phục UA gốc."
            : "Môi trường đang ở UA gốc của trình duyệt (không ảnh hưởng đăng nhập thường).";
        }
      })
      .catch(() => {});
  }

  function buildPanel(mode) {
    panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.style.cssText =
      "position:fixed;bottom:20px;right:20px;z-index:2147483000;background:#1a73e8;color:#fff;padding:12px 14px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,0.28);font-family:system-ui,-apple-system,sans-serif;font-size:13px;display:flex;flex-direction:column;gap:8px;width:305px;max-width:calc(100vw - 32px);";

    const header = document.createElement("div");
    header.style.cssText =
      "display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:700;font-size:13px;";

    headerTitleEl = document.createElement("span");
    headerTitleEl.textContent = "⚡ Google QR SMS Helper v2.0.1";
    header.appendChild(headerTitleEl);

    const headerBtns = document.createElement("div");
    headerBtns.style.cssText = "display:flex;align-items:center;gap:4px;flex-shrink:0;";

    foldBtn = document.createElement("button");
    foldBtn.type = "button";
    foldBtn.textContent = "−";
    foldBtn.title = "Thu gọn / Mở rộng";
    foldBtn.style.cssText =
      "background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:4px;width:22px;height:22px;cursor:pointer;font-size:15px;line-height:1;";
    foldBtn.onclick = () => {
      collapsed = !collapsed;
      applyCollapse();
    };

    closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "×";
    closeBtn.title = "Đóng bảng trong tab này";
    closeBtn.style.cssText =
      "background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:4px;width:22px;height:22px;cursor:pointer;font-size:15px;line-height:1;";
    closeBtn.onclick = () => {
      try {
        sessionStorage.setItem("qr_sms_dismissed_" + currentMode, "1");
      } catch (_) {}
      removePanel();
    };

    headerBtns.appendChild(foldBtn);
    headerBtns.appendChild(closeBtn);
    header.appendChild(headerBtns);
    panel.appendChild(header);
    makeDraggable(panel, header);

    bodyEl = document.createElement("div");
    bodyEl.style.cssText = "display:flex;flex-direction:column;gap:8px;";

    spoofBadgeEl = document.createElement("div");
    spoofBadgeEl.style.cssText =
      "font-size:11px;padding:3px 8px;border-radius:999px;align-self:flex-start;background:rgba(255,255,255,0.16);color:#fff;";
    spoofBadgeEl.textContent = "UA: Gốc (Mặc định)";
    bodyEl.appendChild(spoofBadgeEl);

    statusEl = document.createElement("div");
    statusEl.style.cssText =
      "font-size:12px;color:#e8f0fe;word-break:break-word;white-space:pre-line;line-height:1.45;max-height:180px;overflow:auto;";
    bodyEl.appendChild(statusEl);

    mainBtn = makeButton("", "background:#fff;color:#1a73e8;");
    smsBtn = makeButton("⚡ Chọn nhanh SMS & Tiếp tục", "background:#fff;color:#1a73e8;display:none;");
    forceBtn = makeButton(
      "Thử chuyển hướng cưỡng bức (/challenge/iap)",
      "background:#fbbc04;color:#202124;display:none;"
    );
    restoreBtn = makeButton(
      "Khôi phục UA gốc (Desktop)",
      "background:transparent;color:#fff;border:1px solid rgba(255,255,255,0.65);display:none;"
    );
    copyBtn = makeButton(
      "Sao chép thông tin chẩn đoán",
      "background:transparent;color:#fff;border:1px solid rgba(255,255,255,0.55);display:none;"
    );
    advancedBtn = makeButton(
      "Nhập link QR thủ công / Nâng cao",
      "background:transparent;color:#e8f0fe;border:1px solid rgba(255,255,255,0.35);display:none;"
    );

    advancedBox = document.createElement("div");
    advancedBox.style.cssText =
      "display:none;flex-direction:column;gap:6px;border-top:1px solid rgba(255,255,255,0.28);padding-top:8px;";
    const manualHint = document.createElement("div");
    manualHint.style.cssText = "font-size:11px;color:#e8f0fe;";
    manualHint.textContent = "Nếu không tự quét được QR, hãy dán link g.co/verify/... hoặc begin URL:";
    manualInput = document.createElement("input");
    manualInput.type = "text";
    manualInput.placeholder = "https://g.co/verify/...";
    manualInput.style.cssText =
      "padding:6px 8px;border-radius:5px;border:none;font-size:12px;width:100%;box-sizing:border-box;color:#202124;";
    const manualGoBtn = makeButton("Hạ cấp bằng link này", "background:#fff;color:#1a73e8;");
    manualGoBtn.onclick = () => {
      const normalized = QRUrlHelper.normalizeQrInput(manualInput.value);
      if (!normalized) {
        setStatus("⚠️ Vui lòng dán link g.co/verify/... trước.");
        return;
      }
      runDowngrade(normalized);
    };
    advancedBox.appendChild(manualHint);
    advancedBox.appendChild(manualInput);
    advancedBox.appendChild(manualGoBtn);

    bodyEl.appendChild(mainBtn);
    bodyEl.appendChild(smsBtn);
    bodyEl.appendChild(forceBtn);
    bodyEl.appendChild(restoreBtn);
    bodyEl.appendChild(copyBtn);
    bodyEl.appendChild(advancedBtn);
    bodyEl.appendChild(advancedBox);
    panel.appendChild(bodyEl);

    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(lastError, null, 2));
        setStatus("✅ Đã sao chép log chẩn đoán (đã ẩn token nhạy cảm).");
      } catch (_) {
        setStatus("⚠️ Trình duyệt chặn clipboard, hãy bôi đen và copy đoạn thông báo phía trên.");
      }
    };

    restoreBtn.onclick = async () => {
      try {
        await sendMessageSafe({ action: "setSpoof", enabled: false });
        refreshSpoofBadge();
        setStatus("✅ Đã tắt giả lập iPad Mini. Hãy tải lại trang (F5) nếu bạn muốn dùng luồng gốc.");
      } catch (e) {
        showError((e && e.message) || String(e), null);
      }
    };

    forceBtn.onclick = async () => {
      if (!lastForceTarget) return;
      try {
        await sendMessageSafe({ action: "setSpoof", enabled: true });
        location.replace(lastForceTarget);
      } catch (e) {
        showError((e && e.message) || String(e), null);
      }
    };

    advancedBtn.onclick = () => {
      const open = advancedBox.style.display === "none";
      advancedBox.style.display = open ? "flex" : "none";
      advancedBtn.textContent = open ? "Ẩn nhập link thủ công" : "Nhập link QR thủ công / Nâng cao";
    };

    configureForMode(mode);
    collapsed = mode === "flow" || mode === "signin_check";
    applyCollapse();

    (document.body || document.documentElement).appendChild(panel);
    refreshSpoofBadge();
  }

  function configureForMode(mode) {
    lastError = null;
    lastForceTarget = "";
    focusedPhoneOnce = false;
    if (consolePollTimer) {
      clearInterval(consolePollTimer);
      consolePollTimer = null;
    }

    copyBtn.style.display = "none";
    forceBtn.style.display = "none";
    smsBtn.style.display = "none";
    advancedBtn.style.display = mode === "qr" ? "block" : "none";
    advancedBox.style.display = "none";

    if (mode === "cloud") {
      mainBtn.style.display = "block";
      mainBtn.disabled = false;
      mainBtn.textContent = "1. Mở Cloud Shell & Verify";
      setStatus(
        "Bước 1: Nhấn nút dưới (hoặc bấm biểu tượng [>_] ở góc phải trên) để mở hộp thoại Verify."
      );
      mainBtn.onclick = triggerCloudShellVerify;
    } else if (mode === "qr") {
      mainBtn.style.display = "block";
      mainBtn.disabled = false;
      mainBtn.textContent = "⚡ Hạ cấp sang SMS 6 số";
      setStatus("Đã phát hiện trang quét mã QR. Đợi mã QR hiển thị rõ rồi bấm nút bên dưới.");
      mainBtn.onclick = () => runDowngrade();
    } else if (mode === "flow") {
      mainBtn.style.display = "none";
      setupFlowHelpers();
    } else if (mode === "signin_check") {
      mainBtn.style.display = "none";
    }
  }

  function triggerCloudShellVerify() {
    const shellBtn = document.querySelector(
      'button[aria-label*="Cloud Shell"], button[mattooltip*="Cloud Shell"], [id*="cloudshell"], [data-prober*="cloudshell"], button[aria-label*="Activate Cloud Shell"], button[aria-label*="激活 Cloud Shell"]'
    );
    const findVerify = () => {
      const all = Array.from(document.querySelectorAll("button, a, [role='button']"));
      return all.find(el => {
        const t = (el.textContent || "").trim();
        return t === "Verify" || t === "验证" || t === "Verify account" || t === "验证账号" || t === "Xác minh";
      });
    };

    const existingVerify = findVerify();
    if (existingVerify) {
      existingVerify.click();
      setStatus("✅ Đã tự động bấm nút Verify!");
      return;
    }

    if (!shellBtn) {
      setStatus("⚠️ Không tìm thấy nút Cloud Shell. Hãy bấm thủ công biểu tượng [>_] ở góc phải trên.");
      return;
    }

    shellBtn.click();
    setStatus("✅ Đã mở Cloud Shell, đang chờ nút Verify xuất hiện...");
    if (consolePollTimer) clearInterval(consolePollTimer);

    let attempts = 0;
    consolePollTimer = setInterval(() => {
      attempts += 1;
      const vBtn = findVerify();
      if (vBtn) {
        clearInterval(consolePollTimer);
        consolePollTimer = null;
        vBtn.click();
        setStatus("✅ Đã tự động bấm Verify! Chờ chuyển sang trang QR.");
      } else if (attempts >= 20) {
        clearInterval(consolePollTimer);
        consolePollTimer = null;
        setStatus(
          "ℹ️ Chưa thấy nút Verify (nếu Terminal mở thẳng, tài khoản có thể không bị Cloud Shell yêu cầu Verify)."
        );
      }
    }, 500);
  }

  function setupFlowHelpers() {
    const isSelection =
      location.pathname.indexOf("/uplevelingstep/selection") !== -1 ||
      location.pathname.indexOf("/uplevelingstep/") !== -1;

    const phoneInput = document.querySelector(
      'input[type="tel"], input[autocomplete="tel"], input[name*="phone" i]'
    );
    if (phoneInput && phoneInput.offsetParent !== null) {
      if (!focusedPhoneOnce) {
        focusedPhoneOnce = true;
        phoneInput.focus();
      }
      setStatus("Đã tới bước nhập số điện thoại. Hãy nhập SĐT để nhận mã OTP 6 chữ số.");
      return;
    }

    if (isSelection && /[?&]idv_xdevice=1(?:&|$)/.test(location.search)) {
      const radios = document.querySelectorAll('input[type="radio"], [role="radio"]');
      if (radios.length > 0) {
        smsBtn.style.display = "block";
        smsBtn.onclick = selectSmsAndNext;
      }
    }
  }

  function selectSmsAndNext() {
    const candidates = Array.from(
      document.querySelectorAll('input[type="radio"], [role="radio"], [data-value]')
    );
    let target = candidates.find(el => {
      const container = el.closest("label, li, div[jsaction], div");
      const text = ((container && container.textContent) || el.getAttribute("aria-label") || "").toLowerCase();
      return (
        text.indexOf("text message") !== -1 ||
        text.indexOf("sms") !== -1 ||
        text.indexOf("tin nhắn") !== -1 ||
        text.indexOf("短信") !== -1 ||
        text.indexOf("文字訊息") !== -1
      );
    });
    if (!target && candidates.length > 0) target = candidates[0];
    if (!target) {
      setStatus("⚠️ Không tìm thấy tùy chọn SMS trên trang này.");
      return;
    }

    target.click();
    const label = target.closest("label, [role='radio']");
    if (label && label !== target) label.click();

    setTimeout(() => {
      const btns = Array.from(document.querySelectorAll('button, [role="button"], input[type="submit"]'));
      const nextBtn = btns.find(b => {
        const t = (b.textContent || b.value || "").trim().toLowerCase();
        return (
          t === "next" ||
          t === "tiếp theo" ||
          t === "continue" ||
          t === "下一步" ||
          t === "继续"
        );
      });
      if (nextBtn) nextBtn.click();
    }, 350);
  }

  async function detectQrFromSvg(detector, svgEl) {
    const svgText = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    try {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = blobUrl;
      });
      const c = document.createElement("canvas");
      c.width = svgEl.clientWidth || 300;
      c.height = svgEl.clientHeight || 300;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const codes = await detector.detect(c);
      return codes && codes.length > 0 && codes[0].rawValue ? codes[0].rawValue : null;
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  }

  async function extractQrUrlFromPage() {
    if ("BarcodeDetector" in window) {
      try {
        const detector = new BarcodeDetector({ formats: ["qr_code"] });
        const mediaEls = Array.from(document.querySelectorAll("img, canvas"));
        for (const el of mediaEls) {
          try {
            if (el.clientWidth > 80 && el.clientHeight > 80) {
              const c = document.createElement("canvas");
              c.width = el.naturalWidth || el.clientWidth || 300;
              c.height = el.naturalHeight || el.clientHeight || 300;
              const ctx = c.getContext("2d");
              ctx.fillStyle = "#fff";
              ctx.fillRect(0, 0, c.width, c.height);
              ctx.drawImage(el, 0, 0, c.width, c.height);
              const codes = await detector.detect(c);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                return codes[0].rawValue;
              }
            }
          } catch (_) {}
        }
        const svgEls = Array.from(document.querySelectorAll("svg"));
        for (const svgEl of svgEls) {
          try {
            const rect = svgEl.getBoundingClientRect();
            if (rect.width > 80 && rect.height > 80) {
              const val = await detectQrFromSvg(detector, svgEl);
              if (val) return val;
            }
          } catch (_) {}
        }
      } catch (_) {}
    }

    const links = Array.from(document.querySelectorAll("a[href]"));
    for (const a of links) {
      const href = a.href || "";
      if (href.indexOf("g.co/verify/") !== -1 || href.indexOf("devicephoneverification/begin") !== -1) {
        return href;
      }
    }

    const bodyText = (document.body && document.body.innerText) || "";
    const shortMatch = bodyText.match(/g\.co\/verify\/[A-Za-z0-9_-]+/);
    if (shortMatch) {
      return "https://" + shortMatch[0];
    }

    const html = document.documentElement.innerHTML;
    const m = html.match(/https:\/\/accounts\.google\.com\/devicephoneverification\/begin\?[^"'\s<>]+/);
    if (m) {
      return m[0]
        .replace(/\\u003d/gi, "=")
        .replace(/\\u0026/gi, "&")
        .replace(/&amp;/gi, "&");
    }

    throw new Error(
      "Không tìm thấy mã QR trên trang. Hãy đợi ảnh QR hiện hẳn, hoặc mở mục 'Nhập link QR thủ công'."
    );
  }

  async function runDowngrade(overrideUrl) {
    try {
      lastError = null;
      lastForceTarget = "";
      copyBtn.style.display = "none";
      forceBtn.style.display = "none";
      mainBtn.disabled = true;
      mainBtn.textContent = "Đang xử lý...";

      const qrUrl = overrideUrl || (await extractQrUrlFromPage());
      let pageTl = QRUrlHelper.extractPageTl(location.href, "");
      if (!pageTl) {
        pageTl = QRUrlHelper.extractPageTl(location.href, document.documentElement.innerHTML);
      }
      setStatus("Đã lấy link QR, đang gửi yêu cầu hạ cấp [3,null,4]...");

      const res = await sendMessageSafe({
        action: "downgradeQr",
        qrUrl,
        pageUrl: location.href,
        pageTl
      });

      refreshSpoofBadge();

      if (!res || !res.ok) {
        showError((res && res.error) || "Yêu cầu nền thất bại", res && res.diagnostics);
        return;
      }

      const redirectInfo = QRUrlHelper.analyzeRedirectTarget(location.href, pageTl);

      if (!res.fallbackDetected) {
        lastError = {
          message: "Google không trả về trạng thái [3,null,4]",
          response: String(res.ydResp || "").slice(0, 500),
          warnings: res.warnings || [],
          diagnostics: res.diagnostics || null,
          url: location.href,
          time: new Date().toISOString()
        };
        copyBtn.style.display = "block";
        lastForceTarget = redirectInfo.targetUrl;
        forceBtn.style.display = "block";
        setStatus(
          "⚠️ Google không trả trạng thái [3,null,4]. Có thể copy log chẩn đoán hoặc bấm thử chuyển hướng cưỡng bức."
        );
        return;
      }

      if (!redirectInfo.supported) {
        // Prevent infinite loop when QR was triggered outside Cloud Shell Verify
        await sendMessageSafe({ action: "setSpoof", enabled: false }).catch(() => {});
        refreshSpoofBadge();
        lastForceTarget = redirectInfo.targetUrl;
        forceBtn.style.display = "block";
        const pathLabel = redirectInfo.continuePath || "(không có continue)";
        setStatus(
          "⚠️ Đã tiêm [3,null,4] thành công, nhưng tham số continue đang trỏ tới '" +
            pathLabel +
            "' thay vì '/uplevelingstep/selection'.\n\nNếu chuyển hướng trực tiếp từ đăng nhập thường/OAuth bên thứ ba, Google sẽ đá vòng lặp về QR. Khuyến nghị: mở https://console.cloud.google.com/ -> Cloud Shell [>_] -> Verify.\n(Hoặc bấm nút vàng bên dưới nếu bạn vẫn muốn thử cưỡng bức)."
        );
        return;
      }

      setStatus("✅ Hạ cấp [3,null,4] thành công! Đang chuyển tới trang chọn SMS...");
      location.replace(redirectInfo.targetUrl);
    } catch (e) {
      showError((e && e.message) || String(e), null);
    } finally {
      mainBtn.disabled = false;
      if (currentMode === "qr") {
        mainBtn.textContent = "⚡ Hạ cấp sang SMS 6 số";
      }
    }
  }

  function removePanel() {
    if (panel) {
      panel.remove();
      panel = null;
    }
    currentMode = "";
    currentUrlKey = "";
  }

  function handleAccountCleanup() {
    if (cleanupAttempted) return;
    cleanupAttempted = true;
    sendMessageSafe({ action: "getState" })
      .then(state => {
        if (state && state.spoofEnabled) {
          return sendMessageSafe({ action: "setSpoof", enabled: false });
        }
      })
      .catch(() => {});
  }

  function isDismissedInTab(mode) {
    try {
      return sessionStorage.getItem("qr_sms_dismissed_" + mode) === "1";
    } catch (_) {
      return false;
    }
  }

  function ensurePanel(fromMutation) {
    const mode = detectMode();
    if (!mode) {
      removePanel();
      return;
    }
    if (mode === "account_cleanup") {
      removePanel();
      currentMode = "account_cleanup";
      currentUrlKey = location.pathname + location.search;
      handleAccountCleanup();
      return;
    }
    if (isDismissedInTab(mode)) {
      removePanel();
      currentMode = mode;
      currentUrlKey = location.pathname + location.search;
      return;
    }

    const urlKey = location.pathname + location.search;
    if (mode === "signin_check") {
      if (urlKey === lastSigninCheckedKey && !panel) return;
      lastSigninCheckedKey = urlKey;
      currentMode = "signin_check";
      currentUrlKey = urlKey;
      // On normal Google Sign-In, stay invisible unless mobile UA spoof is actively enabled
      sendMessageSafe({ action: "getState" })
        .then(state => {
          if (detectMode() !== "signin_check") return;
          if (!state || !state.spoofEnabled) {
            removePanel();
            currentMode = "signin_check";
            currentUrlKey = urlKey;
            return;
          }
          if (!panel || !panel.isConnected) {
            currentMode = mode;
            currentUrlKey = urlKey;
            buildPanel(mode);
          }
        })
        .catch(() => {});
      return;
    }

    if (!panel || !panel.isConnected) {
      if (panel) panel.remove();
      currentMode = mode;
      currentUrlKey = urlKey;
      buildPanel(mode);
      return;
    }

    if (currentMode !== mode || currentUrlKey !== urlKey) {
      currentMode = mode;
      currentUrlKey = urlKey;
      configureForMode(mode);
      collapsed = mode === "flow";
      applyCollapse();
      refreshSpoofBadge();
    } else if (mode === "flow" && fromMutation) {
      setupFlowHelpers();
    }
  }

  function installObservers() {
    if (window.__qrSmsSpaHooked) return;
    window.__qrSmsSpaHooked = true;
    const wrapHistory = method => {
      const orig = history[method];
      history[method] = function () {
        const ret = orig.apply(this, arguments);
        setTimeout(() => ensurePanel(false), 50);
        return ret;
      };
    };
    wrapHistory("pushState");
    wrapHistory("replaceState");
    window.addEventListener("popstate", () => setTimeout(() => ensurePanel(false), 50));
    window.addEventListener("hashchange", () => setTimeout(() => ensurePanel(false), 50));

    if (typeof MutationObserver !== "undefined" && document.documentElement) {
      domObserver = new MutationObserver(() => {
        if (domMutDebounce) return;
        domMutDebounce = setTimeout(() => {
          domMutDebounce = null;
          const m = detectMode();
          const urlKey = location.pathname + location.search;
          if (m === "flow" || (panel && !panel.isConnected) || urlKey !== currentUrlKey) {
            ensurePanel(true);
          }
        }, 300);
      });
      domObserver.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  if (chrome && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg && msg.action === "reopenPanel") {
        try {
          ["cloud", "qr", "flow", "signin_check"].forEach(m => {
            sessionStorage.removeItem("qr_sms_dismissed_" + m);
          });
        } catch (_) {}
        lastSigninCheckedKey = "";
        collapsed = false;
        ensurePanel(false);
        if (panel) applyCollapse();
        sendResponse({ ok: true });
      }
    });
  }

  installObservers();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => ensurePanel(false), { once: true });
  } else {
    ensurePanel(false);
  }
  setInterval(() => {
    const mode = detectMode();
    if (!mode || mode === "account_cleanup") return;
    const urlKey = location.pathname + location.search;
    if (mode === "signin_check" && urlKey === currentUrlKey) return;
    if (!panel || !panel.isConnected || urlKey !== currentUrlKey) {
      ensurePanel(false);
    }
  }, 2000);
})();
