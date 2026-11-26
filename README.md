# Antigravity SMS Unblocker (`antigravity-sms-unblocker`)

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-1a73e8?style=flat-square&logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Version-2.0.0-34a853?style=flat-square" alt="Version 2.0.0" />
  <img src="https://img.shields.io/badge/License-MIT-fbbc04?style=flat-square" alt="MIT License" />
  <img src="https://img.shields.io/badge/Platform-Chrome%20%7C%20Edge%20%7C%20Brave-ea4335?style=flat-square" alt="Platform" />
</p>

**Chrome / Edge / Brave Extension (Manifest V3 â€” Zero Build Step)** giÃºp chuyá»ƒn bÆ°á»›c xÃ¡c minh quÃ©t mÃ£ QR chÃ©o thiáº¿t bá»‹ báº¯t buá»™c cá»§a Google vá» láº¡i **mÃ£ OTP SMS 6 chá»¯ sá»‘**, há»— trá»£ má»Ÿ khÃ³a vÃ²ng láº·p xÃ¡c minh *"Further action is required to use Antigravity"* thÃ´ng qua cá»•ng **Google Cloud Shell (`Verify`)**.

Switch Google's mandatory cross-device QR code verification back to standard **6-digit SMS verification** via Google Cloud Shell (`Verify`), helping resolve Antigravity / Gemini CLI verification loops.

---

## Äiá»ƒm ná»•i báº­t cá»§a báº£n há»£p nháº¥t v2.0.0

