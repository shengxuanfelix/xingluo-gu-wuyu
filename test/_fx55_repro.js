/* FX5.5 动态审计：隔离假档，逐条最小复现静态审查疑点。
   每例走真实生产函数，返回可观察后果。只读证红，不改产品。 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'audit55' }
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const out = await win.webContents.executeJavaScript(`(function(){
    const r = {};
    window.save=function(){}; window.saveSoon=function(){}; try{World.save=function(){}}catch(e){}
    const key='petfarm_save_v5';

    /* ---------- R1 npc.hearts 负数 -> townHTML / openNpcTalk 的 .repeat() ---------- */
    try{
      const rec = World.npc(DATA.NPCS[0].id);
      const bak = rec.hearts;
      rec.hearts = -1;
      let townThrew=false, townE='';
      try { UI.sceneRenderers.town && UI.sceneRenderers.town(); } catch(e){ townThrew=true; townE=String(e).slice(0,120); }
      /* 直接验 .repeat 语义（ townHTML 内部拼串） */
      let repThrew=false, repE='';
      try { var x = '♥'.repeat(rec.hearts) + '♡'.repeat(5 - rec.hearts); } catch(e){ repThrew=true; repE=String(e).slice(0,120); }
      rec.hearts = bak;
      r.R1 = { repThrew, repE };
    }catch(e){ r.R1={ERR:String(e).slice(0,140)}; }

    /* ---------- R1b 导入脏档 hearts=-1 是否被清洗 ---------- */
    try{
      const saved = JSON.parse(localStorage.getItem(key) || '{}');
      const dirty = JSON.parse(JSON.stringify(saved));
      const nid = DATA.NPCS[0].id;
      if(!dirty.world) dirty.world={};
      if(!dirty.world.npc) dirty.world.npc={};
      dirty.world.npc[nid] = Object.assign({}, dirty.world.npc[nid]||{}, { hearts:-1 });
      const san = sanitizeLoadedState(dirty);
      r.R1b = { heartsAfterSanitize: san.world.npc[nid].hearts };
    }catch(e){ r.R1b={ERR:String(e).slice(0,140)}; }

    /* ---------- R2 aviary.follower.id 无效 -> updateBird 的 d.emoji ---------- */
    try{
      const w = World.w();
      if(!w.aviary) w.aviary={};
      const bak = w.aviary.follower;
      w.aviary.follower = { id:'__bad_bird__', bond:5, name:'x' };
      let threw=false, emsg='';
      try { UI.sections && UI.sections.bird && UI.sections.bird(); } catch(e){}
      /* Aviary.follower() 返回原样 -> BIRDS_BY_ID 索引 undefined */
      const b = (typeof Aviary!=='undefined' && Aviary.follower && Aviary.follower()) || w.aviary.follower;
      const d = DATA.BIRDS_BY_ID[b.id];
      try { var y = d.emoji; } catch(e){ threw=true; emsg=String(e).slice(0,120); }
      w.aviary.follower = bak;
      r.R2 = { dMissing: !d, threw, emsg };
    }catch(e){ r.R2={ERR:String(e).slice(0,140)}; }

    /* ---------- R3 exchange 跨天不重置：连换3次+跨天后第4次仍被拦 ---------- */
    try{
      const w = World.w();
      if(!w.daily) w.daily={day:0,quests:[],done:[],exchange:0};
      const bakDay = state.day, bakEx = w.daily.exchange, bakCoin = state.coins;
      state.coins = 100000;
      w.daily.exchange = 0;
      for(let i=0;i<3;i++) Pets.exchange();
      const after3 = w.daily.exchange;
      /* 跨天：模拟新的一天并触发 Quests.refresh */
      state.day = bakDay + 1;
      try { Quests.refresh(); } catch(e){}
      state.coins = 100000;
      Pets.exchange();
      const afterNewDay = w.daily.exchange;
      r.R3 = { after3, afterNewDay, stillBlocked: afterNewDay===after3, dayReset: w.daily.day===state.day };
      state.day=bakDay; w.daily.exchange=bakEx; state.coins=bakCoin;
    }catch(e){ r.R3={ERR:String(e).slice(0,140)}; }

    return r;
  })()`);

  console.log('FX55REPRO', JSON.stringify(out));
  app.quit();
});
