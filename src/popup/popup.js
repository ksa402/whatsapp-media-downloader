/**
 * WhatsApp Media Downloader (Lite): toolbar popup. The panel itself is shared with the in-page dialog.
 */

document.addEventListener('DOMContentLoaded', () => {
  const words = Object.fromEntries(
    Object.entries(WPP_I18N).map(([code, entry]) => [code, { ...entry, title: entry.appName }]),
  );

  let frontTab = null; // the WhatsApp tab this popup is looking at

  /** Hand a request to the content script of the WhatsApp tab in front. */
  async function send(action, data = {}) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url?.startsWith('https://web.whatsapp.com/')) return false;
    frontTab = tab.id;
    const reply = await chrome.tabs
      .sendMessage(tab.id, { source: 'WPP_POPUP', action, data })
      .catch(() => null);
    return Boolean(reply);
  }

  const panel = WPP_PANEL.mount({
    root: document.getElementById('app'),
    icon: '../icons/icon128.png',
    send,
    askPermission: () => chrome.permissions.request({ permissions: ['nativeMessaging'] }),
  });

  chrome.runtime.onMessage.addListener((message, sender) => {
    // another WhatsApp tab or window may be reporting too
    if (message?.source === 'WPP_PAGE_EVENT' && sender.tab?.id === frontTab) {
      panel.handle(message.action, message.data);
    }
  });

  // The language lives in extension storage, which the popup, the dialog and the button all read.
  // It is missing until the browser reloads an updated extension; the popup must still appear then.
  function start(stored = {}) {
    // earlier versions kept the choice in the popup's own storage
    let language = stored.uiLang || localStorage.getItem('ui_lang') || localStorage.getItem('wpp_lite_lang');
    const save = (code) => {
      language = code;
      chrome.storage?.local.set({ uiLang: code });
    };
    UI.start(words, panel.render, language || window.WPP_DETECT_LANG(), {
      root: document,
      host: document.documentElement,
      saved: { get: () => language, set: save },
    });
    chrome.storage?.onChanged.addListener((changes) => {
      if (!changes.uiLang) return;
      language = changes.uiLang.newValue; // chosen in the dialog while this popup is open
      UI.use(language);
    });
    // the button on the page speaks what the popup shows
    if (UI.language !== stored.uiLang) save(UI.language);
    panel.open();
  }

  if (chrome.storage) chrome.storage.local.get('uiLang', start);
  else start();
});
