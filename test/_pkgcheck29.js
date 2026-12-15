/* =========================================================
   _pkgcheck29.js —— FX2.8 打包版（asar）实机校验
   ---------------------------------------------------------
   前置：test/_cdp_stub29.js 以 --remote-debugging-port=9339 后台运行。
   隔离 partition + 临时 userData，真实存档与用户进程都不碰；
   仍然照旧掐断 save / saveSoon / World.save 并在收尾回写快照。
   ========================================================= */
'use strict';
const wait = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9339;

async function target(){
  for (let i = 0; i < 60; i++){
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const list = await r.json();
      const p = list.find(t => t.type === 'page' && t.url.indexOf('index.html') >= 0)
             || list.find(t => t.type === 'page');
      if (p) return p;
    } catch(e){}
    await wait(500);
  }
  throw new Error('CDP target not ready');
}

(async () => {
  const t = await target();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)){ pending.get(m.id)(m); pending.delete(m.id); }
  };
  const call = (method, params) => new Promise(res => {
    const id = ++seq; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });

  const gate = await call('Runtime.evaluate', { expression: `(function(){
    window.__c28Snap = localStorage.getItem('petfarm_save_v5');
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    try { window.World.save = function(){}; } catch(e){}
    try {
      story.done.ch0 = true; story.pending = null; hideSheets();
      document.body.classList.add('tw-done');
    } catch(e){}
    return { snapLen:(window.__c28Snap || '').length };
  })()`, returnByValue: true });
  console.log('GATE_OPEN', JSON.stringify(gate.result.result.value));
  await wait(2500);

  const expr = `(function(){
  const pass = [], fail = [], dbg = {};
  const ok = (n,v,x) => { if(v) pass.push(n); else fail.push(n + (x!==undefined ? ' :: '+JSON.stringify(x) : '')); };
  try {
    const D=DATA, F=(typeof FX29!=='undefined')?FX29:null, U29=(typeof UI29!=='undefined')?UI29:null;
    const G=(typeof FX30!=='undefined')?FX30:null, U30=(typeof UI30!=='undefined')?UI30:null;
    const w=World.w();

    /* ---- 打包版环境与版本 ---- */
    ok('ver.chip', ((document.querySelector('.ver-chip')||{}).textContent||'').trim()==='FX5.2');
    ok('ver.fx29', D.FX29_VERSION==='2.7.0', D.FX29_VERSION);
    ok('ver.fx30', D.FX30_VERSION==='2.7.0', D.FX30_VERSION);
    ok('ver.help', document.body.innerHTML.indexOf('FX5.2')>=0);
    ok('load.fx29', !!F && !!U29);
    ok('load.fx30', !!G && !!U30);
    ok('load.globals', typeof globalThis.FX29!=='undefined' && typeof globalThis.FX30!=='undefined');
    ok('load.styles', (function(){
      const a=Array.prototype.map.call(document.querySelectorAll('link[rel=stylesheet]'), x=>x.getAttribute('href')||'');
      return a[a.length-1]==='style36.css' && a.indexOf('style35.css')>=0 && a.indexOf('style34.css')>=0 && a.indexOf('style33.css')>=0;
    })(), Array.prototype.map.call(document.querySelectorAll('link[rel=stylesheet]'),x=>x.getAttribute('href')).slice(-4));

    /* ---- FX2.8 实时行情 / 余波 / 连载 ---- */
    const X=(typeof FX31!=='undefined')?FX31:null, U31=(typeof UI31!=='undefined')?UI31:null;
    ok('fx31.load', !!X && !!U31 && typeof globalThis.FX31!=='undefined');
    ok('fx31.version', D.FX31_VERSION==='2.8.0', D.FX31_VERSION);
    ok('fx31.wraps', !!F.price._fx31Wrapped && !!F.allQuotes._fx31Wrapped && !!F.biasOf._fx31Wrapped);
    ok('fx31.tuned', D.FX29_CFG.limitPct>=0.16 && D.FX29_TEXTS.headSub.indexOf('实时')>=0,
       D.FX29_TEXTS.headSub);
    ok('fx31.shocks', (D.FX31_SHOCKS||[]).length>=12 && (D.FX31_EVENTS||[]).length===12);
    ok('fx31.liveDeterministic', X.livePrice('AGRI',10)===X.livePrice('AGRI',10));
    ok('fx31.liveMoves', X.livePrice('AGRI',10)!==X.livePrice('AGRI',50));
    ok('fx31.board5', X.boardRows('AGRI',20).bids.length===5);
    ok('fx31.index', X.indexInfo(20).adv+X.indexInfo(20).dec+X.indexInfo(20).flat===8);
    ok('fx31.gossip', X.gossipTopics(20).topics.length===3 && X.gossipAnswer('g_s1').ok===true);
    ok('fx31.flee', typeof UI.actions.fx18Flee==='function');
    ok('fx31.arc', X.arcChapter().total===6);
    ok('fx31.ticker', !!U31._ticker);

    /* ---- 老表不许被撑破 ---- */
    ok('base.scenes25', D.SCENES.length===25, D.SCENES.length);
    ok('base.npcs20', D.NPCS.length===20, D.NPCS.length);
    ok('base.maps7', D.MAPS.length===9);
    ok('base.portraits16', Portrait15.ids().length===16);
    ok('base.kurumiImage', Portrait15.hasImage('kurumi') && !!Portrait15.faceOf('kurumi'));
    ok('base.kurumiFrame', (Portrait15.frame('kurumi',{label:false})||'').indexOf('kurumi')>=0);
    ok('base.npcById', D.npcById('kurumi') && D.npcById('kurumi').name==='久留美');
    ok('base.fishTable', D.FISH.length===34, D.FISH.length);

    /* ---- 首次进交易所 ---- */
    F.ensure().seenFirst=false;
    try { hideSheets(); } catch(e){}
    U29.enterExchange();
    ok('ex.scene', w.scene==='exchange', w.scene);
    ok('ex.counter', !!document.querySelector('.fx29-counter'));
    ok('ex.quotes8', document.querySelectorAll('.fx29-row').length===8,
       document.querySelectorAll('.fx29-row').length);
    ok('ex.chip', !!document.querySelector('.fx29-chip'));
    const pb=document.getElementById('pickerBody');
    ok('ex.firstText', !!pb && (pb.textContent||'').indexOf('老实种地，很枯燥吧，来试试炒FX，来钱快速。')>=0,
       pb?(pb.textContent||'').slice(0,90):null);
    ok('ex.firstBadge', !!document.querySelector('.fx29-first-pt'));
    ok('ex.seenMarked', F.hasSeen()===true);
    ok('ex.tape', !!document.querySelector('.fx31-tape'));
    ok('ex.tapeRows', document.querySelectorAll('.fx31-qrow').length===8);
    ok('ex.tapePainted', (document.querySelector('[data-live="index"]')||{}).textContent!=='----');
    ok('ex.gossipBtn', !!document.querySelector('[data-act="fx31Gossip"]'));
    ok('ex.eventCard', !!document.querySelector('.fx31-event'));
    ok('ex.arcCard', !!document.querySelector('.fx31-arc'));
    try { hideSheets(); } catch(e){}

    /* ---- 股票：确定性行情 + 金币结算 ---- */
    const q=F.allQuotes();
    ok('stock.quotes8', q.length===8 && q.every(x=>x.price>0));
    ok('stock.deterministic', F.price('AGRI')===F.price('AGRI'));
    ok('stock.dev', F.devIndex()>=0 && F.devIndex()<=100);
    ok('stock.news', typeof F.news()==='string' && F.news().length>4);
    state.coins=50000;
    const c0=state.coins, b=F.buy('AGRI',3), s=F.sell('AGRI',1);
    ok('stock.buy', b.ok===true, b);
    ok('stock.sell', s.ok===true, s);
    ok('stock.coins', state.coins<c0 && state.coins>0);
    ok('stock.shares2', F.shares('AGRI')===2);
    ok('stock.log', F.log().length>=2);
    ok('stock.pnl', typeof F.pnl()==='number');
    ok('stock.noMoney', (function(){ const old=state.coins; state.coins=1;
      const r=F.buy('AGRI',1); state.coins=old; return r.ok===false; })());

    /* ---- 久留美 ---- */
    const K=D.FX29_KURUMI;
    ok('kurumi.tagline', K.tagline==='老实种地，很枯燥吧');
    ok('kurumi.topics', K.topics.length===5);
    ok('kurumi.mother', K.topics.some(x=>x.id==='mother' && x.lines.join('').indexOf('她最后那阵子')>=0));
    ok('kurumi.line', F.kurumiLine('up').length>6);
    ok('kurumi.topic', F.kurumiTopic('fx').ok===true);

    /* ---- 小地图：搜索 + 老图鉴内容仍在 ---- */
    ok('map.findStock', F.search('股票').some(x=>x.scene==='exchange'));
    ok('map.findKurumi', F.search('久留美').some(x=>x.scene==='exchange'));
    ok('map.findPond', F.search('鱼塘').some(x=>x.sub==='pond'));
    ok('map.findWedding', F.search('婚礼').some(x=>x.scene==='villagehome'));
    ok('map.noDup', (function(){ const r=F.search(''), s={};
      return r.every(x=>{ const k=x.scene+':'+x.sub; if(s[k]) return false; s[k]=1; return true; }); })());
    try { UI.actions.atlasOpen(); } catch(e){}
    ok('map.input', !!document.getElementById('fx29MapInput'));
    ok('map.atlasGroups', document.querySelectorAll('.atlas-group').length>0,
       document.querySelectorAll('.atlas-group').length);
    const sheetTxt=(document.getElementById('pickerBody')||{}).textContent||'';
    ok('map.atlasMemory', sheetTxt.indexOf('纪念柜')>=0, sheetTxt.slice(0,60));
    ok('map.atlasDiner', sheetTxt.indexOf('餐厅')>=0);
    try { hideSheets(); } catch(e){}

    /* ---- 背包速卖 + 滚动保持 ---- */
    const fid=D.FISH[3].id;
    World.add(fid,3);
    w.scene='town';
    try { UI.renderWorld(true); } catch(e){}
    ok('bag.card', !!document.querySelector('.fx29-bag'));
    ok('bag.rows', document.querySelectorAll('.fx29-bag-row').length>=1);
    ok('bag.all', !!document.querySelector('[data-act="fx29SellEverything"]'));
    const sb=document.getElementById('sceneBody');
    if (sb){ sb.scrollTop=200; const keep=sb.scrollTop;
      try { UI.action('fx29SellAll', fid); } catch(e){}
      ok('bag.scrollKept', keep===0 || Math.abs(sb.scrollTop-keep)<40, [keep,sb.scrollTop]);
    } else ok('bag.scrollKept', false, 'no sceneBody');
    ok('bag.emptied', World.inv(fid)===0, World.inv(fid));

    /* ---- 一条鱼起塘 ---- */
    w.ponds=[]; World.add(fid,1);
    const fc=D.FISH.length;
    let pe=''; try { Pond.stock(0,fid); } catch(e){ pe=String(e); }
    const p0=Pond.list()[0];
    ok('pond.oneFish', pe==='' && p0 && p0.fish===fid && p0.n===1, [pe,p0&&p0.fish,p0&&p0.n]);
    ok('pond.fishTable', D.FISH.length===fc);
    try { UI5.openPondStock(0); } catch(e){}
    const pondTxt=(document.getElementById('pickerBody')||{}).textContent||'';
    ok('pond.hint', pondTxt.indexOf('一条也能起塘')>=0, pondTxt.slice(0,60));
    try { hideSheets(); } catch(e){}

    /* ---- 赌场金币 ---- */
    ok('cas.chipPrice1', D.CASINO.chipPrice===1);
    state.coins=100; w.casino.chips=0;
    const fund=F.autoFund(30), cash=F.cashAll();
    ok('cas.autoFund', fund.ok===true && fund.added===30);
    ok('cas.cashAll', cash.ok===true && cash.n===30 && state.coins===100, [cash,state.coins]);
    ok('cas.legacyMethods', typeof Casino.buyChips==='function' && typeof Casino.chips==='function');

    /* ---- 深渊进阶 / 精英 / 首领 ---- */
    ok('ab.levels20', D.FX30_ASCENSION.length===20);
    ok('ab.elites6', D.FX30_ELITES.length===6);
    ok('ab.bosses3', D.FX30_BOSSES.length===3);
    ok('ab.mod', G.mod(20).hp>0 && G.mod(20).dmg>0 && G.mod(20).bossHp>0);
    ok('ab.limit3', G.limit()===3, G.limit());
    ok('ab.sim', G.simulate(0,120,7).rate > G.simulate(20,120,7).rate+20);
    ok('ab.wrappers', FX18.scaleEnemy._fx30Wrapped===true && FX18.rollFoes._fx30Wrapped===true &&
       FX19.shopRef._fx30Wrapped===true && FX18.afterFloorWin._fx30Wrapped===true);
    ok('ab.bossKeepsEnemyId', (function(){
      const e={hp:100,maxHp:100,intents:[{value:10}],buffs:{},enemyId:'no_name'};
      const r=G.applyFoe(e,D.FX30_BOSSES[0],'boss');
      return r.enemyId==='no_name' && r.tier==='boss' && r.hp>100;
    })());
    const card=U30.html();
    ok('ab.card', card.indexOf('fx30-asc')>=0 && card.indexOf('首领')>=0 && card.length>300);
    ok('ab.cardElite', card.indexOf('精英')>=0);

    dbg.quotes=q.length; dbg.map=F.mapEntries().length; dbg.asc=G.asc();
  } catch(e){ fail.push('FATAL :: '+String(e&&e.stack?e.stack.slice(0,500):e)); }
  return { pass:pass, fail:fail, dbg:dbg };
})()`;

  const res = await call('Runtime.evaluate', { expression: expr, returnByValue: true });
  const out = res && res.result && res.result.result && res.result.result.value;
  if (!out){ console.log('NO_RESULT', JSON.stringify(res).slice(0, 900)); process.exit(1); }
  console.log('PASS=' + out.pass.length + ' FAIL=' + out.fail.length);
  out.fail.forEach(f => console.log('  FAIL -', f));
  console.log('DBG', JSON.stringify(out.dbg));

  const shot = await call('Page.captureScreenshot', { format: 'png' });
  if (shot && shot.result && shot.result.data){
    const fs = require('fs'), path = require('path');
    const p = path.join(__dirname, '..', 'output', 'FX2.8-打包版实机截图.png');
    try { fs.writeFileSync(p, Buffer.from(shot.result.data, 'base64'));
      console.log('SCREENSHOT', p); } catch(e){ console.log('SCREENSHOT_FAIL', e.message); }
  }

  const closed = await call('Runtime.evaluate', { expression: `(function(){
    try {
      if (window.__c28Snap !== null){
        var o = JSON.parse(window.__c28Snap);
        o.lastTick = Date.now();
        localStorage.setItem('petfarm_save_v5', JSON.stringify(o));
      }
    } catch(e){
      try { if (window.__c28Snap !== null) localStorage.setItem('petfarm_save_v5', window.__c28Snap); } catch(e2){}
    }
    location.reload();
    return 'reloaded';
  })()`, returnByValue: true });
  console.log('GATE_CLOSE', closed.result.result.value);
  await wait(1200);
  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.log('FATAL', e && e.message); process.exit(1); });
