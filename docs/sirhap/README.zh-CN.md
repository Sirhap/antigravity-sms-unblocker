# Antigravity SMS Unblocker · 简体中文对照

按上游 [英文 README](https://github.com/ultimate168/antigravity-sms-unblocker/blob/5cf995bf43e0614a6ab2bf78049d8213feb06f3e/README.md) 的 **v2.0.1** 内容整理。各节并排提供英文和简体中文。Fork 的中文安装包内置简体中文界面，使用步骤同时列出上游越南语按钮，方便对照。另可查看[上游越南语 README](https://github.com/ultimate168/antigravity-sms-unblocker/blob/5cf995bf43e0614a6ab2bf78049d8213feb06f3e/README.vi.md)。

Based on the upstream English README for **v2.0.1**. The tables pair English with Simplified Chinese and show the original Vietnamese labels alongside the Chinese ones where relevant. The fork provides a release ZIP with a Simplified Chinese interface.

## 项目简介 / Overview

| English | 简体中文 |
| --- | --- |
| When signing into Antigravity or Gemini CLI, you may see “Further action is required to use Antigravity” and get stuck at Google's cross-device QR verification. This browser extension uses Google Cloud Shell to switch the verification method to a six-digit SMS code. | 登录 Antigravity 或 Gemini CLI 时，页面可能提示“使用 Antigravity 还需执行其他操作”，并反复进入 Google 的跨设备二维码验证。这个浏览器扩展通过 Google Cloud Shell 将验证方式切换为六位短信验证码。 |
| The extension uses Manifest V3, requires no build step, and incorporates community fixes to the original [Google QR SMS Helper](https://github.com/havenicec/google-qr-sms-helper). | 扩展采用 Manifest V3，无需构建，基于原始 [Google QR SMS Helper](https://github.com/havenicec/google-qr-sms-helper) 整合了多项社区修复。 |

## v2.0.1 更新 / What's new in v2.0.1

| English | 简体中文 |
| --- | --- |
| The user-agent override is applied on demand and scoped to verification. It is cleared on errors, on reaching the Google Account page, or after 15 minutes. The panel also has a manual restore button. | 浏览器标识（User-Agent，简称 UA）仅在需要时为验证流程调整。发生错误、进入 Google 账号页面或满 15 分钟时会恢复，面板也提供手动恢复按钮。 |
| Expanded Declarative Net Request (DNR) rules cover more verification endpoints and remove client-hint headers from matching requests. | 扩展了声明式网络请求（DNR）规则，覆盖更多验证端点，并从匹配的请求中移除客户端提示请求头。 |
| The parser handles escaped content, detects expired QR sessions, and can generate a fallback UUID when the response omits it. | 解析器可处理转义内容、识别已过期的二维码会话，并在响应缺少 UUID 时生成备用值。 |
| The floating panel follows single-page navigation, can be moved or collapsed, and supports QR scanning, manual link entry, multilingual verification detection, and redacted diagnostic exports. | 悬浮面板会随单页应用的路由切换重新显示，可拖动或折叠，并支持扫描二维码、手动输入链接、多语言验证状态检测和导出脱敏诊断信息。 |
| Redirect checks help prevent loops when coming from Gmail or OAuth pages. | 重定向前会检查目标地址，以减少从 Gmail 或 OAuth 页面发起时出现的跳转循环。 |

## 安装 / Installation

| English | 简体中文 |
| --- | --- |
| **Release ZIP.** Download the Simplified Chinese ZIP from [the fork’s Releases](https://github.com/Sirhap/antigravity-sms-unblocker/releases/latest) and extract it to a folder you can keep. | **发行版 ZIP。** 从 [Fork 的 Releases](https://github.com/Sirhap/antigravity-sms-unblocker/releases/latest) 下载简体中文安装包，并解压到一个长期保留的目录。 |
| **Git clone.** Clone the fork and build the Chinese UI into a new output directory with the commands below. | **克隆构建。** 用下方命令克隆此 Fork，再构建到一个新的目录。 |
| In Chrome, Edge, or Brave, open the extensions page, enable **Developer mode**, then choose **Load unpacked** and select the directory containing `manifest.json`. | 在 Chrome、Edge 或 Brave 中打开扩展管理页，开启**开发者模式**，点击**加载已解压的扩展程序**，选择包含 `manifest.json` 的目录。 |

```bash
git clone https://github.com/Sirhap/antigravity-sms-unblocker.git
cd antigravity-sms-unblocker
node tools/sirhap/build-zh-cn.mjs ./dist-zh-CN
```

Chrome · `chrome://extensions/`　 Edge · `edge://extensions/`　 Brave · `brave://extensions/`

## 使用 / Usage

> This flow is intended for Google accounts that can already sign in through a browser and then get stuck at QR verification. It still requires Google's phone verification. SMS delivery depends on Google's assessment of the IP address and phone number.
>
> 适用范围是已经能在浏览器登录 Google、之后卡在二维码验证的账号。流程仍需完成 Google 的手机验证。短信能否送达取决于 Google 对 IP 地址和手机号的判断。

| English | 简体中文 |
| --- | --- |
| 1. Sign in to your Google account and open [Google Cloud Console](https://console.cloud.google.com/). | 1. 在浏览器登录 Google 账号并打开 [Google Cloud Console](https://console.cloud.google.com/)。 |
| 2. Select **`1. Mở Cloud Shell & Verify`** on the floating panel, or open Cloud Shell with **`[>_]`** at the top right and choose **Verify**. | 2. 点击悬浮面板上的 **1. 打开 Cloud Shell 并验证**（上游：`1. Mở Cloud Shell & Verify`），也可点击右上角的 **`[>_]`** 打开 Cloud Shell，再点击 **Verify**（验证）。 |
| 3. Wait for the QR code and select **`⚡ Hạ cấp sang SMS 6 số`**. If automatic scanning fails, paste the `g.co/verify/...` link into the manual input field. | 3. 等待二维码出现，点击 **⚡ 切换到六位短信验证码**（上游：`⚡ Hạ cấp sang SMS 6 số`）。自动扫描失败时，可将 `g.co/verify/...` 链接粘贴到手动输入框。 |
| 4. Select **Text message (SMS)** or use **`⚡ Chọn nhanh SMS & Tiếp tục`** on the panel. Enter your phone number and submit the six-digit code Google sends. | 4. 选择 **Text message (SMS)**（短信），也可点击 **⚡ 选择短信并继续**（上游：`⚡ Chọn nhanh SMS & Tiếp tục`）。输入手机号，再提交 Google 发来的六位验证码。 |
| 5. If the verification tab is still open, select **`Khôi phục UA gốc (Desktop)`**, then return to Antigravity or the original tool to sign in again. | 5. 如果验证页仍然开着，点击 **恢复原始浏览器标识**（上游：`Khôi phục UA gốc (Desktop)`），再回到 Antigravity 或原先使用的工具重新登录。 |

如果 Google 已在 **Scan QR code**（扫描二维码）下方显示 **Verify your phone number**（验证你的手机号），可以直接选它。 / If Google already offers **Verify your phone number** below **Scan QR code**, you can select it directly.

[Cloud Shell 验证 / Cloud Shell verification](../../assets/cloud-shell-verify.png) · [悬浮面板 / Floating panel](../../assets/demo.png) · [验证方式 / Verification options](../../assets/demo-2.png)

## 隐私与安全 / Privacy and security

| English | 简体中文 |
| --- | --- |
| According to upstream, the extension is open source, uses readable JavaScript, and sends requests only to official Google domains, without telemetry or third-party servers. | 上游文档说明，扩展开源，使用可读的 JavaScript，网络请求只发往 Google 官方域名，没有遥测或第三方服务器。 |
| Download the Chinese ZIP and its SHA-256 checksum from [the fork’s Releases](https://github.com/Sirhap/antigravity-sms-unblocker/releases/latest) and verify the download. | 从 [Fork 的 Releases](https://github.com/Sirhap/antigravity-sms-unblocker/releases/latest) 下载中文 ZIP 和 SHA-256 校验文件，并核对下载内容。 |

## 测试 / Testing

| English | 简体中文 |
| --- | --- |
| **Browser.** Start a local HTTP server from the repository root with `python3 -m http.server`, then open `http://localhost:8000/test/test_runner.html`. | **浏览器。** 在仓库根目录运行 `python3 -m http.server`，再打开 `http://localhost:8000/test/test_runner.html`。 |
| **Node.js.** Run `node test/harness.js` from the repository root. | **Node.js。** 在仓库根目录运行 `node test/harness.js`。 |

## 致谢与许可证 / Credits and license

原始项目为 [havenicec/google-qr-sms-helper](https://github.com/havenicec/google-qr-sms-helper)。贡献者和各项修复的出处见[上游致谢](https://github.com/ultimate168/antigravity-sms-unblocker/blob/5cf995bf43e0614a6ab2bf78049d8213feb06f3e/README.md#credits--acknowledgements)。项目按 [MIT 许可证](../../LICENSE)发布。

The original project is [havenicec/google-qr-sms-helper](https://github.com/havenicec/google-qr-sms-helper). See the [upstream acknowledgements](https://github.com/ultimate168/antigravity-sms-unblocker/blob/5cf995bf43e0614a6ab2bf78049d8213feb06f3e/README.md#credits--acknowledgements) for contributors and individual fixes. Released under the [MIT License](../../LICENSE).

Copyright (c) 2026 Haven (@havenicec).