Káº¿ thá»«a nguyÃªn lÃ½ cá»‘t lÃµi tá»« **[havenicec/google-qr-sms-helper](https://github.com/havenicec/google-qr-sms-helper)** (MIT License) vÃ  tá»•ng há»£p cÃ¡c báº£n vÃ¡ thá»±c táº¿ tá»« cá»™ng Ä‘á»“ng:

* **KhÃ´ng lÃ m há»ng Ä‘Äƒng nháº­p Google thÃ´ng thÆ°á»ng (`lorenzozanee` PR #13 + `giauphan`):** Giáº£ láº­p UA `iPad Mini` máº·c Ä‘á»‹nh **táº¯t**; chá»‰ báº­t táº¡m thá»i khi thá»±c hiá»‡n háº¡ cáº¥p, tá»± rollback khi cÃ³ lá»—i vÃ  cÃ³ nÃºt **KhÃ´i phá»¥c UA gá»‘c (Desktop)**.
* **Kháº¯c phá»¥c vÃ²ng láº·p khi chá»n SMS (`giauphan` PR #7):** Ãp dá»¥ng scope DNR Ä‘áº§y Ä‘á»§ trÃªn `/uplevelingstep/*`, `/_/IdvUplevelingUi/*`, **`/_/AalUplevelingUi/*`**, `/devicephoneverification/*` vÃ  `/v3/signin/challenge/iap*idv_xdevice=1*`, Ä‘á»“ng thá»i gá»¡ toÃ n bá»™ 11 header `Sec-CH-UA*`.
* **TrÃ­ch xuáº¥t tham sá»‘ bá»n vá»¯ng (`wplleo` + `giauphan` + `davidzhang12138`):** Giáº£i mÃ£ HTML/JS escape trÆ°á»›c khi phÃ¢n tÃ­ch `SNlM0e`, `Qzxixc`, `TL`, `plt`; phÃ¡t hiá»‡n sá»›m phiÃªn QR háº¿t háº¡n `ds:0 error [9]`; dá»± phÃ²ng UUID v4 khi `/consent` khÃ´ng tráº£ UUID.
* **TÆ°Æ¡ng thÃ­ch SPA & thao tÃ¡c linh hoáº¡t (`davidzhang12138` + `wplleo` + `Dgkncn`):** Tá»± gáº¯n láº¡i panel khi Google Ä‘iá»u hÆ°á»›ng SPA, kÃ©o tháº£ vÃ  thu gá»n Ä‘Æ°á»£c, há»— trá»£ dÃ¡n tay link `g.co/verify/...`, quÃ©t cáº£ `<svg>` QR, dÃ² nÃºt `Verify` Ä‘a ngÃ´n ngá»¯ vÃ  xuáº¥t log cháº©n Ä‘oÃ¡n (Ä‘Ã£ áº©n token nháº¡y cáº£m).
* **Cháº·n chuyá»ƒn hÆ°á»›ng sai luá»“ng (`giauphan` + `wplleo`):** Kiá»ƒm tra cháº·t cháº½ `continue` trá» vÃ o `/uplevelingstep` Ä‘á»ƒ trÃ¡nh rÆ¡i vÃ o vÃ²ng láº·p vÃ´ táº­n náº¿u má»Ÿ tá»« Gmail/OAuth bÃªn thá»© ba (váº«n cÃ³ nÃºt thá»­ cÆ°á»¡ng bá»©c náº¿u ngÆ°á»i dÃ¹ng chá»§ Ä‘á»™ng).

---

## CÃ i Ä‘áº·t (Installation)

### CÃ¡ch 1: Táº£i file Release `.zip` (KhuyÃªn dÃ¹ng)
1. Táº£i file `antigravity-sms-unblocker-v2.0.0.zip` táº¡i má»¥c **Releases** vÃ  giáº£i nÃ©n vÃ o má»™t thÆ° má»¥c cá»‘ Ä‘á»‹nh.
2. Má»Ÿ Chrome / Edge / Brave, vÃ o `chrome://extensions/`.
3. Báº­t **Developer mode** (Cháº¿ Ä‘á»™ dÃ nh cho nhÃ  phÃ¡t triá»ƒn) á»Ÿ gÃ³c trÃªn bÃªn pháº£i.
4. Báº¥m **Load unpacked** (Táº£i tiá»‡n Ã­ch Ä‘Ã£ giáº£i nÃ©n) vÃ  chá»n thÆ° má»¥c vá»«a giáº£i nÃ©n.

### CÃ¡ch 2: Clone mÃ£ nguá»“n
```bash
git clone https://github.com/ultimate168/antigravity-sms-unblocker.git
```
Sau Ä‘Ã³ má»Ÿ `chrome://extensions/` â†’ báº­t **Developer mode** â†’ **Load unpacked** trá» vÃ o thÆ° má»¥c `antigravity-sms-unblocker`.

---

## HÆ°á»›ng dáº«n sá»­ dá»¥ng (Usage)

> **Pháº¡m vi hoáº¡t Ä‘á»™ng:** Tiá»‡n Ã­ch Ã¡p dá»¥ng cho tÃ i khoáº£n Google **Ä‘Ã£ Ä‘Äƒng nháº­p Ä‘Æ°á»£c trÃªn trÃ¬nh duyá»‡t** nhÆ°ng bá»‹ káº¹t vÃ²ng láº·p QR khi xÃ¡c thá»±c Antigravity / Gemini CLI / Cloud Shell. Tiá»‡n Ã­ch **khÃ´ng** dÃ¹ng Ä‘á»ƒ Ä‘Äƒng kÃ½ Gmail má»›i hoáº·c má»Ÿ khÃ³a tÃ i khoáº£n Ä‘Ã£ bá»‹ cháº·n ngay á»Ÿ bÆ°á»›c Ä‘Äƒng nháº­p chÃ­nh; kháº£ nÄƒng gá»­i Ä‘Æ°á»£c tin nháº¯n OTP váº«n phá»¥ thuá»™c vÃ o IP vÃ  Ä‘á»™ tin cáº­y sá»‘ Ä‘iá»‡n thoáº¡i Ä‘á»‘i vá»›i há»‡ thá»‘ng chá»‘ng gian láº­n cá»§a Google.

1. ÄÄƒng nháº­p tÃ i khoáº£n Google trÃªn trÃ¬nh duyá»‡t, má»Ÿ **[https://console.cloud.google.com/](https://console.cloud.google.com/)**.
2. Báº¥m nÃºt **`1. Má»Ÿ Cloud Shell & Verify`** trÃªn báº£ng ná»•i á»Ÿ gÃ³c dÆ°á»›i pháº£i (hoáº·c tá»± báº¥m biá»ƒu tÆ°á»£ng **`[>_]`** trÃªn thanh trÃªn cÃ¹ng rá»“i báº¥m **`Verify`**):

![Cloud Shell Verify](./assets/cloud-shell-verify.png)

3. Khi chuyá»ƒn sang trang mÃ£ QR (`/v3/signin/challenge/iap/qrcode`), Ä‘á»£i mÃ£ QR hiá»‡n rÃµ rá»“i báº¥m **`âš¡ Háº¡ cáº¥p sang SMS 6 sá»‘`** (náº¿u khÃ´ng tá»± quÃ©t Ä‘Æ°á»£c, má»Ÿ má»¥c **`Nháº­p link QR thá»§ cÃ´ng / NÃ¢ng cao`** Ä‘á»ƒ dÃ¡n link `g.co/verify/...`).
   *(LÆ°u Ã½: Náº¿u Google Ä‘Ã£ hiá»ƒn thá»‹ sáºµn tÃ¹y chá»n **Verify your phone number** bÃªn dÆ°á»›i **Scan QR code**, báº¡n cÃ³ thá»ƒ chá»n trá»±c tiáº¿p dÃ²ng Ä‘Ã³).*
4. Táº¡i trang chá»n phÆ°Æ¡ng thá»©c, chá»n **Text message (SMS)** (hoáº·c báº¥m **`âš¡ Chá»n nhanh SMS & Tiáº¿p tá»¥c`** trÃªn báº£ng ná»•i), nháº­p sá»‘ Ä‘iá»‡n thoáº¡i vÃ  mÃ£ OTP 6 chá»¯ sá»‘.
5. Sau khi hoÃ n táº¥t, báº¥m **`KhÃ´i phá»¥c UA gá»‘c (Desktop)`** trÃªn báº£ng ná»•i (náº¿u váº«n cÃ²n á»Ÿ tab xÃ¡c minh) rá»“i quay láº¡i Antigravity / cÃ´ng cá»¥ cá»§a báº¡n Ä‘á»ƒ Ä‘Äƒng nháº­p láº¡i.

---

## Quyá»n riÃªng tÆ° & An toÃ n mÃ£ nguá»“n (Privacy & Security)

* **100% mÃ£ nguá»“n má»Ÿ, khÃ´ng lÃ m rá»‘i mÃ£ (no obfuscation/minification):** Báº¡n cÃ³ thá»ƒ Ä‘á»c trá»±c tiáº¿p toÃ n bá»™ mÃ£ nguá»“n trong `background.js`, `content.js`, `parser.js`, `url_helper.js`, `ua_spoof.js`.
* **KhÃ´ng thu tháº­p dá»¯ liá»‡u & KhÃ´ng cÃ³ mÃ¡y chá»§ trung gian:** Tiá»‡n Ã­ch **khÃ´ng** gá»­i cookie, token hay thÃ´ng tin cÃ¡ nhÃ¢n ra báº¥t ká»³ mÃ¡y chá»§ bÃªn thá»© ba nÃ o; toÃ n bá»™ request chá»‰ giao tiáº¿p trá»±c tiáº¿p vá»›i cÃ¡c tÃªn miá»n chÃ­nh thá»©c cá»§a Google (`accounts.google.com`, `accounts.link.google`, `g.co`).
* **KhuyÃªn dÃ¹ng:** Chá»‰ táº£i file `.zip` tá»« má»¥c **Releases** chÃ­nh thá»©c cá»§a repository vÃ  Ä‘á»‘i chiáº¿u mÃ£ **SHA-256** Ä‘Ã­nh kÃ¨m trong ghi chÃº phÃ¡t hÃ nh.

---

## Kiá»ƒm thá»­ (Testing)

* **Vá»›i trÃ¬nh duyá»‡t:** Phá»¥c vá»¥ thÆ° má»¥c qua HTTP cá»¥c bá»™ (vÃ­ dá»¥ `python -m http.server`) vÃ  má»Ÿ `test/test_runner.html`.
* **Vá»›i Node.js:** Cháº¡y `node test/harness.js`.

---

## Ghi nháº­n Ä‘Ã³ng gÃ³p (Credits & Acknowledgements)

* Dá»± Ã¡n gá»‘c: [havenicec/google-qr-sms-helper](https://github.com/havenicec/google-qr-sms-helper) (MIT License)
* On-demand UA spoofing & scope cleanup: `lorenzozanee` (PR #13)
* Rule `/_/AalUplevelingUi/*`, lá»—i `ds:0`, `plt`/UUID fallback & kiá»ƒm tra `continue`: [giauphan/google-qr-sms](https://github.com/giauphan/google-qr-sms)
* Multi-pattern parser, timeout & structured diagnostics: [wplleo/google-qr-sms-helper-improved](https://github.com/wplleo/google-qr-sms-helper-improved)
* SPA remount & draggable panel: [davidzhang12138/google-qr-sms-helper](https://github.com/davidzhang12138/google-qr-sms-helper)
* Multilingual Cloud Shell polling & SMS focus helper: [Dgkncn/google-qr-sms-auto-helper](https://github.com/Dgkncn/google-qr-sms-auto-helper)

---

## License

Released under the [MIT License](./LICENSE).

