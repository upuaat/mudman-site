/* The Mud Man: calculation engine.
   Every calculator is one object in CALCS. To add one, copy a small one (try "hydro")
   and change it. All inputs reach f(v) in base units: SG, m, in, m3, L/min, bar, kg, kg/m3, degC, Pa.
   f returns { o:[[label, quantity, value, main?]], w:[[what, working, result]], n:[notes], c:[check text, ok] } */
(function (root) {
'use strict';

/* ---------- units ---------- */
// quantity: metric default, oilfield default, and every unit as [factor, offset] from base
const U = {
  den:  {m:'SG', f:'ppg', u:{'SG':[1],'kg/m³':[1000],'ppg':[8.345404],'psi/ft':[0.4335275],'lb/ft³':[62.42796]}},
  vol:  {m:'m³', f:'bbl', u:{'m³':[1],'L':[1000],'bbl':[6.289811],'US gal':[264.1721]}},
  len:  {m:'m', f:'ft', u:{'m':[1],'ft':[3.28084]}},
  dia:  {m:'in', f:'in', u:{'in':[1],'mm':[25.4]}},
  flow: {m:'L/min', f:'gpm', u:{'L/min':[1],'m³/h':[0.06],'gpm':[0.2641721],'bbl/min':[0.006289811]}},
  prs:  {m:'bar', f:'psi', u:{'bar':[1],'psi':[14.50377],'kPa':[100]}},
  conc: {m:'kg/m³', f:'lb/bbl', u:{'kg/m³':[1],'lb/bbl':[0.350507]}},
  mass: {m:'kg', f:'lb', u:{'kg':[1],'t':[0.001],'lb':[2.204623]}},
  tmp:  {m:'°C', f:'°F', u:{'°C':[1],'°F':[1.8,32]}},
  yp:   {m:'Pa', f:'lb/100ft²', u:{'Pa':[1],'lb/100ft²':[2.088543]}},
  vis:  {m:'cP', f:'cP', u:{'cP':[1]}},
  spd:  {m:'m/min', f:'ft/min', u:{'m/min':[1],'ft/min':[3.28084],'m/s':[1/60]}},
  jet:  {m:'m/s', f:'ft/s', u:{'m/s':[1],'ft/s':[3.28084]}},
  rop:  {m:'m/h', f:'ft/h', u:{'m/h':[1],'ft/h':[3.28084]}},
  cap:  {m:'L/m', f:'bbl/ft', u:{'L/m':[1],'bbl/ft':[0.001917133],'bbl/m':[0.006289811],'m³/m':[0.001],'US gal/ft':[0.08051964]}},
  stk:  {m:'L/stk', f:'bbl/stk', u:{'L/stk':[1],'bbl/stk':[0.006289811],'gal/stk':[0.2641721]}},
  mrate:{m:'kg/min', f:'lb/min', u:{'kg/min':[1],'lb/min':[2.204623]}},
  area: {m:'in²', f:'in²', u:{'in²':[1],'mm²':[645.16]}},
  pow:  {m:'kW', f:'hhp', u:{'kW':[1],'hhp':[1.341022]}},
  force:{m:'N', f:'lbf', u:{'N':[1],'lbf':[0.2248089]}},
  K:    {m:'Pa·sⁿ', f:'lb·sⁿ/100ft²', u:{'Pa·sⁿ':[1],'lb·sⁿ/100ft²':[2.088543]}},
  gl:{m:'g/L',f:'g/L',u:{'g/L':[1],'mg/L':[1000]}}, brix:{m:'°Brix',f:'°Brix',u:{'°Brix':[1]}},
  gel:{m:'Pa',f:'lb/100ft²',u:{'Pa':[0.4788026],'lb/100ft²':[1]}}, mm:{m:'mm',f:'/32 in',u:{'mm':[1],'/32 in':[1.259843]}}, um:{m:'µm',f:'µm',u:{'µm':[1],'mm':[0.001],'in':[3.937008e-5]}}, tq:{m:'kNm',f:'ft·lb',u:{'kNm':[1],'ft·lb':[737.5621]}}, rpm:{m:'rpm',f:'rpm',u:{'rpm':[1]}},
  lrate:{m:'m³/h',f:'bbl/h',u:{'m³/h':[1],'bbl/h':[6.289811],'L/min':[16.666667]}},
  ppm:{m:'ppm',f:'ppm',u:{'ppm':[1]}},
  mt:{m:'MT',f:'MT',u:{'MT':[0.001]}}, mth:{m:'MT/h',f:'MT/h',u:{'MT/h':[0.06]}}, svol:{m:'L',f:'bbl',u:{'L':[1000],'bbl':[6.289811],'m³':[1]}},
  slope:{m:'bar/100 L',f:'psi/bbl',u:{'bar/100 L':[1],'psi/bbl':[23.05916]}}, comp:{m:'×10⁻⁶ /bar',f:'×10⁻⁶ /psi',u:{'×10⁻⁶ /bar':[1],'×10⁻⁶ /psi':[0.06894757]}},
  ml:{m:'mL',f:'mL',u:{'mL':[1]}}, mgl:{m:'mg/L',f:'mg/L',u:{'mg/L':[1]}}, pct:{m:'%',f:'%',u:{'%':[1]}},
  dial:{m:'°',f:'°',u:{'°':[1]}}, min:{m:'min',f:'min',u:{'min':[1]}}, str:{m:'stk',f:'stk',u:{'stk':[1]}},
  spm:{m:'spm',f:'spm',u:{'spm':[1]}}, n32:{m:'/32 in',f:'/32 in',u:{'/32 in':[1]}}, hsi:{m:'hp/in²',f:'hp/in²',u:{'hp/in²':[1]}},
  mlml:{m:'mL/mL',f:'mL/mL',u:{'mL/mL':[1]}}, volt:{m:'V',f:'V',u:{'V':[1]}}, s:{m:'s',f:'s',u:{'s':[1]}},
  num:{m:'',f:'',u:{'':[1]}}
};
const toU = (q, x, unit) => { const c = U[q].u[unit]; return x * c[0] + (c[1] || 0); };
const fromU = (q, x, unit) => { const c = U[q].u[unit]; return (x - (c[1] || 0)) / c[0]; };

function nf(x, sig) {                       // number for people: no false precision, no exponent
  if (x === null || x === undefined || !isFinite(x)) return '–';
  const a = Math.abs(x);
  if (a < 1e-9) return '0';
  let d = sig !== undefined ? Math.max(0, sig - 1 - Math.floor(Math.log10(a)))
    : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 1 : a >= 1 ? 2 : a >= 0.1 ? 3 : Math.min(7, 2 - Math.floor(Math.log10(a)));
  let s = x.toFixed(Math.min(d, 9));
  if (s.includes('.') && a < 1) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (a >= 10000) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  return s;
}
const denf = x => nf(x, 4);

/* ---------- constants ---------- */
const G = 0.0980665;                        // bar per metre at 1.00 SG
const PPB = 2.853010;                       // kg/m3 in 1 lb/bbl
const MM = {Ca:40.078,Mg:24.305,CO3:60.009,HCO3:61.017,S:32.06,Cl:35.453,K:39.098,soda:105.988,bicarb:84.007,lime:74.093,
  gyp:172.17,caustic:39.997,CaCl2:110.98,NaCl:58.443,KCl:74.551,CaBr2:199.89};
const WM = {barite:[4.2,'Barite 4.20'],bar41:[4.1,'Barite 4.10'],caco3:[2.7,'Calcium carbonate 2.70'],hem:[5.05,'Hematite 5.05'],ilm:[4.6,'Ilmenite 4.60'],mn:[4.8,'Manganese tetroxide 4.80']};
const wmOpts = Object.entries(WM).map(([k, a]) => [k, a[1]]);

/* brine density, g/cm3 at 20-25 degC, by wt% */
const TAB = {
  NaCl: [[0,.9982],[1,1.0053],[2,1.0125],[4,1.0268],[6,1.0413],[8,1.0559],[10,1.0707],[12,1.0857],[14,1.1008],[16,1.1162],[18,1.1319],[20,1.1478],[22,1.1640],[24,1.1804],[26,1.1972]],
  KCl: [[0,.9982],[1,1.0046],[2,1.0110],[4,1.0239],[6,1.0369],[8,1.0500],[10,1.0633],[12,1.0768],[14,1.0905],[16,1.1043],[18,1.1185],[20,1.1328],[22,1.1474],[24,1.1623]]
};
const SAT = {NaCl:26, KCl:24, CaCl2:40};
const interp = (t, x) => { let i = 1; while (i < t.length - 1 && t[i][0] < x) i++; const [a, b] = [t[i-1], t[i]]; return a[1] + (b[1]-a[1]) * (x-a[0]) / (b[0]-a[0]); };
const mixRho = (WN, WC) => 0.99707 + 6.504e-3*WN + 7.923e-3*WC + 8.334e-5*WN*WC + 4.395e-5*WN*WN + 4.964e-5*WC*WC;
const brineRho = (salt, w) => salt === 'CaCl2' ? mixRho(0, w) : interp(TAB[salt], w);
const brineW = (salt, r, hi) => solve(w => brineRho(salt, w) - r, 0, hi);   // wt% from density
function solve(f, lo, hi) { let a = f(lo); if (a * f(hi) > 0) return NaN; for (let i = 0; i < 80; i++) { const m = (lo+hi)/2, c = f(m); if (a*c <= 0) hi = m; else { lo = m; a = c; } } return (lo+hi)/2; }

const area = d => Math.PI/4 * d*d * 0.00064516;     // in -> m2
const capL = d => area(d) * 1000;                    // L/m

/* ---------- rheology and hydraulics (API RP 13D, 1995 power-law form; field units inside) ---------- */
const F = {ppg:8.345404, gpm:0.2641721, ft:3.28084, psi:14.50377};
function fricReg(re, n, lam) {
  const a = (Math.log10(n)+3.93)/50, b = (1.75-Math.log10(n))/7, c1 = 3470-1370*n, c2 = 4270-1370*n;
  if (re < c1) return [lam/re, 'laminar'];
  if (re > c2) return [a/Math.pow(re,b), 'turbulent'];
  return [(re-c1)/800*(a/Math.pow(c2,b)-lam/c1)+lam/c1, 'transitional'];
}
function annSec(D2, D1, Lm, Q, sg, na, Ka) {
  const q = Q*F.gpm, W = sg*F.ppg, V = 0.408*q/(D2*D2-D1*D1), g = 144*V/(D2-D1);
  const mu = 100*Ka*Math.pow(g, na-1)*Math.pow((2*na+1)/(3*na), na), re = 928*(D2-D1)*V*W/mu;
  const [f, reg] = fricReg(re, na, 24);
  return {av:V*60/F.ft, re, reg, mu, dp: f*V*V*W/(25.81*(D2-D1))*Lm*F.ft/F.psi};
}
function pipeSec(d, Lm, Q, sg, np, Kp) {
  const q = Q*F.gpm, W = sg*F.ppg, V = 0.408*q/(d*d);
  const mu = 100*Kp*Math.pow(96*V/d, np-1)*Math.pow((3*np+1)/(4*np), np), re = 928*d*V*W/mu;
  const [f, reg] = fricReg(re, np, 16);
  return {v:V*60/F.ft, re, reg, dp: f*V*V*W/(25.81*d)*Lm*F.ft/F.psi};
}
function hbFit(pts) {                       // Herschel-Bulkley least squares, tau0 by scan. pts: [rate, Pa]
  let best = null; const mn = Math.min(...pts.map(p => p[1]));
  for (let i = 0; i <= 400; i++) {
    const t0 = mn*0.999*i/400; let sx=0, sy=0, sxx=0, sxy=0, N=pts.length;
    for (const [g,t] of pts) { const x=Math.log(g), y=Math.log(t-t0); sx+=x; sy+=y; sxx+=x*x; sxy+=x*y; }
    const n=(N*sxy-sx*sy)/(N*sxx-sx*sx), K=Math.exp((sy-n*sx)/N);
    const e=pts.reduce((s,[g,t])=>s+(t-(t0+K*Math.pow(g,n)))**2,0);
    if (!best || e<best.e) best={t0,n,K,e};
  }
  return best;
}

/* ---------- solids ---------- */
function brinePhase(basis, Cl, VW) {        // retort water -> brine volume, with dissolved salt
  if (basis === 'KCl') {
    const w = Cl <= 0 ? 0 : solve(x => x/100*brineRho('KCl',x)*1e6*MM.Cl/MM.KCl - Cl, 0, 24);
    if (isNaN(w)) return {vcw:NaN, rho:NaN, w:NaN};
    const r = brineRho('KCl', w);
    return {vcw: VW*0.9982/((1-w/100)*r), rho: r, w};
  }
  return {vcw: VW*(1+5.88e-8*Math.pow(Cl,1.2)), rho: 1+1.94e-6*Math.pow(Cl,.95)};
}
function wbmSolids(v) {
  const b = brinePhase(v.basis, v.cl, v.vw), vs = 100-b.vcw-v.vo;
  const avg = (100*v.mw-(b.vcw*b.rho+v.vo*v.ro))/vs;
  const lgs = vs*(v.rh-avg)/(v.rh-v.rl), hgs = vs-lgs;
  return {vcw:b.vcw, rho:b.rho, vs, avg, lgs, hgs, ml:10*lgs*v.rl, mh:10*hgs*v.rh};
}
function obmSalt(clom, caom, vw, mode) {    // mg/L whole mud -> wt% in water phase
  let cc = 0, cn = 0, only = '';
  if (mode === 'CaCl2') cc = 1.565*clom;
  else if (mode === 'NaCl') cn = 1.6485*clom;
  else { const clca = 1.769*caom; if (clca >= clom) { cc = 1.565*clom; only = 'CaCl2'; } else { cc = 2.769*caom; cn = 1.6485*(clom-clca); } }
  const W = n => 100/(cc+n+10000*vw);
  let und = 0, n = cn;
  const nmax = c => 26.432-1.0472*c+7.98191e-3*c*c+5.2238e-5*c*c*c;
  if (n > 0 && n*W(n) > Math.max(0, nmax(cc*W(n)))) {  // NaCl beyond solubility stays as a solid
    n = solve(x => x*W(x)-Math.max(0,nmax(cc*W(x))), 0, cn); if (isNaN(n)) n = 0; und = cn-n;
  }
  const WC = cc*W(n), WN = n*W(n), rho = mixRho(WN, WC);
  return {cc, cn, und, WC, WN, rho, vb: 100*vw/(rho*(100-WC-WN)), only};
}
function obmSolids(v) {
  const s = obmSalt(v.clom, v.caom||0, v.vw, v.mode), vs = 100-v.vo-s.vb;
  const avg = (100*v.mw-v.vo*v.ro-s.vb*s.rho)/vs, hgs = vs*(avg-v.rl)/(v.rh-v.rl), lgs = vs-hgs;
  return Object.assign(s, {vs, avg, hgs, lgs, mh:10*hgs*v.rh, ml:10*lgs*v.rl});
}
function pfmf(P, M) {
  let oh=0, co=0, hc=0;
  if (P <= 0) hc = 1220*M;
  else if (2*P < M) { co = 1200*P; hc = 1220*(M-2*P); }
  else if (2*P === M) co = 1200*P;
  else if (P < M) { oh = 340*(2*P-M); co = 1200*(M-P); }
  else oh = 340*M;
  return {oh, co, hc};
}

/* ---------- input shorthand ---------- */
const I = (k, l, q, v, x) => Object.assign({k, l, q, v}, x || {});
const O = (k, l, v, opts, x) => Object.assign({k, l, q:'opt', v, opts}, x || {});
const VOL = I('vol','Mud volume','vol',200,{cur:'vol'}), MW = I('mw','Mud weight','den',1.45,{cur:'mw'});
// Weight material picker. Barite is always reported in metric tons (MT).
const WMI = [O('wm','Weight material','4.2',[['4.2','Barite 4.20 (MT)'],['4.1','Barite 4.10 (MT)'],['2.7','Calcium carbonate 2.70'],['x','Other']]),I('rb','Density of weight material','den',5.05,{when:v=>v.wm==='x',h:'Hematite 5.05, ilmenite 4.60, manganese tetroxide 4.80'})];
const isBar = v => v.wm==='4.2'||v.wm==='4.1', wmv = v => Object.assign({},v,{rb:v.wm==='x'?v.rb:+v.wm});
const wmO = (v,m) => isBar(v)?['Barite','mt',m,1]:['Weight material','mass',m,1], wmT = (v,m) => isBar(v)?`${nf(m)} kg = ${nf(m/1000)} MT`:`${nf(m)} kg`;
const FW = I('fw','Water in mud (retort)','pct',80,{cur:'vw',h:'Only the water phase carries the ions'});
/* Standard tubulars: [group, size name, lb/ft, OD in, ID in]. ID = OD - 2 x wall. Drill collar weight is worked out from the steel area. */
const TUB = [
 ...[['30',309.7,30,28],['20',94,20,19.124],['20',106.5,20,19],['20',133,20,18.73],['18 5/8',87.5,18.625,17.755],['16',65,16,15.25],['16',75,16,15.124],['16',84,16,15.01],
  ['13 3/8',54.5,13.375,12.615],['13 3/8',61,13.375,12.515],['13 3/8',68,13.375,12.415],['13 3/8',72,13.375,12.347],['11 3/4',47,11.75,11],['11 3/4',54,11.75,10.88],['11 3/4',60,11.75,10.772],
  ['10 3/4',40.5,10.75,10.05],['10 3/4',45.5,10.75,9.95],['10 3/4',51,10.75,9.85],['10 3/4',55.5,10.75,9.76],['10 3/4',60.7,10.75,9.66],['10 3/4',65.7,10.75,9.56],['9 7/8',62.8,9.875,8.625],
  ['9 5/8',40,9.625,8.835],['9 5/8',43.5,9.625,8.755],['9 5/8',47,9.625,8.681],['9 5/8',53.5,9.625,8.535],['7 5/8',29.7,7.625,6.875],['7 5/8',33.7,7.625,6.765],['7 5/8',39,7.625,6.625],
  ['7',26,7,6.276],['7',29,7,6.184],['7',32,7,6.094],['7',35,7,6.004],['5 1/2',17,5.5,4.892],['5 1/2',20,5.5,4.778],['5 1/2',23,5.5,4.67],['5',15,5,4.408],['5',18,5,4.276],['4 1/2',11.6,4.5,4],['4 1/2',13.5,4.5,3.92]].map(a=>['csg',...a]),
 ...[['6 5/8',25.2,6.625,5.965],['6 5/8',27.7,6.625,5.901],['5 7/8',23.4,5.875,5.153],['5 7/8',26.3,5.875,5.045],['5 1/2',21.9,5.5,4.778],['5 1/2',24.7,5.5,4.67],['5',19.5,5,4.276],['5',25.6,5,4],['4 1/2',16.6,4.5,3.826],['4 1/2',20,4.5,3.64],['4',14,4,3.34],['3 1/2',13.3,3.5,2.764],['3 1/2',15.5,3.5,2.602]].map(a=>['dp',...a]),
 ...[['5 7/8',57.4,5.875,4],['5 1/2',61.6,5.5,3.25],['5',49.3,5,3],['4 1/2',41,4.5,2.75],['3 1/2',25.3,3.5,2.0625]].map(a=>['hw',...a]),
 ...[['9 1/2',9.5,3],['8 1/4',8.25,2.8125],['8',8,2.8125],['6 3/4',6.75,2.8125],['6 1/2',6.5,2.8125],['6 1/4',6.25,2.8125],['4 3/4',4.75,2.25]].map(a=>['dc',a[0],Math.round(Math.PI/4*(a[1]**2-a[2]**2)*3.3996*10)/10,a[1],a[2]])];
const TUBG = {csg:'Casing and liner',dp:'Drill pipe',hw:'Heavyweight',dc:'Drill collar'};
// The well: shared by Well volumes and by ECD. Depths are measured depth to the bottom of each item.
const WELL = [
 O('ris','There is a marine riser','n',[['n','No'],['y','Yes']],{chk:1,share:'ris',hd:'Riser'}),
 I('rD','Riser ID','dia',19.5,{share:'rD',when:v=>v.ris==='y',h:'Use the ID from your riser data. 21 in risers are usually about 19.5 in'}),
 I('rz','Riser bottom (wellhead depth)','len',350,{share:'rz',when:v=>v.ris==='y',h:'From the rig floor. Casing is taken to start here'}),
 {k:'sec',l:'Hole and casing',q:'rows',share:'sec',card:1,hd:'Hole and casing',pick:['csg'],cols:[['t','Type','opt',null,[['csg','Casing'],['lin','Liner'],['oh','Open hole']]],['D','ID / hole size','dia'],['z','Bottom depth','len'],['top','Liner top','len',r=>r.t==='lin']],
  h:'Put in every casing you have. The app uses the smallest one at each depth. Depths are MD, in any order.',v:[{t:'csg',D:12.347,z:1800},{t:'csg',D:8.535,z:3300},{t:'oh',D:8.5,z:3800}]},
 {k:'pipe',l:'Drill string',q:'rows',share:'pipe',card:1,hd:'Drill string',pick:['dp','hw','dc'],cols:[['od','OD','dia'],['id','ID','dia'],['z','Bottom depth','len']],
  h:'Each pipe size runs from the one above it down to its bottom depth. The deepest is the bit.',v:[{od:5,id:4.276,z:3600},{od:6.5,id:2.8125,z:3800}]}];
const WLAB = {ris:'Riser',csg:'Casing',lin:'Liner',oh:'Open hole'};
function wellGeo(v) {
  const hole=v.sec.slice().sort((a,b)=>a.z-b.z), pipe=v.pipe.slice().sort((a,b)=>a.z-b.z), ris=v.ris==='y', rz=ris?v.rz:0, td=Math.max(...hole.map(r=>r.z),rz), bit=pipe[pipe.length-1].z, mm=x=>nf(x)+' m';
  if(ris&&!(v.rD>0&&v.rz>0)) return {e:'Enter the riser ID and its bottom depth.'};
  for(const r of hole){ if(!(r.D>0&&r.z>0)) return {e:'Every hole and casing row needs an ID and a depth above zero.'}; if(r.t==='lin'&&r.top>=r.z) return {e:`The liner top (${mm(r.top)}) must be above its bottom (${mm(r.z)}).`}; if(ris&&r.z<=rz) return {e:`A ${WLAB[r.t].toLowerCase()} ends at ${mm(r.z)}, above the wellhead at ${mm(rz)}.`}; }
  for(const r of pipe){ if(!(r.z>0)) return {e:'Every pipe row needs a depth above zero.'}; if(r.id>=r.od) return {e:`Pipe ID ${nf(r.id)} in must be smaller than its OD ${nf(r.od)} in.`}; }
  if(pipe.some((r,i)=>i&&r.z===pipe[i-1].z)) return {e:'Two pipe rows end at the same depth.'};
  if(bit>td+1e-6) return {e:`The string reaches ${mm(bit)} but the hole ends at ${mm(td)}. Add or deepen the open hole.`};
  const top=r=>r.t==='lin'?r.top:rz, at=x=>{ if(x<rz) return {t:'ris',D:v.rD}; const c=hole.filter(r=>r.t!=='oh'&&x>=top(r)&&x<r.z).sort((a,b)=>a.D-b.D)[0]; return c||hole.find(r=>r.t==='oh'&&r.z>x); };
  const cut=[...new Set([0,rz,td,...hole.map(r=>r.z),...hole.filter(r=>r.t==='lin').map(r=>r.top),...pipe.map(r=>r.z)])].sort((a,b)=>a-b), seg=[];
  for(let i=1;i<cut.length;i++){ const a=cut[i-1],b=cut[i],m=(a+b)/2,h=at(m),p=pipe.find(r=>r.z>m); if(!h) return {e:`Nothing covers ${mm(a)} to ${mm(b)}. Check the liner top, or add an open hole section.`};
    if(p&&p.od>=h.D) return {e:`The ${nf(p.od)} in pipe does not fit inside the ${nf(h.D)} in ${WLAB[h.t].toLowerCase()} at ${mm(a)}.`};
    const q=seg[seg.length-1],od=p?p.od:0; if(q&&q.t===h.t&&q.D===h.D&&q.d===od) { q.b=b; q.L=b-q.a; } else seg.push({t:h.t,D:h.D,d:od,a,b,L:b-a}); }
  const str=pipe.map((r,i)=>({od:r.od,d:r.id,a:i?pipe[i-1].z:0,b:r.z,L:r.z-(i?pipe[i-1].z:0)}));
  return {ann:seg.filter(x=>x.d),below:seg.filter(x=>!x.d),seg,str,cut,td,bit,ris,rz,rD:v.rD,hole:hole.map(r=>({t:r.t,D:r.D,a:r.t==='oh'?null:top(r),b:r.z}))};
}
/* Particle sizes. A product is known by D10, D50 and D90. Between and beyond them the curve is taken as log-normal. */
const phi = z => { const t=1/(1+.3275911*Math.abs(z)/Math.SQRT2),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-z*z/2); return z>=0?(1+y)/2:(1-y)/2; };
const finer = (p,x) => { const l=Math.log(x/p.m),s=Math.log(l<0?p.m/p.a:p.b/p.m)/1.281552; return phi(l/s); };   // share smaller than x
function blendPsd(mix){ const T=sum(mix,p=>p.c/p.r),F=x=>sum(mix,p=>p.c/p.r/T*finer(p,x)),Q=q=>Math.exp(solve(l=>F(Math.exp(l))-q,Math.log(.01),Math.log(1e5))); return {F,Q}; }
const API100 = {20:852.5,35:506.25,40:426.25,50:301.25,60:253,70:213.5,80:180.5,100:151.25,120:127,140:107.25,170:90.25,200:75.75,230:63.5,270:53.5,325:45.25,400:38.25};   // middle of each API RP 13C band, um
const segName = x => `${WLAB[x.t]} ${nf(x.a)} to ${nf(x.b)} m`;
const AM = 'Amoco Drilling Fluids Manual (1994)', A1 = 'API RP 13B-1', A2 = 'API RP 13B-2', MB = 'Mass and volume balance', ST = 'Reaction stoichiometry';
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const sackIn = I('sk','Sack / big bag size','mass',25);

const isBulk = p => !!p&&(p.bulk||/barite|baryte/i.test(p.n));
const GROUPS = [['mw','Mud weight and pits'],['well','Well volumes and pumps'],['rheo','Rheology and hydraulics'],['wbm','WBM chemistry and solids'],
  ['obm','OBM chemistry and solids'],['cont','Contaminant treatment'],['brine','Brines'],['loss','Losses and LCM'],['prod','Products, volumes and solids control']];

const CALCS = [
/* ================= MUD WEIGHT ================= */
{id:'weightup',g:'mw',n:'Weight up',d:'Weight material and volume gain to raise mud weight',s:MB,
 i:[VOL,O('fix','Volume above is','start',[['start','what I have now'],['end','the final volume I need']]),MW,I('mw2','Target mud weight','den',1.55),...WMI,I('sk','Sack / big bag size','mass',1000,{when:v=>!isBar(v)})],
 f(v){ v=wmv(v); const vs = v.fix==='end' ? v.vol*(v.rb-v.mw2)/(v.rb-v.mw) : v.vol, dv = vs*(v.mw2-v.mw)/(v.rb-v.mw2), m = dv*v.rb*1000, vf = vs+dv;
  if (v.mw2<=v.mw) return {e:'The target must be above the current mud weight. To go lighter use Cut back.'};
  if (v.rb<=v.mw2) return {e:'The weight material must be denser than the target mud weight.'};
  const back=(vs*v.mw*1000+m)/(vf*1000);
  return {o:[wmO(v,m),['Per volume of starting mud','conc',m/vs],...(isBar(v)?[]:[['Sacks / big bags','num',m/v.sk]]),['Volume increase','vol',dv],['Starting volume','vol',vs],['Final volume','vol',vf]],
   w:[...(v.fix==='end'?[['Starting volume',`${nf(v.vol)} × (${v.rb} − ${denf(v.mw2)}) ÷ (${v.rb} − ${denf(v.mw)})`,`${nf(vs)} m³`]]:[]),['Volume added',`${nf(vs)} × (${denf(v.mw2)} − ${denf(v.mw)}) ÷ (${v.rb} − ${denf(v.mw2)})`,`${nf(dv)} m³`],['Mass',`${nf(dv,4)} × ${v.rb} × 1000`,wmT(v,m)]],
   c:[`Mass balance: (${nf(vs*v.mw*1000)} + ${nf(m)}) kg ÷ ${nf(vf)} m³ = ${denf(back)} SG`,Math.abs(back-v.mw2)<1e-6]}; }},
{id:'cutback',g:'mw',n:'Cut back',d:'Base fluid needed to lower mud weight',s:MB,
 i:[VOL,O('fix','Volume above is','start',[['start','what I have now'],['end','the final volume I need']]),I('mw','Mud weight','den',1.55,{cur:'mw'}),I('mw2','Target mud weight','den',1.45),I('rd','Diluent density','den',1.03,{h:'Water 1.00, seawater 1.03, base oil about 0.80'})],
 f(v){ if(v.mw2>=v.mw) return {e:'The target must be below the current mud weight.'}; if(v.rd>=v.mw2) return {e:'The diluent must be lighter than the target.'};
  const r=(v.mw-v.mw2)/(v.mw2-v.rd), vs=v.fix==='end'?v.vol/(1+r):v.vol, d=vs*r, vf=vs+d, back=(vs*v.mw+d*v.rd)/vf;
  return {o:[['Diluent','vol',d,1],['Starting volume','vol',vs],['Final volume','vol',vf],['Dilution','pct',100*d/vs]],
  w:[['Ratio',`(${denf(v.mw)} − ${denf(v.mw2)}) ÷ (${denf(v.mw2)} − ${denf(v.rd)})`,nf(r,4)],['Diluent',`${nf(vs)} × ${nf(r,4)}`,`${nf(d)} m³`]],
  c:[`Mass balance: blend = ${denf(back)} SG`,Math.abs(back-v.mw2)<1e-6]}; }},
{id:'blend',g:'mw',n:'Blend fluids',d:'Density of up to six fluids mixed, and contamination from tank dead volume',s:MB,
 i:[{k:'fl',l:'Fluids',q:'rows',cols:[['v','Volume','vol'],['r','Density','den']],v:[{v:50,r:2.1},{v:1,r:1.67}]}],
 f(v){ const t=sum(v.fl,x=>x.v), m=sum(v.fl,x=>x.v*x.r); if(!(t>0)) return {e:'Enter at least one volume.'};
  return {o:[['Blend density','den',m/t,1],['Total volume','vol',t],['Total mass','mass',m*1000],...v.fl.map((x,i)=>[`Fluid ${i+1} share by volume`,'pct',100*x.v/t])],
  w:[['Mass',v.fl.map(x=>`${nf(x.v)} × ${denf(x.r)}`).join(' + '),`${nf(m)} t`],['Density',`${nf(m)} ÷ ${nf(t)}`,`${denf(m/t)} SG`]],
  n:['Assumes volumes add. Brines of different salts can shrink a little on mixing, or react. Check compatibility before you blend.']}; }},
{id:'hydro',g:'mw',n:'Hydrostatic pressure',d:'Pressure from a mud column, and overbalance',s:'P = 0.0980665 × SG × TVD',
 i:[MW,I('tvd','True vertical depth','len',2500,{cur:'tvd'}),I('pp','Pore pressure gradient (EMW)','den',1.3)],
 f(v){ const p=G*v.mw*v.tvd, pp=G*v.pp*v.tvd; return {o:[['Hydrostatic pressure','prs',p,1],['Pore pressure','prs',pp],['Overbalance','prs',p-pp]],
  w:[['Hydrostatic',`0.0980665 × ${denf(v.mw)} × ${nf(v.tvd)}`,`${nf(p)} bar`],['Pore',`0.0980665 × ${denf(v.pp)} × ${nf(v.tvd)}`,`${nf(pp)} bar`]],
  n:p<pp?['Underbalanced: hydrostatic is below pore pressure.']:[],c:[`Oilfield form: 0.052 × ${nf(v.mw*F.ppg)} ppg × ${nf(v.tvd*F.ft)} ft = ${nf(0.052*v.mw*F.ppg*v.tvd*F.ft)} psi against ${nf(p*F.psi)} psi`,Math.abs(0.052*v.mw*F.ppg*v.tvd*F.ft/(p*F.psi)-1)<.002]}; }},
{id:'emw',g:'mw',n:'FIT / LOT',d:'Pressure and volume to reach a target FIT, or EMW from a test',s:'P = (EMW − MW) × 0.0980665 × TVD. Compressibility from the mud make-up, as used in published leak-off models',
 i:[O('m','What do you need?','p',[['p','Pressure for a target'],['e','EMW from a test']],{seg:1}),I('mw','Static mud weight in the hole','den',1.45,{cur:'mw',h:'For OBM use the downhole static weight (ESD) if you have it. It can differ from the pit weight'}),
  I('tg','Target FIT (EMW)','den',1.75,{when:v=>v.m==='p'}),I('p','Surface pressure at the end of the test','prs',60,{when:v=>v.m==='e'}),I('tvd','Shoe TVD','len',1800),
  O('ob','Mud type','wbm',[['wbm','WBM'],['obm','OBM']],{seg:1}),I('ww','Water in mud (retort)','pct',85,{when:v=>v.ob==='wbm'&&v.cm==='est'}),I('oo','Oil in mud (retort)','pct',60,{when:v=>v.ob==='obm'&&v.cm==='est'}),I('ow','Water in mud (retort)','pct',18,{when:v=>v.ob==='obm'&&v.cm==='est'}),
  I('V','Mud volume being pressured','vol',100,{h:'Everything closed in: string plus annulus, if you pump down both'}),
  O('cm','Compressibility','est',[['est','Estimate from mud'],['csg','From casing test']],{seg:1}),I('cv','Casing test: volume pumped','svol',0.25,{when:v=>v.cm==='csg'}),I('cp','Casing test: pressure reached','prs',70,{when:v=>v.cm==='csg'}),I('cV','Casing test: mud volume','vol',95,{when:v=>v.cm==='csg'})],
 f(v){ if(v.m==='p'&&v.tg<=v.mw) return {e:'The target must be above the static mud weight.'};
  const o=v.ob==='obm'?v.oo:0,w=v.ob==='obm'?v.ow:v.ww; if(v.cm==='est'&&o+w>100) return {e:'Oil and water add to more than 100 %.'};
  const A=14.50377,co=5*A,cw=3*A,cs=.2*A,mix=(o,w)=>(o*co+w*cw+(100-o-w)*cs)/100, c=v.cm==='csg'?v.cv/v.cV/v.cp*1e6:mix(o,w);   // ×10⁻⁶ per bar
  const p=v.m==='p'?(v.tg-v.mw)*G*v.tvd:v.p,e=v.mw+p/(G*v.tvd),q=c*1e-6*v.V*p,sl=.1/(c*1e-6*v.V);
  const vol=['Mud to pump, about','svol',q,1],rest=[['Pressure rise','slope',sl],[v.cm==='csg'?'Mud and casing compressibility':'Mud compressibility','comp',c],['Pressure at shoe','prs',G*v.mw*v.tvd+p]];
  return {o:v.m==='p'?[['Surface pressure needed','prs',p,1],vol,['Increase over mud weight','den',v.tg-v.mw],...rest]:[['Equivalent mud weight','den',e,1],vol,['Increase over mud weight','den',e-v.mw],...rest],
  w:[v.m==='p'?['Pressure',`(${denf(v.tg)} − ${denf(v.mw)}) × 0.0980665 × ${nf(v.tvd)}`,`${nf(p)} bar`]:['EMW',`${denf(v.mw)} + ${nf(v.p)} ÷ (0.0980665 × ${nf(v.tvd)})`,`${denf(e)} SG`],
   v.cm==='csg'?['Compressibility',`${nf(v.cv*1000)} L ÷ ${nf(v.cV)} m³ ÷ ${nf(v.cp)} bar`,`${nf(c)} ×10⁻⁶ per bar`]:['Compressibility',`${o?`${o/100} × 72.5 + `:''}${w/100} × 43.5 + ${nf((100-o-w)/100)} × 2.9`,`${nf(c)} ×10⁻⁶ per bar`],
   ['Volume',`${nf(c)} ×10⁻⁶ × ${nf(v.V)} × ${nf(p)}`,`${nf(q*1000)} L`]],
  c:[`Back again: ${denf(v.mw)} + ${nf(p)} ÷ (0.0980665 × ${nf(v.tvd)}) = ${denf(e)} SG`,v.m==='e'||Math.abs(e-v.tg)<1e-9],
  n:['Mud type does not change the surface pressure. It changes how much you pump to get there, and how fast the pressure builds.',
   v.cm==='est'&&v.ob==='obm'?`A WBM with the same solids would need about ${nf(mix(0,o+w)*1e-6*v.V*p*1000)} L. The more oil in the ratio, the more you pump.`:'',
   v.cm==='est'?'The volume is for the mud alone. Casing stretch, surface lines and open hole add to it, so expect to pump more. Use From casing test for a better figure.':'',
   v.ob==='obm'?'Circulate the OBM even and break the gels first. Gelled mud can hold back pressure, so the shoe sees less than the gauge suggests.':'',
   'Plot pressure against volume as you pump. If the line bends over before the target, stop: that is leak-off. The programme sets the limit, not this page.'].filter(Boolean)}; }},
{id:'slug',g:'mw',n:'Slug',d:'Slug volume to pull a dry string',s:'Pressure balance (U-tube)',
 i:[MW,I('sw','Slug weight','den',1.75),I('dry','Dry pipe wanted','len',60),I('id','Drill pipe ID','dia',4.276)],
 f(v){ if(v.sw<=v.mw) return {e:'The slug must be heavier than the mud.'}; const c=capL(v.id)/1000, L=v.dry*v.mw/(v.sw-v.mw), vs=L*c;
  return {o:[['Slug volume','vol',vs,1],['Slug length in pipe','len',L],['Pit gain from U-tube','vol',v.dry*c]],
  w:[['Pipe capacity',`π/4 × (${v.id} × 0.0254)²`,`${nf(c*1000)} L/m`],['Slug length',`${nf(v.dry)} × ${denf(v.mw)} ÷ (${denf(v.sw)} − ${denf(v.mw)})`,`${nf(L)} m`],['Volume',`${nf(L)} × ${nf(c*1000)} ÷ 1000`,`${nf(vs)} m³`]],
  c:[`Balance: slug side ${nf(G*L*v.sw)} bar = mud side ${nf(G*(L+v.dry)*v.mw)} bar`,Math.abs(L*v.sw-(L+v.dry)*v.mw)<1e-6],n:['Lengths are vertical. In a deviated string use the TVD of the pipe the slug sits in.']}; }},
{id:'pit',g:'mw',n:'Pit volume',d:'Rectangular or cylindrical tank from a level reading',s:'Geometry',
 i:[O('t','Tank shape','rect',[['rect','Rectangular'],['vc','Upright cylinder'],['hc','Lying cylinder']]),I('L','Length (or diameter if upright)','len',6),I('W','Width (or diameter if lying)','len',3),I('H','Total depth','len',3),I('h','Fluid depth','len',2.1),MW],
 f(v){ let a,full; if(v.t==='rect'){a=v.L*v.W*v.h;full=v.L*v.W*v.H;} else if(v.t==='vc'){a=Math.PI/4*v.L**2*v.h;full=Math.PI/4*v.L**2*v.H;}
  else {const r=v.W/2,h=Math.min(v.h,v.W);a=v.L*(r*r*Math.acos((r-h)/r)-(r-h)*Math.sqrt(Math.max(0,2*r*h-h*h)));full=Math.PI*r*r*v.L;}
  if(a>full*1.0001) return {e:'Fluid depth is more than the tank depth.'};
  return {o:[['Volume in tank','vol',a,1],['Room left','vol',full-a],['Full volume','vol',full],['Weight of fluid','mass',a*v.mw*1000],...(v.t!=='hc'?[['Volume per cm of level','vol',a/v.h/100]]:[])],
  w:[['Volume',v.t==='rect'?`${nf(v.L)} × ${nf(v.W)} × ${nf(v.h)}`:v.t==='vc'?`π/4 × ${nf(v.L)}² × ${nf(v.h)}`:'segment area × length',`${nf(a)} m³`]]}; }},

/* ================= WELL ================= */
{id:'volumes',g:'well',n:'Well volumes and strokes',d:'Hole, string and annulus volumes, lag and circulation time',s:'Geometry',
 i:[...WELL,I('wash','Open-hole washout','pct',0,{hd:'Pits, pumps and washout',h:'Adds to the area of the open hole only. Leave 0 if the hole size is calipered'}),I('pit','Active pit volume','vol',60),I('po','Pump output','stk',19.6),I('q','Flow rate','flow',2000,{cur:'q'})],
 f(v){ const g=wellGeo(v); if(g.e) return g; const k=x=>x.t==='oh'?1+v.wash/100:1, an=g.ann.map(r=>(area(r.D)*k(r)-area(r.d))*r.L), A=sum(an,x=>x), S=sum(g.str,r=>area(r.d)*r.L), B=sum(g.below,r=>area(r.D)*k(r)*r.L), R=sum(g.ann.filter(x=>x.t==='ris'),r=>(area(r.D)-area(r.d))*r.L), q=v.q/1000, tot=A+S+v.pit, st=x=>x*1000/v.po;
  return {o:[['Annulus volume','vol',A,1],['String volume','vol',S,1],['Hole volume, pipe in','vol',A+S+B],...(R?[['Of which riser annulus','vol',R]]:[]),...(B?[['Below the bit','vol',B]]:[]),['Total circulating volume','vol',tot],['Bottoms-up time','min',A/q],['Bottoms-up strokes','str',st(A)],['Surface-to-bit time','min',S/q],['Surface-to-bit strokes','str',st(S)],['Full circulation time','min',tot/q],['Full circulation strokes','str',st(tot)],
   ...g.ann.map((r,i)=>[`Annular velocity, section ${i+1}`,'spd',q/(area(r.D)*k(r)-area(r.d))])],
  w:[...g.ann.map((r,i)=>[`Section ${i+1}: ${segName(r)}`,`π/4 × (${r.D}²${k(r)!==1?` × ${nf(k(r))}`:''} − ${r.d}²) × 0.00064516 × ${nf(r.L)}`,`${nf(an[i])} m³`]),...g.str.map(r=>[`String ${nf(r.a)} to ${nf(r.b)} m`,`π/4 × ${r.d}² × 0.00064516 × ${nf(r.L)}`,`${nf(area(r.d)*r.L)} m³`]),['Bottoms up',`${nf(A)} × 1000 ÷ ${nf(v.q)}`,`${nf(A/q)} min`]],
  well:Object.assign(g,{vol:an}),
  n:[g.ris?'If the riser booster is running, the riser turns over faster than this shows.':'',B?'The hole below the bit is not in the bottoms-up or circulating figures.':''].filter(Boolean),
  c:(()=>{ const all=sum(g.seg,r=>area(r.D)*k(r)*r.L),steel=sum(g.str,r=>area(r.od)*r.L); return [`Empty hole ${nf(all)} m³ − closed-end pipe ${nf(steel)} m³ = ${nf(all-steel)} m³, against annulus ${nf(A)}${B?` + below bit ${nf(B)}`:''}`,Math.abs(all-steel-A-B)<1e-6*all]; })()}; }},
{id:'pump',g:'well',n:'Pump output',d:'Triplex or duplex output per stroke',s:'Liner geometry',
 i:[O('t','Pump','tri',[['tri','Triplex, single acting'],['du','Duplex, double acting']]),I('d','Liner diameter','dia',6.5),I('L','Stroke length','dia',12),I('rod','Rod diameter (duplex)','dia',0),I('e','Volumetric efficiency','pct',97),I('spm','Pump speed','spm',100)],
 f(v){ const c=0.016387064, o=(v.t==='tri'?3*Math.PI/4*v.d**2*v.L:Math.PI/4*v.L*2*(2*v.d**2-v.rod**2))*c*v.e/100;
  return {o:[['Output','stk',o,1],['Flow rate','flow',o*v.spm]],w:[['Output',v.t==='tri'?`3 × π/4 × ${v.d}² × ${v.L} × 0.016387 × ${v.e/100}`:`2 × π/4 × (2 × ${v.d}² − ${v.rod}²) × ${v.L} × 0.016387 × ${v.e/100}`,`${nf(o)} L/stk`],['Flow',`${nf(o)} × ${v.spm}`,`${nf(o*v.spm)} L/min`]],
   c:v.t==='tri'?[`Field form 0.000243 × d² × L × eff = ${nf(.000243*v.d**2*v.L*v.e/100,4)} bbl/stk against ${nf(o*.006289811,4)}`,Math.abs(.000243*v.d**2*v.L*v.e/100/(o*.006289811)-1)<.003]:undefined}; }},
{id:'capacity',g:'well',n:'Capacity and annular velocity',d:'Pipe, hole and annulus per metre, for one section',s:'Geometry',
 i:[I('D','Hole / casing ID','dia',12.25),I('od','Pipe OD','dia',5.5),I('id','Pipe ID','dia',4.778),I('L','Length','len',1000),I('q','Flow rate','flow',3500,{cur:'q'})],
 f(v){ if(v.od>=v.D||v.id>=v.od) return {e:'Check the diameters: hole ID > pipe OD > pipe ID.'}; const h=capL(v.D),o=capL(v.od),i=capL(v.id);
  return {o:[['Annular velocity','spd',v.q/(h-o),1],['Annulus capacity','cap',h-o],['Pipe capacity','cap',i],['Open hole capacity','cap',h],['Closed-end displacement','cap',o],['Steel displacement (plain pipe)','cap',o-i],['Annulus volume','vol',(h-o)*v.L/1000],['Pipe volume','vol',i*v.L/1000]],
  w:[['Hole',`π/4 × (${v.D} × 0.0254)² × 1000`,`${nf(h)} L/m`],['Annulus',`${nf(h)} − ${nf(o)}`,`${nf(h-o)} L/m`],['Velocity',`${nf(v.q)} ÷ ${nf(h-o)}`,`${nf(v.q/(h-o))} m/min`]],n:['Steel displacement ignores tool joints. Use the pipe tally or data book figure for trip sheets.']}; }},
{id:'idcap',g:'well',n:'ID from volume per length',d:'Work back to a pipe or hole ID from L/m, bbl/ft or a measured volume',s:'Geometry',
 i:[O('m','What do you know?','cap',[['cap','Volume per length'],['tot','Volume and length']],{seg:1}),I('cap','Volume per length','cap',36.9,{when:v=>v.m==='cap'}),I('vol','Volume','vol',110,{when:v=>v.m==='tot'}),I('L','Length','len',3000,{when:v=>v.m==='tot'}),O('p','There is pipe inside (annulus)','n',[['n','No'],['y','Yes']],{chk:1}),I('od','OD of the pipe inside','dia',5,{when:v=>v.p==='y'})],
 f(v){ if(v.m==='tot'&&!(v.L>0)) return {e:'Length must be above zero.'}; const c=v.m==='cap'?v.cap:v.vol*1000/v.L,o=v.p==='y'?v.od:0; if(!(c>0)) return {e:'The volume per length must be above zero.'}; const D=Math.sqrt(c/1000*4/Math.PI+(o*.0254)**2)/.0254,near=TUB.slice().sort((a,b)=>Math.abs(a[4]-D)-Math.abs(b[4]-D))[0];
  return {o:[['Inside diameter','dia',D,1,D.toFixed(3),'in'],['Inside diameter','dia',D,1,(D*25.4).toFixed(1),'mm'],['Volume per length','cap',c]],
  w:[...(v.m==='tot'?[['Volume per length',`${nf(v.vol)} × 1000 ÷ ${nf(v.L)}`,`${nf(c)} L/m`]]:[]),['ID',`√(${nf(c,5)} ÷ 1000 × 4 ÷ π${o?` + (${o} × 0.0254)²`:''}) ÷ 0.0254`,`${D.toFixed(3)} in`]],
  c:[`Back again: ${nf(capL(D),5)}${o?` − ${nf(capL(o),5)}`:''} = ${nf(capL(D)-capL(o),5)} L/m`,Math.abs(capL(D)-capL(o)-c)<1e-6*c],
  n:[Math.abs(near[4]-D)<.03?`Closest standard size: ${near[1]} in, ${near[2]} lb/ft ${TUBG[near[0]].toLowerCase()}, ID ${near[4]} in.`:'No standard tubular has an ID within 0.03 in of this. That is normal for open hole or a worn or tapered string.']}; }},
{id:'trip',g:'well',n:'Trip fill',d:'Fill volume per stand and expected totals',s:'Geometry',
 i:[I('n','Stands to pull','num',20),I('L','Stand length','len',28.5),I('od','Pipe OD','dia',5),I('id','Pipe ID','dia',4.276),O('m','Pulling','dry',[['dry','Dry (open ended)'],['wet','Wet (pipe full, not returned)']]),I('po','Pump output','stk',19.6),I('tj','Tool joint allowance','pct',8)],
 f(v){ const o=capL(v.od),i=capL(v.id),d=(o-i)*(1+v.tj/100)+(v.m==='wet'?i:0),p=d*v.L/1000;
  return {o:[['Fill per stand','vol',p,1],['Fill for all stands','vol',p*v.n],['Strokes per stand','str',p*1000/v.po]],w:[['Displacement',`(${nf(o)} − ${nf(i)}) × ${nf(1+v.tj/100)}${v.m==='wet'?' + '+nf(i):''}`,`${nf(d)} L/m`],['Per stand',`${nf(d)} × ${v.L} ÷ 1000`,`${nf(p)} m³`]],n:['Use the measured displacement for your pipe if you have it. The tool joint allowance is a rough figure.']}; }},
{id:'pill',g:'well',n:'Balanced pill',d:'Pill volume and displacement to spot across an interval',s:'Geometry',
 i:[I('H','Interval to cover','len',150),I('D','Hole ID','dia',8.5),I('od','Pipe OD','dia',5),I('id','Pipe ID','dia',4.276),I('B','Bit / pipe end depth (MD)','len',3500),I('ex','Excess','pct',10)],
 f(v){ const a=capL(v.D)-capL(v.od),i=capL(v.id); if(a<=0) return {e:'Pipe OD must be smaller than hole ID.'}; const V=v.H*(a+i)*(1+v.ex/100)/1000,h=V*1000/(a+i),disp=(v.B-h)*i/1000;
  return {o:[['Pill volume','vol',V,1],['Displace with','vol',disp],['Height, pipe in','len',h],['Height after pulling pipe','len',V*1000/capL(v.D)]],w:[['Annulus + pipe',`${nf(a)} + ${nf(i)}`,`${nf(a+i)} L/m`],['Pill',`${nf(v.H)} × ${nf(a+i)} × ${nf(1+v.ex/100)} ÷ 1000`,`${nf(V)} m³`],['Displacement',`(${nf(v.B)} − ${nf(h)}) × ${nf(i)} ÷ 1000`,`${nf(disp)} m³`]],n:['Assumes one pipe size from surface to the pill and equal heights inside and outside.']}; }},

/* ================= RHEOLOGY ================= */
{id:'rheology',g:'rheo',n:'Rheology from dial readings',d:'PV, YP, LSYP, n, K and a flow curve',s:'API RP 13D; Fann 35 with R1 B1 F1',
 i:[['r600',600,62],['r300',300,39],['r200',200,30],['r100',100,20],['r6',6,7],['r3',3,6]].map(a=>I(a[0],a[1]+' rpm','dial',a[2],{cur:a[0]})),
 f(v){ const pv=v.r600-v.r300,yp=v.r300-pv,y=x=>x*0.4788026,ls=2*v.r3-v.r6,n=3.32*Math.log10(v.r600/v.r300),K=.511*v.r300/Math.pow(511,n),na=.657*Math.log10(v.r100/v.r3),Ka=.511*v.r100/Math.pow(170.2,na);
  const R=[600,300,200,100,6,3],d=[v.r600,v.r300,v.r200,v.r100,v.r6,v.r3]; if(d.some(x=>!(x>0))) return {e:'All six readings are needed and must be above zero.'};
  const bad=d.some((x,i)=>i&&x>d[i-1]),pts=R.map((r,i)=>[1.70267*r,.511*d[i]]),hb=hbFit(pts);
  return {o:[['Plastic viscosity','vis',pv,1],['Yield point','yp',y(yp),1],['Apparent viscosity','vis',v.r600/2],['Low-shear yield point (2 × θ3 − θ6)','yp',y(ls)],['n, pipe (600/300)','num',n],['K, pipe','K',K],['n, annulus (100/3)','num',na],['K, annulus','K',Ka],['Herschel-Bulkley τ₀','yp',hb.t0],['Herschel-Bulkley n','num',hb.n],['Herschel-Bulkley K','K',hb.K]],
  w:[['PV',`${v.r600} − ${v.r300}`,`${nf(pv)} cP`],['YP',`${v.r300} − ${nf(pv)}`,`${nf(yp)} lb/100ft² × 0.4788 = ${nf(y(yp))} Pa`],['LSYP',`2 × ${v.r3} − ${v.r6}`,`${nf(ls)} lb/100ft² = ${nf(y(ls))} Pa`],['n pipe',`3.32 × log(${v.r600} ÷ ${v.r300})`,nf(n,3)],['n annulus',`0.657 × log(${v.r100} ÷ ${v.r3})`,nf(na,3)]],
  n:[bad?'Readings should fall as speed falls. One of these does not: check for a misread, a slipping bob or barite sag in the cup.':'',yp<0?'Negative YP: check the 600 and 300 readings.':''].filter(Boolean),flow:{pts,hb,pv,yp}}; }},
{id:'hydraulics',g:'rheo',n:'ECD and hydraulics',d:'Annular loss, ECD, string and bit pressure by section',s:'API RP 13D (1995) power-law method',
 i:[Object.assign({},MW,{hd:'Mud and flow'}),I('q','Flow rate','flow',2000,{cur:'q'}),I('tvd','TVD at bit','len',2500,{cur:'tvd'}),...[['r600',600,62],['r300',300,39],['r100',100,20],['r3',3,6]].map(a=>I(a[0],a[1]+' rpm','dial',a[2],{cur:a[0]})),...WELL,I('tfa','Bit TFA','area',0.7,{hd:'Bit and cuttings'}),I('cut','Cuttings in annulus','pct',0,{h:'By volume, density 2.60. Leave 0 for clean mud'})],
 f(v){ const g=wellGeo(v); if(g.e) return g;
  const na=.657*Math.log10(v.r100/v.r3),Ka=5.11*v.r100/Math.pow(170.2,na),np=3.32*Math.log10(v.r600/v.r300),Kp=5.11*v.r600/Math.pow(1022,np); if(!(na>0&&np>0)) return {e:'Check the dial readings: 600 must exceed 300, and 100 must exceed 3.'};
  const A=g.ann.map(r=>annSec(r.D,r.d,r.L,v.q,v.mw,na,Ka)),P=g.str.map(r=>pipeSec(r.d,r.L,v.q,v.mw,np,Kp)),apl=sum(A,x=>x.dp),pl=sum(P,x=>x.dp),q=v.q*F.gpm,bit=v.mw*F.ppg*q*q/(10858*v.tfa**2)/F.psi;
  const rm=v.mw*(1-v.cut/100)+2.6*v.cut/100,ecd=rm+apl/(G*v.tvd);
  return {o:[['ECD at bit','den',ecd,1],['Annular pressure loss','prs',apl],['Bottomhole circulating pressure','prs',G*ecd*v.tvd],['Drill string loss','prs',pl],['Bit pressure loss','prs',bit],['Estimated standpipe pressure','prs',apl+pl+bit],
   ...A.flatMap((x,i)=>[[`${segName(g.ann[i])}: velocity (${x.reg})`,'spd',x.av],[`${segName(g.ann[i])}: loss`,'prs',x.dp]])],
  w:[['n, K annulus',`0.657 × log(${v.r100} ÷ ${v.r3}); 5.11 × ${v.r100} ÷ 170.2ⁿ`,`${nf(na,3)}; ${nf(Ka,3)}`],...A.map((x,i)=>[segName(g.ann[i]),`Re ${nf(x.re)}, ${x.reg}`,`${nf(x.dp)} bar`]),...(v.cut?[['Mud with cuttings',`${denf(v.mw)} × ${1-v.cut/100} + 2.60 × ${v.cut/100}`,`${denf(rm)} SG`]]:[]),['ECD',`${denf(rm)} + ${nf(apl)} ÷ (0.0980665 × ${nf(v.tvd)})`,`${denf(ecd)} SG`]],
  n:[...(g.ris?['Booster flow in the riser is not included.']:[]),'Planning estimate: concentric pipe, no rotation, tool joints, MWD/motor loss, surface lines or downhole temperature and pressure effects. Use your hydraulics software and PWD for decisions near the limit.']}; }},
{id:'bit',g:'rheo',n:'Bit hydraulics',d:'TFA, pressure loss, jet velocity, HSI and impact force',s:'Standard nozzle equation, Cd 0.95',
 i:[MW,I('q','Flow rate','flow',2000,{cur:'q'}),I('n','Number of nozzles','num',5),I('z','Nozzle size','n32',14),I('D','Bit size','dia',8.5)],
 f(v){ const t=v.n*Math.PI/4*(v.z/32)**2,q=v.q*F.gpm,W=v.mw*F.ppg,dp=W*q*q/(10858*t*t),vj=.3208*q/t,hp=dp*q/1714,im=W*q*vj/1932;
  return {o:[['Bit pressure loss','prs',dp/F.psi,1],['TFA','area',t],['Jet velocity','jet',vj/F.ft],['HSI','hsi',hp/(Math.PI/4*v.D**2)],['Hydraulic power at bit','pow',hp/1.341022],['Impact force','force',im/.2248089]],
  w:[['TFA',`${v.n} × π/4 × (${v.z} ÷ 32)²`,`${nf(t,4)} in²`],['Pressure loss',`${nf(W)} ppg × ${nf(q)}² gpm ÷ (10858 × ${nf(t,4)}²)`,`${nf(dp)} psi = ${nf(dp/F.psi)} bar`]]}; }},
{id:'cci',g:'rheo',n:'Hole cleaning (CCI)',d:'Carrying capacity index for near-vertical hole',s:'Robinson CCI, as in AADE-04-DF-HO-42',
 i:[MW,I('pv','Plastic viscosity','vis',23,{cur:'pv'}),I('yp','Yield point','yp',7.66,{cur:'yp'}),I('q','Flow rate','flow',2000,{cur:'q'}),I('D','Hole ID (largest)','dia',8.535),I('od','Pipe OD','dia',5)],
 f(v){ const yp=v.yp*2.088543,n=3.322*Math.log10((2*v.pv+yp)/(v.pv+yp)),K=Math.pow(511,1-n)*(v.pv+yp),av=v.q/(capL(v.D)-capL(v.od)),c=K*av*F.ft*v.mw*F.ppg/4e5; if(v.od>=v.D) return {e:'Pipe OD must be smaller than hole ID.'};
  return {o:[['Carrying capacity index','num',c,1],['Annular velocity','spd',av],['K (effective cP)','num',K],['Velocity for CCI = 1','spd',av/c],['Flow rate for CCI = 1','flow',v.q/c]],
  w:[['n',`3.322 × log((2 × ${v.pv} + ${nf(yp)}) ÷ (${v.pv} + ${nf(yp)}))`,nf(n,3)],['K',`511^(1 − ${nf(n,3)}) × (${v.pv} + ${nf(yp)})`,nf(K)],['CCI',`${nf(K)} × ${nf(av*F.ft)} ft/min × ${nf(v.mw*F.ppg)} ppg ÷ 400 000`,nf(c)]],
  n:[c>=1?'1 or more: good cleaning expected, cuttings should have sharp edges.':c<=.5?'0.5 or less: poor cleaning expected, cuttings rounded and small.':'Between 0.5 and 1: marginal.','Valid only to about 25° inclination. In higher-angle hole, flow rate, rotation and wiper practice govern.']}; }},
{id:'cuttings',g:'rheo',n:'Cuttings generated',d:'Drilled rock volume, mass and annular loading',s:'Geometry',
 i:[I('D','Bit size','dia',12.25),I('rop','Rate of penetration','rop',30),I('L','Interval drilled','len',500),I('por','Porosity','pct',15),I('rg','Rock grain density','den',2.6),I('q','Flow rate','flow',3500,{cur:'q'})],
 f(v){ const a=area(v.D),s=a*(1-v.por/100),r=s*v.rop,Q=v.q*.06; return {o:[['Drilled solids, interval','vol',s*v.L,1],['Solids mass, interval','mass',s*v.L*v.rg*1000],['Gross hole volume','vol',a*v.L],['Solids per hour','vol',r],['Annular loading, no slip','pct',100*r/(Q+r)]],
  w:[['Solids per metre',`π/4 × (${v.D} × 0.0254)² × ${1-v.por/100}`,`${nf(s,4)} m³/m`],['Interval',`${nf(s,4)} × ${nf(v.L)}`,`${nf(s*v.L)} m³`]],n:['Real annular loading is higher than this because cuttings slip.']}; }},

/* ================= WBM ================= */
{id:'pfmf',g:'wbm',n:'Alkalinity: Pf and Mf',d:'Estimate hydroxyl, carbonate and bicarbonate',s:A1,t:'alkalinity',
 i:[I('pf','Pf','ml',0.4,{cur:'pf',h:'mL of 0.02 N (N/50) acid per mL filtrate'}),I('mf','Mf, total acid to pH 4.3','ml',1.6,{cur:'mf'})],
 f(v){ if(v.mf<v.pf) return {e:'Mf is the total acid, Pf included, so it cannot be less than Pf.'}; const r=pfmf(v.pf,v.mf),c=v.pf<=0?'Pf = 0':2*v.pf<v.mf?'2Pf < Mf':2*v.pf===v.mf?'2Pf = Mf':v.pf<v.mf?'2Pf > Mf':'Pf = Mf';
  return {o:[['Bicarbonate HCO₃⁻','mgl',r.hc,1],['Carbonate CO₃²⁻','mgl',r.co,1],['Hydroxyl OH⁻','mgl',r.oh]],
  w:[['Case',c,''],...(r.oh?[['OH⁻',v.pf<v.mf?`340 × (2 × ${v.pf} − ${v.mf})`:`340 × ${v.mf}`,`${nf(r.oh)} mg/L`]]:[]),...(r.co?[['CO₃²⁻',2*v.pf>v.mf?`1200 × (${v.mf} − ${v.pf})`:`1200 × ${v.pf}`,`${nf(r.co)} mg/L`]]:[]),...(r.hc?[['HCO₃⁻',`1220 × (${v.mf} − 2 × ${v.pf})`,`${nf(r.hc)} mg/L`]]:[])],
  n:[v.mf>5&&v.mf>4*v.pf?'Mf is above 5 and more than 4 × Pf: suspect carbonate contamination. Confirm on the Garrett Gas Train before treating.':'','Organic thinners, starch and polymers take up acid in the Mf range, so Mf can read far too high. Garrett Gas Train is the better number.'].filter(Boolean)}; }},
{id:'chloride',g:'wbm',n:'Chloride titration',d:'Chlorides, with NaCl and KCl equivalents',s:A1,t:'chloride',
 i:[I('ag','Silver nitrate used','ml',4.6),O('N','Silver nitrate strength','282',[['282','0.282 N (1 mL = 10 000 mg)'],['0282','0.0282 N (1 mL = 1000 mg)']]),I('s','Filtrate volume','ml',1)],
 f(v){ const k=v.N==='282'?10000:1000,c=v.ag*k/v.s; return {o:[['Chloride','mgl',c,1],['If all NaCl','mgl',c*1.6485],['If all KCl','conc',c*MM.KCl/MM.Cl/1000]],w:[['Cl⁻',`${v.ag} × ${k} ÷ ${v.s}`,`${nf(c)} mg/L`],['As NaCl',`${nf(c)} × 1.6485`,`${nf(c*1.6485)} mg/L`],['As KCl',`${nf(c)} × 2.1028 ÷ 1000`,`${nf(c*MM.KCl/MM.Cl/1000)} kg/m³ of filtrate`]],
  n:[v.N==='0282'&&c>10000?'Above 10 000 mg/L use the 0.282 N solution.':'','Silver nitrate also titrates bromide. After any NaBr or CaBr₂ contact the result reads high as chloride.'].filter(Boolean)}; }},
{id:'hardness',g:'wbm',n:'Hardness, calcium and magnesium',d:'From the two EDTA titrations',s:A1,t:'hardness',
 i:[I('th','EDTA, total hardness','ml',1.2),I('ca','EDTA, calcium','ml',0.8),I('s','Filtrate volume','ml',1)],
 f(v){ if(v.ca>v.th) return {e:'Calcium EDTA cannot be more than total hardness EDTA.'}; const t=400*v.th/v.s,c=400*v.ca/v.s,m=243*(v.th-v.ca)/v.s;
  return {o:[['Calcium Ca²⁺','mgl',c,1],['Magnesium Mg²⁺','mgl',m],['Total hardness as Ca²⁺','mgl',t]],w:[['Total hardness',`400 × ${v.th} ÷ ${v.s}`,`${nf(t)} mg/L`],['Calcium',`400 × ${v.ca} ÷ ${v.s}`,`${nf(c)} mg/L`],['Magnesium',`243 × (${v.th} − ${v.ca}) ÷ ${v.s}`,`${nf(m)} mg/L`]],n:['Uses 0.01 M EDTA (1 mL = 400 mg/L Ca²⁺ on a 1 mL sample).'],c:[`Magnesium by the 0.6 rule: (${nf(t)} − ${nf(c)}) × 0.6 = ${nf((t-c)*.6)} mg/L`,Math.abs((t-c)*.6-m)<=.03*m+1]}; }},
{id:'lime',g:'wbm',n:'Excess lime in WBM',d:'Undissolved lime from Pm and Pf',s:A1,
 i:[I('pm','Pm','ml',4,{cur:'pm'}),I('pf','Pf','ml',0.8,{cur:'pf'}),I('fw','Water in mud (retort)','pct',80,{cur:'vw'})],
 f(v){ const x=.742*(v.pm-v.fw/100*v.pf); return {o:[['Excess lime','conc',Math.max(0,x),1]],w:[['Lime',`0.742 × (${v.pm} − ${v.fw/100} × ${v.pf})`,`${nf(x)} kg/m³`]],c:[`Field form: 0.26 × (Pm − Fw × Pf) = ${nf(.26*(v.pm-v.fw/100*v.pf))} lb/bbl`,true]}; }},
{id:'mbt',g:'wbm',n:'Methylene blue (MBT)',d:'Bentonite equivalent and drilled solids split',s:A1,t:'mbt',
 i:[I('mb','Methylene blue used','ml',5),I('s','Mud sample','ml',2),I('lgs','Low-gravity solids (from retort)','conc',150,{cur:'lgskg'}),I('r','Drilled solids CEC ÷ bentonite CEC','num',0.11,{h:'0.11 is the usual 1:9 assumption. Use a measured value if you have one'})],
 f(v){ const c=v.mb/v.s,b=14.25*c,ben=Math.max(0,(b-v.r*v.lgs)/(1-v.r)),ds=Math.max(0,v.lgs-ben); return {o:[['Bentonite equivalent','conc',b,1],['Methylene blue capacity','mlml',c],['Bentonite, estimated','conc',ben],['Drilled solids, estimated','conc',ds],['Drilled solids ÷ bentonite','num',ben>0?ds/ben:NaN]],
  w:[['Capacity',`${v.mb} ÷ ${v.s}`,`${nf(c)} mL/mL`],['Bentonite equivalent',`14.25 × ${nf(c)}`,`${nf(b)} kg/m³ (5 × ${nf(c)} = ${nf(5*c)} lb/bbl)`],['Bentonite',`(${nf(b)} − ${v.r} × ${nf(v.lgs)}) ÷ (1 − ${v.r})`,`${nf(ben)} kg/m³`]],n:['The split is an estimate. In polymer muds with no added gel, read the whole MBT as reactive drilled clay.']}; }},
{id:'retortwbm',g:'wbm',n:'Retort solids, WBM',d:'Salt-corrected LGS and HGS',s:AM+' §5; brine table for KCl',t:'retort',bar:1,
 i:[I('mw','Mud weight','den',1.45,{cur:'mw'}),I('vw','Retort water','pct',78,{cur:'vw'}),I('vo','Retort oil / lubricant / glycol','pct',2,{cur:'vo'}),I('cl','Chloride in filtrate','mgl',72000,{cur:'cl'}),O('basis','Main salt','KCl',[['KCl','KCl'],['NaCl','NaCl / seawater']]),I('ro','Oil phase density','den',0.84),I('rh','Weight material density','den',4.2),I('rl','Low-gravity solids density','den',2.6)],
 f(v){ if(v.vw+v.vo>=100) return {e:'Water and oil already add to 100 % or more.'}; const r=wbmSolids(v); if(isNaN(r.vcw)) return {e:'Chloride is above KCl saturation. Choose NaCl, or check the titration.'};
  const back=(r.vcw*r.rho+v.vo*v.ro+r.lgs*v.rl+r.hgs*v.rh)/100;
  return {o:[['Low-gravity solids','pct',r.lgs,1],['High-gravity solids','pct',r.hgs,1],['LGS','conc',r.ml],['HGS','conc',r.mh],['Corrected solids','pct',r.vs],['Brine phase','pct',r.vcw],['Brine density','den',r.rho],['Average solids density','den',r.avg]],
  w:[['Brine volume',v.basis==='NaCl'?`${v.vw} × (1 + 5.88×10⁻⁸ × ${nf(v.cl)}^1.2)`:`${v.vw} × 0.9982 ÷ ((1 − salt fraction) × ${denf(r.rho)})`,`${nf(r.vcw)} %`],['Corrected solids',`100 − ${nf(r.vcw)} − ${v.vo}`,`${nf(r.vs)} %`],['Average density',`(100 × ${denf(v.mw)} − ${nf(r.vcw)} × ${denf(r.rho)} − ${v.vo} × ${v.ro}) ÷ ${nf(r.vs)}`,denf(r.avg)],['LGS',`${nf(r.vs)} × (${v.rh} − ${denf(r.avg)}) ÷ (${v.rh} − ${v.rl})`,`${nf(r.lgs)} %`]],
  n:[r.lgs<0||r.hgs<-.05?'A negative result means the inputs disagree. A 1 % retort error moves LGS by about 2 %. Recheck mud weight, retort volume and entrained air.':'',v.vo>0?'Glycol boils over with the water and oil, so in a glycol mud the retort oil and water readings are both approximate.':''].filter(Boolean),
  c:[`Rebuild the density: ${denf(back)} SG against ${denf(v.mw)} measured`,Math.abs(back-v.mw)<1e-6],bar:[['Brine',r.vcw],['Oil',v.vo],['LGS',r.lgs],['HGS',r.hgs]]}; }},
{id:'kcl',g:'wbm',n:'KCl level and top-up',d:'KCl from the strip meter or centrifuge, and brine or big bags to reach target',s:ST+'; strip range from the maker\'s data; KCl brine density table at 20 °C',t:'potassium',
 i:[O('m','How did you measure potassium?','rq',[['rq','Strip meter'],['cent','Centrifuge'],['k','K⁺ known']],{seg:1}),
  I('rd','Meter reading, K⁺','gl',0.55,{when:v=>v.m==='rq',h:'As shown on the display, before dilution is allowed for'}),I('da','Filtrate taken','ml',1,{when:v=>v.m==='rq'}),I('db','Made up to','ml',100,{when:v=>v.m==='rq',h:'1 mL made up to 100 mL is the 100:1 dilution'}),
  I('cc','KCl from calibration curve','conc',105,{when:v=>v.m==='cent'}),I('cf','Filtrate in the tube','ml',7,{when:v=>v.m==='cent',h:'7 mL means undiluted'}),
  I('k','Potassium K⁺ in filtrate','mgl',55000,{cur:'k',when:v=>v.m==='k'}),I('cl','Chloride in filtrate','mgl',60000,{cur:'cl'}),I('tg','Target KCl in water phase','conc',140),VOL,FW,
  O('ad','How will you add KCl?','br',[['br','Neat brine'],['bb','Big bags']],{seg:1}),I('rk','KCl brine density','den',1.15,{when:v=>v.ad==='br'}),I('bb','Big bag size','mass',1000,{when:v=>v.ad==='bb'})],
 f(v){ const X=MM.KCl/MM.K,c=v.m==='rq'?v.rd*v.db/v.da*X:v.m==='cent'?v.cc*7/v.cf:v.k*X/1000,k=c*1000/X,rest=v.cl-k*MM.Cl/MM.K,Vw=v.vol*v.fw/100,br=v.ad==='br',low=c<v.tg,w=solve(x=>x/100*brineRho('KCl',x)*1000-c,0,24);
  if(v.m==='rq'&&v.db<v.da) return {e:'The made-up volume cannot be less than the filtrate taken.'}; if(v.m==='cent'&&v.cf>7) return {e:'The tube takes 7 mL of filtrate at most.'};
  const wb=br?brineW('KCl',v.rk,24):0,cb=wb*v.rk*10; if(br&&!(wb>0)) return {e:'KCl brine lies between 1.00 and about 1.16 SG at 20 °C. Check the density.'}; if(br&&cb<=v.tg) return {e:`This brine holds only ${nf(cb)} kg/m³ of KCl. It cannot lift the mud to ${nf(v.tg)}.`};
  const Vb=br&&low?Vw*(v.tg-c)/(cb-v.tg):0,m=low?br?Vb*cb:(v.tg-c)*Vw:0;
  return {o:[['KCl in water phase','conc',c,1],...(br?[['Neat KCl brine to add','vol',Vb,1]]:[['KCl to add','mass',m,1],['Big bags','num',m/v.bb]]),['Potassium K⁺ in filtrate','mgl',k],['KCl, if the only salt','pct',w],...(br?[['KCl in that brine','mass',m],['KCl per volume of brine','conc',cb],['Mud volume after','vol',v.vol+Vb]]:[]),['Chloride not from KCl','mgl',rest]],
  w:[...(v.m==='rq'?[['Dilution',`${v.db} ÷ ${v.da}`,`${nf(v.db/v.da)} times`],['K⁺ in filtrate',`${v.rd} g/L × ${nf(v.db/v.da)} × 1000`,`${nf(k)} mg/L`]]:v.m==='cent'?[['Dilution',`7 ÷ ${v.cf}`,`${nf(7/v.cf)} times`]]:[]),['KCl',v.m==='cent'?`${nf(v.cc)} × ${nf(7/v.cf)}`:`${nf(k)} × 1.9068 ÷ 1000`,`${nf(c)} kg/m³`],['Water phase',`${nf(v.vol)} × ${v.fw/100}`,`${nf(Vw)} m³`],
   ...(br?[['KCl in the brine',`${nf(wb)} % × ${denf(v.rk)} × 10`,`${nf(cb)} kg/m³`]]:[]),...(low?[['To add',br?`${nf(Vw)} × (${nf(v.tg)} − ${nf(c)}) ÷ (${nf(cb)} − ${nf(v.tg)})`:`(${nf(v.tg)} − ${nf(c)}) × ${nf(Vw)}`,br?`${nf(Vb)} m³`:`${nf(m)} kg`]]:[]),['Other chloride',`${nf(v.cl)} − ${nf(k)} × 0.9068`,`${nf(rest)} mg/L`]],
  c:br&&low?[`After adding: (${nf(c)} × ${nf(Vw)} + ${nf(cb)} × ${nf(Vb)}) ÷ ${nf(Vw+Vb)} = ${nf((c*Vw+cb*Vb)/(Vw+Vb))} kg/m³`,Math.abs((c*Vw+cb*Vb)/(Vw+Vb)-v.tg)<1e-6]:undefined,
  n:[low?'':'Already at or above target. Nothing to add.',v.m==='rq'&&(v.rd<.25||v.rd>1.2)?`The strips read 0.25 to 1.20 g/L. This is outside that, so do not use the result. Dilute ${v.rd>1.2?'more':'less'} and repeat.`:'',rest<-.05*v.cl?'More potassium than chloride accounts for: another potassium source (K₂CO₃, KOH, formate), a dilution slip or a test error.':rest>10000?'A good deal of the chloride is not from KCl. Do not run KCl on chlorides alone.':'',Vb?`The brine adds ${nf(100*Vb/v.vol)} % volume. It dilutes polymers, glycol and mud weight, so treat those too.`:'','KCl figures are per volume of water phase, the way filtrate tests report it.'].filter(Boolean)}; }},
{id:'glycol',g:'wbm',n:'Glycol by refractometer',d:'Brix of the retort liquid to % glycol, with your own calibration curve',s:'Calibration curve × retort liquid fraction',t:'glycol',blank:1,
 plot(v){ const ok=x=>typeof x==='number'&&isFinite(x),p=v.cal.filter(q=>ok(q.x)&&ok(q.y)).sort((a,b)=>a.x-b.x); if(p.length<2||p.some((q,i)=>i&&(q.x===p[i-1].x||q.y<=p[i-1].y))) return null; const x=v.bx,z=p.length-1; if(!ok(x)||x<p[0].x||x>p[z].x) return {p}; let i=1; while(i<z&&p[i].x<x) i++; return {p,x,y:p[i-1].y+(p[i].y-p[i-1].y)*(x-p[i-1].x)/(p[i].x-p[i-1].x)}; },
 i:[I('bx','Brix of the retort liquid','brix',null),{k:'cal',l:'Your calibration curve',q:'rows',share:'gly',keep:1,h:'Saved on this phone. Make a new one for a new glycol or refractometer.',cols:[['x','Reading','brix'],['y','Glycol by volume','pct']],v:[{x:null,y:null},{x:null,y:null},{x:null,y:null}]},I('liq','Retort liquid in mud','pct',80,{cur:'vw',h:'Water and glycol together, as read in the receiver. Leave out any oil'}),I('tg','Target glycol in mud','pct',3),VOL],
 f(v){ const p=v.cal.slice().sort((a,b)=>a.x-b.x); if(p.length<2) return {e:'Enter at least two calibration points.'}; if(p.some((q,i)=>i&&q.x===p[i-1].x)) return {e:'Two calibration points have the same reading.'}; if(p.some((q,i)=>i&&q.y<=p[i-1].y)) return {e:'Glycol should rise with the reading at every calibration point. Check the curve.'};
  if(v.bx<p[0].x||v.bx>p[p.length-1].x) return {e:`The reading is outside your curve (${nf(p[0].x)} to ${nf(p[p.length-1].x)} °Brix). Add a standard that covers it.`};
  let i=1; while(i<p.length-1&&p[i].x<v.bx) i++; const a=p[i-1],b=p[i],g=a.y+(b.y-a.y)*(v.bx-a.x)/(b.x-a.x),m=g*v.liq/100,add=m<v.tg?v.vol*(v.tg-m)/(100-v.tg):0;
  const N=p.length,mx=p.reduce((s,q)=>s+q.x,0)/N,my=p.reduce((s,q)=>s+q.y,0)/N,sxy=p.reduce((s,q)=>s+(q.x-mx)*(q.y-my),0),sxx=p.reduce((s,q)=>s+(q.x-mx)**2,0),syy=p.reduce((s,q)=>s+(q.y-my)**2,0),R=sxy*sxy/sxx/syy;
  return {o:[['Glycol in mud','pct',m,1],['Glycol in retort liquid','pct',g],['Glycol to add','vol',add,1],['Final volume','vol',v.vol+add],...(N>2?[['Curve straightness, R²','num',R,0,R.toFixed(4)]]:[])],
  w:[['From the curve',`${a.y} + (${b.y} − ${a.y}) × (${v.bx} − ${a.x}) ÷ (${b.x} − ${a.x})`,`${nf(g)} %`],['In the mud',`${nf(g)} × ${v.liq} ÷ 100`,`${nf(m)} %`],...(add?[['To add',`${nf(v.vol)} × (${v.tg} − ${nf(m)}) ÷ (100 − ${v.tg})`,`${nf(add)} m³`]]:[])],
  c:add?[`After adding: ${nf(100*(v.vol*m/100+add)/(v.vol+add))} % glycol`,Math.abs(100*(v.vol*m/100+add)/(v.vol+add)-v.tg)<1e-6]:undefined,
  n:[N>2&&R<.99?'The curve is not close to a straight line. Recheck the standards.':'','Straight lines are drawn between your points.','Salt stays in the retort cup, so it does not affect the reading. Oil, lubricant or defoamer carried over does.'].filter(Boolean)}; }},
{id:'ggts',g:'wbm',n:'Garrett Gas Train: sulphide',d:'H₂S in filtrate as ppm, and sulphide in mg/L',s:'OFITE 151-00 manual; '+A1+' Annex A',t:'ggt-sulphide',
 i:[I('L','Darkened length on tube','num',200,{h:'In the units marked on the tube'}),O('f','Dräger tube','0.12',[['0.12','H₂S 100/a (factor 0.12)'],['1500','H₂S 0.2 %/A (factor 1500)'],['12','Older tube, factor 12'],['600','Older tube, factor 600']]),I('s','Filtrate actually used','ml',10),I('rf','Filtrate density','den',1,{h:'Leave 1.00 if you do not know it. KCl filtrate is about 1.05 to 1.10'})],
 f(v){ const r=v.L*+v.f/v.s,h=r*(MM.S+2*1.008)/MM.S,p=h/v.rf; return {o:[['H₂S in filtrate','ppm',p,1],['Sulphide in filtrate','mgl',r,1],['H₂S in filtrate','mgl',h]],w:[['Sulphide',`${v.L} × ${v.f} ÷ ${v.s}`,`${nf(r)} mg/L`],['As H₂S',`${nf(r)} × 34.08 ÷ 32.06`,`${nf(h)} mg/L`],['As ppm',`${nf(h)} ÷ ${denf(v.rf)}`,`${nf(p)} ppm`]],n:['ppm here is by weight in the filtrate: mg of H₂S per kg. It is not ppm in air, so do not compare it with a gas detector or an exposure limit.','The scavenger calculator takes the sulphide figure in mg/L.','Divide by the mL of filtrate you really injected, not always 10.','It says nothing about whether the area is safe.','Match the factor to the box of tubes in your hand.']}; }},
{id:'ggtc',g:'wbm',n:'Garrett Gas Train: carbonate',d:'Total soluble carbonates in filtrate',s:'OFITE 151-00 manual; '+A1+' Annex A',t:'ggt-carbonate',
 i:[I('L','Stain length on tube','num',1200,{h:'Include the faint blue tinge ahead of the purple'}),O('f','Dräger tube','2.5',[['2.5','CO₂ 100/a (factor 2.5)'],['25000','Older CO₂ 0.01 %/a (factor 25 000)']]),I('s','Filtrate actually used','ml',5)],
 f(v){ const r=v.L*+v.f/v.s; return {o:[['Total carbonates','mgl',r,1]],w:[['Carbonates',`${v.L} × ${v.f} ÷ ${v.s}`,`${nf(r)} mg/L`]],n:[r>1000?'Above 1000 mg/L is usually harmful.':r>500?'500 to 1000 mg/L: watch gels and trend.':'Up to 500 mg/L is not usually a problem.','Counts CO₂, CO₃²⁻ and HCO₃⁻ together.']}; }},
{id:'filtrate',g:'wbm',n:'Filtrate and PPT',d:'HTHP doubling, spurt and static filtration rate',s:A1+' (half-area cells doubled to 7.1 in²)',t:'hthp',
 i:[I('v7','Volume at 7.5 min','ml',4),I('v30','Volume at 30 min','ml',7),O('a','Cell','half',[['half','Half area (HTHP, PPT): double it'],['full','Full area (API press)']])],
 f(v){ if(v.v7>v.v30) return {e:'The 7.5 min volume cannot be more than the 30 min volume.'}; const k=v.a==='half'?2:1,sp=k*(2*v.v7-v.v30),r=k*(v.v30-v.v7)/2.739;
  return {o:[['Filtrate, 30 min','ml',k*v.v30,1],['Spurt loss','ml',Math.max(0,sp)],['Static filtration rate (mL/√min)','num',r]],w:[['30 min',`${k} × ${v.v30}`,`${nf(k*v.v30)} mL`],['Spurt',`${k} × (2 × ${v.v7} − ${v.v30})`,`${nf(sp)} mL`],['Rate',`${k} × (${v.v30} − ${v.v7}) ÷ 2.739`,nf(r)]],n:sp<0?['Spurt works out negative, so it is shown as 0.']:[]}; }},
{id:'mixwbm',g:'wbm',n:'Build WBM',d:'Recipe for a brine-based mud at a target weight',s:MB,
 i:[I('vol','Volume to build','vol',100),I('mw','Target mud weight','den',1.35),O('salt','Salt','KCl',[['KCl','KCl'],['NaCl','NaCl']]),O('src','KCl added as','br',[['br','Neat brine'],['dry','Dry KCl']],{seg:1,when:v=>v.salt==='KCl'}),I('rk','KCl brine density','den',1.15,{when:v=>v.salt==='KCl'&&v.src==='br'}),I('w','Salt in water phase','pct',12),I('g','Glycol','pct',3,{h:'By volume of mud'}),I('rg','Glycol density','den',1.05),I('ad','Dry additives, total','conc',25,{h:'Polymers, starch, bridging and so on'}),I('ra','Dry additives density','den',1.5),...WMI],
 f(v){ v=wmv(v); if(v.w>SAT[v.salt]) return {e:`${v.salt} saturates at about ${SAT[v.salt]} % by weight.`}; const rb=brineRho(v.salt,v.w),Va=v.ad/1000/v.ra,g=v.g/100,Vb=(v.rb*(1-g-Va)+g*v.rg+v.ad/1000-v.mw)/(v.rb-rb),B=1-g-Va-Vb,V=v.vol;
  if(B<-1e-9) return {e:`With no weight material this recipe already weighs ${denf((1-g-Va)*rb+g*v.rg+v.ad/1000)} SG. Raise the target or cut the salt.`}; if(Vb<=0) return {e:'No room left for brine: the target is too heavy for this weight material.'};
  const br=v.salt==='KCl'&&v.src==='br',wb=br?brineW('KCl',v.rk,24):0; if(br&&!(wb>0)) return {e:'KCl brine lies between 1.00 and about 1.16 SG at 20 °C. Check the density.'}; if(br&&wb<v.w) return {e:`This brine is only ${nf(wb)} % KCl. It cannot make a ${nf(v.w)} % water phase.`};
  const ms=Vb*rb*v.w*10,mw=Vb*rb*(100-v.w)*10,cb=wb*v.rk*10,nb=br?ms/cb:0,fw=mw-nb*v.rk*(100-wb)*10,back=(ms+mw+g*v.rg*1000+v.ad+B*v.rb*1000)/1000;
  return {o:[['Fresh water','vol',Math.max(0,fw)/998.2*V,1],...(br?[['Neat KCl brine','vol',nb*V,1]]:[[v.salt,'mass',ms*V,1]]),wmO(v,B*v.rb*1000*V),['Glycol','vol',g*V],['Dry additives','mass',v.ad*V],...(br?[['KCl in that brine','mass',ms*V],['KCl per volume of neat brine','conc',cb]]:[]),[v.salt+' in water phase','conc',rb*v.w*10],['Water-phase density','den',rb],[v.salt+' per volume of mud','conc',ms],['Weight material per volume','conc',B*v.rb*1000]],
  w:[['Brine fraction',`(${v.rb} × (1 − ${g} − ${nf(Va,3)}) + ${g} × ${v.rg} + ${v.ad/1000} − ${denf(v.mw)}) ÷ (${v.rb} − ${denf(rb)})`,nf(Vb,4)],['Weight material fraction',`1 − ${g} − ${nf(Va,3)} − ${nf(Vb,4)}`,nf(B,4)],...(br?[['Neat KCl brine',`${nf(ms)} kg/m³ ÷ ${nf(cb)} × ${nf(V)}`,`${nf(nb*V)} m³`],['Fresh water',`(${nf(mw)} − ${nf(nb*v.rk*(100-wb)*10)}) ÷ 998.2 × ${nf(V)}`,`${nf(fw/998.2*V)} m³`]]:[])],c:[`Rebuild the density: ${denf(back)} SG against ${denf(v.mw)}`,Math.abs(back-v.mw)<1e-6],n:[br?'Brine strength comes from its density at 20 °C, taken as pure KCl in water.':'Salt is 100 % pure here. Divide by the purity on the bag if it matters.']}; }},

/* ================= OBM ================= */
{id:'obmlime',g:'obm',n:'OBM alkalinity and lime',d:'Excess lime and top-up from whole-mud titration',s:A2,t:'obm-alkalinity',
 i:[I('a','0.1 N sulphuric acid used','ml',5.2),I('s','Mud sample','ml',2),I('tg','Target excess lime','conc',15),VOL,sackIn],
 f(v){ const p=v.a/v.s,l=1.295*PPB*p,m=Math.max(0,v.tg-l)*v.vol; return {o:[['Excess lime','conc',l,1],['Whole-mud alkalinity','mlml',p],['Lime to add','mass',m,1],['Sacks','num',m/v.sk]],w:[['Alkalinity',`${v.a} ÷ ${v.s}`,`${nf(p)} mL/mL`],['Lime',`1.295 × ${nf(p)} = ${nf(1.295*p)} lb/bbl, × 2.853`,`${nf(l)} kg/m³`],['To add',`(${nf(v.tg)} − ${nf(l)}) × ${nf(v.vol)}`,`${nf(m)} kg`]],n:['Falling excess lime with no change in treatment can be the first sign of CO₂ or H₂S. Look for the cause before topping up.']}; }},
{id:'wps',g:'obm',n:'Water-phase salinity',d:'Brine strength and density from whole-mud titrations',s:A2+' equations; '+AM,t:'obm-chloride',
 i:[I('ag','0.282 N silver nitrate used','ml',11.6),I('s','Mud sample','ml',2),I('vw','Retort water','pct',25,{cur:'vw'}),I('vo','Retort oil','pct',59.5,{cur:'vo'}),O('mode','Salt in the brine','CaCl2',[['CaCl2','CaCl₂ only'],['NaCl','NaCl only'],['mix','Both: use the calcium titration']]),I('ed','0.1 M EDTA used (if both)','ml',0),I('s2','Mud sample for calcium','ml',2)],
 f(v){ const cl=10000*v.ag/v.s,ca=4000*v.ed/v.s2; if(v.mode==='mix'&&!(ca>0)) return {e:'Enter the EDTA volume, or choose a single salt.'}; const r=obmSalt(cl,ca,v.vw,v.mode),sat=r.WC>40;
  return {o:[...(r.cc?[['CaCl₂ in water phase, by weight','pct',r.WC,1]]:[]),...(r.cn?[['NaCl in water phase, by weight','pct',r.WN,1]]:[]),['Water-phase salinity (ppm)','num',1e4*(r.WC+r.WN)],['Whole-mud chloride','mgl',cl],...(v.mode==='mix'?[['Whole-mud calcium','mgl',ca]]:[]),['Brine density','den',r.rho],['Brine in mud','pct',r.vb],['Oil in oil + water','pct',100*v.vo/(v.vo+v.vw)],['Oil in oil + brine','pct',100*v.vo/(v.vo+r.vb)]],
  w:[['Chloride',`10 000 × ${v.ag} ÷ ${v.s}`,`${nf(cl)} mg/L`],...(r.cc?[['CaCl₂ in mud',v.mode==='mix'&&!r.only?`2.769 × ${nf(ca)}`:`1.565 × ${nf(cl)}`,`${nf(r.cc)} mg/L`]]:[]),...(r.cn?[['NaCl in mud',v.mode==='mix'?`1.6485 × (${nf(cl)} − 1.769 × ${nf(ca)})`:`1.6485 × ${nf(cl)}`,`${nf(r.cn)} mg/L`]]:[]),['Weight %',`100 × salt ÷ (${nf(r.cc+r.cn-r.und)} + 10 000 × ${v.vw})`,`${nf(r.WC+r.WN)} %`]],
  n:[r.und>1?`About ${nf(r.und/1000)} kg/m³ of NaCl is beyond solubility and sits in the mud as a solid.`:'',r.only?'The calcium found covers all the chloride, so the salt is taken as CaCl₂ only.':'',sat?'Above 40 % CaCl₂ the brine is past saturation at room temperature. Undissolved salt can water-wet solids.':'',v.mode==='mix'?'Lime in the mud adds to the calcium titration, so CaCl₂ can read a little high.':'','Published guide: CaCl₂ brine activity runs from about 0.80 at 22 % to 0.55 at 34 %. Measure it on the hygrometer when it matters.'].filter(Boolean)}; }},
{id:'retortobm',g:'obm',n:'Retort solids, OBM',d:'OWR, corrected solids, LGS and HGS',s:AM+' §3; '+A2,t:'retort',bar:1,
 i:[I('mw','Mud weight','den',1.32,{cur:'mw'}),I('vo','Retort oil','pct',59.5,{cur:'vo'}),I('vw','Retort water','pct',25,{cur:'vw'}),I('clom','Whole-mud chloride','mgl',58000,{cur:'clom'}),O('mode','Salt in the brine','CaCl2',[['CaCl2','CaCl₂ only'],['NaCl','NaCl only']]),I('ro','Base oil density','den',0.8),I('rh','Weight material density','den',4.2),I('rl','Low-gravity solids density','den',2.6)],
 f(v){ if(v.vw+v.vo>=100) return {e:'Oil and water already add to 100 % or more.'}; const r=obmSolids(v),back=(v.vo*v.ro+r.vb*r.rho+r.lgs*v.rl+r.hgs*v.rh)/100,owr=100*v.vo/(v.vo+v.vw);
  return {o:[['Oil / water ratio','num',owr,1,`${nf(Math.round(owr))} / ${nf(100-Math.round(owr))}`],['Low-gravity solids','pct',r.lgs,1],['High-gravity solids','pct',r.hgs],['LGS','conc',r.ml],['HGS','conc',r.mh],['Corrected solids','pct',r.vs],['Brine in mud','pct',r.vb],['Salt in water phase, by weight','pct',r.WC+r.WN],['Brine density','den',r.rho],['Average solids density','den',r.avg]],
  w:[['OWR',`100 × ${v.vo} ÷ (${v.vo} + ${v.vw})`,`${nf(owr)} % oil`],['Brine volume',`100 × ${v.vw} ÷ (${denf(r.rho)} × (100 − ${nf(r.WC+r.WN)}))`,`${nf(r.vb)} %`],['Corrected solids',`100 − ${v.vo} − ${nf(r.vb)}`,`${nf(r.vs)} %`],['Average density',`(100 × ${denf(v.mw)} − ${v.vo} × ${v.ro} − ${nf(r.vb)} × ${denf(r.rho)}) ÷ ${nf(r.vs)}`,denf(r.avg)],['HGS',`${nf(r.vs)} × (${denf(r.avg)} − ${v.rl}) ÷ (${v.rh} − ${v.rl})`,`${nf(r.hgs)} %`]],
  n:[r.lgs<0||r.hgs<-.05?'A negative result means the inputs disagree. Recheck mud weight, base oil density and retort volume.':'','Organophilic clay, lime and polymers count as LGS here.'].filter(Boolean),c:[`Rebuild the density: ${denf(back)} SG against ${denf(v.mw)} measured`,Math.abs(back-v.mw)<1e-6],bar:[['Brine',r.vb],['Oil',v.vo],['LGS',r.lgs],['HGS',r.hgs]]}; }},
{id:'owr',g:'obm',n:'Change oil / water ratio',d:'Base oil or water, and the salt to hold salinity',s:MB,
 i:[VOL,I('mw','Mud weight','den',1.45,{cur:'mw'}),I('vo','Retort oil','pct',55,{cur:'vo'}),I('vw','Retort water','pct',22,{cur:'vw'}),I('t','Target oil in oil + water','pct',78),I('ro','Base oil density','den',0.8),I('w','CaCl₂ in water phase, by weight','pct',25),I('pu','CaCl₂ purity','pct',95)],
 f(v){ if(v.t<=0||v.t>=100) return {e:'The target must be between 0 and 100 %.'}; const now=100*v.vo/(v.vo+v.vw),k=v.t/(100-v.t),up=v.t>now,add=up?v.vol*(v.vw*k-v.vo)/100:v.vol*(v.vo/k-v.vw)/100,salt=up?0:add*998.2*v.w/(100-v.w),bv=up?add:(add*998.2+salt)/1000/mixRho(0,v.w),vf=v.vol+bv,den=(v.vol*v.mw+(up?add*v.ro:(add*998.2+salt)/1000))/vf;
  return {o:[[up?'Base oil to add':'Water to add','vol',add,1],...(up?[]:[['CaCl₂ to add','mass',salt/v.pu*100,1]]),['OWR now','num',now,0,`${nf(now)} / ${nf(100-now)}`],['Final volume','vol',vf],['Mud weight after','den',den]],
  w:[up?['Oil',`${nf(v.vol)} × (${v.vw} × ${v.t} ÷ ${100-v.t} − ${v.vo}) ÷ 100`,`${nf(add)} m³`]:['Water',`${nf(v.vol)} × (${v.vo} × ${100-v.t} ÷ ${v.t} − ${v.vw}) ÷ 100`,`${nf(add)} m³`],...(up?[]:[['Salt',`${nf(add)} × 998.2 × ${v.w} ÷ ${100-v.w} ÷ ${v.pu/100}`,`${nf(salt/v.pu*100)} kg`]])],
  c:[`New ratio: ${nf(100*(v.vol*v.vo/100+(up?add:0))/(v.vol*(v.vo+v.vw)/100+add))} % oil`,true],n:['Emulsifier, lime and viscosifier dilute too. Treat the added volume at programme concentration, then restore mud weight with Weight up.']}; }},
{id:'wpsup',g:'obm',n:'Raise water-phase salinity',d:'CaCl₂ in sacks, or strong CaCl₂ brine in litres',s:MB+'; CaCl₂ brine density equation',
 i:[VOL,I('vw','Retort water','pct',20,{cur:'vw'}),I('w1','CaCl₂ now, by weight','pct',20),I('w2','CaCl₂ target, by weight','pct',25),O('ad','How will you add CaCl₂?','br',[['br','Brine'],['sk','Sacks']],{seg:1}),I('rk','CaCl₂ brine density','den',1.36,{when:v=>v.ad==='br'}),I('vo','Retort oil','pct',60,{cur:'vo',when:v=>v.ad==='br',h:'To show what the brine does to the oil / water ratio'}),I('pu','CaCl₂ purity','pct',95,{when:v=>v.ad==='sk'}),Object.assign({},sackIn,{when:v=>v.ad==='sk'})],
 f(v){ if(v.w2<=v.w1) return {e:'The target must be higher. To lower salinity, add water with Change oil / water ratio at 0 % salt.'}; if(v.w2>40) return {e:'40 % is about saturation. Stay below it.'}; const W=v.vol*v.vw/100*998.2,r=w=>w/(100-w),n0=v.w2>35?['Above about 35 % there is little margin before salt drops out on cooling.']:[];
  if(v.ad==='br'){ const wb=brineW('CaCl2',v.rk,45); if(!(wb>0)) return {e:'CaCl₂ brine lies between 1.00 and about 1.45 SG. Check the density.'}; if(wb<=v.w2) return {e:`This brine is only ${nf(wb)} % CaCl₂. It cannot lift the mud to ${nf(v.w2)} %.`};
   const S=W*r(v.w1),Mb=(v.w2/100*(W+S)-S)/((wb-v.w2)/100),Vb=Mb/1000/v.rk,wn=v.vol*v.vw/100+Mb*(1-wb/100)/998.2,on=v.vol*v.vo/100,now=100*v.vo/(v.vo+v.vw),aft=100*on/(on+wn),back=100*(S+Mb*wb/100)/(W+S+Mb);
   return {o:[['CaCl₂ brine to add','svol',Vb,1],['Per volume of mud','num',Vb*1000/v.vol,0,nf(Vb*1000/v.vol),'L/m³'],['CaCl₂ in the brine, by weight','pct',wb],['CaCl₂ added (100 %)','mass',Mb*wb/100],['Mud volume after','vol',v.vol+Vb],['OWR now','num',now,0,`${nf(now)} / ${nf(100-now)}`],['OWR after','num',aft,0,`${nf(aft)} / ${nf(100-aft)}`]],
   w:[['Water in mud',`${nf(v.vol)} × ${v.vw/100} × 998.2`,`${nf(W)} kg`],['CaCl₂ in mud now',`${nf(W)} × ${v.w1} ÷ ${100-v.w1}`,`${nf(S)} kg`],['Brine, mass',`(${v.w2/100} × ${nf(W+S)} − ${nf(S)}) ÷ (${nf(wb/100,3)} − ${v.w2/100})`,`${nf(Mb)} kg`],['Brine, volume',`${nf(Mb)} ÷ ${denf(v.rk)}`,`${nf(Vb*1000)} L`]],
   c:[`After adding: ${nf(S+Mb*wb/100)} ÷ ${nf(W+S+Mb)} = ${nf(back)} %`,Math.abs(back-v.w2)<1e-6],n:[...n0,'The brine brings water with it, so the oil / water ratio drops. Add emulsifier with it, and base oil if the ratio has to hold.','Brine strength is worked out from its density at about 25 °C, taken as pure CaCl₂.']}; }
  const m=W*(r(v.w2)-r(v.w1))/v.pu*100;
  return {o:[['CaCl₂ to add','mass',m,1],['Per volume of mud','conc',m/v.vol],['Sacks / big bags','num',m/v.sk]],w:[['Water in mud',`${nf(v.vol)} × ${v.vw/100} × 998.2`,`${nf(W)} kg`],['Salt',`${nf(W)} × (${v.w2}/${100-v.w2} − ${v.w1}/${100-v.w1}) ÷ ${v.pu/100}`,`${nf(m)} kg`]],n:[...n0,'Add slowly at the hopper. CaCl₂ gives off heat as it dissolves.']}; }},
{id:'mixobm',g:'obm',n:'Build OBM',d:'Recipe for an invert mud at a target weight and OWR',s:MB,
 i:[I('vol','Volume to build','vol',100),I('mw','Target mud weight','den',1.5),I('t','Oil in oil + water','pct',80),I('w','CaCl₂ in water phase, by weight','pct',25),I('ro','Base oil density','den',0.8),I('ds','Dry additives, total','conc',45,{h:'Organoclay, lime, fluid loss, bridging'}),I('rs','Dry additives density','den',2),I('dl','Liquid additives, total','conc',25,{h:'Emulsifier, wetting agent'}),I('rl','Liquid additives density','den',0.95),...WMI],
 f(v){ v=wmv(v); if(v.w>=40) return {e:'Keep CaCl₂ below 40 %.'}; const k=(100-v.t)/v.t,rb=mixRho(0,v.w),s=v.w/100,Fv=1+k*.9982/((1-s)*rb),Gm=v.ro+k*.9982/(1-s),Va=v.ds/1000/v.rs+v.dl/1000/v.rl,Ma=(v.ds+v.dl)/1000,x=(v.rb*(1-Va)+Ma-v.mw)/(v.rb*Fv-Gm),B=1-x*Fv-Va,V=v.vol; if(x<=0) return {e:'The target is too heavy for this weight material.'}; if(B<-1e-9) return {e:`This recipe already weighs ${denf((1-Va)/Fv*Gm+Ma)} SG with no weight material.`};
  const wat=x*k,salt=wat*998.2*s/(1-s),back=x*v.ro+wat*.9982+salt/1000+Ma+B*v.rb,tv=x+(wat*.9982+salt/1000)/rb+Va+B;
  return {o:[['Base oil','vol',x*V,1],['Fresh water','vol',wat*V,1],['CaCl₂ (100 %)','mass',salt*V,1],wmO(v,B*v.rb*1000*V),['Dry additives','mass',v.ds*V],['Liquid additives','mass',v.dl*V],['Weight material per volume','conc',B*v.rb*1000],['Brine density','den',rb]],
  w:[['Oil fraction',`(${v.rb} × (1 − ${nf(Va,3)}) + ${nf(Ma,3)} − ${denf(v.mw)}) ÷ (${v.rb} × ${nf(Fv,4)} − ${nf(Gm,4)})`,nf(x,4)],['Water fraction',`${nf(x,4)} × ${100-v.t} ÷ ${v.t}`,nf(wat,4)],['Weight material fraction',`1 − ${nf(x,4)} × ${nf(Fv,4)} − ${nf(Va,3)}`,nf(B,4)]],
  c:[`Rebuild: ${denf(back)} SG and total volume ${nf(tv,4)} m³ per m³`,Math.abs(back-v.mw)<1e-6&&Math.abs(tv-1)<1e-6],n:['Liquid additives are not counted as oil in the ratio. Divide CaCl₂ by the purity on the bag.']}; }},

/* ================= CONTAMINANTS ================= */
{id:'calcium',g:'cont',n:'Calcium: gypsum, anhydrite, hard water',d:'Soda ash or bicarbonate to precipitate calcium',s:ST+'; matches 0.093 and 0.074 lb/bbl per 100 mg/L in '+AM,x:'gypsum',
 i:[I('ca','Calcium now','mgl',650,{cur:'ca'}),I('t','Leave behind','mgl',100,{h:'Do not chase zero'}),O('r','Treat with','soda',[['soda','Soda ash Na₂CO₃'],['bicarb','Sodium bicarbonate NaHCO₃ (pH already high)']]),VOL,FW,I('pu','Product purity','pct',98),sackIn],
 f(v){ if(v.ca<=v.t) return {e:'Calcium is already at or below the level to leave behind.'}; const d=v.ca-v.t,k=MM[v.r]/MM.Ca,c=d*k/1000,m=c*v.vol*v.fw/v.pu; return {o:[['Add','mass',m,1],['Per volume of mud','conc',m/v.vol],['Sacks','num',m/v.sk]],
  w:[['Calcium to remove',`${nf(v.ca)} − ${nf(v.t)}`,`${nf(d)} mg/L`],['Factor',`${MM[v.r]} ÷ ${MM.Ca}`,`${nf(k,4)} kg per kg Ca²⁺`],['Add',`${nf(d)} ÷ 1000 × ${nf(k,4)} × ${nf(v.vol)} × ${v.fw/100} ÷ ${v.pu/100}`,`${nf(m)} kg`]],
  c:[`Per 100 mg/L in 1 bbl of water: ${nf(k*.1/PPB,3)} lb/bbl (published ${v.r==='soda'?'0.093':'0.074'})`,true],n:['Published charts take the mud as all water. This uses your retort water, so it asks for less and lowers the risk of overtreating into a carbonate problem.','While gypsum is still being drilled, calcium keeps coming. Treat over a circulation and retest.']}; }},
{id:'cement',g:'cont',n:'Cement and lime',d:'Bicarbonate to treat out lime from cement',s:ST+'; '+A1+' lime equation',x:'cement',
 i:[I('pm','Pm','ml',6,{cur:'pm'}),I('pf','Pf','ml',1.5,{cur:'pf'}),FW,I('ca','Calcium in filtrate','mgl',400,{cur:'ca'}),I('t','Leave calcium at','mgl',100),I('lv','Leave excess lime at','conc',1,{h:'Published advice: stop at 0.9 to 1.4 kg/m³ (0.3 to 0.5 lb/bbl)'}),VOL,I('pu','Product purity','pct',99),sackIn],
 f(v){ const l=Math.max(0,.742*(v.pm-v.fw/100*v.pf)),r=Math.max(0,l-v.lv),a=r*MM.bicarb/MM.lime,b=Math.max(0,v.ca-v.t)/1000*MM.bicarb/MM.Ca*v.fw/100,m=(a+b)*v.vol/v.pu*100; return {o:[['Bicarbonate to add','mass',m,1],['Per volume of mud','conc',m/v.vol],['Excess lime found','conc',l],['Sacks','num',m/v.sk]],
  w:[['Excess lime',`0.742 × (${v.pm} − ${v.fw/100} × ${v.pf})`,`${nf(l)} kg/m³`],['For the lime',`(${nf(l)} − ${v.lv}) × 84.007 ÷ 74.093`,`${nf(a)} kg/m³`],['For calcium in solution',`(${nf(v.ca)} − ${nf(v.t)}) ÷ 1000 × 2.096 × ${v.fw/100}`,`${nf(b)} kg/m³`],['Total',`(${nf(a)} + ${nf(b)}) × ${nf(v.vol)} ÷ ${v.pu/100}`,`${nf(m)} kg`]],
  n:[m/v.vol>1.4?'Published guidance caps pretreatment at about 1.4 kg/m³ (0.5 lb/bbl). Dump the worst returns and treat the rest in stages.':'','Every mole of lime leaves a mole of caustic, so pH stays high. Citric acid or lignite can bring it down, within your programme.','Pilot test first.'].filter(Boolean)}; }},
{id:'cementpre',g:'cont',n:'Cement to be drilled',d:'Lime released by the cement plug, and pretreatment',s:'94 lb sack of cement yields about 74 lb lime ('+AM+')',x:'cement',
 i:[I('D','Hole / casing ID','dia',8.535),I('L','Cement to drill','len',30),I('cs','Cement in set slurry','conc',1300,{h:'Dry cement per m³ of slurry. About 1300 for neat 1.90 SG'}),I('f','Fraction that reaches the mud','pct',10,{h:'A guess: hard cement gives little, green cement much more'}),VOL],
 f(v){ const V=area(v.D)*v.L,c=V*v.cs,l=c*.787*v.f/100,b=l*MM.bicarb/MM.lime; return {o:[['Bicarbonate, estimate','mass',b,1],['Per volume of mud','conc',b/v.vol],['Cement drilled','vol',V],['Lime entering the mud','mass',l]],w:[['Cement volume',`π/4 × (${v.D} × 0.0254)² × ${nf(v.L)}`,`${nf(V)} m³`],['Lime',`${nf(V)} × ${nf(v.cs)} × 0.787 × ${v.f/100}`,`${nf(l)} kg`],['Bicarbonate',`${nf(l)} × 1.134`,`${nf(b)} kg`]],n:['The fraction that reaches the mud drives this answer and is only a judgement. Use it for stock planning, then treat on Pm, Pf and calcium.',b/v.vol>1.4?'More than about 1.4 kg/m³ (0.5 lb/bbl) of pretreatment is not advised.':''].filter(Boolean)}; }},
{id:'magnesium',g:'cont',n:'Magnesium and seawater hardness',d:'Caustic soda to drop out magnesium',s:ST+'; matches 0.116 lb/bbl per 100 mg/L in '+AM,x:'magnesium',
 i:[I('mg','Magnesium now','mgl',1200),I('t','Leave behind','mgl',100),VOL,FW,I('pu','Product purity','pct',98),sackIn],
 f(v){ if(v.mg<=v.t) return {e:'Magnesium is already at or below the level to leave behind.'}; const k=2*MM.caustic/MM.Mg,d=v.mg-v.t,m=d/1000*k*v.vol*v.fw/v.pu; return {o:[['Caustic soda','mass',m,1],['Per volume of mud','conc',m/v.vol],['Sacks','num',m/v.sk]],w:[['Factor','2 × 39.997 ÷ 24.305',`${nf(k,4)} kg per kg Mg²⁺`],['Add',`${nf(d)} ÷ 1000 × ${nf(k,4)} × ${nf(v.vol)} × ${v.fw/100} ÷ ${v.pu/100}`,`${nf(m)} kg`]],
  c:[`Per 100 mg/L in 1 bbl of water: ${nf(k*.1/PPB,3)} lb/bbl (published 0.116)`,true],n:['Most magnesium has dropped out by pH 10. Large amounts are not practical to treat: tolerate them at lower pH or displace.','Caustic burns skin and eyes and boils when wetted. Use the chemical barrel, full PPE, caustic into water and never the reverse.']}; }},
{id:'carbonate',g:'cont',n:'Carbonate and bicarbonate',d:'Lime or gypsum after a Garrett Gas Train result',s:ST+'; '+AM+' §5',x:'carbonate',
 i:[I('co','Carbonate CO₃²⁻','mgl',1200),I('hc','Bicarbonate HCO₃⁻','mgl',900),I('t','Leave behind (each)','mgl',200),O('r','Treat with','lime',[['lime','Lime for both'],['split','Lime for HCO₃⁻, gypsum for CO₃²⁻ (holds pH down)'],['gyp','Gypsum for both (needs pH above 10.3)']]),VOL,FW,I('ef','Field factor','num',1,{h:'Theory = 1. Published field experience is 3 to 4'}),sackIn],
 f(v){ const c=Math.max(0,v.co-v.t)/MM.CO3,h=Math.max(0,v.hc-v.t)/MM.HCO3,W=v.vol*v.fw/100/1000*v.ef,L=(v.r==='lime'?c+h:v.r==='split'?h:0)*MM.lime*W,Y=(v.r==='gyp'?c+h:v.r==='split'?c:0)*MM.gyp*W; if(c+h<=0) return {e:'Both ions are already at or below the level to leave behind.'};
  return {o:[...(L?[['Lime','mass',L,1],['Lime per volume of mud','conc',L/v.vol],['Lime sacks','num',L/v.sk]]:[]),...(Y?[['Gypsum','mass',Y,1],['Gypsum per volume of mud','conc',Y/v.vol],['Gypsum sacks','num',Y/v.sk]]:[])],
  w:[['Carbonate to remove',`(${nf(v.co)} − ${nf(v.t)}) ÷ 60.01`,`${nf(c)} mmol/L`],['Bicarbonate to remove',`(${nf(v.hc)} − ${nf(v.t)}) ÷ 61.02`,`${nf(h)} mmol/L`],...(L?[['Lime',`mmol/L × 74.09 × ${nf(v.vol)} × ${v.fw/100} ÷ 1000 × ${v.ef}`,`${nf(L)} kg`]]:[]),...(Y?[['Gypsum',`mmol/L × 172.17 × ${nf(v.vol)} × ${v.fw/100} ÷ 1000 × ${v.ef}`,`${nf(Y)} kg`]]:[])],
  c:[`Lime per 100 mg/L CO₃²⁻ in 1 bbl of water: ${nf(MM.lime/MM.CO3*.1/PPB,3)} lb/bbl (published 0.043)`,true],
  n:['Theory often underdoses here. The Amoco manual reports 3 to 4 times as much in the field, so pilot test at 1, 2 and 4 times.','The same manual prints its lime and gypsum factors the wrong way round in one place. These figures come from the reaction itself.','High solids look just like carbonates. Check LGS and MBT before treating.']}; }},
{id:'h2s',g:'cont',n:'Hydrogen sulphide scavenger',d:'Zinc scavenger for a Garrett Gas Train sulphide result',s:'0.106 (ZnO) and 0.140 (ZnCO₃) lb/bbl per 100 mg/L, '+AM,x:'h2s',
 i:[I('s','Soluble sulphide','mgl',50),O('r','Scavenger','0.106',[['0.106','Zinc oxide'],['0.140','Zinc carbonate']]),I('ex','Excess to carry','conc',3,{h:'Reserve in the mud, per your programme'}),VOL,FW,sackIn],
 f(v){ const c=v.s/100*+v.r*PPB*v.fw/100,m=(c+v.ex)*v.vol; return {o:[['Scavenger','mass',m,1],['Per volume of mud','conc',c+v.ex],['To react what is there','conc',c],['Sacks','num',m/v.sk]],w:[['Reacts with sulphide',`${nf(v.s)} ÷ 100 × ${v.r} × 2.853 × ${v.fw/100}`,`${nf(c)} kg/m³`],['Total',`(${nf(c)} + ${nf(v.ex)}) × ${nf(v.vol)}`,`${nf(m)} kg`]],
  n:['H₂S kills. The rig H₂S procedure, alarms, breathing air and well control come before any mud treatment.','Keep pH above 10 so sulphide stays in solution. If pH falls, the gas comes back out.','Check that the zinc product is approved for your fluid and for discharge where you are.']}; }},
{id:'salt',g:'cont',n:'Salt or water influx',d:'Influx volume from chloride change, and dilution to recover',s:'Chloride balance',x:'salt',
 i:[VOL,FW,I('c1','Chloride before','mgl',60000),I('c2','Chloride now','mgl',52000,{cur:'cl'}),I('ci','Chloride of the influx','mgl',19000,{h:'Seawater about 19 000, fresh water 0'}),I('ct','Bring chloride down to (dilution)','mgl',45000),I('cd','Chloride of dilution water','mgl',0)],
 f(v){ const W=v.vol*v.fw/100,x=(v.c2-v.c1)/(v.ci-v.c2),o=[],w=[],n=[]; if(isFinite(x)&&x>0){o.push(['Influx into the mud','vol',W*x,1],['Influx, share of mud volume','pct',100*W*x/v.vol]);w.push(['Influx',`${nf(v.vol)} × ${v.fw/100} × (${nf(v.c2)} − ${nf(v.c1)}) ÷ (${nf(v.ci)} − ${nf(v.c2)})`,`${nf(W*x)} m³`]);} else n.push('That chloride change cannot come from this influx. Check its chloride, or look for salt dissolving into the mud.');
  if(v.ct<v.c2&&v.ct>v.cd){const d=(W+(x>0&&isFinite(x)?W*x:0))*(v.c2-v.ct)/(v.ct-v.cd);o.push(['Dilution water to reach target','vol',d]);w.push(['Dilution',`water phase × (${nf(v.c2)} − ${nf(v.ct)}) ÷ (${nf(v.ct)} − ${nf(v.cd)})`,`${nf(d)} m³`]);}
  n.push('Salt cannot be treated out, only diluted or lived with. An influx is a well control matter first.'); return {o,w,n}; }},
{id:'brinemix',g:'cont',n:'Heavy brine into WBM',d:'Calcium from a CaBr₂ or CaCl₂ spill, and soda ash to remove it',s:ST,x:'brine-in-wbm',
 i:[VOL,FW,I('ca0','Calcium before','mgl',200),O('salt','Brine','CaBr2',[['CaBr2','Calcium bromide'],['CaCl2','Calcium chloride']]),I('bv','Brine that got in','vol',1),I('br','Brine density','den',1.67),I('bw','Salt in brine, by weight','pct',51,{h:'From the brine certificate. About 51 % for 1.67 SG CaBr₂'}),I('t','Leave calcium at','mgl',200),sackIn],
 f(v){ const kg=v.bv*v.br*1000*v.bw/100*MM.Ca/MM[v.salt],wat=v.vol*v.fw/100+v.bv*v.br*(1-v.bw/100),ca=(v.vol*v.fw/100*v.ca0/1000+kg)/wat*1000,m=Math.max(0,ca-v.t)/1000*wat*MM.soda/MM.Ca;
  return {o:[['Calcium after mixing','mgl',ca,1],['Soda ash to treat','mass',m,1],['Per volume of mud','conc',m/(v.vol+v.bv)],['Sacks','num',m/v.sk],['Calcium brought in','mass',kg]],
  w:[['Calcium in brine',`${nf(v.bv)} × ${denf(v.br)} × 1000 × ${v.bw/100} × ${nf(MM.Ca/MM[v.salt],4)}`,`${nf(kg)} kg`],['Concentration',`÷ ${nf(wat)} m³ of water phase`,`${nf(ca)} mg/L`],['Soda ash',`(${nf(ca)} − ${nf(v.t)}) ÷ 1000 × ${nf(wat)} × 2.645`,`${nf(m)} kg`]],
  n:['In KCl/glycol/PHPA mud, calcium above a few hundred mg/L can drop out PHPA and lift fluid loss. Isolate the pit first.',m/v.vol>5?'This is a heavy soda ash load: it adds sodium and fine calcium carbonate. Compare dumping or bleeding the pit in slowly.':''].filter(Boolean)}; }},
{id:'obmwater',g:'cont',n:'Water into OBM',d:'Influx from the retort shift, and what restores the mud',s:MB,x:'obm-water',
 i:[I('vol','Mud volume before','vol',200,{cur:'vol'}),I('o1','Retort oil before','pct',60),I('w1','Retort water before','pct',15),I('o2','Retort oil now','pct',57,{cur:'vo'}),I('w2','Retort water now','pct',19,{cur:'vw'}),I('s','CaCl₂ target, by weight','pct',25),I('ro','Base oil density','den',0.8)],
 f(v){ const q=v.vol*(v.w2*v.o1/v.o2-v.w1)/100; if(q<=0) return {e:'The oil / water ratio has not dropped, so these retorts show no water influx.'}; const oil=q*v.o1/v.w1,salt=q*998.2*v.s/(100-v.s); return {o:[['Water influx','vol',q,1],['Base oil to restore OWR','vol',oil,1],['CaCl₂ to restore salinity','mass',salt,1],['Final volume','vol',v.vol+q+oil]],
  w:[['Influx',`${nf(v.vol)} × (${v.w2} × ${v.o1} ÷ ${v.o2} − ${v.w1}) ÷ 100`,`${nf(q)} m³`],['Base oil',`${nf(q)} × ${v.o1} ÷ ${v.w1}`,`${nf(oil)} m³`],['CaCl₂',`${nf(q)} × 998.2 × ${v.s} ÷ ${100-v.s}`,`${nf(salt)} kg`]],n:['Assumes no oil was lost or added between the two retorts, and the influx was fresh. For salt water you need less CaCl₂: check salinity first.','Treat the new volume with emulsifier and lime, and check ES and HTHP for free water.','Unexplained water is a well control question before it is a mud question.']}; }},

/* ================= BRINES ================= */
{id:'brinemake',g:'brine',n:'Mix or strengthen brine',d:'Salt and water for NaCl, KCl or CaCl₂ brine',s:'Published density tables at 20 to 25 °C',
 i:[O('salt','Salt','NaCl',[['NaCl','NaCl'],['KCl','KCl'],['CaCl2','CaCl₂']]),O('by','Aim for','den',[['den','a density'],['w','a weight %']]),I('r','Target density','den',1.15),I('w','Target weight %','pct',10),I('vol','Volume','vol',50),O('fix','Volume above is','end',[['end','the final volume'],['start','what I have now']]),I('w0','Salt already in it, by weight','pct',0,{h:'0 for fresh water'}),I('pu','Salt purity','pct',99),sackIn],
 f(v){ const mx=SAT[v.salt],w=v.by==='w'?v.w:solve(x=>brineRho(v.salt,x)-v.r,0,mx); if(isNaN(w)||w>mx) return {e:`${v.salt} brine tops out near ${denf(brineRho(v.salt,mx))} SG (${mx} % by weight).`}; if(w<=v.w0) return {e:'The brine is already at or above the target.'};
  const r=brineRho(v.salt,w),r0=brineRho(v.salt,v.w0),q=(100-v.w0)/(100-w); let vs,vf; if(v.fix==='end'){vf=v.vol;vs=vf*r/q/r0;}else{vs=v.vol;vf=vs*r0*q/r;} const m=(vf*r-vs*r0)*1000;
  return {o:[['Salt to add','mass',m/v.pu*100,1],[v.w0?'Starting brine':'Fresh water','vol',vs,1],['Final volume','vol',vf],['Density','den',r],['Salt by weight','pct',w],['Sacks / big bags','num',m/v.pu*100/v.sk],['Salt per final volume','conc',r*w*10],['Chloride','mgl',r*w*1e4*({NaCl:MM.Cl/MM.NaCl,KCl:MM.Cl/MM.KCl,CaCl2:2*MM.Cl/MM.CaCl2}[v.salt])]],
  w:[['Strength for the target',`table lookup`,`${nf(w)} % at ${denf(r)} SG`],['Mass of final brine',`${nf(vf)} × ${denf(r)} × 1000`,`${nf(vf*r*1000)} kg`],['Mass to start',`${nf(vs)} × ${denf(r0)} × 1000`,`${nf(vs*r0*1000)} kg`],['Salt',`difference ÷ ${v.pu/100}`,`${nf(m/v.pu*100)} kg`]],
  n:['Density is at 20 to 25 °C. Brine gets lighter as it warms, so set the surface density for downhole temperature with your supplier\'s correction.','Check crystallisation temperature against weather and seabed temperature.',v.salt==='CaCl2'?'CaCl₂ heats the brine as it dissolves. Purity of flake is often 77 to 80 %, granular 94 to 97 %.':''].filter(Boolean)}; }},
{id:'tss',g:'brine',n:'Brine solids by centrifuge',d:'Report settled solids, or the detection limit',s:'Field QC method, not a coded API test',t:'tss',
 i:[I('ml','Solids in tube','ml',0,{h:'0 if below the first mark'}),I('s','Sample volume','ml',10),I('g','Smallest mark on tube','ml',0.1)],
 f(v){ const b=v.ml<v.g,x=100*(b?v.g:v.ml)/v.s; return {o:[[b?'Solids: below':'Settled solids','pct',x,1]],w:[['Volume %',`100 × ${b?v.g:v.ml} ÷ ${v.s}`,`${b?'< ':''}${nf(x)} %`]],n:[b?`Report as: TSS < ${v.g} mL per ${v.s} mL sample, below the tube's detection limit.`:'','This is packed volume, not mg/L. For an mg/L or NTU limit you need a filtration or turbidity reading.'].filter(Boolean)}; }},

/* ================= PRODUCTS ================= */
{id:'lossrate',g:'loss',n:'Loss rate and plan',d:'Downhole loss rate from the pits, and the step in your plan that fits',s:'Volume balance. The limits and the plan are yours',
 i:[I('dv','Drop in pit volume','vol',3,{hd:'Pit readings'}),I('mn','Over','min',30),I('ad','Mud added to the pits in that time','vol',0),I('sf','Surface losses in that time','vol',0,{h:'Mud on cuttings, centrifuges, dumping and transfers out'}),I('dr','Drilled in that time','len',5),I('D','Hole size','dia',8.5),O('ret','Returns at surface','y',[['y','Yes'],['n','None']],{seg:1}),I('q','Flow rate','flow',2000,{cur:'q'}),I('pit','Active pit volume','vol',60),
  I('l1','Partial losses from','lrate',3,{hd:'Limits for this well',h:'Companies draw these lines in different places. Use the ones in your programme'}),I('l2','Severe losses from','lrate',10),
  {k:'plan',l:'This well\'s plan',q:'rows',share:'plan',keep:1,card:1,optl:1,hd:'This well\'s plan',addl:'Add a step',add:{a:'',lo:null},cols:[['a','What to do, such as: cut flow, spot pill A, wait 30 min','txt'],['lo','From loss rate','lrate']],h:'Copy the steps from your programme. They stay on this phone, and the answer shows the one that fits.',v:[{a:'',lo:null}]}],
 f(v){ if(!(v.mn>0)) return {e:'The time must be above zero.'}; if(v.l2<=v.l1) return {e:'The severe limit must be above the partial limit.'}; const nh=area(v.D)*v.dr,L=v.dv+v.ad-v.sf-nh,r=L/v.mn*60; if(r<-1e-9) return {e:`The pits are up ${nf(-r)} m³/h after allowing for hole and surface losses. Check the readings. If they are right, treat it as a possible influx and follow the well control procedure.`};
  const none=v.ret==='n',k=none?'Total':r>=v.l2?'Severe':r>=v.l1?'Partial':r>0?'Seepage':'None',P=v.plan.slice().sort((a,b)=>a.lo-b.lo),st=none?P[P.length-1]:P.filter(p=>p.lo<=r+1e-9).pop(),pc=v.q>0?100*r*1000/60/v.q:0;
  return {o:[['Downhole loss rate','lrate',r,1],['Type','num',r,1,k,''],['Lost in that time','vol',L],['Filled the new hole','vol',nh],['Share of flow','pct',pc],['Loss in 24 hours at this rate','vol',r*24],...(r>0?[['Hours until the active pit is gone','num',v.pit/r]]:[])],
  w:[['New hole',`π/4 × ${v.D}² × 0.00064516 × ${nf(v.dr)}`,`${nf(nh)} m³`],['Downhole loss',`${nf(v.dv)} + ${nf(v.ad)} − ${nf(v.sf)} − ${nf(nh)}`,`${nf(L)} m³`],['Rate',`${nf(L)} ÷ ${nf(v.mn)} × 60`,`${nf(r)} m³/h`]],
  step:P.length?st?{t:none?'Your plan, last step (no returns)':`Your plan, from ${nf(st.lo)} m³/h`,x:st.a||'This step has no text yet.'}:{t:'Your plan',x:'This rate is below your first step.'}:null,
  n:[none?'No returns: keep the hole full and watch the annulus level. Falling level can bring the well in.':'',pc>100?'The loss is more than the flow rate. Check the readings.':'','Let the flow settle before you read the pits. Changing flow rate, heating mud and filling lines all move the level.','The steel in new pipe is ignored, so the true loss is slightly higher while drilling.'].filter(Boolean)}; }},
{id:'lcmpill',g:'loss',n:'LCM pill builder',d:'Mud, sacks and pill weight for any mix, and strokes to spot it',s:'Mass and volume balance',
 i:[O('by','Size the pill by','len',[['len','Length of open hole'],['vol','Volume']],{seg:1,hd:'Pill size'}),I('D','Hole size','dia',8.5,{when:v=>v.by==='len'}),I('od','Pipe OD across the pill','dia',0,{when:v=>v.by==='len',h:'0 if the pipe will be above the pill'}),I('L','Length to cover','len',250,{when:v=>v.by==='len'}),I('ex','Excess','pct',0,{when:v=>v.by==='len'}),I('vol','Pill volume','vol',10,{when:v=>v.by==='vol'}),I('mw','Weight of the mud used','den',1.35,{cur:'mw'}),
  O('rc','Recipe','',()=>[['','Own mix'],...((root.MM_recipes?root.MM_recipes():[]).map(r=>[r.n,r.n]))],{hd:'LCM mix'}),
  {k:'mix',l:'Products',q:'rows',card:1,lib:1,addl:'Add a product',add:{n:'',c:null,r:2.7,s:25},cols:[['n','Product','txt'],['c','Dose','conc'],['r','Density','den'],['s','Sack','mass']],h:'The doses shown are only an example. Use the mix in your programme.',v:[{n:'Graphite, fine',c:20,r:2.2,s:25},{n:'Graphite, coarse',c:30,r:2.2,s:25},{n:'Calcium carbonate, medium',c:30,r:2.7,s:25}]},
  O('kp','Keep the finished pill at mud weight','n',[['n','No'],['y','Yes']],{chk:1,hd:'Pill weight',h:'Works out how much base fluid to cut the mud with, so the LCM does not make the pill heavier'}),I('rw','Density of the base fluid used to cut','den',1,{when:v=>v.kp==='y',h:'Water 1.00. Base oil is often about 0.80. Use brine density if you cut with brine'}),
  O('sp','Work out the strokes to spot it','n',[['n','No'],['y','Yes']],{chk:1,hd:'Spotting'}),...WELL.map(i=>Object.assign({},i,{when:v=>v.sp==='y'&&(!i.when||i.when(v))})),I('po','Pump output','stk',19.6,{hd:'Pump',when:v=>v.sp==='y'})],
 f(v){ const len=v.by==='len'; if(len&&v.od>=v.D) return {e:'The pipe OD must be smaller than the hole.'}; if(len&&!(v.L>0)) return {e:'The length must be above zero.'}; if(v.mix.some(r=>!(r.r>0&&r.s>0))) return {e:'Every product needs a density and a sack size above zero.'};
  const V=len?(area(v.D)-area(v.od))*v.L*(1+v.ex/100):v.vol,C=sum(v.mix,r=>r.c),sv=sum(v.mix,r=>r.c/1000/r.r); if(sv>=.6) return {e:`That is ${nf(sv*100)} % solids by volume. It will not pump.`}; const den0=v.mw*(1-sv)+C/1000,liq=1-sv,keep=v.kp==='y',o=[],w=[],n=[]; let fm=liq,fb=0,fx=0;
  if(keep){ if(den0>v.mw+1e-9){ if(v.rw>=v.mw) return {e:'The base fluid must be lighter than the mud.'}; fb=(den0-v.mw)/(v.mw-v.rw); fm=liq-fb; if(fm<=0) return {e:`This much LCM cannot be held at ${denf(v.mw)} SG, even in base fluid alone. Cut the dose, or use lighter products.`}; n.push(`The mud is ${nf(100*fb/liq)} % base fluid. That thins it, so check it still carries the LCM and add viscosifier${v.rw<.95?', emulsifier and wetting agent':''} if needed.`,'Adding base fluid changes the salinity, or the oil / water ratio in OBM. Pilot test the pill first.'); w.push(['Without a cut',`${denf(v.mw)} × ${nf(liq,4)} + ${nf(C)} ÷ 1000`,`${denf(den0)} SG`],['Base fluid',`(${denf(den0)} − ${denf(v.mw)}) ÷ (${denf(v.mw)} − ${denf(v.rw)}) × ${nf(V)}`,`${nf(fb*V)} m³`]); }
   else if(den0<v.mw-1e-9){ if(v.mw>=4.1) return {e:'Check the mud weight.'}; fx=(v.mw-den0)/(4.2-v.mw); fm=liq-fx; n.push('This LCM is lighter than the mud, so the pill needs barite (4.20 SG) to stay at mud weight, not base fluid.'); w.push(['Barite',`(${denf(v.mw)} − ${denf(den0)}) ÷ (4.2 − ${denf(v.mw)}) × 4200 × ${nf(V)}`,`${nf(fx*4200*V)} kg`]); } }
  const mud=V*fm,den=fm*v.mw+fb*v.rw+fx*4.2+C/1000; if(fb>0) o.push(['Pill weight with no cut','den',den0]);
  if(v.sp==='y'){ const g=wellGeo(v); if(g.e) return g; if(!g.ann.length) return {e:'The string does not reach into the hole.'}; const S=sum(g.str,r=>area(r.d)*r.L),A=sum(g.ann,r=>(area(r.D)-area(r.d))*r.L); let left=V,top=g.bit; for(const r of g.ann.slice().reverse()){ const c=area(r.D)-area(r.d),h=Math.min(r.L,left/c); top-=h; left-=h*c; if(left<=1e-9) break; }
   o.push(['First LCM reaches the bit after','str',S*1000/v.po],['All the pill is out after','str',(S+V)*1000/v.po],['Mud to chase the pill','vol',S]); if(V<=A) o.push(['Top of the pill, pipe on bottom','len',top]); else n.push('The pill is bigger than the whole annulus.'); w.push(['String volume',g.str.map(r=>`${nf(area(r.d)*1000)} L/m × ${nf(r.L)}`).join(' + '),`${nf(S)} m³`],['All out',`(${nf(S)} + ${nf(V)}) × 1000 ÷ ${v.po}`,`${nf((S+V)*1000/v.po)} stk`]); n.push('Strokes count from when the pill enters the top of the string, with the bit at the string depth you entered. Add your surface lines.'); }
  return {o:[['Pill volume','vol',V,1],['Mud needed','vol',mud,1],...(fb>0?[['Base fluid to cut it','vol',fb*V,1]]:[]),...(fx>0?[['Barite','mt',fx*4200*V,1]]:[]),['Pill weight','den',den,1],['Total LCM','mass',C*V],['Total LCM dose','conc',C],['Volume of the LCM itself','vol',V*sv],...o],
  tab:{h:['Product','Dose','To add','Sacks'],r:v.mix.map(r=>[r.n||'Unnamed',['conc',r.c],['mass',r.c*V],nf(r.c*V/r.s)])},
  w:[...(len?[['Pill volume',`π/4 × (${v.D}² − ${v.od}²) × 0.00064516 × ${nf(v.L)}${v.ex?` × ${nf(1+v.ex/100)}`:''}`,`${nf(V)} m³`]]:[]),['LCM volume',v.mix.map(r=>`${nf(r.c)} ÷ ${nf(r.r*1000)}`).join(' + ')+` = ${nf(sv,3)}, × ${nf(V)}`,`${nf(V*sv)} m³`],...w,['Mud needed',`${nf(V)} − ${nf(V*sv)}${fb?` − ${nf(fb*V)}`:''}${fx?` − ${nf(fx*V)}`:''}`,`${nf(mud)} m³`],...(fb||fx?[]:[['Pill weight',`${denf(v.mw)} × (1 − ${nf(sv,3)}) + ${nf(C)} ÷ 1000`,`${denf(den)} SG`]])],
  c:(()=>{ const M=mud*v.mw*1000+fb*V*v.rw*1000+fx*V*4200+C*V; return [`Mass: mud ${nf(mud*v.mw*1000)}${fb?` + base fluid ${nf(fb*V*v.rw*1000)}`:''}${fx?` + barite ${nf(fx*V*4200)}`:''} + LCM ${nf(C*V)} = ${nf(M)} kg ÷ ${nf(V)} m³ = ${denf(M/V/1000)} SG`,Math.abs(M/V/1000-(keep?v.mw:den))<1e-9]; })(),
  n:[...n,'Before pumping, check the largest particle and the dose against the limits for your MWD, motor, nozzles and any string screen.',den-v.mw>.03?`The pill is ${nf((den-v.mw),2)} SG heavier than the mud. Count that in the hydrostatic on the loss zone, or tick Keep the finished pill at mud weight.`:''].filter(Boolean)}; }},
{id:'lcmpsd',g:'loss',n:'LCM particle size check',d:'Does the mix bridge the fracture or pore, and will the shakers strip it out?',s:'Alsaba and others, fracture sealing criteria; one-third rule for pores; API RP 13C screen sizes. Curves estimated from D10, D50 and D90',
 i:[O('m','What are you sealing?','fr',[['fr','Fracture'],['po','Pores']],{seg:1,hd:'Loss zone'}),I('fw','Fracture width','um',500,{when:v=>v.m==='fr'}),I('pt','Pore throat size','um',60,{when:v=>v.m==='po'}),
  {k:'mix',l:'Products',q:'rows',card:1,lib:1,hd:'LCM mix',addl:'Add a product',add:{n:'',c:null,r:2.7,a:null,m:null,b:null},cols:[['n','Product','txt'],['c','Dose','conc'],['r','Density','den'],['a','D10','um'],['m','D50','um'],['b','D90','um']],h:'The sizes shown are only an example. Use the product data sheets.',v:[{n:'Graphite, fine',c:20,r:2.2,a:10,m:50,b:150},{n:'Graphite, coarse',c:30,r:2.2,a:200,m:500,b:900},{n:'Calcium carbonate, medium',c:30,r:2.7,a:100,m:300,b:700}]},
  O('sc','Shaker screen','0',[['0','Not checked'],...Object.keys(API100).map(k=>[k,'API '+k])],{hd:'Surface and tools'}),O('lm','Check against a tool limit','n',[['n','No'],['y','Yes']],{chk:1}),I('lim','Largest particle the tools will pass','um',3000,{when:v=>v.lm==='y',h:'From the MWD, motor or nozzle data. Check their dose limit too'})],
 f(v){ const M=v.mix.filter(p=>p.c>0); if(!M.length) return {e:'Enter a dose for at least one product.'}; const bad=M.find(p=>!(p.a>0&&p.m>p.a&&p.b>p.m)); if(bad) return {e:`${bad.n||'A product'}: D10 must be below D50, and D50 below D90.`}; if(M.some(p=>!(p.r>0))) return {e:'Every product needs a density above zero.'}; const fr=v.m==='fr',w=fr?v.fw:v.pt; if(!(w>0)) return {e:'The opening must be above zero.'};
  const B=blendPsd(M),d10=B.Q(.1),d50=B.Q(.5),d90=B.Q(.9),seal=(m,b)=>fr?Math.min(m/.3,b/1.2):3*m,mx=seal(d50,d90),n50=fr?.3*w:w/3,n90=1.2*w,a=d50>=n50*(1-1e-9),b=!fr||d90>=n90*(1-1e-9),ok=a&&b,over=100*(1-B.F(w)),sc=API100[v.sc],off=sc?100*(1-B.F(sc)):0,big=v.lm==='y'?100*(1-B.F(v.lim)):0,um=x=>(x>=10?String(Math.round(x)):nf(x))+' µm';
  return {o:[[fr?'Blend suits fractures up to':'Blend suits pores up to','um',mx,1],['For this '+(fr?'fracture':'pore size'),'num',ok?1:0,1,ok?'Fits':'Too fine',''],['Blend D10','um',d10],['Blend D50','um',d50],['D50 needed, at least','um',n50],['Blend D90','um',d90],...(fr?[['D90 needed, at least','um',n90]]:[]),['Larger than the opening','pct',over],...(sc?[['Stripped out by API '+v.sc,'pct',off]]:[]),...(v.lm==='y'?[['Larger than the tool limit','pct',big]]:[])],
  tab:{h:['Product','D50','D90','Suits up to'],r:M.map(p=>[p.n||'Unnamed',['um',p.m],['um',p.b],['um',seal(p.m,p.b)]])},
  psd:{x:[],mix:M.map(p=>Object.assign({},p)),w,fr,sc:sc||0},
  w:[['Blend','Each curve weighted by its volume, dose ÷ density',`D50 ${um(d50)}, D90 ${um(d90)}`],...(fr?[['D50 rule',`3/10 × ${nf(w)}`,`${um(n50)}, ${a?'met':'not met'}`],['D90 rule',`6/5 × ${nf(w)}`,`${um(n90)}, ${b?'met':'not met'}`],['Widest fracture',`smaller of ${nf(d50)} ÷ 0.3 and ${nf(d90)} ÷ 1.2`,um(mx)]]:[['D50 rule',`${nf(w)} ÷ 3`,`${um(n50)}, ${a?'met':'not met'}`],['Largest pore',`3 × ${nf(d50)}`,um(mx)]])],
  c:[`Curve check: ${nf(100*B.F(d50))} % of the blend is smaller than ${um(d50)}`,Math.abs(B.F(d50)-.5)<1e-6],
  n:[big>1?`About ${nf(big)} % of the LCM is larger than your tool limit. Do not pump it through those tools without checking with the tool company.`:'',off>10?`The shakers would take out about ${nf(off)} % of the LCM. Plan to bypass them, or to keep topping it up.`:'',fr?'The fracture rule comes from lab tests on granular LCM. Fracture width is a guess on most wells, so aim above it.':'The one-third rule is an old minimum for starting a bridge. A reservoir drill-in fluid needs a proper packing design.','Carbonate and graphite grind down in the pumps and bit. Sizes on the data sheet are for new product.','This checks size only. Dose, strength and how the pill is squeezed matter as much.'].filter(Boolean)}; }},
{id:'product',g:'prod',n:'Product addition',d:'Mass, sacks or MT, and mixing rate for any product',s:MB,
 i:[O('p','Product','',()=>[['','Any product'],...((root.MM_products&&root.MM_products())||[]).map(p=>[p.n,isBulk(p)?`${p.n} (bulk, MT)`:`${p.n} (${p.k} kg)`])]),I('c1','Concentration now','conc',4),I('c2','Target concentration','conc',6),VOL,I('sk','Sack size','mass',25,{when:v=>!v.p}),I('q','Flow rate','flow',2000,{cur:'q'}),I('circ','Mix over','num',1,{h:'circulations of this volume'})],
 f(v){ if(v.c2<=v.c1) return {e:'The target must be above the current concentration. Dilution lowers it.'}; const p=((root.MM_products&&root.MM_products())||[]).find(x=>x.n===v.p),sk=p?p.k:v.sk,m=(v.c2-v.c1)*v.vol,t=v.vol*1000/v.q*v.circ; if(isBulk(p)) return {o:[[p.n,'mt',m,1],['Time available','min',t],['Mixing rate','mth',m/t]],w:[['Mass',`(${nf(v.c2)} − ${nf(v.c1)}) × ${nf(v.vol)}`,`${nf(m)} kg = ${nf(m/1000)} MT`],['Time',`${nf(v.vol)} × 1000 ÷ ${nf(v.q)} × ${v.circ}`,`${nf(t)} min`]],n:['This is the product alone. Barite also adds volume: to hit a mud weight, use Weight up.']}; return {o:[['Product to add','mass',m,1],['Sacks','num',m/sk,1],['Time available','min',t],['Mixing rate','mrate',m/t],['Minutes per sack','min',t/(m/sk)]],w:[['Mass',`(${nf(v.c2)} − ${nf(v.c1)}) × ${nf(v.vol)}`,`${nf(m)} kg`],['Sacks',`${nf(m)} ÷ ${nf(sk)}`,nf(m/sk)],['Time',`${nf(v.vol)} × 1000 ÷ ${nf(v.q)} × ${v.circ}`,`${nf(t)} min`]]}; }},
{id:'losses',g:'prod',n:'Daily volume balance',d:'Losses from start, built, received and end volumes',s:'Volume balance',
 i:[I('s','Start volume (hole + pits)','vol',320),I('b','Built','vol',25),I('r','Received','vol',0),I('w','Weight material and chemicals','vol',1.5),I('t','Backloaded / transferred out','vol',10),I('e','End volume (hole + pits)','vol',318),I('k1','Known: on cuttings and SCE','vol',9),I('k2','Known: other surface','vol',2)],
 f(v){ const l=v.s+v.b+v.r+v.w-v.t-v.e,u=l-v.k1-v.k2; return {o:[['Total losses','vol',l,1],['Not accounted for (downhole?)','vol',u,1]],w:[['Losses',`${nf(v.s)} + ${nf(v.b)} + ${nf(v.r)} + ${nf(v.w)} − ${nf(v.t)} − ${nf(v.e)}`,`${nf(l)} m³`],['Unaccounted',`${nf(l)} − ${nf(v.k1)} − ${nf(v.k2)}`,`${nf(u)} m³`]],n:[u<0?'Negative: a gain, or an entry is wrong. Rule out an influx first.':'','Enter hole volume with new hole included.'].filter(Boolean)}; }},
{id:'lgsdil',g:'prod',n:'Dilute low-gravity solids',d:'Dilution to bring LGS down, holding mud weight',s:MB,
 i:[VOL,MW,I('l1','LGS now','pct',8,{cur:'lgs'}),I('l2','LGS target','pct',5),I('ld','LGS in dilution fluid','pct',0),I('rd','Dilution fluid density','den',1.06),...WMI],
 f(v){ v=wmv(v); if(v.l2>=v.l1||v.ld>=v.l2) return {e:'The target must lie between the current LGS and that of the dilution fluid.'}; if(v.rb<=v.mw) return {e:'The weight material must be denser than the mud.'}; const V=v.vol,vf=V*(v.l1-v.ld)/(v.l2-v.ld); // before weighting
  // solve dilution d and weight material volume b together: LGS and density both hold
  const a=(v.mw-v.rd)/(v.rb-v.mw),d=V*(v.l1-v.l2)/(v.l2*(1+a)-v.ld),b=d*a,m=b*v.rb*1000,tot=V+d+b;
  return {o:[['Dilution fluid','vol',d,1],wmO(v,m),['Final volume','vol',tot],['Volume to move out for constant pits','vol',d+b]],w:[['Weight material per m³ of dilution',`(${denf(v.mw)} − ${denf(v.rd)}) ÷ (${v.rb} − ${denf(v.mw)})`,`${nf(a,4)} m³`],['Dilution',`${nf(V)} × (${v.l1} − ${v.l2}) ÷ (${v.l2} × ${nf(1+a,4)} − ${v.ld})`,`${nf(d)} m³`]],
  c:[`LGS after: ${nf((V*v.l1+d*v.ld)/tot)} %; weight after: ${denf((V*v.mw+d*v.rd+b*v.rb)/tot)} SG`,Math.abs((V*v.l1+d*v.ld)/tot-v.l2)<1e-6],n:['Dumping mud before you dilute needs less dilution than diluting the full volume first.']}; }},
{id:'sre',g:'prod',n:'Solids removal efficiency',d:'How well the solids control kit did over an interval',s:'Dilution method (API RP 13C approach)',
 i:[I('D','Hole size','dia',12.25,{h:'Use calipered size if washed out'}),I('L','Interval drilled','len',800),I('por','Porosity','pct',15),I('ds','Drilled solids in mud','pct',5),I('b','New mud built over interval','vol',250)],
 f(v){ const c=area(v.D)*v.L*(1-v.por/100),t=c/(v.ds/100),df=v.b/t,e=100*(1-df); return {o:[['Solids removal efficiency','pct',e,1],['Drilled solids generated','vol',c],['Dilution if nothing removed','vol',t],['Dilution factor','num',df]],w:[['Drilled solids',`π/4 × (${v.D} × 0.0254)² × ${nf(v.L)} × ${1-v.por/100}`,`${nf(c)} m³`],['No-removal dilution',`${nf(c)} ÷ ${v.ds/100}`,`${nf(t)} m³`],['Efficiency',`100 × (1 − ${nf(v.b)} ÷ ${nf(t)})`,`${nf(e)} %`]],n:[e<0?'Negative: more mud was built than solids alone needed. Losses or volume build are in the figure.':'','Holds only if drilled solids were steady over the interval and new mud was built for dilution, not losses.'].filter(Boolean)}; }}
];

/* ---------- safe expression evaluator for user calculators ---------- */
function evalExpr(src, vars) {
  const FN={sqrt:Math.sqrt,log:Math.log10,log10:Math.log10,ln:Math.log,exp:Math.exp,abs:Math.abs,round:Math.round,min:Math.min,max:Math.max,pow:Math.pow};
  const s=String(src).replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi'),tk=[]; const re=/\s*(?:(\d+(?:\.\d+)?(?:e[+-]?\d+)?|\.\d+)|([a-z_][a-z0-9_]*)|([-+*\/^(),]))/iy; let p=0;
  while(p<s.length){ if(!s.slice(p).trim()) break; re.lastIndex=p; const m=re.exec(s); if(!m) throw Error(`Cannot read "${s.slice(p).trim()[0]}"`); p=re.lastIndex; tk.push(m[1]!==undefined?{n:+m[1]}:m[2]?{id:m[2]}:{o:m[3]}); }
  let i=0; const pk=o=>tk[i]&&tk[i].o===o, eat=o=>pk(o)&&++i, need=o=>{if(!eat(o)) throw Error(`Missing "${o}"`);};
  const add=()=>{let a=mul();for(;;){if(eat('+'))a+=mul();else if(eat('-'))a-=mul();else return a;}}, mul=()=>{let a=un();for(;;){if(eat('*'))a*=un();else if(eat('/'))a/=un();else return a;}},
   un=()=>eat('-')?-un():eat('+')?un():pw(), pw=()=>{const a=at();return eat('^')?Math.pow(a,un()):a;},
   at=()=>{const t=tk[i++];if(!t) throw Error('The formula stops early');if(t.n!==undefined) return t.n;if(t.o==='('){const a=add();need(')');return a;}
    if(t.id){if(pk('(')){if(!Object.prototype.hasOwnProperty.call(FN,t.id)) throw Error(`No function called ${t.id}`);i++;const a=[add()];while(eat(','))a.push(add());need(')');return FN[t.id](...a);}
     if(t.id==='pi') return Math.PI;if(Object.prototype.hasOwnProperty.call(vars,t.id)) return vars[t.id];throw Error(`No input called ${t.id}`);} throw Error(`Unexpected "${t.o}"`);};
  const r=add(); if(i<tk.length) throw Error('Something is left over at the end'); return r;
}

const api={API100,finer,blendPsd,TUB,TUBG,wellGeo,WLAB,brineW,U,toU,fromU,nf,denf,CALCS,GROUPS,TAB,SAT,WM,MM,brineRho,mixRho,wbmSolids,obmSolids,obmSalt,pfmf,annSec,pipeSec,hbFit,evalExpr,G,PPB,F,solve};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MudEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
