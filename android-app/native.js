/* Android app only: gives the web app the phone features a browser would normally supply. */
(() => {
'use strict';
const cap = globalThis.Capacitor;
if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
const call = (m, o) => cap.nativePromise('MudNative', m, o || {});
const put = (o, k, v) => Object.defineProperty(o, k, {value: v, configurable: true});

// The files are inside the app, so an offline copy is not needed and could show an old version after an update.
if (navigator.serviceWorker) put(navigator.serviceWorker, 'register', () => Promise.reject(new Error('not used in the app')));
put(navigator, 'standalone', true); // hides the "install this page" advice

// Backup file and mud log: app.js already looks for this hook. The phone asks where to save and confirms it.
globalThis.claude = {use: async n => n === 'downloads' ? {save: o => call('save', {name: o.filename, data: o.data,
  type: /\.csv$/.test(o.filename) ? 'text/csv' : /\.json$/.test(o.filename) ? 'application/json' : 'application/octet-stream'})} : null};
put(navigator, 'clipboard', {writeText: t => call('copy', {text: String(t)})});

// "Open in another app" for manuals. Sent in pieces so that a big PDF does not run the phone out of memory.
const b64 = b => new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(String(r.result).split(',')[1] || ''); r.onerror = () => n(r.error); r.readAsDataURL(b); });
put(navigator, 'canShare', o => !!(o && o.files && o.files.length === 1));
put(navigator, 'share', async o => { const f = o.files[0], N = 786432; // a multiple of 3, so the pieces join cleanly
  for (let i = 0; i === 0 || i < f.size; i += N) await call('piece', {name: f.name, data: await b64(f.slice(i, i + N)), first: i === 0});
  await call('open', {name: f.name, type: f.type || 'application/octet-stream'}); });

// Keep the screen on while a timer runs.
put(navigator, 'wakeLock', {request: async () => { await call('awake', {on: true}); const L = [];
  return {addEventListener: (_, f) => L.push(f), release: async () => { L.forEach(f => f()); await call('awake', {on: false}); }}; }});

// The phone went light or dark while the app was open. A theme picked in Settings still wins.
let look; globalThis.mudDark = on => { if (!look) { look = document.createElement('style'); document.documentElement.append(look); } look.textContent = `:root{color-scheme:${on ? 'dark' : 'light'}}`; };

// Some phones label .json files oddly and would grey out the backup in the file picker, so show all files there.
document.addEventListener('click', e => { if (e.target && e.target.id === 'rf') e.target.accept = '*/*'; }, true);
})();
