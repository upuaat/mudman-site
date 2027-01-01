const E=require('./engine.js');let ok=0,bad=0;const near=(n,a,b,t)=>{if(Math.abs(a-b)<=t)ok++;else{bad++;console.log('FAIL',n,a,'expected',b)}};
const run=(id,o={})=>{const c=E.CALCS.find(x=>x.id===id),v={};for(const i of c.i)v[i.k]=JSON.parse(JSON.stringify(i.v));Object.assign(v,o);const r=c.f(v);if(r.e)return r;r.g=l=>{const x=r.o.find(y=>y[0].startsWith(l));if(!x)throw Error(id+': no '+l);return x[2]};return r};
// Amoco WBM example: 16.0 ppg, 57% water, 7.5% oil, 73000 Cl. uses 8.33 so feed sg=16/8.33, barite 4.2, lgs 2.6
let r=run('retortwbm',{mw:16/8.33,vw:57,vo:7.5,cl:73000,basis:'NaCl',ro:.84,rh:4.2,rl:2.6});
near('VCW',r.g('Brine phase'),59.3,.05);near('rhoCW',r.g('Brine density'),1.08,.005);near('VS',r.g('Corrected'),33.2,.05);near('avg',r.g('Average'),3.66,.01);near('LGS',r.g('Low-'),11.2,.15);near('HGS',r.g('High-'),22.0,.15);near('MLGS',r.g('LGS')/2.853,101.9,1.6);near('MHGS',r.g('HGS')/2.853,323.4,2.5);
// Amoco MBT: MBT 28 lb/bbl, LGS 101.9 -> bentonite 18.9
r=run('mbt',{mb:28/5*2,s:2,lgs:101.9*2.853});near('Ben',r.g('Bentonite, est')/2.853,18.9,.1);near('D/B',r.g('Drilled solids ÷'),4.4,.1);
// Amoco OBM A (CaCl2) and B (NaCl): 11.0 ppg/8.34, diesel .84, LGS 2.65
r=run('wps',{ag:11.6,s:2,vw:25,vo:59.5,mode:'CaCl2'});near('A WC',r.g('CaCl₂ in'),26.7,.1);near('A rho',r.g('Brine density'),1.24,.005);near('A VB',r.g('Brine in mud'),27.5,.1);near('A Cl',r.g('Whole-mud chl'),58000,1);
r=run('retortobm',{mw:11/8.34,vo:59.5,vw:25,clom:58000,mode:'CaCl2',ro:.84,rh:4.2,rl:2.65});near('A HGS',r.g('High'),8.6,.25);near('A LGS',r.g('Low'),4.4,.25);near('A VS',r.g('Corrected'),13.0,.1);
r=run('retortobm',{mw:11/8.34,vo:59.5,vw:25,clom:44000,mode:'NaCl',ro:.84,rh:4.2,rl:2.65});near('B HGS',r.g('High'),10,.25);near('B LGS',r.g('Low'),2.9,.25);near('B WN',r.g('Salt in'),22.5,.1);near('B rho',r.g('Brine den'),1.17,.005);
r=run('obmlime',{a:5.2,s:2});near('A lime',r.g('Excess')/2.853,3.4,.05);
// Published 550 mg/L Ca -> 0.51 lb/bbl soda ash (all-water basis)
r=run('calcium',{ca:650,t:100,fw:100,pu:100,vol:1});near('soda',r.g('Add')/2.853,.51,.003);
r=run('magnesium',{mg:430,t:0,fw:100,pu:100,vol:1});near('Mg 430',r.g('Caustic')/2.853,.5,.01);
r=run('carbonate',{co:100,hc:0,t:0,fw:100,vol:1,r:'lime'});near('lime CO3',r.g('Lime')/2.853,.043,.0005);
r=run('carbonate',{co:0,hc:100,t:0,fw:100,vol:1,r:'lime'});near('lime HCO3',r.g('Lime')/2.853,.043,.0006);
// drillingformulas CCI: AV 140 ft/min, PV17 YP15, 9.2 ppg -> 1.14
{const n=3.322*Math.log10(49/32);near('n',n,.61472,.001);r=run('cci',{pv:17,yp:15/2.088543,mw:9.2/8.345404,D:8.5,od:5,q:(()=>{const A=Math.PI/4*(8.5**2-25)*.64516;return A*140/3.28084})()});near('CCI',r.g('Carrying'),1.14,.005)}
// classic barite: 1470(W2-W1)/(35-W2): 100 bbl 12->13 ppg
r=run('weightup',{vol:100/6.289811,mw:12/8.345404,mw2:13/8.345404,wm:'x',rb:35/8.345404,fix:'start'});near('barite',r.g('Weight mat')*2.204623,1470/22*100,8);
// 0.052 hydrostatic, triplex .000243, annular velocity 24.5
r=run('hydro',{mw:10/8.345404,tvd:10000/3.28084});near('hyd',r.g('Hydro')*14.50377,5195,2);
r=run('pump',{d:6,L:12,e:100});near('trip',r.g('Output')*.006289811,.10498,.0001);
r=run('capacity',{D:12.25,od:5,id:4.276,q:800/.2641721});near('AV',r.g('Annular vel')*3.28084,24.51*800/(12.25**2-25),.1);
r=run('bit',{mw:12/8.345404,q:500/.2641721,n:3,z:12,D:8.5});near('bit dP',r.g('Bit pres')*14.50377,12*250000/(10858*.33134**2),1);
// alkalinity table, titrations
near('OH',run('pfmf',{pf:2,mf:2}).g('Hydr'),680,.1);near('CO3',run('pfmf',{pf:1,mf:3}).g('Carb'),1200,.1);near('HCO3',run('pfmf',{pf:1,mf:3}).g('Bicarb'),1220,.1);
near('ggt',run('ggts',{L:200,f:'0.12',s:10}).g('Sul'),2.4,1e-9);near('ggt hi',run('ggts',{L:.4,f:'1500',s:10}).g('Sul'),60,1e-9);near('ggc',run('ggtc',{L:100,s:10}).g('Tot'),25,1e-9);
near('lime wbm',run('lime',{pm:4,pf:.8,fw:80}).g('Ex')/2.853,.26*(4-.64),.002);
// brine tables against the independent supplier table (ppg, wt%)
for(const[w,p]of[[2,8.45],[6,8.69],[10,8.94],[16,9.32],[20,9.58],[26,10]])near('NaCl '+w,E.brineRho('NaCl',w)*8.3454,p,.03);
for(const[w,p]of[[2,8.44],[6,8.66],[10,8.88],[16,9.22],[20,9.46],[24,9.7]])near('KCl '+w,E.brineRho('KCl',w)*8.3454,p,.03);
near('NaCl Cl',run('brinemake',{salt:'NaCl',by:'w',w:10}).g('Chloride'),64949,250);near('KCl Cl',run('brinemake',{salt:'KCl',by:'w',w:10}).g('Chloride'),50556,250);near('NaCl ppb',run('brinemake',{salt:'NaCl',by:'w',w:10}).g('Salt per')/2.853,37.49,.15);near('KCl water',run('brinemake',{salt:'KCl',by:'w',w:10,vol:100,pu:100}).g('Fresh'),95.7,.3);
for(const[w,s]of[[10,1.0831],[20,1.178]])near('CaCl2 '+w,E.brineRho('CaCl2',w),s,.004);
// salinity build -> titrate -> recover round trip through build OBM
r=run('mixobm',{vol:1,ds:0,dl:0});{const salt=r.g('CaCl₂'),w=r.g('Fresh')*99.82,o=r.g('Base oil')*100,cl=salt*1000/1.5652;const q=run('retortobm',{mw:1.5,vo:o,vw:w/.9982*.9982,clom:cl,ro:.8});near('OBM trip WC',q.g('Salt in'),25,.1);near('OBM trip LGS',q.g('Low'),0,.35);near('OBM OWR',q.g('Oil / w'),80,.1)}
r=run('mixwbm',{vol:1,ad:0,g:0,salt:'KCl',w:12,mw:1.4});{const w=r.g('Fresh')*100,rho=E.brineRho('KCl',12);const q=run('retortwbm',{mw:1.4,vw:w,vo:0,cl:rho*.12*1e6*.47555,basis:'KCl'});near('WBM trip LGS',q.g('Low'),0,.05)}
// influx round trips
r=run('salt',{vol:200,fw:80,c1:60000,c2:(160*60000+20*19000)/180,ci:19000});near('influx',r.g('Influx'),20,1e-6);
r=run('obmwater',{vol:100,o1:60,w1:15,o2:60/1.05,w2:20/1.05});near('water',r.g('Water'),5,1e-6);
// potassium three ways, glycol curve
near('rq K',run('kcl',{m:'rq',rd:.55,da:1,db:100}).g('Potassium'),55000,1e-6);near('rq KCl',run('kcl',{m:'rq',rd:.55,da:1,db:100}).g('KCl in'),104.87,.01);near('rq 50',run('kcl',{m:'rq',rd:1.1,da:2,db:100}).g('Potassium'),55000,1e-6);
near('k known',run('kcl',{m:'k',k:55000}).g('KCl in'),104.87,.01);near('cent',run('kcl',{m:'cent',cc:35,cf:3.5}).g('KCl in'),70,1e-9);near('range lo',25*E.MM.KCl/E.MM.K,48,.5);near('range hi',120*E.MM.KCl/E.MM.K,229,.5);
{const cal=[{x:0,y:0},{x:3,y:4},{x:6,y:8}];r=run('glycol',{bx:4.5,cal,liq:75,tg:6,vol:100});near('gly liq',r.g('Glycol in retort'),6,1e-9);near('gly mud',r.g('Glycol in mud'),4.5,1e-9);near('gly add',r.g('Glycol to'),100*1.5/94,1e-9);near('gly out',run('glycol',{bx:7,cal,liq:75,tg:6,vol:100}).e?1:0,1,0)}
// FIT: published field form P = 0.052 x (EMW - MW) x TVD, and both directions agree
r=run('emw',{m:'p',mw:10/8.345404,tg:14/8.345404,tvd:5000/3.28084});near('FIT psi',r.g('Surface pressure')*14.50377,.052*4*5000,2);
near('FIT back',run('emw',{m:'e',mw:10/8.345404,p:r.g('Surface pressure'),tvd:5000/3.28084}).g('Equivalent')*8.345404,14,1e-9);
near('comp w',run('emw',{ob:'wbm',ww:100}).g('Mud compress')/14.50377,3,1e-9);near('comp o',run('emw',{ob:'obm',oo:100,ow:0}).g('Mud compress')/14.50377,5,1e-9);
{const a=run('emw',{ob:'obm',oo:60,ow:20,V:100}).g('Mud to pump'),b=run('emw',{ob:'wbm',ww:80,V:100}).g('Mud to pump');near('obm>wbm',a/b,3.64/2.44,1e-9)}
{const a=run('emw',{cm:'csg',cv:.2,cp:50,cV:100,V:100,m:'e',p:50});near('csg',a.g('Mud to pump'),.2,1e-12)}
// barite is reported in MT only
for(const id of['weightup','mixwbm','mixobm','lgsdil']){const d=run(id);near(id+' MT',d.o.find(o=>o[0]==='Barite')[1]==='mt'&&!d.o.some(o=>/Sack/.test(o[0]))?1:0,1,0);near(id+' CaCO3',run(id,{wm:'2.7'}).o.some(o=>o[0]==='Weight material'&&o[1]==='mass')?1:0,1,0)}
near('MT value',E.toU('mt',12345,'MT'),12.345,1e-9);
// evaluator
for(const[e,x]of[['2+3*4^2',50],['-2^2',-4],['(1+2)*3/9',1],['sqrt(16)+log(100)',6],['min(3,a,5)',2],['2^-1',.5]])near(e,E.evalExpr(e,{a:2}),x,1e-12);
for(const e of['alert(1)','a.b','2+','(2','constructor','2 2','__proto__','toString(1)']){let t=0;try{E.evalExpr(e,{a:1})}catch(_){t=1}near('reject '+e,t,1,0)}
// units round trip
for(const[q,d]of Object.entries(E.U))for(const u of Object.keys(d.u))near(q+u,E.fromU(q,E.toU(q,3.7,u),u),3.7,1e-9);
for(const[q,d]of Object.entries(E.U)){if(!d.u[d.m]||!d.u[d.f]){bad++;console.log('unit',q)}}
// all defaults run, checks close; fuzz +-30%
const ids=new Set();for(const c of E.CALCS){if(ids.has(c.id)){bad++;console.log('dup',c.id)}ids.add(c.id);const d=c.blank?{e:1}:run(c.id);if(d.e&&c.blank)continue;if(d.e){bad++;console.log('default error',c.id,d.e);continue}
 for(const o of d.o){if(!E.U[o[1]]){bad++;console.log('unit?',c.id,o)}if(!isFinite(o[2])){bad++;console.log('NaN',c.id,o)}}if(d.c&&!d.c[1]){bad++;console.log('check',c.id,d.c)}
 for(const i of c.i)if(i.q!=='opt'&&i.q!=='rows'&&!E.U[i.q]){bad++;console.log('q?',c.id,i.k)}
 for(let t=0;t<300;t++){const v={};for(const i of c.i)v[i.k]=i.q==='rows'?JSON.parse(JSON.stringify(i.v)):i.q==='opt'?(Array.isArray(i.opts)?i.opts[t%i.opts.length][0]:i.v):i.v*(.7+.6*Math.random());const x=c.f(v);if(!x.e&&x.c&&!x.c[1]){bad++;console.log('fuzz check',c.id,x.c[0],JSON.stringify(v));break}ok++}}
console.log('calcs',E.CALCS.length,'ok',ok,'bad',bad);process.exit(bad?1:0);
