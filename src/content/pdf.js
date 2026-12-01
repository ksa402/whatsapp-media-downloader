/**
 * WhatsApp Media Downloader (Lite): sends a Word or PowerPoint file to the converter on this computer
 * (through the background worker) and brings the PDF back. Both travel in pieces of text, which is
 * all that extension messages carry.
 */

(function (global) {
  'use strict';

  const CHUNK = 512 * 1024;
  const TIMEOUT = 6 * 60 * 1000; // the converter itself gives up on a file after 5 minutes
  // after one of these, the rest of the download cannot be converted either
  const FATAL = ['permission', 'missing', 'forbidden', 'host'];

  let port = null;
  let job = null; // { id, parts, timer, done }
  let broken = null; // a fatal answer, remembered until the download ends

  function settle(result) {
    if (!job) return;
    const { id, timer, done } = job;
    job = null;
    clearTimeout(timer);
    done({ id, ...result });
  }

  function drop() {
    const old = port;
    port = null;
    old?.disconnect();
  }

  function fail(code) {
    if (FATAL.includes(code)) broken = code;
    settle({ ok: false, code });
  }

  function receive(message) {
    if (message.type === 'bye') return drop();
    if (message.type === 'error') {
      if (!message.id) drop();
      if (!message.id || message.id === job?.id) fail(message.code);
      return;
    }
    if (message.type !== 'pdf' || message.id !== job?.id) return;
    job.parts.push(Uint8Array.from(atob(message.chunk), (c) => c.charCodeAt(0)));
    if (message.last) settle({ ok: true, pdf: new Blob(job.parts, { type: 'application/pdf' }) });
  }

  function connect() {
    if (port) return;
    port = chrome.runtime.connect({ name: 'wpp-pdf' });
    port.onMessage.addListener(receive);
    port.onDisconnect.addListener(() => {
      port = null;
      fail('host');
    });
  }

  const toText = (bytes) => {
    let binary = '';
    for (let at = 0; at < bytes.length; at += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
    }
    return btoa(binary);
  };

  /** One file at a time. Always resolves: { id, ok, pdf } or { id, ok: false, code }. */
  function convert({ id, ext, blob }) {
    settle({ ok: false, code: 'cancelled' });
    if (broken) return Promise.resolve({ id, ok: false, code: broken });
    return new Promise((done) => {
      const mine = { id, parts: [], done };
      job = mine;
      mine.timer = setTimeout(() => {
        drop(); // the converter is stuck: a new one is started for the next file
        fail('timeout');
      }, TIMEOUT);
      (async () => {
        connect();
        for (let at = 0; at === 0 || at < blob.size; at += CHUNK) {
          const bytes = new Uint8Array(await blob.slice(at, at + CHUNK).arrayBuffer());
          if (job !== mine || !port) return; // stopped meanwhile
          port.postMessage({ type: 'file', id, ext, chunk: toText(bytes), last: at + CHUNK >= blob.size });
        }
      })().catch(() => fail('failed'));
    });
  }

  /** The download is over: the converter closes Word and PowerPoint and ends. */
  function close() {
    broken = null;
    settle({ ok: false, code: 'cancelled' });
    try {
      port?.postMessage({ type: 'bye' });
    } catch {
      drop();
    }
  }

  /** Stop pressed: the file being converted is kept as it is. */
  function abort() {
    settle({ ok: false, code: 'cancelled' });
    drop();
  }

  global.WPP_PDF = { convert, close, abort };
})(window);
