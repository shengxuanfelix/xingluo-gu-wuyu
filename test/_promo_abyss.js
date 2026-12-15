'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),fs=require('fs'),os=require('os');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const OUT=path.join(__dirname,'promo_features');
app.setPath('userData',path.join(os.tmpdir(),'abyssp-'+Date.now()));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({width:480,height:720,show:false,frame:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
 const dbg=win.webContents.debugger;dbg.attach('1.3');
 await win.loadFile(path.join(__dirname,'..','index.html'));await wait(2400);
 const r=await win.webContents.executeJavaScript(`(function(){try{
   window.save=function(){};window.saveSoon=function(){};
   var s=JSON.parse(buildSaveText());var w=s.data.world;
   s.data.coins=8888;w.petCoins=520;
   w.unlockedScenes=['town','mine','forge','cellar','museum','abyss'];
   applyImport(JSON.stringify(s));
   try{if(typeof hideSheets==='function')hideSheets();}catch(e){}
   var t=Array.prototype.find.call(document.querySelectorAll('.tab'),x=>x.dataset.tab==='world');if(t)t.click();
   return {ok:true,unlocked:World.w().unlockedScenes.indexOf('abyss')>=0};
 }catch(e){return {err:String(e).slice(0,150)};}})()`);
 console.log('setup',JSON.stringify(r));
 await wait(600);
 const r2=await win.webContents.executeJavaScript(`(function(){try{
   UI.action('switchScene','abyss');return {ok:true,scene:World.w().scene};
 }catch(e){return {err:String(e).slice(0,150)};}})()`);
 console.log('switch',JSON.stringify(r2));
 await wait(800);
 const {data}=await dbg.sendCommand('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
 fs.writeFileSync(path.join(OUT,'06-abyss.png'),Buffer.from(data,'base64'));
 console.log('shot 06-abyss');dbg.detach();app.exit(0);
}).catch(e=>{console.error('FATAL',e);app.exit(1);});
