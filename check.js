const E=require('./engine'),C=require('./content');const c=new Set(E.CALCS.map(x=>x.id)),t=new Set(C.TESTS.map(x=>x.id)),f=new Set(C.FIXES.map(x=>x.id)),s=new Set(C.SIGNS.map(x=>x[0]));let b=0;const m=(...a)=>{b++;console.log(...a)};
for(const x of C.TESTS)for(const k of[x.calc,x.calc2])if(k&&!c.has(k))m('test calc',x.id,k);
for(const x of C.FIXES){for(const k of x.calc)if(!c.has(k))m('fix calc',x.id,k);for(const k in x.sig)if(!s.has(k))m('sig',x.id,k)}
for(const x of E.CALCS){if(x.t&&!t.has(x.t))m('calc test',x.id,x.t);if(x.x&&!f.has(x.x))m('calc fix',x.id,x.x);if(!/^[a-z0-9-]+$/.test(x.id))m('id',x.id)}
for(const x of C.TABLES)if(x.r)for(const r of x.r)if(r.length!==x.h.length)m('table',x.id,r);
// density table and factors against computed
for(const r of C.TABLES[0].r)if(Math.abs(r[1]*8.345404-r[2])>.06)m('ppg',r,r[1]*8.345404);
const M=E.MM,q=(a,b,n=1)=>n*a/b;const tr={'Soda ash':q(M.soda,M.Ca),'Sodium bicarbonate':q(M.bicarb,M.Ca),'Caustic soda':q(M.caustic,M.Mg,2),'Gypsum':q(M.gyp,M.CO3),'Zinc oxide':1.06*2.853,'Zinc carbonate':1.4*2.853};
for(const r of C.TABLES.find(x=>x.id=='t-treat').r){const k=r[1]=='Lime'?q(M.lime,r[0].startsWith('CO')?M.CO3:M.HCO3):tr[r[1]];console.log(r[0],r[1],k.toFixed(3),(k/2853).toFixed(5),'|',r[2],r[3])}
console.log('Cl>NaCl',M.NaCl/M.Cl,'KCl',M.KCl/M.Cl,'CaCl2',M.CaCl2/2/M.Cl,'K>KCl',M.KCl/M.K,'Ca>CaCl2',M.CaCl2/M.Ca,'CaCO3',100.087/M.Ca,'Na',M.NaCl/22.990);
{const lim=Object.fromEntries(C.TABLES.find(x=>x.id=='t-screens').r.map(r=>[r[0],r[1].match(/[\d.]+/g).map(Number)]));for(const id of['t-xr','t-xl'])for(const r of C.TABLES.find(x=>x.id==id).r){const l=lim[r[1]];if(!l||+r[2]<l[0]-.5||+r[2]>l[1]+.5)m('screen D100 outside its API band',r,l)}}
{const P={'20/94':18.936,'20/133':18.542,'13 3/8/61':12.359,'13 3/8/72':12.191,'12x':0,'9 5/8/53.5':8.379,'9 5/8/40':8.679,'11 3/4/47':10.844,'7/29':6.059,'7/32':5.969,'4 1/2/13.5':3.795};for(const r of C.TABLES.find(x=>x.id=='t-casing').r){const p=P[r[0].replace('\u00a0',' ')+'/'+r[1]];if(p&&+r[4]!==p)m('drift',r,p)}}
for(const r of C.TABLES.find(x=>x.id=='t-screens').r){const q=r[1].match(/[\d.]+/g).map(Number),a=E.API100[r[0]];if(a&&(a<q[0]||a>q[1]))m('API mid',r,a)}
console.log('tests',t.size,'fixes',f.size,'problems',b);
