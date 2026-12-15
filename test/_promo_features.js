'use strict';
/* 特色系统截图：交易所/深渊/歌姬剧院/恋爱关系，CDP实时帧 */
const {app,BrowserWindow}=require('electron');
const path=require('path'),fs=require('fs'),os=require('os');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const OUT=path.join(__dirname,'promo_features');
if(!fs.existsSync(OUT))fs.mkdirSync(OUT);
app.setPath('userData',path.join(os.tmpdir(),'promofeat-'+Date.now()));
app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:720,show:false,frame:false,
    webPreferences:{contextIsolation:false,nodeIntegration:false}});
  const dbg=win.webContents.debugger; dbg.attach('1.3');
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2400);
  // 解锁全部场景 + 给点资源，不碰各系统深层字段
  await win.webContents.executeJavaScript(`(function(){try{
    window.save=function(){};window.saveSoon=function(){};
    var s=JSON.parse(buildSaveText());var w=s.data.world;
    s.data.coins=8888;w.petCoins=520;
    applyImport(JSON.stringify(s));
    try{if(typeof hideSheets==='function')hideSheets();}catch(e){}
    return true;}catch(e){return 'SETUP_ERR '+String(e).slice(0,120);}})()`);
  await wait(700);
  const shot=async(name)=>{
    try{
      const {data}=await dbg.sendCommand('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
      fs.writeFileSync(path.join(OUT,name),Buffer.from(data,'base64'));console.log('shot',name);
    }catch(e){console.log('shot FAIL',name,String(e).slice(0,80));}
  };
  const goWorld=async()=>{
    await win.webContents.executeJavaScript(`(()=>{
      try{if(typeof hideSheets==='function')hideSheets();}catch(e){}
      var t=Array.prototype.find.call(document.querySelectorAll('.tab'),function(x){return x.dataset.tab==='world';});
      if(t)t.click();return true;})()`);await wait(500);
  };
  // 1 交易所
  await goWorld();
  await win.webContents.executeJavaScript(`(function(){try{
    if(typeof UI!=='undefined'&&UI.actions&&UI.actions.fx29GoExchange)UI.actions.fx29GoExchange();
  }catch(e){}return true;})()`);await wait(700);await shot('05-exchange.png');
  // 2 深渊（直接设 scene）
  await goWorld();
  await win.webContents.executeJavaScript(`(function(){try{
    if(typeof UI!=='undefined'&&UI.action)UI.action('switchScene','abyss');
  }catch(e){}return true;})()`);await wait(700);await shot('06-abyss.png');
  // 3 剧院
  await goWorld();
  await win.webContents.executeJavaScript(`(function(){try{
    if(typeof UI!=='undefined'&&UI.action)UI.action('switchScene','theatre');
  }catch(e){}return true;})()`);await wait(700);await shot('07-theatre.png');
  // 4 恋爱关系面板
  await win.webContents.executeJavaScript(`(function(){try{
    if(typeof UI!=='undefined'&&UI.actions&&UI.actions.fx15Relations)UI.actions.fx15Relations();
  }catch(e){}return true;})()`);await wait(700);await shot('08-relations.png');
  dbg.detach();app.exit(0);
}).catch(e=>{console.error('FATAL',e);app.exit(1);});
