// Drives the real app on an emulator, in flight mode, and checks what a browser test cannot.
import {_android as android} from 'playwright-core';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const PKG = 'app.mudman.test', OUT = process.env.OUT || 'shots', [dbg, rel] = process.argv.slice(2);
fs.mkdirSync(OUT, {recursive: true});
const adb = (...a) => execFileSync('adb', a, {encoding: 'utf8', maxBuffer: 1 << 28}), sh = c => adb('shell', c), zz = ms => new Promise(r => setTimeout(r, ms));
const shot = n => fs.writeFileSync(`${OUT}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], {maxBuffer: 1 << 28}));
let bad = 0; const R = [];
const ok = (n, c, x = '') => { if (!c) bad++; const l = `${c ? 'PASS' : 'FAIL'} ${n}${x === '' ? '' : ' | ' + String(x).slice(0, 300)}`; R.push(l); console.log(l); };
const nodes = () => { try { sh('uiautomator dump /sdcard/ui.xml'); } catch { return []; } return [...sh('cat /sdcard/ui.xml').matchAll(/<node [^>]*>/g)].map(m => { const g = k => (new RegExp(` ${k}="([^"]*)"`).exec(m[0]) || [, ''])[1]; return {t: g('text') || g('content-desc'), p: g('package'), b: g('bounds').match(/\d+/g).map(Number)}; }); };
async function tap(re, tries = 15) { let n = []; for (let i = 0; i < tries; i++) { n = nodes(); const x = n.find(y => re.test(y.t)); if (x) { sh(`input tap ${(x.b[0] + x.b[2]) >> 1} ${(x.b[1] + x.b[3]) >> 1}`); await zz(1200); return true; } await zz(1000); } console.log('not on screen:', re, n.map(x => x.t).filter(Boolean).slice(0, 40)); return false; }
const top = () => (/topResumedActivity=.*?\s(\S+\/\S+)/.exec(sh('dumpsys activity activities')) || [, '?'])[1];

const home = async () => { for (let i = 0; i < 4 && !top().startsWith(PKG); i++) { sh('input keyevent KEYCODE_BACK'); await zz(1200); } };
const part = async (n, f) => { try { await f(); } catch (e) { ok(n + ' section ran to the end', false, e.message); shot('err-' + n); await home(); } };
const dev = (await android.devices())[0]; dev.setDefaultTimeout(45000);
const attach = async () => { const v = await dev.webView({pkg: PKG}), p = await v.page(); p.setDefaultTimeout(20000); return p; };
const start = async () => { sh(`am start -W -n ${PKG}/.MainActivity`); await zz(3000); };
const goTo = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await zz(700); };
const toast = p => p.evaluate(() => document.querySelector('#toast').textContent);

adb('install', '-r', dbg);
sh('cmd connectivity airplane-mode enable'); await zz(1500);
await start(); let p = await attach(); const errs = [];
p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
console.log('webview', await p.evaluate(() => navigator.userAgent));
ok('opens in flight mode', (await p.evaluate(() => document.querySelector('.hero, h1') && document.body.innerText)).includes('Mud Man'));
shot('01-home');
ok('no offline copy from the website is used', await p.evaluate(async () => (await navigator.serviceWorker?.getRegistrations?.() || []).length === 0));

// every calculator, same answers on the phone as in the tested web version
const E = createRequire(import.meta.url)('../../engine.js');
const sweep = L => JSON.stringify(L.map(c => [c.id, ...[.85, 1, 1.15].map(k => { const v = {}; for (const i of c.i) v[i.k] = typeof i.v === 'number' && i.q !== 'opt' ? i.v * k : i.v && typeof i.v === 'object' ? JSON.parse(JSON.stringify(i.v)) : i.v; const r = c.f(v); return r.e || r.o.map(o => typeof o[2] === 'number' ? +o[2].toPrecision(10) : o[2]); })]));
const phone = await p.evaluate(`(${sweep})(MudEngine.CALCS)`), web = sweep(E.CALCS);
ok('calculator answers match the web version', phone === web, `${E.CALCS.length} calculators x 3 input sets`);

