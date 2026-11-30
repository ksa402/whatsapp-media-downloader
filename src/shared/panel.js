/**
 * WhatsApp Media Downloader (Lite): the download panel.
 * The toolbar popup and the dialog inside WhatsApp are this one panel, so they look and behave alike.
 */

(function (global) {
  'use strict';

  const TYPES = [
    ['image', 'images'],
    ['document', 'documents'],
    ['video', 'videos'],
    ['audio', 'audio'],
    ['ptt', 'ptt'],
    ['sticker', 'stickers'],
  ];
  const DEFAULT_TYPES = ['image', 'document'];
  // preset → [days back for the start, days back for the end]
  const PRESETS = { today: [0, 0], yesterday: [1, 1], todayAndYesterday: [1, 0], last7: [6, 0] };
  const SCOPES = ['today', '2days', '3days', '7days'];
  // what the page engine reports → dictionary key
  const MESSAGES = {
    notReady: 'checkingChat',
    noChat: 'noChat',
    busy: 'busy',
    fetching: 'fetching',
    zipping: 'inChatZipping',
    noneDownloaded: 'downloadError',
    failed: 'downloadError',
  };

  const chip = (type, name, value, key) =>
    `<label class="chip"><input type="${type}" name="${name}" value="${value}" /><span data-t="${key}"></span></label>`;

  const markup = (icon, closable) => `
    <header class="head">
      <img src="${icon}" alt="" />
      <div><h1 data-t="title"></h1><p>WhatsApp Web</p></div>
      <select class="lang" data-ui="lang" aria-label="Language"></select>
      ${closable ? '<button class="lang" type="button" data-el="close" aria-label="Close">✕</button>' : ''}
    </header>
    <div class="state" data-el="state" data-state="idle" role="status"><p data-el="chat"></p></div>
    <main>
      <section>
        <h2 data-t="mediaTypes"></h2>
        <div class="chips">${TYPES.map(([type, key]) => chip('checkbox', 'type', type, key)).join('')}</div>
      </section>
      <section>
        <div class="between"><h2 data-t="dateRange"></h2><span class="hint" data-el="summary"></span></div>
        <div class="chips">${Object.keys(PRESETS)
          .map((preset) => chip('radio', 'preset', preset, preset))
          .join('')}</div>
        <button type="button" class="range" data-el="range">
          <span><small data-t="from"></small><b data-el="from"></b></span>
          <span><small data-t="to"></small><b data-el="to"></b></span>
        </button>
        <div class="calendar" data-el="calendar" hidden>
          <header>
            <button type="button" data-el="prev" aria-label="Previous">‹</button>
            <span data-el="month"></span>
            <button type="button" data-el="next" aria-label="Next">›</button>
          </header>
          <div class="days" data-el="days"></div>
          <div class="between">
            <span class="hint" data-el="calHint"></span>
            <button type="button" class="link" data-el="calClose" data-t="calClose"></button>
          </div>
        </div>
      </section>
      <section>
        <div data-el="progress" hidden>
          <div class="between"><span class="hint" data-el="progressText"></span><span class="hint" data-el="percent"></span></div>
          <div class="progress"><i data-el="bar"></i></div>
        </div>
        <p class="notice" data-el="notice" role="status"></p>
        <div class="actions">
          <button type="button" class="btn primary block" data-el="download" data-t="btnDownload"></button>
          <button type="button" class="btn danger block" data-el="stop" hidden></button>
        </div>
      </section>
      <details>
        <summary data-t="settingsTitle"></summary>
        <div>
          <select class="select" data-el="scope">
            ${SCOPES.map((scope) => `<option value="${scope}" data-t="scope_${scope}"></option>`).join('')}
          </select>
          <p class="hint" style="margin-top: 6px" data-t="settingsHint"></p>
        </div>
      </details>
    </main>
    <footer class="foot">
      <a data-ui="support" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3" />
        </svg>
        <span data-ui="support-text"></span>
      </a>
      <span data-ui="version"></span>
    </footer>`;

  const day = (back = 0) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - back);
    return date;
  };
  const sameDay = (a, b) => a.toDateString() === b.toDateString();

  /**
   * options: root (element to fill), icon, closable, send(action, data) → Promise<boolean delivered>
   */
  function mount({ root, icon, closable = false, send }) {
    root.innerHTML = markup(icon, closable);
    const $ = (name) => root.querySelector(`[data-el="${name}"]`);
    const boxes = [...root.querySelectorAll('input[name="type"]')];
    const presets = [...root.querySelectorAll('input[name="preset"]')];

    let chat = { key: 'checkingChat' }; // { key } or { name }
    let start = day();
    let end = day();
    let month = day();
    let picking = false; // true between choosing the first and the second day
    let running = false;
    let stopping = false;
    let notice = null; // { key, kind, extra }
    let progress = null; // { text | key, percent }
    let timer = 0;

    const t = (key) => global.UI.t(key);
    const format = (date) => {
      const locale = global.UI.language === 'fil' ? 'fil' : global.UI.language;
      // Latin digits and the Gregorian calendar, which is what WhatsApp shows
      return date.toLocaleDateString(`${locale}-u-ca-gregory-nu-latn`, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    };

    function summary() {
      if (sameDay(start, end)) {
        if (sameDay(start, day())) return t('todayOnly');
        if (sameDay(start, day(1))) return t('yesterdayOnly');
        return format(start);
      }
      if (sameDay(start, day(1)) && sameDay(end, day())) return t('todayAndYesterday');
      return `${Math.round((end - start) / 86400000) + 1} ${t('daysCount')}`;
    }

    function renderCalendar() {
      const months = t('months');
      $('month').textContent = `${months[month.getMonth()]} ${month.getFullYear()}`;
      const days = $('days');
      days.replaceChildren(
        ...t('weekdays').map((name) => Object.assign(document.createElement('span'), { textContent: name })),
      );
      const first = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
      for (let i = 0; i < first; i++) days.append(document.createElement('i'));
      const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      for (let n = 1; n <= count; n++) {
        const date = new Date(month.getFullYear(), month.getMonth(), n);
        const button = Object.assign(document.createElement('button'), { type: 'button', textContent: n });
        button.classList.toggle('today', sameDay(date, day()));
        button.classList.toggle('edge', sameDay(date, start) || sameDay(date, end));
        button.classList.toggle('within', date > start && date < end);
        button.addEventListener('click', () => pick(date));
        days.append(button);
      }
      $('calHint').textContent = t(picking ? 'calHintEnd' : 'calHintStart');
    }

    function render() {
      $('chat').textContent = chat.name ?? t(chat.key);
      $('state').dataset.state = chat.name ? 'on' : chat.key === 'openWhatsAppFirst' ? 'warn' : 'idle';
      $('summary').textContent = summary();
      $('from').textContent = format(start);
      $('to').textContent = format(end);
      $('download').hidden = running;
      $('download').disabled = !chat.name;
      $('stop').hidden = !running;
      $('stop').disabled = stopping;
      $('stop').textContent = t(stopping ? 'stopping' : 'btnStop');
      $('notice').textContent = notice ? [t(notice.key), notice.extra].filter(Boolean).join(' ') : '';
      $('notice').dataset.kind = notice?.kind || '';
      $('progress').hidden = !progress;
      if (progress) {
        $('progressText').textContent = progress.key ? t(progress.key) : progress.text || '';
        $('percent').textContent = progress.percent == null ? '' : `${progress.percent}%`;
        $('bar').style.width = `${progress.percent || 0}%`;
      }
      if (!$('calendar').hidden) renderCalendar();
    }

    function pick(date) {
      presets.forEach((radio) => (radio.checked = false));
      if (!picking) {
        start = end = date;
        picking = true;
      } else {
        [start, end] = date < start ? [date, start] : [start, date];
        picking = false;
        $('calendar').hidden = true;
      }
      render();
    }

    function usePreset(name) {
      const [from, to] = PRESETS[name];
      start = day(from);
      end = day(to);
      month = day(to);
      picking = false;
      presets.forEach((radio) => (radio.checked = radio.value === name));
      render();
    }

    function finish(next) {
      running = stopping = false;
      progress = null;
      notice = next;
      render();
    }

    presets.forEach((radio) => radio.addEventListener('change', () => usePreset(radio.value)));
    $('range').addEventListener('click', () => {
      $('calendar').hidden = !$('calendar').hidden;
      picking = false;
      month = new Date(end);
      render();
    });
    $('calClose').addEventListener('click', () => {
      $('calendar').hidden = true;
      picking = false;
    });
    for (const [name, step] of [
      ['prev', -1],
      ['next', 1],
    ]) {
      $(name).addEventListener('click', () => {
        month = new Date(month.getFullYear(), month.getMonth() + step, 1);
        renderCalendar();
      });
    }

    $('download').addEventListener('click', async () => {
      const types = Object.fromEntries(boxes.map((box) => [box.value, box.checked]));
      if (!boxes.some((box) => box.checked)) {
        notice = { key: 'selectOneType', kind: 'error' };
        render();
        return;
      }
      const endOfDay = new Date(end);
      endOfDay.setHours(23, 59, 59, 999);
      running = true;
      notice = null;
      progress = { key: 'fetching', percent: null };
      $('calendar').hidden = true;
      render();
      const delivered = await send('START_DOWNLOAD', {
        types,
        startDate: start.getTime(),
        endDate: endOfDay.getTime(),
      });
      if (!delivered) finish({ key: 'openWhatsAppFirst', kind: 'error' });
    });

    $('stop').addEventListener('click', () => {
      stopping = true;
      render();
      send('STOP_DOWNLOAD');
    });

    // the quick button's range is shared by the popup, the dialog and the button itself
    $('scope').addEventListener('change', () => chrome.storage.local.set({ quickScope: $('scope').value }));
    chrome.storage.local.get({ quickScope: 'today' }, (stored) => ($('scope').value = stored.quickScope));

    async function poll() {
      const delivered = await send('GET_STATUS');
      if (!delivered) {
        chat = { key: 'openWhatsAppFirst' };
        render();
      }
    }

    return {
      render,
      /** Every opening starts the same way: photos and documents, today. */
      open() {
        boxes.forEach((box) => (box.checked = DEFAULT_TYPES.includes(box.value)));
        if (!running) notice = null;
        $('calendar').hidden = true;
        usePreset('today');
        poll();
        clearInterval(timer);
        timer = setInterval(poll, 2000); // also notices when another chat is opened
      },
      close() {
        clearInterval(timer);
      },
      /** An event from the page engine. */
      handle(action, data = {}) {
        switch (action) {
          case 'STATUS_RESPONSE':
            chat = !data.ready
              ? { key: 'checkingChat' }
              : data.hasChat
                ? { name: data.chatName || 'WhatsApp' }
                : { key: 'noChat' };
            break;
          case 'DOWNLOAD_STATUS':
            if (running) progress = { key: MESSAGES[data.code], percent: progress?.percent };
            break;
          case 'DOWNLOAD_STARTED':
            running = true;
            progress = { text: `0 / ${data.total}`, percent: 0 };
            break;
          case 'DOWNLOAD_PROGRESS':
            running = true;
            progress = {
              text: `${data.current} / ${data.total}  ${data.fileName || ''}`,
              percent: data.percent,
            };
            break;
          case 'DOWNLOAD_COMPLETE':
            finish({
              key: 'downloadSuccess',
              kind: 'success',
              extra: `(${data.downloaded} / ${data.total})`,
            });
            return;
          case 'DOWNLOAD_CANCELLED':
            // files fetched before stopping are still zipped, and reported as complete afterwards
            finish({ key: 'cancelled', kind: '' });
            return;
          case 'DOWNLOAD_EMPTY':
            finish({ key: 'noMediaFound', kind: 'error' });
            return;
          case 'DOWNLOAD_ERROR':
            finish({ key: MESSAGES[data.code] || 'downloadError', kind: 'error', extra: data.detail });
            return;
          default:
            return;
        }
        render();
      },
    };
  }

  global.WPP_PANEL = { mount };
})(window);
