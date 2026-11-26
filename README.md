<div align="center">

# Antigravity SMS Unblocker

**Switch Google's mandatory cross-device QR verification back to 6-digit SMS via Google Cloud Shell — unblocking Antigravity & Gemini CLI login loops.**

<p>
  <img src="https://img.shields.io/badge/Manifest-V3-1a73e8?style=flat-square&logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Version-2.0.1-34a853?style=flat-square" alt="Version 2.0.1" />
  <img src="https://img.shields.io/badge/License-MIT-fbbc04?style=flat-square" alt="MIT License" />
  <img src="https://img.shields.io/badge/Platform-Chrome%20%7C%20Edge%20%7C%20Brave-ea4335?style=flat-square" alt="Platform" />
</p>

<p>
  <strong>🌐 English</strong> &nbsp;|&nbsp; <a href="./README.vi.md">Tiếng Việt</a>
</p>

</div>

---

## Overview

When signing into Google developer tools (such as **Antigravity** or **Gemini CLI**), users may encounter *"Further action is required to use Antigravity"* and get stuck in a cross-device QR verification loop (`/v3/signin/challenge/iap/qrcode`).

**Antigravity SMS Unblocker** is a zero-build Manifest V3 browser extension built on the core fallback mechanism of [`havenicec/google-qr-sms-helper`](https://github.com/havenicec/google-qr-sms-helper), consolidating community fixes into one stable release.

### Key Fixes & Improvements (v2.0.1)

| Improvement | Source | What It Solves |
| --- | --- | --- |
| **On-demand scoped UA spoofing & auto-reset** | `lorenzozanee` (PR #13), `giauphan` | Keeps normal Google Sign-In untouched (*"This browser or app may not be secure"*), auto-rolls back on errors, auto-clears on `myaccount.google.com` or after 15 min TTL, and provides a **Restore Desktop UA** button. |
| **Complete endpoint DNR rules** | `giauphan` (PR #7) | Covers `/uplevelingstep/*`, `/_/IdvUplevelingUi/*`, **`/_/AalUplevelingUi/*`**, `/devicephoneverification/*`, and `/v3/signin/challenge/iap*idv_xdevice=1*`, stripping all 11 `Sec-CH-UA*` headers. |
| **Resilient token & UUID parser** | `wplleo`, `giauphan`, `davidzhang12138` | Decodes HTML/JS escapes before matching `SNlM0e`, `Qzxixc`, `TL`, and `plt`; detects expired QR sessions (`ds:0 error [9]`); generates UUID v4 fallback if omitted by `/consent`. |
| **SPA-aware & flexible UI** | `davidzhang12138`, `wplleo`, `Dgkncn` | Auto-remounts on SPA route changes, draggable & collapsible panel, SVG QR scanning, manual `g.co/verify/...` input, multilingual `Verify` polling, and redacted diagnostics export. |
| **Redirect loop guard** | `giauphan`, `wplleo` | Checks that `continue` targets `/uplevelingstep` before redirecting (prevents loops from Gmail/OAuth pages, with an optional manual force-redirect button). |

---

## Installation

### Option 1: Release ZIP (Recommended)
1. Download `antigravity-sms-unblocker-v2.0.1.zip` from **[Releases](https://github.com/ultimate168/antigravity-sms-unblocker/releases)** and extract it to a permanent folder.
2. Open `chrome://extensions/` in Chrome, Edge, or Brave.
3. Enable **Developer mode** (top-right).
4. Click **Load unpacked** and select the extracted folder.

### Option 2: Git Clone
```bash
git clone https://github.com/ultimate168/antigravity-sms-unblocker.git
```
Then open `chrome://extensions/`, enable **Developer mode**, and click **Load unpacked** on the cloned directory.

---

## Usage

> [!IMPORTANT]
> **Scope & Limitations:** This extension works for Google accounts that **can already sign in on the browser** but hit a QR verification loop in Antigravity / Gemini CLI / Cloud Shell. It **cannot** create new Gmail accounts or bypass primary login blocks; SMS delivery still depends on your IP and phone number reputation with Google.

1. Sign in to your Google account in the browser and open **[https://console.cloud.google.com/](https://console.cloud.google.com/)**.
2. Click **`1. Mở Cloud Shell & Verify`** on the floating panel (or manually click the top-right **`[>_]`** Cloud Shell icon and click **`Verify`**):

   ![Cloud Shell Verify](./assets/cloud-shell-verify.png)

   ![Antigravity SMS Unblocker Floating Panel on Cloud Shell](./assets/demo.png)

3. On the QR verification page (`/v3/signin/challenge/iap/qrcode`), wait for the QR code to render and click **`⚡ Hạ cấp sang SMS 6 số`** (or paste `g.co/verify/...` under manual input if auto-scan fails).
4. Choose **Text message (SMS)** (or click **`⚡ Chọn nhanh SMS & Tiếp tục`** on the panel), enter your phone number, and submit the 6-digit OTP code.
5. Click **`Khôi phục UA gốc (Desktop)`** if still on a verification tab, then return to Antigravity / your tool and sign in again.

> [!TIP]
> If Google already shows **Verify your phone number** directly beneath **Scan QR code**, you can select it without needing the downgrade button.

![Choose a way to verify](./assets/demo-2.png)

---

## Privacy & Security

* **100% Open Source & Unobfuscated:** All logic in `background.js`, `content.js`, `parser.js`, `url_helper.js`, and `ua_spoof.js` is readable as plain JavaScript.
* **Zero Telemetry & No Third-Party Servers:** No cookies, tokens, or credentials leave your browser — requests only communicate directly with official Google domains (`accounts.google.com`, `accounts.link.google`, `g.co`).
* **Verify Downloads:** Always download binaries from official **[Releases](https://github.com/ultimate168/antigravity-sms-unblocker/releases)** and check the published **SHA-256** checksum.

---

## Testing

* **Browser:** Serve the repository over local HTTP (e.g. `python -m http.server`) and open `test/test_runner.html`.
* **Node.js:** Run `node test/harness.js`.

---

## Credits & Acknowledgements

* Original project: [`havenicec/google-qr-sms-helper`](https://github.com/havenicec/google-qr-sms-helper) (MIT License)
* On-demand UA spoofing & scope cleanup: `lorenzozanee` (PR #13)
* `/_/AalUplevelingUi/*` rule, `ds:0` handling, `plt`/UUID fallback & `continue` validation: [`giauphan/google-qr-sms`](https://github.com/giauphan/google-qr-sms)
* Multi-pattern parser, timeout & structured diagnostics: [`wplleo/google-qr-sms-helper-improved`](https://github.com/wplleo/google-qr-sms-helper-improved)
* SPA remount & draggable panel: [`davidzhang12138/google-qr-sms-helper`](https://github.com/davidzhang12138/google-qr-sms-helper)
* Multilingual Cloud Shell polling & SMS focus helper: [`Dgkncn/google-qr-sms-auto-helper`](https://github.com/Dgkncn/google-qr-sms-auto-helper)

---

## License

Released under the [MIT License](./LICENSE).