// type into a calculator with the real keyboard, then force-close
await goTo(p, 'calc-hydro'); await p.evaluate(() => { const i = document.querySelector('#app input[data-k]'); i.focus(); i.select(); }); await zz(1200);
sh('input keyevent KEYCODE_DEL'); sh('input text 1.50'); await zz(900); shot('02-calc-keyboard');
const typed = await p.evaluate(() => [document.querySelector('#app input[data-k]').value, document.querySelector('#out')?.innerText]); ok('typing works', typed[0] === '1.50' || typed[0].endsWith('1.50'), typed.join(' => ').replace(/\n/g, ' '));
await p.evaluate(() => document.activeElement.blur()); sh('input keyevent KEYCODE_HOME'); await zz(1500); sh(`am force-stop ${PKG}`); await start(); p = await attach();
p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const S1 = await p.evaluate(() => localStorage.getItem('mudman-v1')); ok('entries survive a force-close', /"hydro"/.test(S1 || '') || /1\.5/.test(S1 || ''));

// back button
await goTo(p, 'calcs'); await goTo(p, 'calc-hydro'); sh('input keyevent KEYCODE_BACK'); await zz(900);
ok('back button goes to the screen before', await p.evaluate(() => location.hash) === '#calcs');

// save a backup through Android's own file picker
await goTo(p, 'calc-hydro');
await p.evaluate(() => { const t = document.querySelector('#app textarea[data-note], #app [data-note]'); t.value = 'æøå CaCl₂ ' + 'x'.repeat(1500000); t.dispatchEvent(new Event('input', {bubbles: true})); }); await zz(1500);
const NK = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mudman-v1')).notes)[0]); console.log('note key', NK);
const has = await p.evaluate(k => (JSON.parse(localStorage.getItem('mudman-v1')).notes[k] || '').length, NK); ok('big entry loaded for the backup test', has > 1e6, has);
await goTo(p, 'setup'); let hs = await p.evaluate(() => !!document.querySelector('[data-act=backup]'));
if (!hs) { await p.evaluate(() => { const a = [...document.querySelectorAll('a')].find(x => /settings/i.test(x.textContent)); a && a.click(); }); await goTo(p, 'home'); const h = await p.evaluate(() => [...document.querySelectorAll('a')].find(x => /settings|backup/i.test(x.textContent))?.getAttribute('href')); await goTo(p, h.slice(1)); }
shot('03-settings'); const setupHash = await p.evaluate(() => location.hash.slice(1));
await p.locator('[data-act=backup]').click(); await zz(2500); shot('04-save-picker');
ok('phone asks where to save the backup', await tap(/^save$/i)); await zz(2000);
let f = sh('ls /sdcard/Download /sdcard/Documents 2>/dev/null'); ok('backup file exists', /mudman-backup.*\.json/.test(f), f.replace(/\n/g, ' '));
adb('pull', '/sdcard/Download/mudman-backup.json', `${OUT}/backup.json`); const B = JSON.parse(fs.readFileSync(`${OUT}/backup.json`, 'utf8'));
ok('backup file is complete', (B.notes[NK] || '').length === has && (B.notes[NK] || '').startsWith('æøå CaCl₂'), fs.statSync(`${OUT}/backup.json`).size + ' bytes'); fs.rmSync(`${OUT}/backup.json`);
// cancelling must not claim success
await p.locator('[data-act=backup]').click(); await zz(2500); for (let i = 0; i < 3 && !top().startsWith(PKG); i++) { sh('input keyevent KEYCODE_BACK'); await zz(1200); } ok('cancelling a save says so', /not saved/i.test(await toast(p)), await toast(p));
// wipe, then restore through the picker
await p.locator('[data-act=wipe]').click(); await zz(300); await p.locator('[data-act=wipe]').click(); await zz(1200);
ok('erase works', await p.evaluate(k => !JSON.parse(localStorage.getItem('mudman-v1')).notes[k], NK));
await goTo(p, setupHash); { const b = await p.locator('#rf').boundingBox(); ok('restore button is on the page', !!b); }
await p.locator('#rf').scrollIntoViewIfNeeded(); await p.locator('#rf').tap().catch(() => p.locator('#rf').click()); await zz(2500); shot('05-restore-picker');
ok('backup can be picked', await tap(/^mudman-backup\.json$/)); await zz(3000);
let back = await p.evaluate(k => (JSON.parse(localStorage.getItem('mudman-v1')).notes[k] || '').length, NK); if (!back) { console.log('after pick:', await toast(p)); shot('05b'); }
ok('restore brings everything back', back === has, back);

