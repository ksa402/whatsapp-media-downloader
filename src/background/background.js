/**
 * WhatsApp Media Downloader (Lite): background service worker.
 * It is the only part that may talk to the PDF converter installed on this computer.
 */

const CONVERTER = 'com.ksa402.whatsapp_pdf';

/** Why the browser could not reach the converter. */
function reason(error) {
  const text = error?.message || '';
  if (/not found/i.test(text)) return 'missing';
  if (/forbidden/i.test(text)) return 'forbidden';
  return 'host';
}

chrome.runtime.onInstalled.addListener(function () {
  console.log('[WPP Downloader Lite] Installed successfully.');
});

// The permission is asked for by the PDF switch only, and the popup may close while the browser asks:
// whoever notices the answer first turns the option on.
chrome.permissions.onAdded.addListener(({ permissions }) => {
  if (permissions?.includes('nativeMessaging')) chrome.storage.local.set({ pdfConvert: true });
});
chrome.permissions.onRemoved.addListener(({ permissions }) => {
  if (permissions?.includes('nativeMessaging')) chrome.storage.local.set({ pdfConvert: false });
});

// "is the converter there?" from the popup or the dialog
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.source !== 'WPP_PDF_CHECK') return false;
  if (!chrome.runtime.sendNativeMessage) {
    sendResponse({ status: 'permission' });
    return false;
  }
  chrome.runtime.sendNativeMessage(CONVERTER, { type: 'ping' }, (reply) => {
    const error = chrome.runtime.lastError;
    sendResponse(
      error || reply?.type !== 'pong'
        ? { status: reason(error) }
        : { status: 'ready', word: reply.word, powerpoint: reply.powerpoint },
    );
  });
  return true; // the answer comes later
});

// the files of one download: pass the pieces between the page's content script and the converter
chrome.runtime.onConnect.addListener((page) => {
  if (page.name !== 'wpp-pdf') return;
  const end = (code) => {
    page.postMessage({ type: 'error', code });
    page.disconnect();
  };
  if (!chrome.runtime.connectNative) return end('permission');

  const converter = chrome.runtime.connectNative(CONVERTER);
  let open = true;
  converter.onMessage.addListener((message) => open && page.postMessage(message));
  converter.onDisconnect.addListener(() => {
    const code = reason(chrome.runtime.lastError);
    if (!open) return;
    open = false;
    end(code);
  });
  page.onMessage.addListener((message) => open && converter.postMessage(message));
  page.onDisconnect.addListener(() => {
    if (!open) return;
    open = false;
    converter.disconnect();
  });
});
