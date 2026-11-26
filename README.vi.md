<div align="center">

# Antigravity SMS Unblocker

**Tiện ích trình duyệt giúp chuyển xác minh mã QR bắt buộc của Google về lại mã OTP SMS 6 chữ số thông qua Google Cloud Shell — gỡ kẹt vòng lặp xác minh Antigravity & Gemini CLI.**

<p>
  <img src="https://img.shields.io/badge/Manifest-V3-1a73e8?style=flat-square&logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Version-2.0.1-34a853?style=flat-square" alt="Version 2.0.1" />
  <img src="https://img.shields.io/badge/License-MIT-fbbc04?style=flat-square" alt="MIT License" />
  <img src="https://img.shields.io/badge/Platform-Chrome%20%7C%20Edge%20%7C%20Brave-ea4335?style=flat-square" alt="Platform" />
</p>

<p>
  <a href="./README.md">English</a> &nbsp;|&nbsp; <strong>🌐 Tiếng Việt</strong>
</p>

</div>

---

## Tổng quan

Khi đăng nhập một số công cụ lập trình của Google (như **Antigravity** hoặc **Gemini CLI**), người dùng thường gặp thông báo *"Further action is required to use Antigravity"* và bị kẹt trong vòng lặp xác minh mã QR chéo thiết bị (`/v3/signin/challenge/iap/qrcode`).

