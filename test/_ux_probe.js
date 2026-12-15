/* FX6.0 体验探针：隔离存档，实测播片退出/提示、来信展开态、走完线按钮、会议下一步。 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.setPath('userData', path.join(os.tmpdir(), 'ux-probe-' + Date.now()));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false, useContentSize: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false }
  });
  const errors = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|ERR_FILE_NOT_FOUND|Failed to load resource/i.test(String(msg)))
      errors.push(String(msg).slice(0, 200));
  });
  try { await win.webContents.session.clearStorageData({ storages:['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const r = await win.webContents.executeJavaScript(`(function(){
    try {
      window.save=function(){};window.saveSoon=function(){};try{World.save=function(){}}catch(e){}
      var out={};
      var U=UI, U56=UI56, U57=UI57, U58=UI58, U55=UI55, F56=FX56, F57=FX57;
      function clearTimer(){if(U56._tw){clearInterval(U56._tw);U56._tw=null;}}

      /* 1. 播片：进入希望峰 → 开一段 → 看提示与打字状态 */
      try { U.actions.fx56Go(); } catch(e){}
      try { U.actions.fx56Meet('z:hinata'); } catch(e){}
      out.cine = {};
      out.cine.mounted = !!document.getElementById('fx56Cine');
      out.cine.tip = (document.querySelector('.fx56-tip')||{}).textContent||'';
      out.cine.typing = !!U56._tw;
      out.cine.firstText = (document.getElementById('fx56Txt')||{}).textContent||'';

      /* 打字中点一次：当前实现是补完全文，不推进 */
      if(document.getElementById('fx56Cine')) document.getElementById('fx56Cine').click();
      out.cine.afterFirstClick = {
        typing: !!U56._tw,
        text: (document.getElementById('fx56Txt')||{}).textContent||'',
        idx: U56._idx
      };
      /* 再点一次才推进 */
      if(document.getElementById('fx56Cine')) document.getElementById('fx56Cine').click();
      out.cine.afterSecondClick = { idx: U56._idx, mounted: !!document.getElementById('fx56Cine') };

      /* ESC 关闭播片：全局 keydown 目前只处理空格 */
      if(!document.getElementById('fx56Cine')) { try { U.actions.fx56Meet('z:hinata'); } catch(e){} }
      var ev = new KeyboardEvent('keydown', { key:'Escape', code:'Escape', bubbles:true });
      document.dispatchEvent(ev);
      out.cine.afterEsc = !!document.getElementById('fx56Cine');

      /* 收起按钮仍可关 */
      try { U.actions.fx56Fold(); } catch(e){}
      out.cine.afterFold = !!document.getElementById('fx56Cine');

      /* 2. 常客来信：展开 → 重绘 → 状态是否保留 */
      out.letter = {};
      var host = document.createElement('div');
      host.id = 'uxPrepHost';
      try { host.innerHTML = (typeof UI22 !== 'undefined' && UI22.prepCard) ? UI22.prepCard() : ''; } catch(e){}
      document.body.appendChild(host);
      var card0 = document.getElementById('fx55Card');
      out.letter.cardExists = !!card0;
      if(card0){
        try { U.actions.fx55Open('z:open'); } catch(e){}
        out.letter.opened = card0.classList.contains('fx55-open');
        try { host.innerHTML = UI22.prepCard(); } catch(e){}
        var card1 = document.getElementById('fx55Card');
        out.letter.afterRender = card1 ? card1.classList.contains('fx55-open') : 'card-rebuilt';
      }

      /* 3. 走完线后按钮：希望峰 */
      out.done = {};
      try {
        var w=World.w(); w.fx56={people:{},sceneDay:0};
        var seq=F56.story('hinata');
        var p=F56.ensure().people.hinata;
        p.seen=seq.map(function(s){return String(s.id);});
        p.afford=10;
        var html=U58.cardHTML(F56.roster()[0]);
        out.done.hopepeak = {
          hasMeet: html.indexOf('data-act="fx56Meet"')>=0,
          hasDrink: html.indexOf('data-act="fx56Drink"')>=0,
          hasReplay: html.indexOf('data-act="fx56Replay"')>=0,
          cleared: html.indexOf('fx56-prog-done')>=0
        };
      } catch(e){ out.done.hopepeakErr = String(e&&e.message||e); }

      /* 4. Lab 会议未解锁提示 */
      out.meeting = {};
      try {
        var w2=World.w(); w2.fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}};
        var mh=U57.meetingHTML();
        out.meeting.html = mh.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim().slice(0,200);
        out.meeting.hasNext = mh.indexOf('先去见')>=0 || mh.indexOf('还差')>=0;
        out.meeting.btnCount = (mh.match(/data-act="fx57Meeting"/g)||[]).length;
      } catch(e){ out.meeting.err = String(e&&e.message||e); }

      return out;
    } catch(err){ return {fatal:String(err&&err.stack||err)}; }
  })()`);

  console.log(JSON.stringify(r, null, 2));
  console.log('CONSOLE_ERRORS', JSON.stringify(errors));
  app.exit(0);
}).catch(e => { console.error(e); app.exit(1); });
