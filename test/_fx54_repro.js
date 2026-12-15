/* FX5.4 最小复现：隔离假档，逐个跑出真 Bug 的红。
   每个用例只构造必要状态，走生产函数，返回可观察量。 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'repro54' }
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const out = await win.webContents.executeJavaScript(`(function(){
    const r = {};
    window.save=function(){}; window.saveSoon=function(){}; try{World.save=function(){}}catch(e){}
    const F = FX53, w = World.w();
    function unlock(){ if(!w.fx50) w.fx50={}; w.fx50.echo={clearedDay:7}; }
    function reset(){ w.fx53={ring:0,best:0,relics:[],mode:false,bet:'',settled:false,day:0,crystalTotal:0,notices:[]}; }

    /* R1 满环后仍可开局并领结晶 */
    try{
      unlock(); reset();
      w.fx53.ring = 5; w.fx53.relics = ['ring_lantern','ring_iron','ring_whet','ring_canteen','ring_coinrow'];
      const s = F.start('steady');
      const before = FX33.crystals();
      const x = F.settle(true);
      const after = FX33.crystals();
      r.R1 = { startOk:s.ok, gain:after-before, ring:w.fx53.ring, crystal:x.crystal };
    }catch(e){ r.R1 = {ERR:String(e).slice(0,120)}; }

    /* R2 第5件遗物 crystalBonus 首次满环拿不到：对比有/无该遗物的 gain */
    try{
      unlock();
      function gainWith(relics, ring){
        w.fx53={ring:ring-1,best:ring-1,relics:relics.slice(),mode:true,bet:'steady',settled:false,day:0,crystalTotal:0,notices:[]};
        const before = FX33.crystals();
        const x = F.settle(true);
        return (FX33.crystals()-before);
      }
      const without5 = gainWith(['ring_lantern','ring_iron','ring_whet','ring_canteen'], 5);
      const with5pre = gainWith(['ring_lantern','ring_iron','ring_whet','ring_canteen','ring_coinrow'], 5);
      r.R2 = { without5:without5, with5pre:with5pre };
    }catch(e){ r.R2 = {ERR:String(e).slice(0,120)}; }

    /* R3 patchMod nodes 可突破 <=6：满 nodes 路线 + listen 赌注 */
    try{
      unlock(); reset(); w.fx53.mode=true; w.fx53.bet='listen';
      const m = FX22.mod();
      r.R3 = { nodes:m.nodes };
    }catch(e){ r.R3 = {ERR:String(e).slice(0,120)}; }

    return r;
  })()`);
  console.log('REPRO54', JSON.stringify(out));
  app.quit();
}).catch(e => { console.error('FATAL', e && e.stack || e); app.exit(1); });
