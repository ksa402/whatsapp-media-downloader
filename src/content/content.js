/**
 * WhatsApp Media Downloader (Lite): content script.
 */

(function () {
  'use strict';

  let activeLang = typeof window.WPP_DETECT_LANG === 'function' ? window.WPP_DETECT_LANG() : 'en';
  let activeScope = 'today';
  try {
    activeScope = localStorage.getItem('wpp_popup_scope') || 'today';
  } catch (e) {}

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

  // Inject engine scripts
  async function initEngine() {
    try {
      await injectScript('engine/wa-config.js');
      await injectScript('engine/wppconnect-wa.js');
      await injectScript('engine/wa-bridge.js');
      console.log('[WPP Downloader Lite] Engine injected successfully.');
    } catch (e) {
      console.error('[WPP Downloader Lite] Injection failed:', e);
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initEngine);
  } else {
    initEngine();
  }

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
      .wpp-chat-today-btn {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        background: linear-gradient(135deg, #00a884, #008f6f) !important;
        color: #ffffff !important;
        padding: 6px 14px !important;
        border-radius: 20px !important;
        font-size: 12px !important;
        font-weight: 700 !important;
        font-family: inherit !important;
        cursor: pointer !important;
        box-shadow: 0 2px 8px rgba(0, 168, 132, 0.4) !important;
        transition: all 0.2s ease !important;
        user-select: none !important;
        border: 1px solid rgba(255, 255, 255, 0.15) !important;
        line-height: 1.2 !important;
        flex-shrink: 0 !important;
      }
      .wpp-chat-today-btn:hover {
        background: linear-gradient(135deg, #02b690, #009977) !important;
        box-shadow: 0 4px 12px rgba(0, 168, 132, 0.55) !important;
        transform: translateY(-1px) !important;
      }
      .wpp-chat-today-btn:active {
        transform: translateY(0) !important;
      }
      .wpp-chat-today-btn.busy {
        background: linear-gradient(135deg, #008f6f, #006d54) !important;
        cursor: wait !important;
        opacity: 0.9 !important;
      }
      .wpp-chat-today-btn.empty {
        background: linear-gradient(135deg, #eab308, #ca8a04) !important;
      }
      .wpp-chat-today-btn.error {
        background: linear-gradient(135deg, #ea4335, #dc2626) !important;
      }
      .wpp-chat-today-btn.done {
        background: linear-gradient(135deg, #10b981, #059669) !important;
      }
      .wpp-quick-svg {
        width: 15px !important;
        height: 15px !important;
        flex-shrink: 0 !important;
      }
      .wpp-quick-label {
        white-space: nowrap !important;
      }
      .wpp-chat-settings-btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 32px !important;
        height: 32px !important;
        background: rgba(134, 150, 160, 0.12) !important;
        color: #8696a0 !important;
        border-radius: 50% !important;
        border: 1px solid rgba(134, 150, 160, 0.25) !important;
        cursor: pointer !important;
        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important;
        flex-shrink: 0 !important;
        padding: 0 !important;
        outline: none !important;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15) !important;
      }
      .wpp-chat-settings-btn:hover {
        background: #00a884 !important;
        color: #ffffff !important;
        border-color: #00a884 !important;
        transform: rotate(45deg) scale(1.08) !important;
        box-shadow: 0 4px 12px rgba(0, 168, 132, 0.45) !important;
      }
      .wpp-chat-settings-btn:active {
        transform: rotate(45deg) scale(0.96) !important;
      }
      .wpp-settings-svg {
        width: 17px !important;
        height: 17px !important;
        stroke: currentColor !important;
        pointer-events: none !important;
      }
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
    if (settingsBtn) {
      settingsBtn.title = activeLang === 'ar' ? 'إعدادات التحميل' : 'Download Settings';
    }
  }

  // The page is the single place the media selection is kept: the chat button reads it, and both
  // the in-page dialog and the toolbar popup write it.
  function readMediaTypes() {
    try {
      const saved = JSON.parse(localStorage.getItem('wpp_media_types'));
      return saved && typeof saved === 'object' ? saved : null;
    } catch (e) {
      return null;
    }
  }

  function saveMediaTypes(types) {
    if (!types || typeof types !== 'object') return;
    try {
      localStorage.setItem('wpp_media_types', JSON.stringify(types));
    } catch (e) {}
    if (window.WPP_MODAL) window.WPP_MODAL.refreshTypes();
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

    let downloadTypes = {
      image: true,
      document: true,
      video: false,
      audio: false,
      ptt: false,
      sticker: false,
    };

    Object.assign(downloadTypes, readMediaTypes());

    window.postMessage(
      {
        source: 'WPP_BRIDGE_CONTENT',
        action: 'START_DOWNLOAD',
        data: {
          types: downloadTypes,
          startDate: start.getTime(),
          endDate: endOfToday.getTime(),
        },
      },
      '*',
    );
  }

  function injectHeaderControls() {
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
    settingsBtn.title = activeLang === 'ar' ? 'إعدادات التحميل' : 'Download Settings';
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

  // Connect modal callbacks
  function setupModalCallbacks() {
    if (window.WPP_MODAL) {
      window.WPP_MODAL.onScopeChanged = function (newScope) {
        activeScope = newScope;
        resetTodayButton();
      };
      window.WPP_MODAL.onLanguageChanged = function (newLang) {
        activeLang = newLang;
        resetTodayButton();
      };
    }
  }
  setupModalCallbacks();
  setTimeout(setupModalCallbacks, 1000);

  const observer = new MutationObserver(function () {
    injectHeaderControls();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  setInterval(injectHeaderControls, 1500);

  // -------------------------------------------------------------
  // MESSAGE MEDIATION (Popup Toolbar <-> Page)
  // -------------------------------------------------------------
  chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    if (request && request.source === 'WPP_POPUP') {
      if (request.action === 'GET_MEDIA_TYPES') {
        sendResponse({ types: readMediaTypes() });
        return;
      }
      if (request.action === 'SET_MEDIA_TYPES') {
        saveMediaTypes(request.data && request.data.types);
        sendResponse({ received: true });
        return;
      }
      if (request.action === 'START_DOWNLOAD') {
        saveMediaTypes(request.data && request.data.types);
      }

      if (request.action === 'SET_POPUP_SCOPE') {
        if (request.data && request.data.scope) {
          activeScope = request.data.scope;
          try {
            localStorage.setItem('wpp_popup_scope', activeScope);
          } catch (e) {}
          resetTodayButton();
        }
      }

      if (request.action === 'SET_LANGUAGE') {
        if (request.data && request.data.lang) {
          activeLang = request.data.lang;
          resetTodayButton();
        }
      }
      window.postMessage(
        {
          source: 'WPP_BRIDGE_CONTENT',
          action: request.action,
          data: request.data || {},
        },
        '*',
      );
      sendResponse({ received: true });
    }
    return true;
  });

  // Handle events from page bridge (wa-bridge.js)
  window.addEventListener('message', function (event) {
    if (event.source !== window || !event.data || event.data.source !== 'WPP_BRIDGE_PAGE') {
      return;
    }

    const action = event.data.action;
    const data = event.data.data || {};
    const t = getI18n();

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
          setButtonState(
            'busy',
            (data.current || 0) + '/' + (data.total || 0) + ' (' + (data.percent || 0) + '%)',
          );
          break;
        }
        case 'DOWNLOAD_STATUS': {
          if (data.message && data.message.includes('ZIP')) {
            setButtonState('busy', t.inChatZipping || 'Compressing...');
          }
          break;
        }
        case 'DOWNLOAD_COMPLETE': {
          setButtonState('done', (t.inChatDone || 'Downloaded') + ' (' + data.downloaded + ')');
          setTimeout(resetTodayButton, 4000);
          break;
        }
        case 'DOWNLOAD_EMPTY': {
          setButtonState('empty', t.inChatEmpty || 'No media');
          setTimeout(resetTodayButton, 3500);
          break;
        }
        case 'DOWNLOAD_ERROR': {
          setButtonState('error', t.inChatError || 'Error');
          setTimeout(resetTodayButton, 3500);
          break;
        }
        case 'DOWNLOAD_CANCELLED': {
          resetTodayButton();
          break;
        }
      }
    }

    // Also forward to toolbar popup if open
    try {
      chrome.runtime.sendMessage({
        source: 'WPP_PAGE_EVENT',
        action: action,
        data: data,
      });
    } catch (e) {
      // Popup closed
    }
  });
})();
