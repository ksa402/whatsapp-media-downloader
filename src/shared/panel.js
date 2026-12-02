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
  const PRESETS = {
    today: [0, 0],
    yesterday: [1, 1],
    todayAndYesterday: [1, 0],
    last7: [6, 0],
    last30: [29, 0],
  };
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

  const SETUP_URL = 'https://github.com/ksa402/whatsapp-media-downloader#pdf-conversion';
  const STORE_ID = 'ikbcmjgjadgjbegnkhjmfjhnbioolkik';

  const chip = (type, name, value, key, style = '') =>
    `<label class="chip" style="${style}"><input type="${type}" name="${name}" value="${value}" /><span data-t="${key}"></span></label>`;
  // five presets keep the popup's height by sitting side by side, each as wide as its words need
  const PRESET_STYLE = 'flex: 1 1 auto; gap: 4px; padding-inline: 6px; white-space: nowrap';

  const dateField = (name) => `
    <label><small data-t="${name}"></small>
      <button type="button" class="select" data-el="${name}"
        style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; padding-block: 5px">
        <b dir="ltr"></b>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM4 10h16M8 3v4M16 3v4" />
        </svg>
      </button>
    </label>`;

  const markup = (icon, closable) => `
    <header class="head">
      <img src="${icon}" alt="" />
      <div><h1 data-t="title" style="font-size: 14px; line-height: 1.3"></h1></div>
      <input type="checkbox" class="switch" data-el="enabled" />
      <select class="lang" data-ui="lang" aria-label="Language"></select>
      ${closable ? '<button class="lang" type="button" data-el="close" aria-label="Close">✕</button>' : ''}
    </header>
    <div class="state" data-el="state" data-state="idle" role="status"><p data-el="chat"></p></div>
    <main>
      <section>
        <h2 data-t="mediaTypes"></h2>
        <div class="chips" style="font-size: 12px">${TYPES.map(([type, key]) => chip('checkbox', 'type', type, key)).join('')}</div>
        <label class="row" style="margin-top: 6px">
          <span data-t="pdfTitle"></span>
          <input type="checkbox" class="switch" data-el="pdf" />
        </label>
        <p class="notice" data-el="pdfNotice" role="status" hidden>
          <span data-el="pdfText"></span>
          <a class="link" data-el="pdfHelp" data-t="pdfSetup" href="${SETUP_URL}" target="_blank" rel="noopener"></a>
          <small class="hint" data-el="pdfId" dir="ltr"></small>
        </p>
      </section>
      <section>
        <div class="between"><h2 data-t="dateRange"></h2><span class="hint" data-el="summary"></span></div>
        <div class="chips" style="font-size: 12px; display: flex; flex-wrap: wrap; gap: 4px">${Object.keys(
          PRESETS,
        )
          .map((preset) => chip('radio', 'preset', preset, preset, PRESET_STYLE))
          .join('')}</div>
        <div class="range">
          ${dateField('from')}
          ${dateField('to')}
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
   * options: root (element to fill), icon, closable, send(action, data) → Promise<boolean delivered>,
   * askPermission() → Promise<boolean>, only where the browser lets the page ask (the popup)
   */
  function mount({ root, icon, closable = false, send, askPermission }) {
    root.classList.add('dense');
    root.innerHTML = markup(icon, closable);
    const $ = (name) => root.querySelector(`[data-el="${name}"]`);
    const boxes = [...root.querySelectorAll('input[name="type"]')];
    const presets = [...root.querySelectorAll('input[name="preset"]')];

    let chat = { key: 'checkingChat' }; // { key } or { name }
    let start = day();
    let end = day();
    let preset = 'today'; // null once a date is picked by hand
    let running = false;
    let stopping = false;
    let notice = null; // { key, kind, extra }
    let progress = null; // { text | key, percent }
    let timer = 0;
    let pdfProblem = null; // why files cannot be converted: permission, missing, forbidden, host, office

    const t = (key) => global.UI.t(key);
    // the two dates in order, whichever field holds the earlier one
    const period = () => (start <= end ? [start, end] : [end, start]);

    function summary() {
      const [first, last] = period();
      if (sameDay(first, last)) {
        if (sameDay(first, day())) return t('todayOnly');
        if (sameDay(first, day(1))) return t('yesterdayOnly');
        return global.WPP_CALENDAR.numeric(first);
      }
      if (sameDay(first, day(1)) && sameDay(last, day())) return t('todayAndYesterday');
      return `${Math.round((last - first) / 86400000) + 1} ${t('daysCount')}`;
    }

    function renderPdf() {
      $('pdfNotice').hidden = !pdfProblem;
      if (!pdfProblem) return;
      const install = ['missing', 'forbidden', 'host'].includes(pdfProblem);
      $('pdfNotice').dataset.kind = 'error';
      $('pdfText').textContent = t(`pdfStatus_${pdfProblem}`);
      $('pdfHelp').hidden = !install;
      // a copy loaded by hand has its own ID, which the converter's installer asks for
      const id = global.chrome?.runtime?.id;
      $('pdfId').hidden = !install || !id || id === STORE_ID;
      $('pdfId').textContent = id ? `ID: ${id}` : '';
    }

    function render() {
      renderPdf();
      $('enabled').title = $('enabled').ariaLabel = t('enabled');
      $('chat').textContent = chat.name ?? t(chat.key);
      $('state').dataset.state = chat.name ? 'on' : chat.key === 'openWhatsAppFirst' ? 'warn' : 'idle';
      $('summary').textContent = summary();
      for (const [name, date] of [
        ['from', start],
        ['to', end],
      ]) {
        $(name).querySelector('b').textContent = global.WPP_CALENDAR.numeric(date);
      }
      $('download').hidden = running;
      $('download').disabled = !chat.name;
      $('stop').hidden = !running;
      $('stop').disabled = stopping;
      $('stop').textContent = t(stopping ? 'stopping' : 'btnStop');
      const pdf = notice?.pdf;
      const pdfResult = pdf?.notConverted
        ? global.WPP_PDF_PROBLEM(global.UI.language, pdf)
        : pdf?.converted && `${t('pdfConverted')} ${pdf.converted}`;
      $('notice').textContent = notice
        ? [t(notice.key), notice.extra, pdfResult].filter(Boolean).join(' ')
        : '';
      $('notice').dataset.kind = notice?.kind || '';
      $('progress').hidden = !progress;
      if (progress) {
        $('progressText').textContent = progress.key ? t(progress.key) : progress.text || '';
        $('percent').textContent = progress.percent == null ? '' : `${progress.percent}%`;
        $('bar').style.width = `${progress.percent || 0}%`;
      }
    }

    function usePreset(name) {
      const [from, to] = PRESETS[name];
      preset = name;
      start = day(from);
      end = day(to);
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
    const calendar = global.WPP_CALENDAR.create({
      root,
      t,
      language: () => global.UI.language,
      onPick(from, to) {
        [start, end] = [from, to];
        preset = null;
        presets.forEach((radio) => (radio.checked = false));
        render();
      },
    });
    for (const name of ['from', 'to']) {
      $(name).addEventListener('click', () => {
        const [first, last] = period();
        calendar.open(name, first, last);
      });
    }

    $('download').addEventListener('click', async () => {
      const types = Object.fromEntries(boxes.map((box) => [box.value, box.checked]));
      if (!boxes.some((box) => box.checked)) {
        notice = { key: 'selectOneType', kind: 'error' };
        render();
        return;
      }
      const [first, last] = period();
      const endOfDay = new Date(last);
      endOfDay.setHours(23, 59, 59, 999);
      running = true;
      notice = null;
      progress = { key: 'fetching', percent: null };
      render();
      const delivered = await send('START_DOWNLOAD', {
        types,
        startDate: first.getTime(),
        endDate: endOfDay.getTime(),
      });
      if (!delivered) finish({ key: 'openWhatsAppFirst', kind: 'error' });
    });

    $('stop').addEventListener('click', () => {
      stopping = true;
      render();
      send('STOP_DOWNLOAD');
    });

    // the whole extension can be switched off; the page's buttons follow at once
    chrome.storage?.local.get(
      { enabled: true },
      (stored) => ($('enabled').checked = stored.enabled !== false),
    );
    $('enabled').addEventListener('change', () =>
      chrome.storage?.local.set({ enabled: $('enabled').checked }),
    );

    // the quick button's range is shared by the popup, the dialog and the button itself
    // storage is missing until the browser reloads an updated extension: the panel must still appear
    $('scope').addEventListener('change', () => chrome.storage?.local.set({ quickScope: $('scope').value }));
    chrome.storage?.local.get({ quickScope: 'today' }, (stored) => ($('scope').value = stored.quickScope));

    const askConverter = () =>
      global.chrome?.runtime?.sendMessage({ source: 'WPP_PDF_CHECK' }).catch(() => null);

    /** Says why conversion would not work, so it is known before downloading. */
    async function checkPdf() {
      const reply = $('pdf').checked ? await askConverter() : null;
      if (!$('pdf').checked || !reply) pdfProblem = null;
      else if (reply.status !== 'ready') pdfProblem = reply.status;
      else pdfProblem = reply.word && reply.powerpoint ? null : 'office';
      renderPdf();
    }

    function showPdf(on) {
      $('pdf').checked = Boolean(on);
      checkPdf();
    }

    $('pdf').addEventListener('change', async () => {
      pdfProblem = null;
      renderPdf();
      if (!$('pdf').checked) return chrome.storage?.local.set({ pdfConvert: false });
      // asking must be the first thing done with the click, or the browser refuses to ask
      const allowed = askPermission
        ? await askPermission().catch(() => false)
        : (await askConverter())?.status !== 'permission';
      if (!allowed) {
        $('pdf').checked = false;
        // the dialog inside WhatsApp cannot ask: the popup has to, once
        pdfProblem = askPermission ? null : 'permission';
        return renderPdf();
      }
      await chrome.storage?.local.set({ pdfConvert: true });
      checkPdf();
    });
    global.chrome?.storage?.local.get({ pdfConvert: false }, (stored) => showPdf(stored.pdfConvert));
    global.chrome?.storage?.onChanged.addListener((changes) => {
      if (changes.pdfConvert && changes.pdfConvert.newValue !== $('pdf').checked) {
        showPdf(changes.pdfConvert.newValue);
      }
    });

    async function poll() {
      const delivered = await send('GET_STATUS');
      if (!delivered) {
        chat = { key: 'openWhatsAppFirst' };
        render();
      }
    }

    return {
      render,
      /** Every opening ticks photos and documents; the chosen dates stay while the page does. */
      open() {
        boxes.forEach((box) => (box.checked = DEFAULT_TYPES.includes(box.value)));
        if (!running) notice = null;
        // a preset is worked out again, so "today" is still today tomorrow
        if (preset) usePreset(preset);
        render();
        poll();
        if ($('pdf').checked) checkPdf(); // the converter may have been installed meanwhile
        clearInterval(timer);
        timer = setInterval(poll, 2000); // also notices when another chat is opened
      },
      close() {
        calendar.close();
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
          case 'DOWNLOAD_PROGRESS': {
            running = true;
            const doing = data.converting ? `${t('pdfConverting')} ` : '';
            progress = {
              text: `${doing}${data.current} / ${data.total}  ${data.fileName || ''}`,
              percent: data.percent,
            };
            break;
          }
          case 'DOWNLOAD_COMPLETE':
            finish({
              key: 'downloadSuccess',
              kind: data.notConverted ? 'error' : 'success',
              extra: `(${data.downloaded} / ${data.total})`,
              pdf: data,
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
