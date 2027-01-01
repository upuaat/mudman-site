/* Keeps the whole app on the phone. Change V with every release so phones pick up the new files.
   The PDF reader sits in its own cache (P), so it is not downloaded again with each release. */
const V = 'mudman-1.6.2', FILES = ['./', 'index.html', 'engine.js', 'content.js', 'app.js', 'manifest.webmanifest', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-mask.png'];
const P = 'pdfjs-4.10.38', PDF = ['pdf/pdf.min.js', 'pdf/pdf.worker.min.js', 'pdf/fonts/FoxitDingbats.pfb', 'pdf/fonts/FoxitFixed.pfb', 'pdf/fonts/FoxitFixedBold.pfb', 'pdf/fonts/FoxitFixedBoldItalic.pfb', 'pdf/fonts/FoxitFixedItalic.pfb', 'pdf/fonts/FoxitSerif.pfb', 'pdf/fonts/FoxitSerifBold.pfb', 'pdf/fonts/FoxitSerifBoldItalic.pfb', 'pdf/fonts/FoxitSerifItalic.pfb', 'pdf/fonts/FoxitSymbol.pfb', 'pdf/fonts/LiberationSans-Bold.ttf', 'pdf/fonts/LiberationSans-BoldItalic.ttf', 'pdf/fonts/LiberationSans-Italic.ttf', 'pdf/fonts/LiberationSans-Regular.ttf'];
self.addEventListener('install', e => e.waitUntil(Promise.all([
  caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))),
  caches.open(P).then(c => Promise.all(PDF.map(f => c.match(f).then(r => r || c.add(f)))))
]).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => (x.startsWith('mudman-') || x.startsWith('pdfjs-')) && x !== V && x !== P).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const c = n => caches.open(n).then(k => k.match(e.request, {ignoreSearch: true}));
  e.respondWith(c(V).then(r => r || c(P)).then(r => r || fetch(e.request).catch(() => caches.open(V).then(k => k.match('index.html')))));
});
