# Antigravity SMS Unblocker (`antigravity-sms-unblocker`)

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-1a73e8?style=flat-square&logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Version-2.0.0-34a853?style=flat-square" alt="Version 2.0.0" />
  <img src="https://img.shields.io/badge/License-MIT-fbbc04?style=flat-square" alt="MIT License" />
  <img src="https://img.shields.io/badge/Platform-Chrome%20%7C%20Edge%20%7C%20Brave-ea4335?style=flat-square" alt="Platform" />
</p>

**English:** Chrome / Edge / Brave Extension (Manifest V3 — Zero Build Step) to switch Google's mandatory cross-device QR code verification back to standard **6-digit SMS verification** via **Google Cloud Shell (`Verify`)**, helping unblock *"Further action is required to use Antigravity"* / Gemini CLI verification loops.

**Tiếng Việt:** Tiện ích mở rộng Chrome / Edge / Brave (Manifest V3 — Không cần bước build) giúp chuyển bước xác minh quét mã QR chéo thiết bị bắt buộc của Google về lại **mã OTP SMS 6 chữ số** thông qua cổng **Google Cloud Shell (`Verify`)**, hỗ trợ mở khóa vòng lặp xác minh trên Antigravity / Gemini CLI.

---

## Key Improvements in v2.0.0 / Điểm nổi bật của bản hợp nhất v2.0.0

