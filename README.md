<div align="center">

<img src="src/icons/icon128.png" width="96" alt="">

# WhatsApp Media Downloader (Lite)

Download the media of a WhatsApp Web chat as an organised ZIP file.

<a href="https://chromewebstore.google.com/detail/ikbcmjgjadgjbegnkhjmfjhnbioolkik">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="store/chrome-web-store-dark.png">
    <img src="store/chrome-web-store-light.png" width="280" alt="Available in the Chrome Web Store">
  </picture>
</a>

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Support-FFDD00?logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/ksa402)

</div>

> **بالعربية:** تنزيل وسائط محادثات واتساب ويب في ملف مضغوط مرتب.

![Screenshot](store/screenshot1_1280x800.png)

## Features

- 18 languages: Arabic, English, Spanish, Portuguese, French, German, Italian, Turkish, Indonesian, Filipino, Russian, Chinese, Japanese, Korean, Hindi, Bengali, Urdu and Persian; light or dark with your system
- Photos, documents, videos, audio, voice notes and stickers
- Date presets, and a calendar with numbered months for any other range
- Download button inside the chat header
- Optional: Word and PowerPoint files arrive in the zip as PDF ([how](#pdf-conversion))
- Multilingual interface

![Screenshot](store/screenshot2_1280x800.png)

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

## PDF conversion

When the option is on, every Word or PowerPoint file in a download is turned into PDF before it goes into the zip, by the **Microsoft Office installed on your computer** — the same result as *Save as PDF*, so layout, fonts, Arabic text and slide designs stay as they are. Files are never uploaded anywhere.

You need Windows and Microsoft Office (Word and PowerPoint, 2013 or newer).

1. Download [whatsapp-pdf-converter.zip](https://github.com/ksa402/whatsapp-media-downloader/releases/latest/download/whatsapp-pdf-converter.zip), extract it and double-click `install.bat` (once, no administrator rights).
2. If you loaded the extension yourself (**Load unpacked**), paste the ID shown under the option when the installer asks. With the store version just press Enter.
3. Open the extension from the browser toolbar and turn on **Word and PowerPoint to PDF**. The browser asks once to let the extension talk to the converter.

Files: `.doc` `.docx` `.docm` `.rtf` `.ppt` `.pptx` `.pptm` `.pps` `.ppsx`. A file that cannot be converted (for example one with a password, or one that takes more than five minutes) goes into the zip as it was, and the extension tells you how many. Macros never run. `uninstall.bat` removes the converter.

### تحويل Word وPowerPoint إلى PDF

عند تشغيل الخيار، ينزل كل ملف Word أو PowerPoint داخل الملف المضغوط بصيغة PDF. التحويل يتم ببرامج **Microsoft Office المثبتة على جهازك** (مثل «حفظ كـ PDF»)، فيبقى التنسيق والتصميم والخط العربي كما هو، ولا يُرفع أي ملف لأي موقع.

المتطلبات: ويندوز وMicrosoft Office (وورد وباوربوينت 2013 أو أحدث).

1. نزّل [whatsapp-pdf-converter.zip](https://github.com/ksa402/whatsapp-media-downloader/releases/latest/download/whatsapp-pdf-converter.zip) وفك الضغط ثم شغّل `install.bat` (مرة واحدة، بدون صلاحيات المدير).
2. إذا حمّلت الإضافة يدوياً (**Load unpacked**) الصق المعرّف الظاهر تحت الخيار عندما يطلبه المثبّت، ومع نسخة المتجر اضغط Enter فقط.
3. افتح الإضافة من أيقونتها أعلى المتصفح وشغّل **تحويل Word وPowerPoint إلى PDF**، ووافق على طلب المتصفح مرة واحدة.

الملف الذي يتعذر تحويله (محمي بكلمة مرور مثلاً) ينزل بصيغته الأصلية مع تنبيه بعدد هذه الملفات. وحدات الماكرو لا تعمل أبداً.

![Screenshot](store/screenshot3_1280x800.png)

## Permissions and privacy

| Access | Why |
| --- | --- |
| `activeTab` | Talks to the current tab from the popup |
| `storage` | Saves the language and the quick button's range |
| `web.whatsapp.com` | Runs only on WhatsApp Web |
| `nativeMessaging` (optional) | Asked for only if you turn PDF conversion on: talks to the converter on your computer |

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
converter/           # the optional PDF converter (Windows + Office)
store/               # Chrome Web Store images
tools/package.py     # builds the store upload and the converter download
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
