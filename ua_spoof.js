(() => {
  // Only spoof navigator in MAIN world when inside our downgraded idv_xdevice=1 flow.
  // Never alter normal Google Sign-In (/v3/signin/*) or QR pages, and never touch innerWidth/innerHeight.
  if (location.hostname !== "accounts.google.com") {
    return;
  }
  const path = location.pathname;
  const isDowngradedPath =
    path.indexOf("/uplevelingstep/") !== -1 ||
    (path.indexOf("/challenge/iap") !== -1 && path.indexOf("/challenge/iap/qrcode") === -1);

  if (!isDowngradedPath || !/[?&]idv_xdevice=1(?:&|$)/.test(location.search)) {
    return;
  }

  const IPAD_MINI_UA =
    "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
  const IPAD_MINI_APP_VERSION =
    "5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";

  Object.defineProperty(navigator, "userAgent", { get: () => IPAD_MINI_UA, configurable: true });
  Object.defineProperty(navigator, "appVersion", { get: () => IPAD_MINI_APP_VERSION, configurable: true });
  Object.defineProperty(navigator, "platform", { get: () => "iPad", configurable: true });
  Object.defineProperty(navigator, "vendor", { get: () => "Apple Computer, Inc.", configurable: true });
  Object.defineProperty(navigator, "maxTouchPoints", { get: () => 5, configurable: true });
  Object.defineProperty(navigator, "userAgentData", { get: () => undefined, configurable: true });
})();