await part('manuals', async () => {
// add a PDF manual, draw it, open it in another app
const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 300]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', null, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'], st = 'BT /F1 30 Tf 40 150 Td (Test manual) Tj ET';
objs[3] = `<</Length ${st.length}>>stream\n${st}\nendstream`; let pdf = '%PDF-1.4\n'; const off = []; objs.forEach((o, i) => { off.push(pdf.length); pdf += `${i + 1} 0 obj${o}endobj\n`; }); const x0 = pdf.length; pdf += `xref\n0 6\n0000000000 65535 f \n${off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x0}\n%%EOF`;
fs.writeFileSync('/tmp/testmanual.pdf', pdf); adb('push', '/tmp/testmanual.pdf', '/sdcard/Download/testmanual.pdf'); sh('content call --uri content://media --method scan_volume --arg external_primary || true'); await zz(2000);
await goTo(p, 'docs'); await p.evaluate(() => document.querySelector('[data-addk=man]').scrollIntoView()); await p.locator('label.pk').first().tap().catch(() => p.locator('label.pk').first().click()); await zz(2500); shot('06-pdf-picker');
ok('PDF can be picked', await tap(/^testmanual\.pdf$/)); await zz(1000); await tap(/^(select|open)$/i, 2); await zz(3500);
ok('PDF is listed', await p.evaluate(() => /testmanual/i.test(document.querySelector('#dl')?.innerText || '')), await toast(p));
await p.evaluate(() => document.querySelector('#dl a')?.click()); await zz(4000); shot('07-pdf');
ok('PDF page is drawn', await p.evaluate(() => { const c = document.querySelector('#pv canvas'); if (!c) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 100) n++; return n > 200; }));
await p.evaluate(() => { window.__c = []; const o = Capacitor.nativePromise; }); const docHash = await p.evaluate(() => location.hash);
await p.locator('[data-act=docout]').click(); await zz(3500); shot('08-open-elsewhere'); const t8 = top(), m8 = t8.startsWith(PKG) ? await toast(p) : ''; ok('open in another app hands the PDF over', !t8.startsWith(PKG), t8 + ' ' + m8);
for (let i = 0; i < 3 && !top().startsWith(PKG); i++) { sh('input keyevent KEYCODE_BACK'); await zz(1500); }
ok('handed-over copy is complete', sh(`run-as ${PKG} sh -c 'wc -c cache/shared/*'`).trim().startsWith(String(pdf.length)), sh(`run-as ${PKG} sh -c 'wc -c cache/shared/*'`).trim());
});

await part('timers', async () => {
// copy, timer, screen stays on
await goTo(p, setupHash); await p.locator('[data-act=backupcopy]').click().catch(() => {}); await zz(1500); console.log('copy of 1.5 MB says:', await toast(p));
await goTo(p, 'calc-hydro'); await p.locator('[data-act=copyres]').click(); await zz(800); ok('copy result works', /copied/i.test(await toast(p)), await toast(p));

const th = await p.evaluate(() => 'test-' + MudContent.TESTS.find(t => t.st.some(s => Array.isArray(s))).id); await goTo(p, th);
await p.locator('button[data-tm]').first().click(); await zz(1500); shot('09-timer'); ok('timer starts and counts down', /0:0\d/.test(await p.evaluate(() => document.querySelector('#tm').innerText)));
await p.locator('button[data-tx]').first().click(); await zz(600); ok('timer stops', !(await p.evaluate(() => document.querySelector('#tm').innerText.trim())));
});

