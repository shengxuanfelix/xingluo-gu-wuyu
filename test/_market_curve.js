/* _market_curve.js —— 行情强度实测（独立 partition，不写真实存档）
   40 天 × 80 格 × 8 支 = 25600 个价格点，统计突发频率与暴涨暴跌占比。 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:720, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false, partition:'marketcurve' } });
  try { await win.webContents.session.clearStorageData({ storages:['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2300);
  const r = await win.webContents.executeJavaScript(`(function(){
    try { story.done.ch0=true; story.pending=null; hideSheets(); } catch(e){}
    try { window.save=function(){}; window.saveSoon=function(){}; } catch(e){}
    const F=globalThis.FX31, Q=globalThis.FX29, D=DATA;
    const syms=Q.stocks().map(s=>s.sym);
    const DAYS=40, BARS=80;
    let shocks=0, surge=0, plunge=0, limitUp=0, limitDown=0;
    let ampSum=0, closeAbsSum=0, samples=0, maxAbs=0, maxDay=0;
    const dayRows=[];
    for (let d=1; d<=DAYS; d++){
      state.day=d;
      Q.rollDay();
      if (F.shockOf(d)) shocks++;
      let dayMax=0, dayAmp=0, dayClose=0;
      syms.forEach(sym=>{
        const prev=F.prevClose(sym);
        let hi=-1e9, lo=1e9, maxP=0, close=0;
        for (let b=0;b<BARS;b++){
          const p=F.livePrice(sym,b);
          const pct=(p-prev)/prev;
          if (p>hi) hi=p; if (p<lo) lo=p;
          if (Math.abs(pct)>Math.abs(maxP)) maxP=pct;
          close=pct;
        }
        dayAmp += (hi-lo)/prev;
        dayClose += close;
        if (maxP >= 0.08) surge++;
        if (maxP <= -0.08) plunge++;
        if (maxP >= F.tune('liveLimit',0.18)-0.002) limitUp++;
        if (maxP <= -F.tune('liveLimit',0.18)+0.002) limitDown++;
        if (Math.abs(maxP)>Math.abs(dayMax)) dayMax=maxP;
        if (Math.abs(maxP)>Math.abs(maxAbs)) maxAbs=maxP;
        samples++;
      });
      ampSum += dayAmp/syms.length;
      closeAbsSum += Math.abs(dayClose/syms.length);
      if (Math.abs(dayMax)>Math.abs(maxDay)) maxDay=dayMax;
      if (d<=8) dayRows.push({ day:d, shock:!!F.shockOf(d),
        maxPct:Math.round(dayMax*1000)/10, amp:Math.round(dayAmp/syms.length*1000)/10 });
    }
    return { days:DAYS, stocks:syms.length, samples:samples, shocks:shocks,
      shockRate:Math.round(shocks/DAYS*1000)/10,
      surge:surge, plunge:plunge, bigMoveRate:Math.round((surge+plunge)/samples*1000)/10,
      limitUp:limitUp, limitDown:limitDown,
      avgAmp:Math.round(ampSum/DAYS*1000)/10,
      avgCloseAbs:Math.round(closeAbsSum/DAYS*1000)/10,
      maxAbsPct:Math.round(maxAbs*1000)/10,
      first8:dayRows,
      volRange:[Math.min.apply(null,Q.stocks().map(s=>s.vol)), Math.max.apply(null,Q.stocks().map(s=>s.vol))],
      limitPct:D.FX29_CFG.limitPct };
  })()`, true);
  console.log(JSON.stringify(r, null, 2));
  win.destroy(); app.quit();
});
