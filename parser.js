/*
 * parser.js - Resilient token extraction, ds:0 error detection, and diagnostics
 * Shared UMD module for MV3 background Service Worker (importScripts) and Node/Browser tests.
 */
(function (root) {
  "use strict";

  var FALLBACK_STATUS_PATTERN = /\[\s*3\s*,\s*null\s*,\s*4\s*\]/;
  var UUID_REGEX = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

  /**
   * Decodes common JS unicode/hex escapes and HTML entities so token regexes
   * work uniformly across escaped and raw payloads.
   */
  function decodeEntities(input) {
    return String(input == null ? "" : input)
      .replace(/\\u003d/gi, "=")
      .replace(/\\u0026/gi, "&")
      .replace(/\\u003c/gi, "<")
      .replace(/\\u003e/gi, ">")
      .replace(/\\u0022/gi, '"')
      .replace(/\\u0027/gi, "'")
      .replace(/\\x3d/gi, "=")
      .replace(/\\x26/gi, "&")
      .replace(/\\\//g, "/")
      .replace(/&quot;|&#0*34;/gi, '"')
      .replace(/&apos;|&#0*39;|&rsquo;/gi, "'")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&#x([0-9a-f]+);/gi, function (_, hex) {
        return String.fromCharCode(parseInt(hex, 16));
      })
      .replace(/&#(\d+);/g, function (_, dec) {
        return String.fromCharCode(parseInt(dec, 10));
      });
  }

  var PATTERNS = {
    at: [
      /["']SNlM0e["']\s*:\s*["']([^"']{10,})["']/,
      /\bSNlM0e\b\s*[:=]\s*["']([^"']{10,})["']/,
      /\[\s*["']SNlM0e["']\s*,\s*["']([^"']{10,})["']\s*\]/,
      /\b(?:at|AT)\b\s*:\s*["']([A-Za-z0-9_\-:]{20,})["']/
    ],
    dsh: [
      /["']Qzxixc["']\s*:\s*["']([^"']{6,})["']/,
      /\bQzxixc\b\s*[:=]\s*["']([^"']{6,})["']/,
      /\[\s*["']Qzxixc["']\s*,\s*["']([^"']{6,})["']\s*\]/,
      /[?&]dsh=([^&"'\s]+)/,
      /\b(?:dsh|DSH)\b\s*:\s*["']([A-Za-z0-9_\-:]{8,})["']/
    ],
    tl: [
      /AF_initDataCallback\(\{\s*key:\s*["']ds:0["'][\s\S]{0,400}?data:\s*\[\s*["']([^"']{6,})["']/,
      /key:\s*["']ds:0["'][^}]*?data:\s*\[\s*["']([^"']{6,})["']/,
      /\b(?:tl|TL)\b\s*[:=]\s*["']([A-Za-z0-9_\-]{6,})["']/,
      /\b(ADG-[A-Za-z0-9_\-]+)/,
      /[?&](?:tl|TL)=([^&"'\s]+)/
    ]
  };

  function firstMatch(source, patterns) {
    for (var i = 0; i < patterns.length; i++) {
      var m = source.match(patterns[i]);
      if (m && m[1]) {
        return { value: m[1], rule: i };
      }
    }
    return null;
  }

  function collectQuery(urls) {
    var out = {};
    (urls || []).forEach(function (u) {
      if (!u) return;
      try {
        var parsed = new URL(String(u), "https://accounts.google.com");
        parsed.searchParams.forEach(function (v, k) {
          if (!(k in out) && v) out[k] = v;
        });
        var cont = parsed.searchParams.get("continue");
        if (cont) {
          try {
            var contParsed = new URL(cont, "https://accounts.google.com");
            contParsed.searchParams.forEach(function (v, k) {
              if (!(k in out) && v) out[k] = v;
            });
          } catch (e) {}
        }
      } catch (e) {}
    });
    return out;
  }

  /**
   * Detects Google ds:0 error payload (for example, code "9" when a QR session has expired).
   */
  function detectDs0Error(html) {
    var text = String(html || "");
    var m = text.match(/AF_initDataCallback\(\{\s*key:\s*['"]ds:0['"][\s\S]{0,300}?data:\s*\[(\d+)\][\s\S]{0,200}?errorHasStatus:\s*true/);
    return m ? m[1] : null;
  }

  /**
   * Resolves devicephoneverification/begin URL from g.co/verify response URL or HTML.
   */
  function extractShortVerifyTarget(html, finalUrl) {
    if (finalUrl && finalUrl.indexOf("devicephoneverification/begin") !== -1) {
      return finalUrl;
    }
    var decoded = decodeEntities(html);
    var m = decoded.match(/(?:https:\/\/accounts\.google\.com\/|\/)?(devicephoneverification\/begin\?[^"'\s<>]+)/);
    if (m && m[1]) {
      return "https://accounts.google.com/" + m[1].replace(/&quot;.*$/, "");
    }
    return null;
  }

  /**
   * Extracts first UUID across one or more candidate strings (HTML, redirect URL, RPC output).
   */
  function extractUuid(candidates) {
    var list = Array.isArray(candidates) ? candidates : [candidates];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (!s) continue;
      var m = String(s).match(UUID_REGEX);
      if (m && m[0]) return m[0];
    }
    return null;
  }

  /**
   * Redacts long session tokens from HTML/response excerpts before displaying or copying diagnostics.
   */
  function safeExcerpt(html) {
    var text = decodeEntities(html).replace(/\s+/g, " ").trim().slice(0, 400);
    return text.replace(/[A-Za-z0-9_\-:]{24,}/g, "<redacted>");
  }

  /**
   * Extracts at (SNlM0e), dsh (Qzxixc), tl, and plt from page HTML and fallback URLs.
   */
  function extractTokens(html, options) {
    options = options || {};
    var ds0Error = detectDs0Error(html);
    var norm = decodeEntities(html);
    var query = collectQuery([options.finalUrl, options.targetUrl, options.pageUrl, options.qrUrl]);

    var result = {
      at: "",
      dsh: "",
      tl: "",
      plt: query.plt || "",
      ds0Error: ds0Error,
      source: {},
      ok: false
    };

    if (ds0Error) {
      return result;
    }

    var at = firstMatch(norm, PATTERNS.at);
    if (!at && query.at) at = { value: query.at, rule: "query" };
    if (at) {
      result.at = at.value;
      result.source.at = "rule-" + at.rule;
    }

    var dsh = firstMatch(norm, PATTERNS.dsh);
    if (!dsh && query.dsh) dsh = { value: query.dsh, rule: "query" };
    if (dsh) {
      result.dsh = dsh.value;
      result.source.dsh = "rule-" + dsh.rule;
    }

    var tl = firstMatch(norm, PATTERNS.tl);
    if (!tl && (query.tl || query.TL)) tl = { value: query.tl || query.TL, rule: "query" };
    if (!tl && result.plt) tl = { value: result.plt, rule: "plt" };
    if (!tl && options.pageTl) tl = { value: options.pageTl, rule: "pageTl" };
    if (tl) {
      result.tl = tl.value;
      result.source.tl = "rule-" + tl.rule;
    }

    result.ok = Boolean(result.at && result.dsh && (result.tl || result.plt));
    return result;
  }

  function diagnostics(html, tokens, meta) {
    meta = meta || {};
    tokens = tokens || { source: {} };
    var text = String(html || "");
    var lower = text.toLowerCase();
    var hints = [];

    if (tokens.ds0Error === "9") {
      hints.push("Phiên QR đã hết hạn (ds:0 error [9]). Hãy quay lại Cloud Console và bấm Verify để lấy mã QR mới.");
    } else if (tokens.ds0Error) {
      hints.push("Google trả về lỗi khởi tạo (ds:0 error [" + tokens.ds0Error + "]). Hãy tạo lại mã QR mới.");
    }

    if (/browser or app may not be secure|unusual traffic|couldn't sign you in|verify it's you|before you continue|此浏览器或应用可能不安全|异常流量/.test(lower)) {
      hints.push("Google trả về trang chặn bảo mật/rủi ro (IP, cookie hoặc trình duyệt bị đánh dấu). Thử khôi phục UA gốc, xóa cookie hoặc đổi IP sạch hơn.");
    }
    if (!tokens.ds0Error) {
      if (!tokens.at) hints.push("Thiếu SNlM0e (at): Trang trả về không phải trang QR hợp lệ hoặc Google đã đổi cấu trúc.");
      if (!tokens.dsh) hints.push("Thiếu Qzxixc (dsh): Mất tham số phiên QR, hãy tải lại trang Verify.");
      if (!tokens.tl && !tokens.plt) hints.push("Thiếu TL/plt: Chờ mã QR tải xong hoàn toàn rồi thử lại.");
    }
    if (meta.status && meta.status >= 400) {
      hints.push("Trang đích trả về HTTP " + meta.status + ", phiên đăng nhập có thể đã hết hạn.");
    }
    if (hints.length === 0) {
      hints.push("Tham số đầy đủ nhưng server không trả [3,null,4]. Có thể cần bấm thử chuyển hướng hoặc kiểm tra trạng thái tài khoản.");
    }

    return {
      htmlLength: text.length,
      status: meta.status || null,
      finalUrl: meta.finalUrl || "",
      matched: tokens.source || {},
      ds0Error: tokens.ds0Error || null,
      hints: hints,
      excerpt: safeExcerpt(text)
    };
  }

  var api = {
    FALLBACK_STATUS_PATTERN: FALLBACK_STATUS_PATTERN,
    decodeEntities: decodeEntities,
    detectDs0Error: detectDs0Error,
    extractShortVerifyTarget: extractShortVerifyTarget,
    extractUuid: extractUuid,
    extractTokens: extractTokens,
    diagnostics: diagnostics,
    safeExcerpt: safeExcerpt
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.QRParser = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
