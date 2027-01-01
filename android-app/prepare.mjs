// Copies the web app into www/ for the Android build. The web files themselves are not changed:
// only index.html gets a security policy (the website sends the same one as a header) and native.js.
import fs from 'node:fs';
import path from 'node:path';
const here = import.meta.dirname, root = path.join(here, '..'), out = path.join(here, 'www');
fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(out);
for (const f of ['engine.js', 'content.js', 'app.js', 'manifest.webmanifest', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-mask.png', 'pdf'])
  fs.cpSync(path.join(root, f), path.join(out, f), {recursive: true});
fs.copyFileSync(path.join(here, 'native.js'), path.join(out, 'native.js'));
const csp = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).headers[0].headers
  .find(h => h.key === 'Content-Security-Policy').value.split('; ').filter(d => !d.startsWith('frame-ancestors')).join('; ');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swap = (a, b) => { if (html.split(a).length !== 2) throw new Error('Expected exactly one: ' + a); html = html.replace(a, () => b); };
swap('<meta charset="utf-8">', `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">`);
swap('<script src="engine.js"></script>', '<script src="native.js"></script>\n<script src="engine.js"></script>');
fs.writeFileSync(path.join(out, 'index.html'), html);
const v = /VERSION='([\d.]+)'/.exec(fs.readFileSync(path.join(root, 'app.js'), 'utf8'))[1];
if (!fs.readFileSync(path.join(here, 'android/app/build.gradle'), 'utf8').includes(`versionName "${v}`)) throw new Error('versionName in build.gradle does not match app version ' + v);
console.log('www ready, version', v);