Built on the core mechanism of **[havenicec/google-qr-sms-helper](https://github.com/havenicec/google-qr-sms-helper)** (MIT License) and synthesized with community fixes:
*Kế thừa nguyên lý cốt lõi từ **[havenicec/google-qr-sms-helper](https://github.com/havenicec/google-qr-sms-helper)** (MIT License) và tổng hợp các bản vá thực tế từ cộng đồng:*

* **On-Demand Scoped UA Spoofing (`lorenzozanee` PR #13 + `giauphan`):**
  * **EN:** Disabled by default so normal Google Sign-In never breaks (*"This browser or app may not be secure"*). Enabled only during downgrade, auto-rolled back on error, with a one-click **Restore Desktop UA** button.
  * **VI:** Giả lập UA `iPad Mini` mặc định **tắt** để không làm hỏng đăng nhập Google thường; chỉ bật tạm thời khi hạ cấp, tự rollback nếu lỗi và có nút **Khôi phục UA gốc (Desktop)**.
* **Fixes SMS Selection Loops (`giauphan` PR #7):**
  * **EN:** Scopes DNR rules to `/uplevelingstep/*`, `/_/IdvUplevelingUi/*`, **`/_/AalUplevelingUi/*`**, `/devicephoneverification/*`, and `/v3/signin/challenge/iap*idv_xdevice=1*`, while stripping all 11 `Sec-CH-UA*` Client Hint headers.
  * **VI:** Khắc phục vòng lặp khi chọn SMS nhờ bổ sung rule DNR cho **`/_/AalUplevelingUi/*`** cùng các endpoint xác minh hẹp và gỡ toàn bộ 11 header `Sec-CH-UA*`.
* **Resilient Token & UUID Extraction (`wplleo` + `giauphan` + `davidzhang12138`):**
  * **EN:** Unescapes HTML/JS entities before parsing `SNlM0e`, `Qzxixc`, `TL`, and `plt`; detects expired QR sessions (`ds:0 error [9]`); falls back to UUID v4 if `/consent` omits UUID.
  * **VI:** Giải mã HTML/JS escape trước khi trích xuất `SNlM0e`, `Qzxixc`, `TL`, `plt`; phát hiện sớm phiên QR hết hạn `ds:0 error [9]`; dự phòng UUID v4 khi `/consent` không trả UUID.
* **SPA-Aware & Flexible UI (`davidzhang12138` + `wplleo` + `Dgkncn`):**
  * **EN:** Automatically remounts across Google SPA navigation, draggable & collapsible panel, manual `g.co/verify/...` input, SVG QR scanning, multilingual `Verify` polling, and redacted diagnostics export.
  * **VI:** Tự gắn lại panel khi Google chuyển trang SPA, kéo thả và thu gọn được, hỗ trợ dán tay link `g.co/verify/...`, quét cả `<svg>` QR, dò nút `Verify` đa ngôn ngữ và xuất log chẩn đoán (đã ẩn token nhạy cảm).
* **Redirect Loop Guard (`giauphan` + `wplleo`):**
  * **EN:** Validates that `continue` targets `/uplevelingstep` before redirecting (prevents infinite loops when triggered from Gmail/third-party OAuth, with an optional manual force-redirect button).
  * **VI:** Kiểm tra chặt chẽ `continue` trỏ vào `/uplevelingstep` để tránh vòng lặp vô tận nếu mở từ Gmail/OAuth bên thứ ba (vẫn có nút thử cưỡng bức nếu người dùng chủ động).

---

## Installation / Cài đặt

### Option 1: Download Release `.zip` (Recommended / Khuyên dùng)
1. **EN:** Download `antigravity-sms-unblocker-v2.0.0.zip` from **[Releases](https://github.com/ultimate168/antigravity-sms-unblocker/releases)** and extract it to a folder.
   **VI:** Tải file `antigravity-sms-unblocker-v2.0.0.zip` tại mục **[Releases](https://github.com/ultimate168/antigravity-sms-unblocker/releases)** và giải nén vào một thư mục cố định.
2. **EN:** Open `chrome://extensions/` in Chrome / Edge / Brave, enable **Developer mode**, click **Load unpacked**, and select the extracted folder.
   **VI:** Mở `chrome://extensions/` trên Chrome / Edge / Brave, bật **Developer mode**, bấm **Load unpacked** và chọn thư mục vừa giải nén.

### Option 2: Git Clone
```bash
git clone https://github.com/ultimate168/antigravity-sms-unblocker.git
```
Then load the cloned folder via `chrome://extensions/` → **Developer mode** → **Load unpacked**.

---

## Usage / Hướng dẫn sử dụng

> **Scope / Phạm vi hoạt động:**
> * **EN:** Intended for Google accounts that **can sign in on the browser** but get stuck in a QR loop when authorizing Antigravity / Gemini CLI / Cloud Shell. It **cannot** create new Gmail accounts or unlock accounts blocked at primary login; SMS delivery still depends on your IP and phone number reputation with Google's anti-abuse system.
> * **VI:** Áp dụng cho tài khoản Google **đã đăng nhập được trên trình duyệt** nhưng bị kẹt vòng lặp QR khi xác thực Antigravity / Gemini CLI / Cloud Shell. **Không** dùng để đăng ký Gmail mới hoặc mở khóa tài khoản đã bị chặn ngay ở bước đăng nhập chính; khả năng gửi được OTP vẫn phụ thuộc vào IP và độ tin cậy số điện thoại với Google.

1. **EN:** Sign in to your Google account in the browser and open **[https://console.cloud.google.com/](https://console.cloud.google.com/)**.
   **VI:** Đăng nhập tài khoản Google trên trình duyệt, mở **[https://console.cloud.google.com/](https://console.cloud.google.com/)**.
2. **EN:** Click **`1. Mở Cloud Shell & Verify`** on the floating panel (or click the top-right **`[>_]`** Cloud Shell icon and then **`Verify`**):
   **VI:** Bấm nút **`1. Mở Cloud Shell & Verify`** trên bảng nổi ở góc dưới phải (hoặc tự bấm biểu tượng **`[>_]`** trên thanh trên cùng rồi bấm **`Verify`**):

![Cloud Shell Verify](./assets/cloud-shell-verify.png)

3. **EN:** On the QR verification page (`/v3/signin/challenge/iap/qrcode`), wait until the QR code renders and click **`⚡ Hạ cấp sang SMS 6 số`** (or paste `g.co/verify/...` under manual input). *(Note: If Google already displays **Verify your phone number** below **Scan QR code**, you can select it directly.)*
   **VI:** Khi chuyển sang trang mã QR (`/v3/signin/challenge/iap/qrcode`), đợi mã QR hiện rõ rồi bấm **`⚡ Hạ cấp sang SMS 6 số`** (hoặc dán link `g.co/verify/...` ở mục nhập tay). *(Lưu ý: Nếu Google đã hiển thị sẵn **Verify your phone number** bên dưới **Scan QR code**, bạn có thể chọn trực tiếp dòng đó).*
4. **EN:** Select **Text message (SMS)** (or click **`⚡ Chọn nhanh SMS & Tiếp tục`**), enter your phone number, and submit the 6-digit OTP code.
   **VI:** Chọn **Text message (SMS)** (hoặc bấm **`⚡ Chọn nhanh SMS & Tiếp tục`**), nhập số điện thoại và mã OTP 6 chữ số.
5. **EN:** Click **`Khôi phục UA gốc (Desktop)`** if still on a verification tab, then return to Antigravity / your tool and sign in again.
   **VI:** Bấm **`Khôi phục UA gốc (Desktop)`** (nếu vẫn còn ở tab xác minh) rồi quay lại Antigravity / công cụ của bạn để đăng nhập lại.

---

## Privacy & Security / Quyền riêng tư & An toàn

* **EN:** **100% open source, no obfuscation/minification.** No cookies, tokens, or personal data are sent to any third-party server — all requests communicate strictly with Google domains (`accounts.google.com`, `accounts.link.google`, `g.co`). Always download `.zip` binaries from official **Releases** and verify the **SHA-256** checksum.
* **VI:** **100% mã nguồn mở, không làm rối mã.** Không thu thập dữ liệu hay gửi cookie/token ra máy chủ bên thứ ba — mọi request chỉ giao tiếp trực tiếp với tên miền chính thức của Google (`accounts.google.com`, `accounts.link.google`, `g.co`). Chỉ tải file `.zip` từ mục **Releases** chính thức và đối chiếu mã **SHA-256**.

---

## Testing / Kiểm thử

* **Browser / Trình duyệt:** Serve the directory locally (e.g. `python -m http.server`) and open `test/test_runner.html`.
* **Node.js:** Run `node test/harness.js`.

---

## Credits & Acknowledgements / Ghi nhận đóng góp

* Original project / Dự án gốc: [havenicec/google-qr-sms-helper](https://github.com/havenicec/google-qr-sms-helper) (MIT License)
* On-demand UA spoofing & scope cleanup: `lorenzozanee` (PR #13)
* `/_/AalUplevelingUi/*` DNR rule, `ds:0` error handling, `plt`/UUID fallback & `continue` validation: [giauphan/google-qr-sms](https://github.com/giauphan/google-qr-sms)
* Multi-pattern parser, timeout & structured diagnostics: [wplleo/google-qr-sms-helper-improved](https://github.com/wplleo/google-qr-sms-helper-improved)
* SPA remount & draggable panel: [davidzhang12138/google-qr-sms-helper](https://github.com/davidzhang12138/google-qr-sms-helper)
* Multilingual Cloud Shell polling & SMS focus helper: [Dgkncn/google-qr-sms-auto-helper](https://github.com/Dgkncn/google-qr-sms-auto-helper)

---

## License

Released under the [MIT License](./LICENSE).
