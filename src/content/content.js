/**
 * WhatsApp Media Downloader (Lite): content script.
 */

(function () {
  'use strict';

  // both come from extension storage, so the popup, the dialog and the button always agree
  let activeLang = window.WPP_DETECT_LANG();
  let activeScope = 'today';
  let convertPdf = false; // Word and PowerPoint files go into the zip as PDF

  function getScopeButtonLabel() {
    if (typeof window.WPP_GET_SCOPE_LABEL === 'function') {
      return window.WPP_GET_SCOPE_LABEL(activeLang, activeScope);
    }
    return 'Download Media';
  }

  function getI18n() {
    const dict = window.WPP_I18N || {};
    return dict[activeLang] || dict.en || {};
  }

  function injectScript(relPath) {
    return new Promise(function (resolve, reject) {
      try {
        var script = document.createElement('script');
        script.src = chrome.runtime.getURL(relPath);
        script.onload = function () {
          resolve();
        };
        script.onerror = function (err) {
          reject(err);
        };
        (document.head || document.documentElement).appendChild(script);
      } catch (err) {
        reject(err);
      }
    });
  }

  // The engine is large and searches all of WhatsApp's code when it starts, so it is not loaded with
  // the page: it arrives with the first download, or when the popup or the dialog is opened.
  let engine = null;

  function loadEngine() {
    engine ??= (async () => {
      await injectScript('engine/wa-config.js');
      await injectScript('engine/wppconnect-wa.js');
      await injectScript('engine/wa-bridge.js');
    })().catch((error) => {
      engine = null; // try again on the next request
      console.warn('[WPP Downloader Lite] The engine did not load:', error);
    });
    return engine;
  }

  const toEngine = (action, data) => window.postMessage({ source: 'WPP_BRIDGE_CONTENT', action, data }, '*');

  /** Hand a request to the engine inside the page. */
  async function sendToEngine(action, data = {}) {
    await loadEngine();
    // every way of starting a download passes here, so the option applies to all of them
    if (action === 'START_DOWNLOAD') data = { ...data, convertPdf };
    if (action === 'STOP_DOWNLOAD') window.WPP_PDF.abort();
    toEngine(action, data);
  }
  window.WPP_SEND = sendToEngine;

  // -------------------------------------------------------------
  // IN-CHAT CONTROLS: QUICK BUTTON + SETTINGS (⚙️) BUTTON
  // -------------------------------------------------------------
  let isQuickDownloading = false;

  function injectStyles() {
    if (document.getElementById('wpp-chat-header-styles')) return;
    const style = document.createElement('style');
    style.id = 'wpp-chat-header-styles';
    style.textContent = `
      .wpp-chat-action-group {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        margin: 0 8px !important;
        z-index: 99 !important;
        flex-shrink: 0 !important;
      }
      .wpp-chat-today-btn,
      .wpp-chat-settings-btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        height: 32px !important;
        border-radius: 8px !important;
        font: 600 12px 'Segoe UI', system-ui, Tahoma, sans-serif !important;
        cursor: pointer !important;
        user-select: none !important;
        flex-shrink: 0 !important;
      }
      .wpp-chat-today-btn {
        padding: 0 12px !important;
        border: 0 !important;
        background: #13794d !important;
        color: #ffffff !important;
      }
      .wpp-chat-today-btn:hover { filter: brightness(1.12) !important; }
      .wpp-chat-today-btn.busy { cursor: wait !important; opacity: 0.85 !important; }
      .wpp-chat-today-btn.empty { background: #8a5300 !important; }
      .wpp-chat-today-btn.error { background: #b3261e !important; }
      .wpp-chat-today-btn.done { background: #146c43 !important; }
      .wpp-chat-settings-btn {
        width: 32px !important;
        padding: 0 !important;
        border: 1px solid rgba(134, 150, 160, 0.4) !important;
        background: transparent !important;
        color: #8696a0 !important;
      }
      .wpp-chat-settings-btn:hover { border-color: #13794d !important; color: #13794d !important; }
      .wpp-quick-svg,
      .wpp-settings-svg {
        width: 16px !important;
        height: 16px !important;
        flex-shrink: 0 !important;
        pointer-events: none !important;
      }
      .wpp-quick-label { white-space: nowrap !important; }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function setButtonState(status, text) {
    const btn = document.getElementById('wppChatTodayBtn');
    if (!btn) return;
    const label = btn.querySelector('.wpp-quick-label');

    btn.className = 'wpp-chat-today-btn ' + status;
    if (label) label.textContent = text;
  }

  const settingsTitle = () => getI18n().appName || 'WhatsApp Media Downloader';

  function resetTodayButton() {
    isQuickDownloading = false;
    const btn = document.getElementById('wppChatTodayBtn');
    if (btn) {
      btn.className = 'wpp-chat-today-btn';
      btn.title = getScopeButtonLabel();
      const label = btn.querySelector('.wpp-quick-label');
      if (label) label.textContent = getScopeButtonLabel();
    }

    const settingsBtn = document.getElementById('wppChatSettingsBtn');
    if (settingsBtn) settingsBtn.title = settingsTitle();
  }

  function handleTodayDownload(e) {
    e.stopPropagation();
    if (isQuickDownloading) return;
    isQuickDownloading = true;

    const t = getI18n();
    setButtonState('busy', t.inChatBusy || 'Checking messages...');

    const now = new Date();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);

    const start = new Date(now);
    if (activeScope === '2days') {
      start.setDate(start.getDate() - 1); // Yesterday + Today
    } else if (activeScope === '3days') {
      start.setDate(start.getDate() - 2); // 3 days total
    } else if (activeScope === '7days') {
      start.setDate(start.getDate() - 6); // 7 days total
    }
    start.setHours(0, 0, 0, 0);

    // The chat button always downloads photos and documents; other types are picked in the dialog
    const downloadTypes = {
      image: true,
      document: true,
      video: false,
      audio: false,
      ptt: false,
      sticker: false,
    };

    sendToEngine('START_DOWNLOAD', {
      types: downloadTypes,
      startDate: start.getTime(),
      endDate: endOfToday.getTime(),
    });
  }

  function injectHeaderControls() {
    if (!enabled) return;
    injectStyles();

    const mainHeader = document.querySelector('#main header');
    if (!mainHeader) return;

    if (mainHeader.querySelector('#wppChatActionGroup')) return;

    // Remove any leftover stray elements
    const oldGroup = document.getElementById('wppChatActionGroup');
    if (oldGroup) oldGroup.remove();
    const oldBtn = document.getElementById('wppChatTodayBtn');
    if (oldBtn) oldBtn.remove();
    const oldSettings = document.getElementById('wppChatSettingsBtn');
    if (oldSettings) oldSettings.remove();

    const group = document.createElement('div');
    group.id = 'wppChatActionGroup';
    group.className = 'wpp-chat-action-group';

    // 1. Quick Download Button
    const btn = document.createElement('div');
    btn.id = 'wppChatTodayBtn';
    btn.className = 'wpp-chat-today-btn';
    btn.title = getScopeButtonLabel();
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" class="wpp-quick-svg">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
      </svg>
      <span class="wpp-quick-label">${getScopeButtonLabel()}</span>
    `;
    btn.addEventListener('click', handleTodayDownload);

    // 2. Settings Gear Button (⚙️)
    const settingsBtn = document.createElement('button');
    settingsBtn.id = 'wppChatSettingsBtn';
    settingsBtn.className = 'wpp-chat-settings-btn';
    settingsBtn.type = 'button';
    settingsBtn.title = settingsTitle();
    settingsBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="wpp-settings-svg">
        <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z"/>
      </svg>
    `;
    settingsBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (window.WPP_MODAL) {
        window.WPP_MODAL.toggle();
      }
    });

    group.appendChild(btn);
    group.appendChild(settingsBtn);

    const children = mainHeader.children;
    if (children.length >= 2) {
      mainHeader.insertBefore(group, children[children.length - 1]);
    } else {
      mainHeader.appendChild(group);
    }
  }

  // the popup's switch turns the whole extension off
  let enabled = true;
  function applyEnabled() {
    if (enabled) return onPageChange();
    window.WPP_MODAL?.close();
    window.WPP_PDF?.abort();
    document.getElementById('wppSettingsModalHost')?.remove();
    document.getElementById('wppChatActionGroup')?.remove();
  }

  chrome.storage?.local.get(['uiLang', 'quickScope', 'pdfConvert', 'enabled'], (stored) => {
    enabled = stored.enabled !== false;
    applyEnabled();
    activeLang = stored.uiLang || activeLang;
    convertPdf = Boolean(stored.pdfConvert);
    // earlier versions kept the range in the page's own storage
    activeScope = stored.quickScope || localStorage.getItem('wpp_popup_scope') || activeScope;
    if (!stored.quickScope) chrome.storage.local.set({ quickScope: activeScope });
    if (!isQuickDownloading) resetTodayButton();
  });
  chrome.storage?.onChanged.addListener((changes) => {
    if (changes.uiLang) activeLang = changes.uiLang.newValue;
    if (changes.quickScope) activeScope = changes.quickScope.newValue;
    if (changes.pdfConvert) convertPdf = Boolean(changes.pdfConvert.newValue);
    if (changes.enabled) {
      enabled = changes.enabled.newValue !== false;
      applyEnabled();
    }
    if ((changes.uiLang || changes.quickScope) && !isQuickDownloading) resetTodayButton();
  });

  // WhatsApp changes its page many times a second: look once per burst of changes
  let pending = false;

  // After the extension is reloaded, the copy already on the page is cut off from it: nothing it shows
  // would work, and calling the extension throws. So it leaves; refreshing the page brings the new one.
  function retired() {
    if (chrome.runtime?.id) return false;
    watcher.disconnect();
    window.removeEventListener('message', onEngineMessage);
    window.WPP_MODAL?.close(); // stops its status checks
    window.WPP_PDF?.abort();
    document.getElementById('wppSettingsModalHost')?.remove();
    document.getElementById('wppChatActionGroup')?.remove();
    return true;
  }

  function onPageChange() {
    if (retired() || pending) return;
    pending = true;
    setTimeout(() => {
      pending = false;
      injectHeaderControls();
    }, 300);
  }

  const watcher = new MutationObserver(onPageChange);
  watcher.observe(document.body, { childList: true, subtree: true });
  onPageChange();

  // -------------------------------------------------------------
  // MESSAGE MEDIATION (Popup Toolbar <-> Page)
  // -------------------------------------------------------------
  chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    if (request && request.source === 'WPP_POPUP') {
      sendToEngine(request.action, request.data || {});
      sendResponse({ received: true });
    }
    return true;
  });

  // Handle events from page bridge (wa-bridge.js)
  function onEngineMessage(event) {
    if (event.source !== window || !event.data || event.data.source !== 'WPP_BRIDGE_PAGE') {
      return;
    }
    if (retired()) return;

    const action = event.data.action;
    const data = event.data.data || {};
    const t = getI18n();

    // a file for the converter: answered to the engine, and nobody else needs to see it
    if (action === 'CONVERT_REQUEST') {
      if (convertPdf) window.WPP_PDF.convert(data).then((result) => toEngine('CONVERT_RESULT', result));
      else toEngine('CONVERT_RESULT', { id: data.id, ok: false, code: 'cancelled' });
      return;
    }
    const ended = ['DOWNLOAD_COMPLETE', 'DOWNLOAD_ERROR', 'DOWNLOAD_EMPTY'];
    // "busy" refuses a second download while the first one goes on; after "cancelled" the engine
    // still reports the files it zips as complete
    if (ended.includes(action) && data.code !== 'busy') window.WPP_PDF.close();

    // Forward to in-page modal
    if (window.WPP_MODAL) {
      window.WPP_MODAL.handlePageEvent(action, data);
    }

    // Handle quick in-chat button feedback
    if (isQuickDownloading) {
      switch (action) {
        case 'DOWNLOAD_STARTED': {
          setButtonState('busy', '0 / ' + data.total);
          break;
        }
        case 'DOWNLOAD_PROGRESS': {
          const count = (data.current || 0) + '/' + (data.total || 0);
          setButtonState('busy', (data.converting ? 'PDF ' : '') + count + ' (' + (data.percent || 0) + '%)');
          break;
        }
        case 'DOWNLOAD_STATUS': {
          if (data.code === 'zipping') {
            setButtonState('busy', t.inChatZipping || 'Compressing...');
          }
          break;
        }
        case 'DOWNLOAD_COMPLETE': {
          const done = (t.inChatDone || 'Downloaded') + ' (' + data.downloaded + ')';
          if (data.notConverted) {
            // downloaded, but some files stayed as they were: say so, with the reason on hover
            setButtonState('empty', done + ' · PDF ✕ ' + data.notConverted);
            const button = document.getElementById('wppChatTodayBtn');
            if (button) button.title = window.WPP_PDF_PROBLEM(activeLang, data);
            setTimeout(resetTodayButton, 6000);
          } else {
            setButtonState('done', done);
            setTimeout(resetTodayButton, 4000);
          }
          break;
        }
        case 'DOWNLOAD_EMPTY': {
          setButtonState('empty', t.inChatEmpty || 'No media');
          setTimeout(resetTodayButton, 3500);
          break;
        }
        case 'DOWNLOAD_ERROR': {
          setButtonState('error', t.inChatError || 'Error');
          // the reason, on hover
          const failed = document.getElementById('wppChatTodayBtn');
          if (failed) failed.title = data.detail || data.code || '';
          setTimeout(resetTodayButton, 3500);
          break;
        }
        case 'DOWNLOAD_CANCELLED': {
          resetTodayButton();
          break;
        }
      }
    }

    // Also forward to the toolbar popup; nobody listens when it is closed
    chrome.runtime.sendMessage({ source: 'WPP_PAGE_EVENT', action, data }).catch(() => {});
  }
  window.addEventListener('message', onEngineMessage);
})();
