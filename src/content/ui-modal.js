/**
 * WhatsApp Media Downloader (Lite): the download panel as a dialog inside WhatsApp.
 */

(function (global) {
  'use strict';

  let backdrop = null;
  let panel = null;
  let isOpen = false;
  let language = null; // picked by the user; otherwise the browser's language

  // the dialog frame only; everything inside it is styled by the shared stylesheet
  const FRAME = `
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 999999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(10, 12, 18, 0.6);
    }
    .backdrop[hidden] { display: none; }
    .panel {
      max-height: 100%;
      overflow-y: auto;
      border-radius: 12px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
      text-align: start;
    }`;

  chrome.storage?.local.get('uiLang', (stored) => (language = stored.uiLang || null));
  chrome.storage?.onChanged.addListener((changes) => {
    if (!changes.uiLang) return;
    language = changes.uiLang.newValue;
    if (panel) global.UI.use(language);
  });

  async function send(action, data = {}) {
    await global.WPP_SEND(action, data); // content.js loads the engine first if it has to
    return true;
  }

  function build() {
    const host = document.createElement('div');
    host.id = 'wppSettingsModalHost';
    host.dataset.product = 'whatsapp';
    const shadow = host.attachShadow({ mode: 'open' });

    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = chrome.runtime.getURL('shared/ui.css');
    const frame = document.createElement('style');
    frame.textContent = FRAME;

    backdrop = document.createElement('div');
    backdrop.className = 'backdrop';
    backdrop.hidden = true;
    const root = document.createElement('div');
    root.className = 'panel';
    backdrop.append(root);
    shadow.append(sheet, frame, backdrop);
    document.body.append(host);

    panel = global.WPP_PANEL.mount({
      root,
      icon: chrome.runtime.getURL('icons/icon128.png'),
      closable: true,
      send,
    });
    const words = Object.fromEntries(
      Object.entries(global.WPP_I18N).map(([code, entry]) => [code, { ...entry, title: entry.appName }]),
    );
    global.UI.start(words, panel.render, language || global.WPP_DETECT_LANG(), {
      root: shadow,
      host: root,
      saved: {
        get: () => language,
        set: (code) => chrome.storage?.local.set({ uiLang: code }),
      },
    });

    shadow.querySelector('[data-el="close"]').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    // keys typed in the dialog must not reach WhatsApp's own shortcuts
    root.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') e.stopPropagation();
    });
  }

  function open() {
    if (!backdrop) build();
    isOpen = true;
    backdrop.hidden = false;
    panel.open();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    backdrop.hidden = true;
    panel.close();
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  global.WPP_MODAL = {
    open,
    close,
    toggle: () => (isOpen ? close() : open()),
    isOpen: () => isOpen,
    handlePageEvent: (action, data) => panel?.handle(action, data),
  };
})(window);
