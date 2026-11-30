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
  });

  chrome.runtime.onMessage.addListener((message, sender) => {
    // another WhatsApp tab or window may be reporting too
    if (message?.source === 'WPP_PAGE_EVENT' && sender.tab?.id === frontTab) {
      panel.handle(message.action, message.data);
    }
  });

  // wpp_lite_lang is where earlier versions kept the language
  UI.start(words, panel.render, localStorage.getItem('wpp_lite_lang'));
  panel.open();
});