**Antigravity SMS Unblocker** là tiện ích Manifest V3 (không cần bước build) kế thừa cơ chế cốt lõi từ [`havenicec/google-qr-sms-helper`](https://github.com/havenicec/google-qr-sms-helper), đồng thời tổng hợp toàn bộ các bản vá quan trọng từ cộng đồng vào một phiên bản ổn định.

### Các cải tiến chính trên bản v2.0.1

| Hạng mục cải tiến | Nguồn tiếp thu | Vấn đề được xử lý |
| --- | --- | --- |
| **Giả lập UA theo nhu cầu & tự dọn sạch** | `lorenzozanee` (PR #13), `giauphan` | Tắt giả lập mặc định để không làm lỗi đăng nhập Google thường (*"This browser or app may not be secure"*), tự rollback khi lỗi, tự tắt khi sang `myaccount.google.com` hoặc quá 15 phút, và có nút **Khôi phục UA gốc (Desktop)**. |
| **Bổ sung đầy đủ rule DNR** | `giauphan` (PR #7) | Bao phủ `/uplevelingstep/*`, `/_/IdvUplevelingUi/*`, **`/_/AalUplevelingUi/*`** (sửa lỗi vòng lặp khi chọn SMS), `/devicephoneverification/*` và `/v3/signin/challenge/iap*idv_xdevice=1*`, gỡ toàn bộ 11 header `Sec-CH-UA*`. |
| **Trích xuất tham số & UUID bền vững** | `wplleo`, `giauphan`, `davidzhang12138` | Giải mã HTML/JS escape trước khi match `SNlM0e`, `Qzxixc`, `TL`, `plt`; nhận diện lỗi hết hạn `ds:0 error [9]`; tạo UUID v4 dự phòng nếu `/consent` không trả UUID. |
| **Tương thích SPA & giao diện linh hoạt** | `davidzhang12138`, `wplleo`, `Dgkncn` | Tự gắn lại panel khi Google chuyển trang không reload, kéo thả & thu gọn được, quét cả `<svg>` QR, hỗ trợ dán tay `g.co/verify/...`, dò nút `Verify` đa ngôn ngữ và xuất log chẩn đoán (đã ẩn token nhạy cảm). |
| **Chặn chuyển hướng sai luồng** | `giauphan`, `wplleo` | Kiểm tra `continue` có trỏ vào `/uplevelingstep` hay không trước khi chuyển hướng (tránh vòng lặp từ Gmail/OAuth bên thứ ba; vẫn có nút thử cưỡng bức nếu người dùng chủ động). |

---

## Cài đặt

### Cách 1: Tải file Release `.zip` (Khuyên dùng)
1. Tải `antigravity-sms-unblocker-v2.0.1.zip` tại mục **[Releases](https://github.com/ultimate168/antigravity-sms-unblocker/releases)** và giải nén vào một thư mục cố định.
2. Mở `chrome://extensions/` trên Chrome, Edge hoặc Brave.
3. Bật **Developer mode** (Chế độ dành cho nhà phát triển) ở góc trên bên phải.
4. Bấm **Load unpacked** (Tải tiện ích đã giải nén) và chọn thư mục vừa giải nén.

### Cách 2: Clone mã nguồn
```bash
git clone https://github.com/ultimate168/antigravity-sms-unblocker.git
```
Sau đó mở `chrome://extensions/` → bật **Developer mode** → bấm **Load unpacked** trỏ vào thư mục vừa clone.

---

## Hướng dẫn sử dụng

> [!IMPORTANT]
> **Phạm vi hoạt động:** Tiện ích áp dụng cho tài khoản Google **đã đăng nhập được trên trình duyệt** nhưng bị kẹt vòng lặp QR khi xác thực Antigravity / Gemini CLI / Cloud Shell. Tiện ích **không** dùng để đăng ký Gmail mới hoặc mở khóa tài khoản bị chặn ngay từ bước đăng nhập chính; khả năng gửi được tin nhắn OTP vẫn phụ thuộc vào IP và độ tin cậy số điện thoại với Google.

1. Đăng nhập tài khoản Google trên trình duyệt, truy cập **[https://console.cloud.google.com/](https://console.cloud.google.com/)**.
2. Bấm nút **`1. Mở Cloud Shell & Verify`** trên bảng nổi ở góc dưới phải (hoặc tự bấm biểu tượng **`[>_]`** ở góc trên phải rồi bấm **`Verify`**):

   ![Cloud Shell Verify](./assets/cloud-shell-verify.png)

   ![Bảng nổi Google QR SMS Helper v2.0 trên Cloud Shell](./assets/demo.png)

3. Khi chuyển sang trang mã QR (`/v3/signin/challenge/iap/qrcode`), đợi mã QR hiện rõ rồi bấm **`⚡ Hạ cấp sang SMS 6 số`** (nếu không tự quét được, mở **`Nhập link QR thủ công / Nâng cao`** để dán link `g.co/verify/...`).
4. Chọn **Text message (SMS)** (hoặc bấm **`⚡ Chọn nhanh SMS & Tiếp tục`** trên bảng nổi), nhập số điện thoại và mã OTP 6 chữ số.
5. Bấm **`Khôi phục UA gốc (Desktop)`** (nếu vẫn còn ở tab xác minh), rồi quay lại Antigravity / công cụ của bạn để đăng nhập lại.

> [!TIP]
> Nếu Google đã hiển thị sẵn tùy chọn **Verify your phone number** ngay bên dưới **Scan QR code**, bạn có thể chọn trực tiếp dòng đó mà không cần bấm hạ cấp.

![Tùy chọn Verify your phone number trên Google](./assets/demo-2.png)

---

## Quyền riêng tư & An toàn mã nguồn

* **100% mã nguồn mở, không làm rối mã:** Toàn bộ mã nguồn trong `background.js`, `content.js`, `parser.js`, `url_helper.js`, `ua_spoof.js` đều đọc kiểm chứng trực tiếp được.
* **Không thu thập dữ liệu & Không qua máy chủ trung gian:** Không gửi cookie, token hay thông tin cá nhân ra bên ngoài — mọi request chỉ giao tiếp trực tiếp với các tên miền chính thức của Google (`accounts.google.com`, `accounts.link.google`, `g.co`).
* **Kiểm tra tính toàn vẹn:** Chỉ tải bản đóng gói tại mục **[Releases](https://github.com/ultimate168/antigravity-sms-unblocker/releases)** chính thức và đối chiếu mã **SHA-256** đính kèm.

---

## Kiểm thử

* **Trên trình duyệt:** Phục vụ thư mục qua HTTP cục bộ (ví dụ `python -m http.server`) và mở `test/test_runner.html`.
* **Với Node.js:** Chạy `node test/harness.js`.

---

## Ghi nhận đóng góp

* Dự án gốc: [`havenicec/google-qr-sms-helper`](https://github.com/havenicec/google-qr-sms-helper) (MIT License)
* Giả lập UA theo nhu cầu & thu hẹp phạm vi: `lorenzozanee` (PR #13)
* Rule `/_/AalUplevelingUi/*`, xử lý lỗi `ds:0`, dự phòng `plt`/UUID & kiểm tra `continue`: [`giauphan/google-qr-sms`](https://github.com/giauphan/google-qr-sms)
* Parser đa mẫu, timeout & chẩn đoán có cấu trúc: [`wplleo/google-qr-sms-helper-improved`](https://github.com/wplleo/google-qr-sms-helper-improved)
* Hỗ trợ SPA remount & bảng nổi kéo thả: [`davidzhang12138/google-qr-sms-helper`](https://github.com/davidzhang12138/google-qr-sms-helper)
* Dò Cloud Shell đa ngôn ngữ & hỗ trợ focus ô SĐT: [`Dgkncn/google-qr-sms-auto-helper`](https://github.com/Dgkncn/google-qr-sms-auto-helper)

---

## Giấy phép

Phát hành theo giấy phép [MIT License](./LICENSE).
