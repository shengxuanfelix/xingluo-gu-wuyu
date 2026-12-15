/* FX5.6 希望峰骨架探针：隔离存档，验证 16 卡位渲染 + 占位一致 + 场景接管 + 零资源。 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'hpprobe' }
  });
  try { await win.webContents.session.clearStorageData({ storages:['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const out = await win.webContents.executeJavaScript(`(function(){
    const r={};
    window.save=function(){};window.saveSoon=function(){};try{World.save=function(){}}catch(e){}
    const F=(typeof FX56!=='undefined')?FX56:null, U=(typeof UI56!=='undefined')?UI56:null;
    r.modules={fx56:!!F,ui56:!!U};
    r.roster=F?{total:F.roster().length,art:F.roster().filter(x=>x.hasArt).length,slots:F.roster().filter(x=>!x.hasArt).length}:null;
    r.version=(typeof DATA!=='undefined'&&DATA.FX56_VERSION)||'';
    /* 账本 16 人位是否齐全 */
    const led=F?F.ensure():null;
    r.ledger=led?{people:Object.keys(led.people).length,allZero:F.roster().every(x=>led.people[x.id].afford===0)}:null;
    /* 卡片 HTML：有图卡与占位卡都渲染，尺寸 class 一致 */
    const h1=U?U.cardHTML(F.roster()[0]):'';
    const h12=U?U.cardHTML(F.roster()[11]):'';
    r.card={artHasImg:h1.indexOf('<img')>=0 && h1.indexOf('hinata.png')>=0,
            artHasAct:h1.indexOf('data-act="fx56Meet"')>=0 && h1.indexOf('data-act="fx56Drink"')>=0,
            slotHasMark:h12.indexOf('扩展位 12/16')>=0,
            slotNoImg:h12.indexOf('<img')<0,
            sameClass:h1.indexOf('fx56-card')>=0 && h12.indexOf('fx56-card')>=0,
            zPrefix:(h1+h12).indexOf('data-id="z:')>=0};
    /* 场景 HTML 卡位数 */
    const scene=U?U.sceneHTML():'';
    r.scene={cards:(scene.match(/class="fx56-card/g)||[]).length,
             arts:(scene.match(/class="fx56-art"/g)||[]).length,
             empties:(scene.match(/fx56-art-empty/g)||[]).length};
    /* 场景接管 + 顶栏 chip + 动作注册 */
    r.wrap={renderScene:!!(UI.renderScene&&UI.renderScene._fx56Wrapped),
            sceneBar:!!(UI.renderSceneBar&&UI.renderSceneBar._fx56Wrapped),
            actions:!!(UI.actions&&UI.actions.fx56Go&&UI.actions.fx56Go._fx56Wrapped),
            chain54:!!(typeof sanitizeLoadedState!=='undefined'&&sanitizeLoadedState._fx54Wrapped),
            chain55:!!(typeof sanitizeLoadedState!=='undefined'&&sanitizeLoadedState._fx55Wrapped)};
    /* 进入场景：可见性 + 卡位落 DOM */
    try{ U.enter(); }catch(e){ r.enterErr=String(e).slice(0,80); }
    r.visible={scene:World.w().scene==='hopepeak',
               gridInDom:!!document.querySelector('.fx56-grid'),
               cardCount:document.querySelectorAll('.fx56-card').length,
               imgCount:document.querySelectorAll('.fx56-img').length,
               emptyCount:document.querySelectorAll('.fx56-art-empty').length};
    /* 零资源：约见/邀酒前后金币与结晶不变 */
    const c0=state.coins, cr0=(typeof FX33!=='undefined')?FX33.crystals():0;
    F.meet('hinata');F.drink('hinata');F.meet('slot12');
    r.zero={coins:state.coins===c0,crystal:(typeof FX33==='undefined')||FX33.crystals()===cr0};
    return r;
  })()`);

  console.log('HPPROBE', JSON.stringify(out));
  app.quit();
});
