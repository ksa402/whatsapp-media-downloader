/**
 * WhatsApp Media Downloader (Lite): toolbar popup logic.
 */

document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  const I18N = window.WPP_I18N || {};

  // Detect Language:
  // 1. Saved manual choice (persisted)
  // 2. Browser language if matched
  // 3. Default: English ('en')
  function detectInitialLanguage() {
    try {
      const saved = localStorage.getItem('wpp_lite_lang');
      if (saved && I18N[saved]) {
        return saved;
      }
    } catch (e) {}

    try {
      const browserLangs = navigator.languages || [navigator.language || ''];
      for (let i = 0; i < browserLangs.length; i++) {
        const full = (browserLangs[i] || '').toLowerCase();
        const prefix = full.split('-')[0];

        if (I18N[full]) return full;
        if (I18N[prefix]) return prefix;
      }
    } catch (e) {}

    return 'en';
  }

  let currentLang = detectInitialLanguage();

  // Elements
  const langSelect = document.getElementById('langSelect');
  const chatNameEl = document.getElementById('chatName');
  const chatStatusDot = document.getElementById('chatStatusDot');
  const btnDownload = document.getElementById('btnDownload');
  const btnStop = document.getElementById('btnStop');
  const alertBox = document.getElementById('alertBox');
  const progressCard = document.getElementById('progressCard');
  const progressBarFill = document.getElementById('progressBarFill');
  const progressPercentText = document.getElementById('progressPercentText');
  const progressStatusText = document.getElementById('progressStatusText');
  const progressSubText = document.getElementById('progressSubText');

  // Date Elements
  const dateSummaryTag = document.getElementById('dateSummaryTag');
  const customDateTrigger = document.getElementById('customDateTrigger');
  const startDateDisplay = document.getElementById('startDateDisplay');
  const endDateDisplay = document.getElementById('endDateDisplay');
  const calendarPanel = document.getElementById('calendarPanel');
  const calMonthTitle = document.getElementById('calMonthTitle');
  const calWeekdaysRow = document.getElementById('calWeekdaysRow');
  const calDaysGrid = document.getElementById('calDaysGrid');
  const calPrevMonth = document.getElementById('calPrevMonth');
  const calNextMonth = document.getElementById('calNextMonth');
  const calCloseBtn = document.getElementById('calCloseBtn');
  const calHintText = document.getElementById('calHintText');
  const presetPills = document.querySelectorAll('.preset-pill');

  let activeChat = null;
  let isDownloading = false;

  // Selected Date State
  let selectedStartDate = new Date();
  let selectedEndDate = new Date();
  let viewMonth = new Date().getMonth();
  let viewYear = new Date().getFullYear();
  let selectingStep = 0;

  // Apply Language & Update UI
  function applyLanguage(lang) {
    if (!I18N[lang]) lang = 'ar';
    currentLang = lang;
    localStorage.setItem('wpp_lite_lang', lang);
    langSelect.value = lang;

    const t = I18N[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;

    // Update Text Elements
    document.getElementById('i18n_appName').textContent = t.appName;
    document.getElementById('i18n_liteBadge').textContent = t.liteBadge;
    document.getElementById('i18n_chatLabel').textContent = t.chatLabel;
    document.getElementById('i18n_mediaTypes').textContent = t.mediaTypes;
    document.getElementById('i18n_mediaHint').textContent = t.mediaHint;
    document.getElementById('i18n_images').textContent = t.images;
    document.getElementById('i18n_documents').textContent = t.documents;
    document.getElementById('i18n_videos').textContent = t.videos;
    document.getElementById('i18n_audio').textContent = t.audio;
    document.getElementById('i18n_ptt').textContent = t.ptt;
    document.getElementById('i18n_stickers').textContent = t.stickers;
    document.getElementById('i18n_dateRange').textContent = t.dateRange;
    document.getElementById('i18n_from').textContent = t.from;
    document.getElementById('i18n_to').textContent = t.to;
    document.getElementById('i18n_btnDownload').textContent = t.btnDownload;
    document.getElementById('i18n_btnStop').textContent = t.btnStop;

    document.getElementById('pill_today').textContent = t.today;
    document.getElementById('pill_yesterday').textContent = t.yesterday;
    document.getElementById('pill_todayAndYesterday').textContent = t.todayAndYesterday;
    document.getElementById('pill_last7').textContent = t.last7;

    calCloseBtn.textContent = t.calClose;
    // Update Scope Settings texts
    const quickScopeSelect = document.getElementById('quickScopeSelect');
    if (quickScopeSelect && t.settingsTitle) {
      document.getElementById('i18n_settingsTitle').textContent = t.settingsTitle;
      document.getElementById('i18n_settingsHint').textContent = t.settingsHint;
      document.getElementById('opt_today').textContent = t.scope_today;
      document.getElementById('opt_2days').textContent = t.scope_2days;
      document.getElementById('opt_3days').textContent = t.scope_3days;
      document.getElementById('opt_7days').textContent = t.scope_7days;
    }

    // Render Calendar Weekdays in chosen language
    calWeekdaysRow.innerHTML = '';
    t.weekdays.forEach(function (day) {
      const sp = document.createElement('span');
      sp.textContent = day;
      calWeekdaysRow.appendChild(sp);
    });

    // Notify WhatsApp page of language change for in-chat button
    sendToActiveTab('SET_LANGUAGE', { lang: lang });

    updateDisplay();
    renderCalendar();
  }

  // Format date in current language
  function formatDateInLang(d) {
    const t = I18N[currentLang];
    const month = t.months[d.getMonth()];
    if (t.dir === 'rtl') {
      return d.getDate() + ' ' + month + ' ' + d.getFullYear();
    } else {
      return month + ' ' + d.getDate() + ', ' + d.getFullYear();
    }
  }

  function isSameDay(d1, d2) {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }

  function updateDisplay() {
    const t = I18N[currentLang];
    startDateDisplay.textContent = formatDateInLang(selectedStartDate);
    endDateDisplay.textContent = formatDateInLang(selectedEndDate);

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    if (isSameDay(selectedStartDate, selectedEndDate)) {
      if (isSameDay(selectedStartDate, now)) {
        dateSummaryTag.textContent = t.todayOnly;
      } else if (isSameDay(selectedStartDate, yesterday)) {
        dateSummaryTag.textContent = t.yesterdayOnly;
      } else {
        dateSummaryTag.textContent = formatDateInLang(selectedStartDate);
      }
    } else {
      if (isSameDay(selectedStartDate, yesterday) && isSameDay(selectedEndDate, now)) {
        dateSummaryTag.textContent = t.todayAndYesterday;
      } else {
        const diffDays = Math.round((selectedEndDate - selectedStartDate) / (1000 * 60 * 60 * 24)) + 1;
        dateSummaryTag.textContent = diffDays + ' ' + t.daysCount;
      }
    }
  }

  function applyPreset(preset) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    presetPills.forEach(function (p) {
      p.classList.toggle('active', p.dataset.preset === preset);
    });

    switch (preset) {
      case 'today': {
        selectedStartDate = new Date(now);
        selectedEndDate = new Date(now);
        break;
      }
      case 'yesterday': {
        const y = new Date(now);
        y.setDate(now.getDate() - 1);
        selectedStartDate = y;
        selectedEndDate = new Date(y);
        break;
      }
      case 'todayAndYesterday': {
        const y = new Date(now);
        y.setDate(now.getDate() - 1);
        selectedStartDate = y;
        selectedEndDate = new Date(now);
        break;
      }
      case 'last7': {
        const past = new Date(now);
        past.setDate(now.getDate() - 6);
        selectedStartDate = past;
        selectedEndDate = new Date(now);
        break;
      }
    }

    viewMonth = selectedEndDate.getMonth();
    viewYear = selectedEndDate.getFullYear();
    selectingStep = 0;
    updateDisplay();
    renderCalendar();
  }

  // Render Custom Calendar
  function renderCalendar() {
    const t = I18N[currentLang];
    calMonthTitle.textContent = t.months[viewMonth] + ' ' + viewYear;
    calDaysGrid.innerHTML = '';

    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const cell = document.createElement('div');
      cell.className = 'cal-day-cell other-month';
      cell.textContent = prevMonthDays - i;
      calDaysGrid.appendChild(cell);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startNorm = new Date(selectedStartDate);
    startNorm.setHours(0, 0, 0, 0);
    const endNorm = new Date(selectedEndDate);
    endNorm.setHours(0, 0, 0, 0);

    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(viewYear, viewMonth, day);
      cellDate.setHours(0, 0, 0, 0);

      const cell = document.createElement('div');
      cell.className = 'cal-day-cell';
      cell.textContent = day;

      if (isSameDay(cellDate, today)) {
        cell.classList.add('today');
      }

      if (isSameDay(cellDate, startNorm)) {
        cell.classList.add('range-start');
      }
      if (isSameDay(cellDate, endNorm)) {
        cell.classList.add('range-end');
      }
      if (cellDate > startNorm && cellDate < endNorm) {
        cell.classList.add('in-range');
      }

      cell.addEventListener('click', function (e) {
        e.stopPropagation();
        onDayClick(cellDate);
      });

      calDaysGrid.appendChild(cell);
    }

    const totalCells = firstDayIndex + daysInMonth;
    const remaining = 7 - (totalCells % 7);
    if (remaining < 7) {
      for (let i = 1; i <= remaining; i++) {
        const cell = document.createElement('div');
        cell.className = 'cal-day-cell other-month';
        cell.textContent = i;
        calDaysGrid.appendChild(cell);
      }
    }
  }

  function onDayClick(date) {
    const t = I18N[currentLang];
    presetPills.forEach(function (p) {
      p.classList.remove('active');
    });

    if (selectingStep === 0) {
      selectedStartDate = new Date(date);
      selectedEndDate = new Date(date);
      selectingStep = 1;
      calHintText.textContent = t.calHintEnd;
      updateDisplay();
      renderCalendar();
    } else {
      if (date < selectedStartDate) {
        selectedEndDate = new Date(selectedStartDate);
        selectedStartDate = new Date(date);
      } else {
        selectedEndDate = new Date(date);
      }
      selectingStep = 0;
      calHintText.textContent = t.calHintDone;
      updateDisplay();
      renderCalendar();

      setTimeout(function () {
        calendarPanel.style.display = 'none';
      }, 250);
    }
  }

  // Month Navigation
  calPrevMonth.addEventListener('click', function (e) {
    e.stopPropagation();
    viewMonth--;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear--;
    }
    renderCalendar();
  });

  calNextMonth.addEventListener('click', function (e) {
    e.stopPropagation();
    viewMonth++;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear++;
    }
    renderCalendar();
  });

  customDateTrigger.addEventListener('click', function (e) {
    e.stopPropagation();
    const isVisible = calendarPanel.style.display !== 'none';
    calendarPanel.style.display = isVisible ? 'none' : 'flex';
    if (!isVisible) {
      renderCalendar();
    }
  });

  calCloseBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    calendarPanel.style.display = 'none';
    selectingStep = 0;
  });

  calendarPanel.addEventListener('click', function (e) {
    e.stopPropagation();
  });

  document.addEventListener('click', function (e) {
    if (calendarPanel.style.display !== 'none') {
      if (!calendarPanel.contains(e.target) && !customDateTrigger.contains(e.target)) {
        calendarPanel.style.display = 'none';
        selectingStep = 0;
      }
    }
  });

  // Scope settings handler
  const quickScopeSelect = document.getElementById('quickScopeSelect');
  let currentScope = localStorage.getItem('wpp_popup_scope') || 'today';
  if (quickScopeSelect) {
    quickScopeSelect.value = currentScope;
    quickScopeSelect.addEventListener('change', function () {
      currentScope = quickScopeSelect.value;
      localStorage.setItem('wpp_popup_scope', currentScope);
      sendToActiveTab('SET_POPUP_SCOPE', { scope: currentScope });
    });
  }

  // Header settings popover toggle
  const headerSettingsBtn = document.getElementById('headerSettingsBtn');
  const settingsPopover = document.getElementById('settingsPopover');
  const settingsPopoverClose = document.getElementById('settingsPopoverClose');

  if (headerSettingsBtn && settingsPopover) {
    headerSettingsBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      const isVisible = settingsPopover.style.display !== 'none';
      settingsPopover.style.display = isVisible ? 'none' : 'flex';
      headerSettingsBtn.classList.toggle('active', !isVisible);
      if (calendarPanel) calendarPanel.style.display = 'none';
    });

    if (settingsPopoverClose) {
      settingsPopoverClose.addEventListener('click', function (e) {
        e.stopPropagation();
        settingsPopover.style.display = 'none';
        headerSettingsBtn.classList.remove('active');
      });
    }

    settingsPopover.addEventListener('click', function (e) {
      e.stopPropagation();
    });

    document.addEventListener('click', function (e) {
      if (settingsPopover.style.display !== 'none') {
        if (!settingsPopover.contains(e.target) && !headerSettingsBtn.contains(e.target)) {
          settingsPopover.style.display = 'none';
          headerSettingsBtn.classList.remove('active');
        }
      }
    });
  }

  presetPills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      applyPreset(pill.dataset.preset);
    });
  });

  // Language Dropdown Listener
  langSelect.addEventListener('change', function () {
    applyLanguage(langSelect.value);
  });

  // Load & Persist Media Types
  try {
    const savedTypes = localStorage.getItem('wpp_media_types');
    if (savedTypes) {
      const parsed = JSON.parse(savedTypes);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.image === 'boolean') document.getElementById('type_image').checked = parsed.image;
        if (typeof parsed.document === 'boolean')
          document.getElementById('type_document').checked = parsed.document;
        if (typeof parsed.video === 'boolean') document.getElementById('type_video').checked = parsed.video;
        if (typeof parsed.audio === 'boolean') document.getElementById('type_audio').checked = parsed.audio;
        if (typeof parsed.ptt === 'boolean') document.getElementById('type_ptt').checked = parsed.ptt;
        if (typeof parsed.sticker === 'boolean')
          document.getElementById('type_sticker').checked = parsed.sticker;
      }
    }
  } catch (e) {}

  document.querySelectorAll('.media-chip input[type="checkbox"]').forEach(function (cb) {
    cb.addEventListener('change', function () {
      const currentTypes = {
        image: document.getElementById('type_image').checked,
        document: document.getElementById('type_document').checked,
        video: document.getElementById('type_video').checked,
        audio: document.getElementById('type_audio').checked,
        ptt: document.getElementById('type_ptt').checked,
        sticker: document.getElementById('type_sticker').checked,
      };
      try {
        localStorage.setItem('wpp_media_types', JSON.stringify(currentTypes));
      } catch (e) {}
      sendMediaTypes(currentTypes);
    });
  });

  // Initialize Language & Preset
  applyLanguage(currentLang);
  applyPreset('today');

  function showAlert(msg, type) {
    type = type || 'info';
    alertBox.textContent = msg;
    alertBox.className = 'alert-box ' + type;
    alertBox.style.display = 'block';
  }

  function hideAlert() {
    alertBox.style.display = 'none';
  }

  function sendToActiveTab(action, data) {
    return new Promise(function (resolve) {
      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        if (!tabs || tabs.length === 0) {
          resolve({ error: 'No active tab' });
          return;
        }
        const activeTab = tabs[0];
        if (!activeTab.url || !activeTab.url.includes('web.whatsapp.com')) {
          resolve({ error: I18N[currentLang].openWhatsAppFirst });
          return;
        }
        chrome.tabs.sendMessage(
          activeTab.id,
          {
            source: 'WPP_POPUP',
            action: action,
            data: data || {},
          },
          function (response) {
            if (chrome.runtime.lastError) {
              resolve({ error: 'Connection error' });
            } else {
              resolve(response || {});
            }
          },
        );
      });
    });
  }

  function checkStatus() {
    sendToActiveTab('GET_STATUS');
  }

  chrome.runtime.onMessage.addListener(function (message) {
    if (!message || message.source !== 'WPP_PAGE_EVENT') return;

    const action = message.action;
    const data = message.data || {};
    const t = I18N[currentLang];

    switch (action) {
      case 'STATUS_RESPONSE': {
        if (!data.ready) {
          chatNameEl.textContent = data.message || t.checkingChat;
          chatStatusDot.className = 'chat-status-dot';
          btnDownload.disabled = true;
        } else if (!data.hasChat) {
          chatNameEl.textContent = t.noChat;
          chatStatusDot.className = 'chat-status-dot';
          btnDownload.disabled = true;
          activeChat = null;
        } else {
          chatNameEl.textContent = data.chatName || 'Chat';
          chatStatusDot.className = 'chat-status-dot active';
          activeChat = data;
          if (!isDownloading) btnDownload.disabled = false;
        }
        break;
      }

      case 'DOWNLOAD_STATUS': {
        progressStatusText.textContent = data.message || '...';
        break;
      }

      case 'DOWNLOAD_STARTED': {
        progressStatusText.textContent = '...';
        progressSubText.textContent = '0 / ' + data.total;
        break;
      }

      case 'DOWNLOAD_PROGRESS': {
        const pct = data.percent || 0;
        progressBarFill.style.width = pct + '%';
        progressPercentText.textContent = pct + '%';
        progressStatusText.textContent = data.fileName || '';
        progressSubText.textContent = data.current + ' / ' + data.total;
        break;
      }

      case 'DOWNLOAD_COMPLETE': {
        setDownloadingState(false);
        progressBarFill.style.width = '100%';
        progressPercentText.textContent = '100%';
        progressStatusText.textContent = t.downloadSuccess;
        progressSubText.textContent = data.downloaded + ' / ' + data.total + ' -> ' + data.fileName;
        showAlert(t.downloadSuccess + ' (' + data.fileName + ')', 'info');
        break;
      }

      case 'DOWNLOAD_CANCELLED': {
        setDownloadingState(false);
        showAlert('Download stopped', 'info');
        break;
      }

      case 'DOWNLOAD_EMPTY': {
        setDownloadingState(false);
        progressCard.style.display = 'none';
        showAlert(data.message || t.noMediaFound, 'info');
        break;
      }

      case 'DOWNLOAD_ERROR': {
        setDownloadingState(false);
        progressCard.style.display = 'none';
        showAlert(data.message || t.downloadError, 'error');
        break;
      }
    }
  });

  function setDownloadingState(running) {
    isDownloading = running;
    if (running) {
      btnDownload.style.display = 'none';
      btnStop.style.display = 'block';
      progressCard.style.display = 'block';
      progressBarFill.style.width = '0%';
      progressPercentText.textContent = '0%';
      progressStatusText.textContent = '...';
      progressSubText.textContent = '';
      hideAlert();
      calendarPanel.style.display = 'none';
    } else {
      btnDownload.style.display = 'flex';
      btnStop.style.display = 'none';
      btnDownload.disabled = !activeChat;
    }
  }

  btnDownload.addEventListener('click', function () {
    hideAlert();
    calendarPanel.style.display = 'none';
    const t = I18N[currentLang];

    const types = {
      image: document.getElementById('type_image').checked,
      document: document.getElementById('type_document').checked,
      video: document.getElementById('type_video').checked,
      audio: document.getElementById('type_audio').checked,
      ptt: document.getElementById('type_ptt').checked,
      sticker: document.getElementById('type_sticker').checked,
    };

    const hasSelectedType = Object.values(types).some(Boolean);
    if (!hasSelectedType) {
      showAlert(t.selectOneType, 'error');
      return;
    }

    const start = new Date(selectedStartDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(selectedEndDate);
    end.setHours(23, 59, 59, 999);

    setDownloadingState(true);

    sendToActiveTab('START_DOWNLOAD', {
      types: types,
      startDate: start.getTime(),
      endDate: end.getTime(),
    }).then(function (res) {
      if (res && res.error) {
        setDownloadingState(false);
        showAlert(res.error, 'error');
      }
    });
  });

  btnStop.addEventListener('click', function () {
    btnStop.disabled = true;
    btnStop.textContent = I18N[currentLang].stopping;
    sendToActiveTab('STOP_DOWNLOAD').then(function () {
      setTimeout(function () {
        btnStop.disabled = false;
        btnStop.textContent = I18N[currentLang].btnStop;
      }, 2000);
    });
  });

  // The chat button reads the selection stored in the WhatsApp page, so keep the two the same
  function sendMediaTypes(types) {
    sendToActiveTab('SET_MEDIA_TYPES', { types: types }).then(function (res) {
      // Remember a choice made while WhatsApp was not open, and deliver it next time
      if (res && res.error) localStorage.setItem('wpp_media_types_pending', '1');
      else localStorage.removeItem('wpp_media_types_pending');
    });
  }

  function syncMediaTypes() {
    if (localStorage.getItem('wpp_media_types_pending')) {
      sendMediaTypes(JSON.parse(localStorage.getItem('wpp_media_types')));
      return;
    }
    sendToActiveTab('GET_MEDIA_TYPES').then(function (res) {
      if (!res || res.error) return;
      var boxes = document.querySelectorAll('.media-chip input[type="checkbox"]');
      if (!res.types) {
        var shown = {};
        boxes.forEach(function (box) {
          shown[box.id.replace('type_', '')] = box.checked;
        });
        sendMediaTypes(shown);
        return;
      }
      boxes.forEach(function (box) {
        var value = res.types[box.id.replace('type_', '')];
        if (typeof value === 'boolean') box.checked = value;
      });
      localStorage.setItem('wpp_media_types', JSON.stringify(res.types));
    });
  }

  syncMediaTypes();
  checkStatus();
  var pollTimer = setInterval(function () {
    if (!activeChat && !isDownloading) {
      checkStatus();
    } else {
      clearInterval(pollTimer);
    }
  }, 2000);
});
