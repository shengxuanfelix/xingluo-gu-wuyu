/* FX5.4 动态审计：隔离假档，逐条最小复现静态审查疑点。
   每例独立 partition 内重置 state，走真实生产函数，返回可观察后果。 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'audit54' }
  });
  const errs = [];
  win.webContents.on('console-message', (e, lvl, msg) => { if (lvl >= 2) errs.push(String(msg).slice(0,150)); });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const out = await win.webContents.executeJavaScript(`(function(){
    const r = {};
    window.save=function(){}; window.saveSoon=function(){}; try{World.save=function(){}}catch(e){}
    const key='petfarm_save_v5';

    /* ---------- C1 chickens 含 null：走 renderCritters / wanderChickens ---------- */
    try{
      const backup = state.chickens;
      state.chickens = [null, {x:10,y:20,type:'chicken'}];
      let threw = false, emsg='';
      try { buildCritters(); } catch(e){ threw=true; emsg=String(e).slice(0,120); }
      state.chickens = backup;
      try { buildCritters(); } catch(e){}
      r.C1 = { threw, emsg };
    }catch(e){ r.C1={ERR:String(e).slice(0,120)}; }

    /* ---------- C2 order.crop 无效：走 sanitizeLoadedState + renderOrder ---------- */
    try{
      const saved = localStorage.getItem(key);
      const s = JSON.parse(saved || '{}');
      const bakOrder = state.order;
      /* 造一份 order.crop 非法的存档，走清洗 */
      const dirty = Object.assign({}, s, { order:{ crop:'__no_such_crop__', n:5, days:1 } });
      let sanThrew=false;
      try { sanitizeLoadedState(dirty); } catch(e){ sanThrew=true; }
      let renderThrew=false, emsg='';
      try { renderOrder(); } catch(e){ renderThrew=true; emsg=String(e).slice(0,120); }
      state.order = bakOrder;
      if (saved!==null) localStorage.setItem(key, saved);
      r.C2 = { sanThrew, renderThrew, emsg, cropKept: String(state.order&&state.order.crop) };
    }catch(e){ r.C2={ERR:String(e).slice(0,120)}; }

    /* ---------- L1 mode 悬挂：普通局 finishHook 是否误结算 ---------- */
    try{
      const F=FX53, w=World.w();
      const bak = JSON.parse(JSON.stringify(w.fx53||{}));
      if(!w.fx50)w.fx50={}; const bakEcho=JSON.parse(JSON.stringify(w.fx50.echo||{}));
      w.fx50.echo={clearedDay:7};
      /* 悬挂态：mode=true 但没经过 start，模拟上局中途退出 */
      w.fx53={ring:1,best:1,relics:[],mode:true,bet:'',settled:false,day:0,crystalTotal:0,notices:[]};
      const c0=FX33.crystals();
      /* 直接触发结算链：模拟普通深渊局结束 */
      let out=null;
      try { out = FX22.finishHook(true); } catch(e){ out={ERR:String(e).slice(0,80)}; }
      const gained = FX33.crystals()-c0;
      r.L1 = { gained, ringAfter:w.fx53.ring, modeAfter:w.fx53.mode, out:out&&out.skipped!==undefined?out.skipped:null };
      w.fx53 = bak; w.fx50.echo = bakEcho;
    }catch(e){ r.L1={ERR:String(e).slice(0,120)}; }

    return r;
  })()`);
  console.log('AUDIT54', JSON.stringify(out), 'ERRS', errs.length);
  app.quit();
}).catch(e => { console.error('FATAL', e && e.stack || e); app.exit(1); });
