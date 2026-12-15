/* 希望峰内容探针：隔离存档，实测 16 人剧本推进、好感终值、说话人立绘、脏档进度。 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.setPath('userData', path.join(os.tmpdir(), 'hp-content-probe-' + Date.now()));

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
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2300);

  const out = await win.webContents.executeJavaScript(`(function(){
    try {
      window.save=function(){};window.saveSoon=function(){};try{World.save=function(){}}catch(e){}
      var r={};
      var D=DATA, F=FX56, H=UI56, G=FX58, U=UI58;
      function reset(){var w=World.w();w.fx56={people:{},sceneDay:0};w.fx58={filter:'all',readBoard:[],boardDay:0};return w;}
      r.roster=F.roster().map(function(x){return x.id;});

      /* 1. 每人顺序推进 5 段：门槛可达 + 最终好感 */
      r.play=[];
      r.roster.forEach(function(id){
        reset();
        var seq=F.story(id), steps=[], okAll=true;
        seq.forEach(function(s){
          var before=F.afford(id);
          if (before < Number(s.need||0)) okAll=false;
          if (s.choice && s.choice.opts && s.choice.opts.length){
            var opt=s.choice.opts[0];
            var res=F.choose(id,s.id,opt.id);
            if (!res.ok) okAll=false;
          } else {
            var res2=F.settle(id,s.id);
            if (!res2.ok) okAll=false;
          }
          steps.push({id:s.id,need:Number(s.need||0),aff:Number(s.aff||0),after:F.afford(id),ok:okAll});
        });
        var p=F.ensure().people[id];
        r.play.push({id:id,steps:steps,ok:okAll,afford:F.afford(id),seen:p.seen.length,
          endingSeen:seq.some(function(s){return s.ending && p.seen.indexOf(String(s.id))>=0;})});
      });

      /* 2. 说话人立绘解析：每个 w 都应解析到存在的 png 路径 */
      r.speakers={};
      r.speakerMiss=[];
      r.roster.forEach(function(id){
        F.story(id).forEach(function(s){
          (s.beats||[]).concat(s.choice&&s.choice.after||[]).forEach(function(b){
            if(!b||b.t!=='q'||!b.w) return;
            var key=String(b.w);
            r.speakers[key]=(r.speakers[key]||0)+1;
            var src=H.ptFor(id,b);
            if(!src || src.indexOf('.png')<0) r.speakerMiss.push({story:id,w:key,src:src});
          });
        });
      });

      /* 3. 脏档 seen 非法值：进度显示是否被多算 */
      reset();
      var p=F.ensure().people.hinata;
      p.seen=[1,null,'h1','h1',''];
      p.afford=2;
      var h=H.cardHTML(F.roster()[0]);
      r.dirtySeen={htmlHasProgress1:h.indexOf('1/5')>=0,htmlHasProgress5:h.indexOf('5/5')>=0,
        next:(F.nextScene('hinata')||{}).id};

      /* 4. data58 推荐在空账本下是否给 2 人 */
      r.recommend=G.recommend().map(function(x){return x.id;});

      /* 4b. Lab 同根因：脏档 seen 是否也被多算 */
      try {
        var f57=World.w(); f57.fx57={people:{},sceneDay:0,meeting:{seen:false,marks:{}}};
        var p57=FX57.ensure().people.okarin;
        p57.seen=[1,null,'o1','o1',''];p57.afford=2;
        var h57=UI57.cardHTML(FX57.roster()[0]);
        r.dirtySeen57={htmlHasProgress1:h57.indexOf('1/5')>=0,htmlHasProgress5:h57.indexOf('5/5')>=0,
          next:(FX57.nextScene('okarin')||{}).id};
      } catch(err){ r.dirtySeen57={err:String(err&&err.message||err)}; }

      /* 5. 旧配置/文案是否仍被生产代码引用 */
      reset();
      r.unused={drank:(D.FX56B_TEXTS.drank||'').length>0,
        heartPerScene:Number(D.FX56B_CFG.heartPerScene||0),
        maxAffordB:Number(D.FX56B_CFG.maxAfford||0),
        affordMax:Number(D.FX56_CFG.affordMax||0)};

      return r;
    } catch(err){ return {fatal:String(err&&err.stack||err),stack:String(err&&err.stack||'').slice(0,300)}; }
  })()`);

  if (out && out.fatal){
    console.log('FATAL', out.fatal, out.stack || '');
  } else {
    console.log('ROSTER', out.roster.length);
    const bad = out.play.filter(x => !x.ok || x.seen !== 5 || !x.endingSeen);
    console.log('PLAY_BAD', JSON.stringify(bad));
    console.log('AFFORD_FINAL', JSON.stringify(out.play.map(x => ({ id:x.id, afford:x.afford }))));
    console.log('SPEAKERS', JSON.stringify(out.speakers));
    console.log('SPEAKER_MISS', JSON.stringify(out.speakerMiss));
    console.log('DIRTY_SEEN', JSON.stringify(out.dirtySeen));
    console.log('DIRTY_SEEN57', JSON.stringify(out.dirtySeen57));
    console.log('RECOMMEND', JSON.stringify(out.recommend));
    console.log('UNUSED', JSON.stringify(out.unused));
  }
  console.log('CONSOLE_ERRORS', JSON.stringify(errors));
  app.exit(0);
}).catch(e => { console.error(e); app.exit(1); });
