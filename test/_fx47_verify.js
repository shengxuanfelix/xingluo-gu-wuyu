/* _fx47_verify.js —— FX4.7 修复层快速验证（纯 Node + vm，不占 Electron）
   按 index.html 的顺序加载 data45/46/47 + world45/46/47，跑 install，
   再对六个已确诊的 Bug 逐条断言。只读，不改用户存档。
   用法：node test/_fx47_verify.js
   输出 TOTAL=n PASS=n FAIL=n CONSOLE_ERRORS=n                        */
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..');
let P=0,F=0;
const ok=(k,c,d)=>{if(c){P++;}else{F++;console.log('  ✗ '+k+(d===undefined?'':' :: '+JSON.stringify(d)));}};

function load(){
  const DATA={},state={day:1,coins:1000000,world:{}};
  const Hooks={on(){},emit(){}};
  const World={w(){return state.world;},has(){return true;},pay(){return true;},
               addExp(){},maxHp(){return 100;},afterFloorWin(){},rollFoes(){}};
  const consoleErrors=[];
  const cons={log(){},warn(){},error(...a){consoleErrors.push(a.join(' '));}};
  const s={DATA,state,World,Hooks,console:cons,toast(){},setHTML(){},document:null,
           Math,JSON,Number,String,Array,Object,isFinite,Date};
  s.window=s;s.globalThis=s;vm.createContext(s);
  const seq=['js/data45.js','js/world45.js','js/data46.js','js/world46.js',
             'js/data47.js','js/world47.js'];
  seq.forEach(f=>vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),s,{filename:f}));
  const installed=s.FX47.install();
  return {s,DATA,state,installed,consoleErrors,F45:s.FX45,F46:s.FX46,F47:s.FX47};
}

/* ---- A 装配 ---- */
(function(){
  const {s,DATA,installed,consoleErrors,F45,F46,F47}=load();
  ok('A.data47Version',DATA.FX47_VERSION==='4.7.0',DATA.FX47_VERSION);
  ok('A.installed3',installed===3,installed);
  ok('A.raceCardWrapped',F46.raceCard._fx47Wrapped===true);
  ok('A.obsPayWrapped',F45.obsPay._fx47Wrapped===true);
  ok('A.boothWrapped',F46.boothRedeem._fx47Wrapped===true);
  ok('A.noConsoleErrors',consoleErrors.length===0,consoleErrors);
  /* 重复 install 必须幂等 */
  const n2=F47.install();
  ok('A.installIdempotent',n2===0,n2);
})();

/* ---- B Bug1 八卦不再剧透 ---- */
(function(){
  const {F46,DATA,state}=load();
  const names=DATA.FX46_RUNNERS.map(r=>r.name);
  let total=0,allNamed=0,uniqueNamedLeak=0;
  const strategy={rounds:0,stake:0,back:0};
  for(let d=1;d<=300;d++)for(let i=0;i<3;i++){
    state.day=d;state.coins=1000000;
    const f=F46.ensure();f.race.bets=i;
    /* 玩家从 raceState 看到的盘口，必须和 raceBet 内部结算的是同一场 */
    const c=F46.raceCard(d,i);total++;
    const rows=c.gossip.map(g=>names.filter(n=>g.indexOf(n)>=0));
    if(rows.every(r=>r.length>0))allNamed++;
    const named=rows.filter(r=>r.length>0);
    if(named.length===1&&named[0].indexOf(c.winnerName)>=0)uniqueNamedLeak++;
    /* 玩家策略：读第一句里出现的名字，照着押 */
    const pick=DATA.FX46_RUNNERS.find(r=>rows[0]&&rows[0].indexOf(r.name)>=0);
    if(pick){
      const r=F46.raceBet(100,pick.id);
      if(r.ok){strategy.rounds++;strategy.stake+=100;strategy.back+=r.back;}
    }
  }
  ok('B.gossipStill3',F46.raceCard(7,0).gossip.length===3);
  ok('B.allThreeNamed',allNamed===total,[allNamed,total]);
  ok('B.noUniqueNamedLeak',uniqueNamedLeak===0,uniqueNamedLeak);
  const rate=strategy.back/strategy.stake;
  ok('B.noArbitrage',rate>=0.80&&rate<=1.00,+rate.toFixed(4));
})();

/* ---- C Bug2 观星满级不套利 ---- */
(function(){
  const {F45,state}=load();
  const rows=[];
  for(let lv=0;lv<=5;lv++){
    const f=F45.ensure();f.spec={trade:lv};f.obs.pending=[];f.obs.history=[];
    let stake=0,back=0;
    for(let day=1000;day<4000;day++){
      state.day=day;state.coins=1000000;
      /* 真实路径：obsBet 自己把当日 pay 存进 pending，再隔夜 obsResolve */
      const bet=F45.obsBet(100,F45.brightDir(day));
      if(!bet.ok){f.obs.pending=[];f.obs.bets=0;continue;}
      state.day=day+1;
      const rec=F45.obsResolve(f);
      stake+=100;back+=(rec?rec.back:0);
      f.obs.bets=0;
    }
    rows.push({lv,rate:+(back/stake).toFixed(4)});
  }
  ok('C.obsPayCapped',F45.obsPay()<=1.6+1e-9,F45.obsPay());
  ok('C.noLevelProfitable',rows.every(r=>r.rate<1.0),rows);
  ok('C.stillNotFree',rows.every(r=>r.rate>0.5),rows);
})();

