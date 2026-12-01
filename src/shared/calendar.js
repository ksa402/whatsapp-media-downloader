/**
 * WhatsApp Media Downloader (Lite): the date picker. Months are numbers, every month of a year is
 * one tap away, and the first and last day are picked on the same sheet.
 */

(function (global) {
  'use strict';

  const FIRST_YEAR = 2009; // WhatsApp's first

  const STYLE = `
    .cal { margin: auto; width: 300px; max-width: calc(100% - 16px); max-height: calc(100% - 16px); overflow: auto;
      padding: 12px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); color: var(--ink);
      box-shadow: 0 18px 50px rgba(0, 0, 0, 0.35); }
    .cal::backdrop { background: rgba(10, 12, 18, 0.55); }
    .cal button { font: inherit; color: inherit; background: none; border: 1px solid transparent; border-radius: 8px;
      cursor: pointer; font-variant-numeric: tabular-nums; }
    .cal button:hover:enabled { border-color: var(--accent-text); }
    .cal button:disabled { opacity: 0.35; cursor: default; }
    .cal-ends { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .cal .cal-ends button { display: grid; justify-items: center; padding: 5px; border-color: var(--line); }
    .cal-ends small { color: var(--muted); font-size: 11px; }
    .cal-ends b { font-size: 15px; }
    .cal .cal-ends button[aria-pressed='true'] { border: 2px solid var(--accent);
      background: color-mix(in srgb, var(--accent) 14%, var(--surface)); }
    .cal-bar { display: flex; justify-content: space-between; align-items: center; margin: 10px 0 6px; }
    .cal-bar > span { color: var(--muted); font-size: 12px; font-weight: 650; }
    .cal-year { display: flex; align-items: center; gap: 4px; direction: ltr; }
    .cal-year b { min-width: 44px; text-align: center; font-size: 14px; }
    .cal .cal-year button { width: 28px; height: 28px; border-color: var(--line); font-size: 16px; line-height: 1; }
    .cal-months { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; }
    .cal .cal-months button { height: 30px; background: var(--sunken); font-weight: 600; }
    .cal .cal-months button[aria-pressed='true'] { background: var(--accent); color: var(--accent-ink); }
    .cal-days { display: grid; grid-template-columns: repeat(7, 1fr); row-gap: 2px; margin-top: 10px;
      padding-top: 8px; border-top: 1px solid var(--line); text-align: center; }
    .cal-days span { color: var(--muted); font-size: 11px; }
    .cal .cal-days button { height: 31px; }
    .cal .cal-days button.today { border-color: var(--muted); }
    .cal .cal-days button.between { border-radius: 0; background: color-mix(in srgb, var(--accent) 20%, var(--surface)); }
    .cal .cal-days button[aria-pressed='true'] { background: var(--accent); color: var(--accent-ink); font-weight: 700; }
    .cal-foot { display: flex; gap: 8px; margin-top: 10px; }
    .cal .cal-foot .btn { border-color: var(--line); padding: 7px 14px; }
    .cal .cal-foot .btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
  `;

  const today = () => new Date(new Date().setHours(0, 0, 0, 0));
  /** Day, month and year as numbers, such as 5/12/2026. */
  const numeric = (date) => `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;

  /**
   * options: root (where the sheet lives), t(key), language() → code,
   * onPick(from, to) after every day the user taps
   */
  function create({ root, t, language, onPick }) {
    const dialog = document.createElement('dialog');
    dialog.className = 'cal';
    const style = document.createElement('style');
    style.textContent = STYLE;
    root.append(style, dialog);

    let ends = { from: today(), to: today() };
    let picking = 'from';
    let year = 0;
    let month = 0;

    const element = (tag, props = {}, ...children) => {
      const node = Object.assign(document.createElement(tag), props);
      node.append(...children);
      return node;
    };
    /** A button that redraws the sheet; `key` brings the focus back to it afterwards. */
    const button = (key, text, act, props = {}) => {
      const node = element('button', { type: 'button', ...props }, text);
      node.dataset.key = key;
      node.addEventListener('click', () => {
        act();
        draw();
        dialog.querySelector(`[data-key="${key}"]`)?.focus();
      });
      return node;
    };
    const pressed = (node, on) => {
      node.setAttribute('aria-pressed', String(on));
      return node;
    };

    function show(date) {
      year = date.getFullYear();
      month = date.getMonth();
    }

    function pick(date) {
      if (picking === 'from') {
        ends.from = date;
        if (ends.to < date) ends.to = date;
        picking = 'to'; // the next tap is the last day
      } else if (date < ends.from) {
        ends = { from: date, to: ends.from };
      } else {
        ends.to = date;
      }
      onPick(ends.from, ends.to);
    }

    function days() {
      const grid = element('div', { className: 'cal-days' });
      const locale = `${language().replace('_', '-')}-u-ca-gregory`;
      const weekday = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
      // 1 January 2023 was a Sunday
      for (let i = 1; i <= 7; i++) grid.append(element('span', {}, weekday.format(new Date(2023, 0, i))));
      const blank = new Date(year, month, 1).getDay();
      for (let i = 0; i < blank; i++) grid.append(element('i'));
      const count = new Date(year, month + 1, 0).getDate();
      const now = today();
      for (let day = 1; day <= count; day++) {
        const date = new Date(year, month, day);
        const end = +date === +ends.from || +date === +ends.to;
        const cell = button(`day-${day}`, String(day), () => pick(date), {
          disabled: date > now,
          title: numeric(date),
        });
        cell.classList.toggle('today', +date === +now);
        cell.classList.toggle('between', date > ends.from && date < ends.to);
        grid.append(pressed(cell, end));
      }
      // six weeks always, so the sheet keeps its height from month to month
      for (let i = blank + count; i < 42; i++) grid.append(element('i', { style: 'height: 31px' }));
      return grid;
    }

    function draw() {
      const now = today();
      const endButtons = ['from', 'to'].map((name) => {
        const node = button(name, element('small', {}, t(name)), () => {
          picking = name;
          show(ends[name]);
        });
        node.append(element('b', { dir: 'ltr' }, numeric(ends[name])));
        return pressed(node, picking === name);
      });

      const goTo = (nextYear) => () => {
        year = nextYear;
        if (new Date(year, month, 1) > now) month = now.getMonth();
      };
      const years = element(
        'div',
        { className: 'cal-year' },
        button('previous', '‹', goTo(year - 1), {
          disabled: year <= FIRST_YEAR,
          ariaLabel: String(year - 1),
        }),
        element('b', {}, String(year)),
        button('next', '›', goTo(year + 1), {
          disabled: year >= now.getFullYear(),
          ariaLabel: String(year + 1),
        }),
      );

      const months = Array.from({ length: 12 }, (_, index) =>
        pressed(
          button(`month-${index}`, String(index + 1), () => (month = index), {
            disabled: new Date(year, index, 1) > now,
          }),
          index === month,
        ),
      );

      const todayButton = button(
        'today',
        t('today'),
        () => {
          ends = { from: today(), to: today() };
          picking = 'from';
          show(ends.from);
          onPick(ends.from, ends.to);
        },
        { className: 'btn' },
      );
      const done = element('button', { type: 'button', className: 'btn primary' }, t('calDone'));
      done.addEventListener('click', () => dialog.close());

      dialog.replaceChildren(
        element('div', { className: 'cal-ends' }, ...endButtons),
        element('div', { className: 'cal-bar' }, element('span', {}, t('calMonth')), years),
        element('div', { className: 'cal-months' }, ...months),
        days(),
        element('div', { className: 'cal-foot' }, todayButton, done),
      );
    }

    // a tap outside the sheet closes it, and Escape closes only the sheet, not the panel behind it
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      const inside =
        e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
      if (!inside) dialog.close();
    });
    dialog.addEventListener('keydown', (e) => e.stopPropagation());

    return {
      /** which: 'from' or 'to', the end the user tapped; the first of the two dates is "from". */
      open(which, from, to) {
        ends = { from: new Date(from), to: new Date(to) };
        picking = which;
        show(ends[which]);
        draw();
        dialog.showModal();
        dialog.querySelector(`[data-key="${which}"]`).focus();
      },
      close: () => dialog.close(),
    };
  }

  global.WPP_CALENDAR = { create, numeric };
})(window);
