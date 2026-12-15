/* FX5.5 工程自检：真实页面里跑最小验证，不改产品代码。 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

/* 从 GDD 原文第 6 节直接抽取 27 条模板，避免任何人手抄版本对不上 */
const gdd = fs.readFileSync(path.join(__dirname, '..', 'design', 'FX5.5-常客来信GDD.md'), 'utf8');
const sec6 = gdd.split('## 6. 合规短笺语料池')[1].split('## 7.')[0];
const gddRows = Array.from(sec6.matchAll(/^\|\s*([A-J]\d)\s*\|\s*(.*?)\s*\|/gm))
  .map(m => ({ id:m[1], text:m[2] }));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'verify55gdd' }
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const out = await win.webContents.executeJavaScript(`(function(){
    const r = {};
    window.save=function(){}; window.saveSoon=function(){}; try{World.save=function(){}}catch(e){}
    const snap = () => JSON.stringify({
      coins:state.coins, petCoins:World.w().petCoins,
      inv:World.w().inv||{}, found:(World.w().collection||{}).found||{},
      npc:World.w().npc||{}, fx38:World.w().fx38||{}, fx49:World.w().fx49||{}
    });
    const bad = (DATA.FX55_CFG.forbidden||[]).filter(w =>
      (DATA.FX55_LETTERS||[]).some(t => String(t).indexOf(w)>=0));

    const gddRows = ${JSON.stringify(gddRows)};
    const tpls = DATA.FX55_LETTERS || [];
    const ph = Array.from(new Set(tpls.join('').match(/\\{([a-z]+)\\}/g) || []))
      .map(x => x.slice(1, -1)).sort();
    const counts = {};
    (DATA.FX55_LETTER_IDS||[]).forEach(id => { const g=id.charAt(0); counts[g]=(counts[g]||0)+1; });
    r.corpus = {
      version:DATA.FX55_VERSION,
      count:tpls.length,
      ids:(DATA.FX55_LETTER_IDS||[]).length,
      groups:Object.keys(DATA.FX55_LETTER_GROUPS||{}).length,
      groupCounts:counts,
      placeholders:ph,
      forbidden:bad,
      coinGain:DATA.FX55_CFG.coinGain,
      maxChars:DATA.FX55_CFG.letterMaxChars,
      /* 与 GDD 原文逐字逐 id 对比 */
      verbatim:gddRows.length===27 && gddRows.every((x,i)=>
        x.text===tpls[i] && x.id===(DATA.FX55_LETTER_IDS||[])[i]),
      gddRows:gddRows.length,
      sample:tpls[0]
    };
    r.pools = { items:ITEM_LIST.length, collect:ITEM_LIST.filter(i=>i.collect).length, npcs:DATA.NPCS.length };

    const san = sanitizeLoadedState;
    r.wrap = { fx55:!!san._fx55Wrapped, fx54:!!san._fx54Wrapped,
               prepFx55:!!UI22.prepCard._fx55Wrapped, prepFx54:!!UI22.prepCard._fx54Wrapped };

    /* 读档脏值 */
    try{
      const saved = JSON.parse(localStorage.getItem('petfarm_save_v5') || '{}');
      const dirty = JSON.parse(JSON.stringify(saved));
      const nid = DATA.NPCS[0].id;
      if(!dirty.world) dirty.world={};
      if(!dirty.world.npc) dirty.world.npc={};
      dirty.world.npc[nid] = Object.assign({}, dirty.world.npc[nid]||{}, { hearts:-1 });
      dirty.world.npc[DATA.NPCS[1].id] = { hearts:99 };
      if(!dirty.world.aviary) dirty.world.aviary={};
      dirty.world.aviary.follower = { id:'__bad_bird__', bond:5, name:'x' };
      san(dirty);
      r.sanitize = {
        negHearts:World.w().npc[nid].hearts,
        bigHearts:World.w().npc[DATA.NPCS[1].id].hearts,
        follower:World.w().aviary.follower
      };
    }catch(e){ r.sanitize={ERR:String(e).slice(0,140)}; }

    /* 兑换跨天归零 */
    try{
      World.w().daily.exchange = 3; FX55.resetExchange();
      r.exchange = World.w().daily.exchange;
      World.w().daily.exchange = 2;
      Hooks.fire('newDay', { day:state.day, silent:true, grew:'' });
      r.exchangeHook = World.w().daily.exchange;
    }catch(e){ r.exchange={ERR:String(e).slice(0,140)}; }

    /* 来信：同日同封、换天换封、只读、长度、recent */
    try{
      const before = snap();
      state.day = 77;
      const a = FX55.letter(), b = FX55.letter();
      const after = snap();
      const ids = [];
      for(let d=78; d<=84; d++){ state.day=d; const x=FX55.letter(); ids.push(JSON.parse(FX55.ensure().last).id); }
      const f = FX55.ensure();
      r.letter = {
        shape:Object.keys(a).sort().join(','),
        same:JSON.stringify(a)===JSON.stringify(b),
        bodyLen:a.body.length, title:a.title, sample:a.body,
        readonly:before===after,
        recentLen:f.recent.length, recent:f.recent.slice(),
        seenLen:f.seen.length,
        ids:ids, nonG:ids.filter(x=>x.charAt(0)!=='G').length
      };
    }catch(e){ r.letter={ERR:String(e).slice(0,140)}; }

    /* 准备页：独立卡 + 卡片模板按钮前缀 + 幂等 */
    try{
      state.day = 90;
      try{ World.w().fx53 = { ring:1 }; FX54.ensure().lines=[]; }catch(e){}
      const html = UI22.prepCard();
      const before = UI22.prepCard;
      UI55.init(); UI55.init();
      r.ui = {
        twoCards:html.indexOf('fx54-card')>=0 && html.indexOf('fx55-card')>=0,
        order:html.indexOf('fx54-card') < html.indexOf('fx55-card'),
        zPrefix:UI55.letterCard().indexOf('data-id="z:')>=0,
        tease:UI55.letterCard().indexOf('今天有你的信')>=0,
        idempotent:before===UI22.prepCard,
        wrapped:!!UI22.prepCard._fx55Wrapped,
        actions:!!(UI.actions.fx55Open && UI.actions.fx55Fold)
      };
      /* 用真实 DOM 验证卡内展开，不弹窗 */
      try{
        const host = document.createElement('div');
        host.innerHTML = UI55.letterCard().trim();
        document.body.appendChild(host.firstChild);
        UI.action('fx55Open','z:open');
        r.ui.opened = document.getElementById('fx55Card').classList.contains('fx55-open');
        r.ui.noPopup = !document.getElementById('fx55Sheet');
        UI.action('fx55Fold','z:fold');
        r.ui.folded = !document.getElementById('fx55Card').classList.contains('fx55-open');
      }catch(e){ r.ui.dom={ERR:String(e).slice(0,140)}; }
    }catch(e){ r.ui={ERR:String(e).slice(0,140)}; }

    /* 空档兜底：只出中性 G 组，不抛错 */
    try{
      san({});
      state.day = 3;
      const g = FX55.letter();
      r.empty = {
        ok:!!g, id:JSON.parse(FX55.ensure().last).id,
        body:g && g.body, len:g && g.body.length,
        card:UI55.letterCard().indexOf('fx55-card')>=0
      };
    }catch(e){ r.empty={ERR:String(e).slice(0,140)}; }

    /* 随机抽不同来源组，确认是画面感短句而非流水账 */
    try{
      const w = World.w();
      w.collection.found['crop_parsnip'] = 1;
      if(!w.fx38) w.fx38={};
      if(!w.fx38.seen || typeof w.fx38.seen!=='object') w.fx38.seen={};
      w.fx38.seen['lewis'] = 1;
      w.fx38.met = true;
      if(!w.fx22) w.fx22={};
      w.fx22.stats = { bestFloor:4 };
      const cs = FX55.candidates(5);
      const pick = g => { const c=cs.find(x=>x.group===g); return c?{id:c.id,body:c.body}:null; };
      r.samples = { crop:pick('A'), npc:pick('E'), neutral:pick('G'), nanami:pick('H'), abyss:pick('J') };
    }catch(e){ r.samples={ERR:String(e).slice(0,140)}; }
    return r;
  })()`);

  console.log('FX55VERIFY', JSON.stringify(out, null, 2));
  app.quit();
});