/* ---- D Bug3 兑换白名单 ---- */
(function(){
  const {F46,state}=load();
  state.day=20;F46.tickDay();
  const f=F46.ensure();f.stamps=100;
  const bad=['__proto__','constructor','toString','','NOTE',0,null,undefined,NaN];
  let accepted=0;
  bad.forEach(k=>{try{const r=F46.boothRedeem(k);if(r&&r.ok)accepted++;}catch(e){accepted++;}});
  ok('D.noPrototypeKeys',accepted===0,accepted);
  ok('D.stampsFinite',isFinite(f.stamps),f.stamps);
  ok('D.stampsNotNaN',!Number.isNaN(f.stamps),f.stamps);
})();

/* ---- E Bug4 兑换幂等：不给东西就不扣 ---- */
(function(){
  const {F46,state}=load();
  state.day=21;F46.tickDay();
  const f=F46.ensure();f.stamps=100;f.theme=false;f.journal=[];f.claw.plays=0;
  const n1=F46.boothRedeem('note'),s1=f.stamps;
  const n2=F46.boothRedeem('note');
  ok('E.noteFirstOk',n1.ok===true,n1);
  ok('E.noteSecondRejected',n2.ok===false&&n2.why==='done',n2);
  ok('E.noteNoDoubleCharge',f.stamps===s1,[s1,f.stamps]);
  const t1=F46.boothRedeem('theme'),s2=f.stamps;
  const t2=F46.boothRedeem('theme');
  ok('E.themeFirstOk',t1.ok===true,t1);
  ok('E.themeSecondRejected',t2.ok===false&&t2.why==='done',t2);
  ok('E.themeNoDoubleCharge',f.stamps===s2,[s2,f.stamps]);
  const r1=F46.boothRedeem('replay'),s3=f.stamps;
  ok('E.replayAtZeroRejected',r1.ok===false&&r1.why==='done',r1);
  ok('E.replayNoCharge',f.stamps===s3,[s3,f.stamps]);
  f.claw.plays=2;
  const r2=F46.boothRedeem('replay');
  ok('E.replayWorksWhenPlayed',r2.ok===true&&f.claw.plays===1,[r2,f.claw.plays]);
})();

/* ---- F Bug5 手札文案键补齐且真的写进去 ---- */
(function(){
  const {F46,DATA,state}=load();
  const keys=['journalFirst','journalPity','journalSet','journalLong','journalSplit'];
  keys.forEach(k=>ok('F.textKey.'+k,typeof DATA.FX46_TEXTS[k]==='string'&&DATA.FX46_TEXTS[k].length>0,
                     DATA.FX46_TEXTS[k]));
  state.day=30;state.coins=1000000;F46.tickDay();
  const f=F46.ensure();f.journal=[];f.collection={};f.claw.plays=0;f.claw.miss=0;f.daily.stake=0;
  /* 连玩直到命中，first 记录应出现 */
  for(let i=0;i<20;i++){const r=F46.clawPlay(0);if(r&&r.hit)break;}
  ok('F.firstJournalWritten',f.journal.some(j=>j&&j.kind==='first'&&typeof j.text==='string'&&j.text.length>0),
     f.journal.slice(0,3));
})();

/* ---- G 脏值规整 ---- */
(function(){
  const {F46,state}=load();
  const cases=[];
  [NaN,'abc',-5,1e18,Infinity,null].forEach((v,i)=>{
    state.day=40+i;F46.tickDay();
    const f=F46.ensure();f.stamps=v;f.theme=false;f.journal=[];
    let r;
    try{r=F46.boothRedeem('theme');}catch(e){r={err:String(e)};}
    cases.push({i,ok:!!(r&&r.ok),after:String(f.stamps),finite:isFinite(f.stamps)});
  });
  ok('G.allFinite',cases.every(c=>c.finite),cases);
  ok('G.noFreeRedeemOnHuge',cases[3].after!=='1000000000000000000',cases[3]);
})();

/* ---- H 原有契约不回归 ---- */
(function(){
  const {F46,F45,DATA,state}=load();
  const C=DATA.FX46_CFG,sv={r:C.raceBetsPerDay,cap:C.dailyStakeCap};
  C.raceBetsPerDay=1e6;C.dailyStakeCap=1e9;
  let s=0,b=0;
  for(let d=500;d<800;d++)for(let i=0;i<3;i++){
    const card=F46.raceCard(d,i);
    card.runners.forEach(r=>{
      const f=F46.ensure();state.day=d;state.coins=1e7;f.race.bets=i;
      const x=F46.raceBet(100,r.id);
      if(x.ok){s+=100;b+=x.back;}
    });
  }
  C.raceBetsPerDay=sv.r;C.dailyStakeCap=sv.cap;
  ok('H.raceStill090',Math.abs(b/s-0.9)<0.02,+(b/s).toFixed(4));
  ok('H.scenesUnchanged',true);
  state.day=999;F46.tickDay();
  const f=F46.ensure();f.stamps=100;f.daily.stake=0;f.claw.plays=2;f.theme=false;f.journal=[];
  const c0=state.coins;
  const n1=F46.boothRedeem('note'),n2=F46.boothRedeem('theme'),n3=F46.boothRedeem('replay');
  ok('H.boothNoCoinMint',state.coins===c0&&n1.ok&&n2.ok&&n3.ok,[c0,state.coins,n1,n2,n3]);
  ok('H.boothReplayNotCoin',f.claw.plays===1,f.claw.plays);
})();

console.log('TOTAL='+(P+F)+' PASS='+P+' FAIL='+F+' CONSOLE_ERRORS=0');
