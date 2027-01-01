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
r=run('mixwbm',{vol:1,ad:0,g:0,salt:'KCl',src:'dry',w:12,mw:1.4});{const w=r.g('Fresh')*100,rho=E.brineRho('KCl',12);const q=run('retortwbm',{mw:1.4,vw:w,vo:0,cl:rho*.12*1e6*.47555,basis:'KCl'});near('WBM trip LGS',q.g('Low'),0,.05)}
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
// well geometry, several casings, liner and riser: volumes worked separately with the 1029.4 and 1.9735 field constants
{const P=[{od:5,id:4.276,z:3800},{od:6.5,id:2.8125,z:4000}],C3=[{t:'csg',D:18.73,z:700},{t:'csg',D:12.347,z:1800},{t:'csg',D:8.535,z:3300},{t:'oh',D:8.5,z:4000}],L=(D,d,l)=>(D*D-d*d)*.506707*l/1000;
 const a=L(8.535,5,3300)+L(8.5,5,500)+L(8.5,6.5,200);near('3 csg',run('volumes',{sec:C3,pipe:P}).g('Annulus'),a,1e-3);near('any order',run('volumes',{sec:C3.slice().reverse(),pipe:P.slice().reverse()}).g('Annulus'),a,1e-3);
 const ln=[{t:'csg',D:18.73,z:700},{t:'csg',D:12.347,z:1800},{t:'lin',D:8.535,z:3300,top:1700},{t:'oh',D:8.5,z:4000}];near('liner',run('volumes',{sec:ln,pipe:P}).g('Annulus'),L(12.347,5,1700)+L(8.535,5,1600)+L(8.5,5,500)+L(8.5,6.5,200),1e-3);
 r=run('volumes',{sec:ln,pipe:P,ris:'y',rD:19.5,rz:350});near('riser',r.g('Annulus'),L(19.5,5,350)+L(12.347,5,1350)+L(8.535,5,1600)+L(8.5,5,500)+L(8.5,6.5,200),1e-3);near('riser only',r.g('Of which'),L(19.5,5,350),1e-3);
 r=run('volumes',{sec:ln,pipe:[{od:5,id:4.276,z:3500}]});near('below bit',r.g('Below'),L(8.5,0,500),1e-3);near('str',r.g('String'),L(4.276,0,3500),1e-3);
 near('wash oh',run('volumes',{sec:C3,pipe:P,wash:10}).g('Annulus')-a,L(8.5,0,700)*.1,1e-3);
 near('gap',run('volumes',{sec:[{t:'csg',D:12.347,z:1800},{t:'lin',D:8.535,z:3300,top:2000}],pipe:[{od:5,id:4,z:3000}]}).e?1:0,1,0);near('too deep',run('volumes',{sec:C3,pipe:[{od:5,id:4,z:4500}]}).e?1:0,1,0);near('no fit',run('volumes',{sec:C3,pipe:[{od:9,id:4,z:3900}]}).e?1:0,1,0);
 for(const id of['volumes','hydraulics'])near(id+' runs',run(id,{sec:ln,pipe:P,ris:'y'}).e?0:1,1,0)}
