<div align="center">

<img src="src/icons/icon128.png" width="96" alt="">

# WhatsApp Media Downloader (Lite)

Download the media of a WhatsApp Web chat as an organised ZIP file.

[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install-4285F4?logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/ikbcmjgjadgjbegnkhjmfjhnbioolkik)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Support-FFDD00?logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/ksa402)

</div>

> **بالعربية:** تنزيل وسائط محادثات واتساب ويب في ملف مضغوط مرتب.

![Screenshot](store/store_screenshot_1_1280x800.png)

## Features

- Photos, documents, videos, audio, voice notes and stickers
- Date presets and a custom date range
- Download button inside the chat header
- Multilingual interface

## Install

Get it from the [Chrome Web Store](https://chromewebstore.google.com/detail/ikbcmjgjadgjbegnkhjmfjhnbioolkik).

### About the source code

This repository does **not** include `src/engine/wa-core.js`, a third-party file that is not mine to redistribute. The extension does not work when loaded from a clone of this repository; use the store version.

## Usage

1. Open a chat on [WhatsApp Web](https://web.whatsapp.com).
2. Choose the media types and dates, then download.

## Permissions and privacy

| Access | Why |
| --- | --- |
| `activeTab` | Talks to the current tab from the popup |
| `web.whatsapp.com` | Runs only on WhatsApp Web |

Files are collected and zipped in your browser.

## Project structure

```text
src/                 # the extension itself
├── manifest.json
├── _locales/        # store name and message translations
├── background/      # background service worker
├── content/         # scripts and styles that run on the page
├── engine/          # bundled libraries
├── icons/           # extension icons
├── popup/           # toolbar popup
├── shared/          # translations used by several parts
store/               # Chrome Web Store images
tools/package.py     # builds the store upload
```

## Development

```sh
npm install
npm run lint
npm run format
npm run package    # creates dist/<name>-<version>.zip
```

## Support

If this saves you time, you can [buy me a coffee](https://buymeacoffee.com/ksa402).

This is an independent project, not affiliated with or endorsed by WhatsApp or Meta.
