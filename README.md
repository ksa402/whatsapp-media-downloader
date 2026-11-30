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

- One shared design in Arabic and English, light or dark with your system
- Photos, documents, videos, audio, voice notes and stickers
- Date presets and a custom date range
- Download button inside the chat header
- Multilingual interface

## Install

Get it from the [Chrome Web Store](https://chromewebstore.google.com/detail/ikbcmjgjadgjbegnkhjmfjhnbioolkik).

Or download the zip from the [latest release](https://github.com/ksa402/whatsapp-media-downloader/releases/latest), extract it, and add the folder with **Load unpacked** in `chrome://extensions` (Developer mode).

To run it from source:

1. Clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select the `src` folder.

> The code here may be newer than the version in the store.

## Usage

1. Open a chat on [WhatsApp Web](https://web.whatsapp.com).
2. Choose the media types and dates, then download.

## Permissions and privacy

| Access | Why |
| --- | --- |
| `activeTab` | Talks to the current tab from the popup |
| `storage` | Saves the language and the quick button's range |
| `web.whatsapp.com` | Runs only on WhatsApp Web |

Files are collected and zipped in your browser. The usage statistics built into WA-JS are switched off.

## Project structure

```text
src/                 # the extension itself
├── manifest.json
├── _locales/        # store name and description translations
├── background/      # background service worker
├── content/         # scripts and styles that run on the page
├── engine/          # bundled libraries
├── icons/           # extension icons
├── popup/           # toolbar popup
└── shared/          # the design and code every popup shares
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

## Third-party libraries

| Library | Used for | Licence |
| --- | --- | --- |
| [WA-JS](https://github.com/wppconnect-team/wa-js) 4.8.5, WPPConnect Team | reading chats and downloading media | [Apache-2.0](src/engine/LICENSE-wa-js.txt) |
| [JSZip](https://github.com/Stuk/jszip) | building the ZIP file | MIT or GPLv3 |

## Support

If this saves you time, you can [buy me a coffee](https://buymeacoffee.com/ksa402).

This is an independent project, not affiliated with or endorsed by WhatsApp or Meta.