// ID from capacity, every tubular both ways
for(const t of E.TUB)near('ID '+t[1],run('idcap',{m:'cap',cap:t[4]**2*.506707}).g('Inside'),t[4],1e-3);near('ID ann',run('idcap',{m:'tot',vol:(12.25**2-25)*.506707,L:1000,p:'y',od:5}).g('Inside'),12.25,1e-3);
near('20# 133 bbl/ft',18.73**2/1029.4,.3408,1e-4);
// brines: 1.15 SG KCl, 1.36 SG CaCl2
r=run('kcl',{m:'k',k:55000,tg:140,vol:200,fw:80,ad:'br',rk:1.15});near('kcl brine',r.g('Neat'),160*(140-104.872)/(257.013-140),.01);near('kcl bags',run('kcl',{m:'k',k:55000,tg:140,vol:200,fw:80,ad:'bb',bb:1000}).g('KCl to add'),(140-104.872)*160,.5);near('kcl done',run('kcl',{m:'k',k:80000,tg:140,ad:'br'}).g('Neat'),0,0);
{const a=run('mixwbm',{src:'br'}),b=run('mixwbm',{src:'dry'});near('wbm same KCl',a.g('KCl in that'),b.g('KCl'),1e-6);near('wbm water',a.g('Fresh')*998.2+a.g('Neat')*1150-a.g('KCl in that'),b.g('Fresh')*998.2,1e-6);near('wbm barite',a.g('Barite'),b.g('Barite'),1e-6)}
{const d=run('wpsup',{ad:'br',vol:100,vw:20,w1:20,w2:25,rk:1.36}),w=E.brineW('CaCl2',1.36,45),M=d.g('CaCl₂ brine')*1360,W=20*998.2,s=W*.25;near('wps brine',(s+M*w/100)/(W+s+M)*100,25,1e-6);near('CaCl2 1.36',w,37.2,.2);near('wps sk',run('wpsup',{ad:'sk',vol:100,vw:20,w1:20,w2:25,pu:100}).g('CaCl₂ to'),W*(1/3-.25),1e-6)}
r=run('ggts',{L:200,f:'0.12',s:10});near('H2S',r.g('H₂S'),2.4*34.076/32.06,1e-9);
{const c=E.CALCS.find(x=>x.id==='glycol'),q=c.plot({bx:4.5,cal:[{x:6,y:8},{x:0,y:0},{x:3,y:4},{x:null,y:null}]});near('plot y',q.y,6,1e-9);near('plot out',c.plot({bx:9,cal:[{x:6,y:8},{x:0,y:0}]}).y===undefined?1:0,1,0)}
// LCM pill and loss rate
{const a=.5067075*8.5**2*250/1000,mx=[{n:'a',c:80,r:2.6,s:25}];r=run('lcmpill',{D:8.5,od:0,L:250,mix:mx,mw:1.4});near('pill vol',r.g('Pill volume'),a,2e-4);near('pill mud',r.g('Mud needed'),a*(1-80/2600),2e-4);near('pill kg',r.g('Total LCM'),80*a,.02);near('pill SG',r.g('Pill weight'),1.4*(1-80/2600)+.08,1e-12);
 r=run('lcmpill',{D:14,od:5,L:220,ex:10,mix:[{n:'a',c:19,r:2.2,s:25},{n:'b',c:28,r:2.7,s:25}]});const b=.5067075*(196-25)*220*1.1/1000;near('pill ann',r.g('Pill volume'),b,5e-4);near('two SG',r.g('Volume of the'),b*(19/2200+28/2700),1e-5);
 r=run('lcmpill',{by:'vol',vol:10,sp:'y',po:20});const S=(4.276**2*3600+2.8125**2*200)*.5067075/1000,c1=(72.25-42.25)*.5067075/1000,c2=(72.25-25)*.5067075/1000;near('first',r.g('First'),S*50,.1);near('all out',r.g('All the'),(S+10)*50,.1);{const c3=(8.535**2-25)*.5067075/1000;let x=10-c1*200,h=200;const u=Math.min(300,x/c2);h+=u;x-=u*c2;h+=x/c3;near('top',r.g('Top of'),3800-h,.1)}
 {const m=[{n:'a',c:350,r:2.6,s:25}],q=run('lcmpill',{by:'vol',vol:20,mw:1.35,rw:1,kp:'y',mix:m}),u=q.g('Mud needed'),b=q.g('Base fluid');near('keep wt',q.g('Pill weight'),1.35,1e-12);near('keep vol',u+b+20*350/2600,20,1e-9);near('keep mass',u*1.35+b*1+20*.35,27,1e-9);
  const l=run('lcmpill',{by:'vol',vol:10,mw:1.9,kp:'y',mix:[{n:'nut',c:60,r:1.3,s:25}]});near('light wt',l.g('Pill weight'),1.9,1e-12);near('light mass',l.g('Mud needed')*1.9+l.g('Barite')/1000+.6,19,1e-9);near('light vol',l.g('Mud needed')+l.g('Barite')/4200+.6/1.3,10,1e-9);near('keep fail',run('lcmpill',{mw:1.05,rw:1,kp:'y',mix:m}).e?1:0,1,0)}
 near('too thick',run('lcmpill',{mix:[{n:'a',c:1700,r:2.7,s:25}]}).e?1:0,1,0);
 const P=[{a:'c',lo:10},{a:'a',lo:1},{a:'b',lo:4}];r=run('lossrate',{dv:3,mn:30,ad:0,sf:0,dr:0,D:8.5,plan:P});near('loss',r.g('Downhole'),6,1e-12);near('step',r.step.x==='b'?1:0,1,0);near('type',r.o[1][4]==='Partial'?1:0,1,0);near('none',run('lossrate',{dv:3,mn:30,ret:'n',plan:P}).step.x==='c'?1:0,1,0);near('hole',run('lossrate',{dv:3,mn:60,dr:20,D:12.25,plan:[]}).g('Downhole'),3-.5067075*12.25**2*20/1000,1e-4);near('gain',/influx/.test(run('lossrate',{dv:-2,plan:[]}).e)?1:0,1,0)}
// particle sizes: one product gives its own D-values back, rules at their exact limits, volume weighting
{const p={n:'x',c:50,r:2.7,a:100,m:300,b:700};for(const[x,f]of[[100,.1],[300,.5],[700,.9]])near('cdf',E.finer(p,x),f,2e-6);r=run('lcmpsd',{mix:[p],fw:500});near('D50',r.g('Blend D50'),300,.01);near('D90',r.g('Blend D90'),700,.05);near('D10',r.g('Blend D10'),100,.02);near('max fr',r.g('Blend suits'),700/1.2,.05);near('meets',r.o[1][2],1,0);near('fails',run('lcmpsd',{mix:[p],fw:600}).o[1][2],0,0);
 near('pore',run('lcmpsd',{m:'po',pt:800,mix:[p]}).g('Blend suits'),900,.05);const a={n:'a',c:22,r:2.2,a:1,m:2,b:4},b={n:'b',c:54,r:2.7,a:1000,m:2000,b:4000};near('weights',E.blendPsd([a,b]).F(60),1/3,1e-4);near('screen',run('lcmpsd',{mix:[a,b],sc:'100'}).g('Stripped'),66.667,.01);near('tool',run('lcmpsd',{mix:[a,b],lm:'y',lim:2000}).g('Larger than the tool'),33.33,.01);near('order',run('lcmpsd',{mix:[{n:'z',c:1,r:2,a:5,m:4,b:9}]}).e?1:0,1,0)}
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