await part('screens', async () => {
// look of the other screens, sideways and light
for (const h of ['calcs', 'log', 'chart']) { await goTo(p, h); await p.evaluate(() => scrollTo(0, 0)); await zz(500); shot('10-' + h); }
await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await zz(500); shot('10-chart-bottom');
sh('cmd uimode night no'); await goTo(p, 'home'); await zz(1200); shot('11-light'); const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor), b1 = await bg(); sh('cmd uimode night yes'); await zz(1500); shot('12-dark'); const b2 = await bg();
ok('follows the phone into dark mode while open', b1 === 'rgb(255, 255, 255)' && b2 === 'rgb(11, 15, 20)', b1 + ' > ' + b2);
await goTo(p, setupHash); await p.locator('[data-theme-set=light]').click(); await zz(500); ok('a theme picked in Settings wins', await bg() === 'rgb(255, 255, 255)'); await p.locator('[data-theme-set=auto]').click(); await zz(500); ok('and Follow phone works again', await bg() === 'rgb(11, 15, 20)');
sh('settings put system accelerometer_rotation 0; settings put system user_rotation 1'); await goTo(p, 'calc-hydro'); await zz(2000); shot('13-sideways'); ok('turning the phone keeps your place', await p.evaluate(() => location.hash) === '#calc-hydro'); sh('settings put system user_rotation 0'); await zz(1500);
});

const real = errs.filter(e => !/Not saved\.|Not copied\./.test(e)); // those two are the cancelled save and the oversized copy above
ok('no page errors', real.length === 0, real.join(' || '));

// the version that is actually handed over
if (rel) { adb('uninstall', PKG); adb('install', rel); sh('logcat -c'); await start(); await zz(3000); shot('20-release-home');
  ok('release build opens and responds', top().startsWith(PKG) && await tap(/^calcs$/i) && await tap(/^hydrostatic pressure/i), top()); shot('21-release-calc'); const lc = sh('logcat -d -b crash'); ok('release build does not crash', !lc.includes(PKG), lc.slice(0, 300));
  ok('release build cannot be debugged', !/DEBUGGABLE/.test(sh(`dumpsys package ${PKG}`).split('\n').filter(l => /^\s*flags=/.test(l)).join())); ok('cloud backup is off', !/ALLOW_BACKUP/.test(sh(`dumpsys package ${PKG}`).split('\n').filter(l => /^\s*(pkgF|f)lags=/.test(l)).join())); }
// Checked on the release build, because the test tool itself keeps the screen on while it is attached to the other one.
if (rel) await part('screen-on', async () => { const awake = () => sh('dumpsys window windows').split(/\n(?=\s*Window #)/).filter(b => b.split('\n')[0].includes(PKG)).some(b => /fl=.*KEEP_SCREEN_ON/.test(b));
  const reach = async re => { for (let i = 0; i < 14; i++) { const x = nodes().find(y => re.test(y.t) && y.b[1] > 350 && y.b[3] < 2050 && y.b[3] - y.b[1] > 20); if (x) { sh(`input tap ${(x.b[0] + x.b[2]) >> 1} ${(x.b[1] + x.b[3]) >> 1}`); await zz(1200); return true; } sh('input swipe 500 1500 500 900 500'); await zz(900); } return false; };
  await tap(/^tests$/i); const g1 = await reach(/^rheology and gels/i); await zz(800); const a = awake(), g2 = await reach(/0:10/); ok('reached a timer button', g1 && g2); const b = awake(); shot('22-release-timer'); await zz(13000); const c = awake(); shot('23-release-timer-done');
  ok('screen can sleep normally with no timer', !a); ok('screen stays on while a timer runs', b); ok('and can sleep again when it ends', !c); });
fs.writeFileSync(`${OUT}/results.txt`, R.join('\n') + '\n'); console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
