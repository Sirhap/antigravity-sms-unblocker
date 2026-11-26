/*
 * url_helper.js - Safe continue URL validation, TL extraction, and QR input normalization
 * Shared UMD module for content script and automated tests.
 */
(function (root) {
  "use strict";

  function safeDecode(value) {
    var s = String(value == null ? "" : value);
    for (var i = 0; i < 2; i++) {
      try {
        var decoded = decodeURIComponent(s);
        if (decoded === s) break;
        s = decoded;
      } catch (e) {
        break;
      }
    }
    return s;
  }

  /**
   * Extracts TL token from the current page URL, its continue URL, or rendered HTML.
   */
  function extractPageTl(pageHref, htmlText) {
    try {
      var u = new URL(pageHref, "https://accounts.google.com");
      var direct = u.searchParams.get("TL") || u.searchParams.get("tl");
      if (direct) return direct;

      var cont = u.searchParams.get("continue");
      if (cont) {
        try {
          var contUrl = new URL(safeDecode(cont), "https://accounts.google.com");
          var contTl = contUrl.searchParams.get("TL") || contUrl.searchParams.get("tl");
          if (contTl) return contTl;
        } catch (e) {}
      }
    } catch (e) {}

    if (htmlText) {
      var m = String(htmlText).match(/\b(ADG-[A-Za-z0-9_\-]+)/);
      if (m && m[1]) return m[1];
    }
    return null;
  }

  /**
   * Normalizes user-pasted QR URLs in manual fallback mode.
   */
  function normalizeQrInput(raw) {
    var trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    if (/^g\.co\/verify\/[A-Za-z0-9_\-]+/i.test(trimmed)) {
      return "https://" + trimmed;
    }
    if (/^devicephoneverification\/begin\?/i.test(trimmed)) {
      return "https://accounts.google.com/" + trimmed;
    }
    return trimmed;
  }

  /**
   * Analyzes the QR page URL to determine whether it originated from a clean
   * Cloud Shell Verify (/uplevelingstep) flow or a regular sign-in/OAuth redirect.
   */
  function analyzeRedirectTarget(pageHref, pageTl) {
    var parsedPage = new URL(pageHref, "https://accounts.google.com");
    var rawCont = parsedPage.searchParams.get("continue") || "";
    var decodedCont = rawCont ? safeDecode(rawCont) : "";

    var continueUrl = null;
    if (decodedCont) {
      try {
        continueUrl = new URL(decodedCont, "https://accounts.google.com");
      } catch (e) {
        continueUrl = null;
      }
    }

    var isUpleveling = Boolean(
      continueUrl &&
      continueUrl.origin === "https://accounts.google.com" &&
      continueUrl.pathname.indexOf("/uplevelingstep") !== -1
    );

    if (isUpleveling) {
      continueUrl.searchParams.delete("idv_xdevice");
      if (!continueUrl.searchParams.get("TL") && !continueUrl.searchParams.get("tl") && pageTl) {
        continueUrl.searchParams.set("TL", pageTl);
      }
      if (continueUrl.searchParams.has("authuser") && !continueUrl.searchParams.get("authuser")) {
        continueUrl.searchParams.set("authuser", "0");
      }
      continueUrl.searchParams.set("idv_xdevice", "1");

      return {
        supported: true,
        kind: "uplevelingstep",
        continuePath: continueUrl.pathname,
        targetUrl: continueUrl.toString()
      };
    }

    // Build optional forced /challenge/iap fallback URL without triggering it silently
    var fallbackUrl = new URL(parsedPage.toString());
    if (fallbackUrl.pathname.indexOf("/challenge/iap/qrcode") !== -1) {
      fallbackUrl.pathname = fallbackUrl.pathname.replace("/challenge/iap/qrcode", "/challenge/iap");
    }
    fallbackUrl.searchParams.delete("idv_xdevice");
    fallbackUrl.searchParams.set("idv_xdevice", "1");

    return {
      supported: false,
      kind: continueUrl ? "non_uplevelingstep" : "missing_continue",
      continuePath: continueUrl ? continueUrl.pathname : "",
      targetUrl: fallbackUrl.toString()
    };
  }

  var api = {
    safeDecode: safeDecode,
    extractPageTl: extractPageTl,
    normalizeQrInput: normalizeQrInput,
    analyzeRedirectTarget: analyzeRedirectTarget
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.QRUrlHelper = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
