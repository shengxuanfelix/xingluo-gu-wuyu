'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),fs=require('fs'),os=require('os');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const OUT=path.join(__dirname,'promo_features');
app.setPath('userData',path.join(os.tmpdir(),'exchp-'+Date.now()));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({width:480,height:720,show:false,frame:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
 const dbg=win.webContents.debugger;dbg.attach('1.3');
 await win.loadFile(path.join(__dirname,'..','index.html'));await wait(2400);
 const r=await win.webContents.executeJavaScript(`(function(){try{
   window.save=function(){};window.saveSoon=function(){};
   var s=JSON.parse(buildSaveText());s.data.coins=8888;s.data.world.petCoins=520;
   applyImport(JSON.stringify(s));
   try{if(typeof hideSheets==='function')hideSheets();}catch(e){}
   var t=Array.prototype.find.call(document.querySelectorAll('.tab'),x=>x.dataset.tab==='world');if(t)t.click();
   return {ok:true};}catch(e){return {err:String(e).slice(0,120)};}})()`);
 console.log('setup',JSON.stringify(r));await wait(500);
 // 打开交易所
 await win.webContents.executeJavaScript(`(function(){try{
   if(UI.actions&&UI.actions.fx29GoExchange)UI.actions.fx29GoExchange();return 'ok';
 }catch(e){return String(e).slice(0,100);}})()`);await wait(600);
 // 关掉可能弹出的初见弹窗，找"去柜台看看"按钮
 const r2=await win.webContents.executeJavaScript(`(function(){try{
   var btns=Array.prototype.slice.call(document.querySelectorAll('button'));
   var go=btns.find(function(b){return (b.textContent||'').indexOf('去柜台看看')>=0;});
   if(go){go.click();return 'clicked counter';}
   // 否则找关闭弹窗的按钮
   var x=btns.find(function(b){return (b.textContent||'').trim()==='×'||(b.className||'').indexOf('close')>=0;});
   if(x){x.click();return 'closed modal';}
   return 'no-action';
 }catch(e){return String(e).slice(0,100);}})()`);
 console.log('counter',r2);await wait(700);
 const {data}=await dbg.sendCommand('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
 fs.writeFileSync(path.join(OUT,'05-exchange.png'),Buffer.from(data,'base64'));
 console.log('shot 05-exchange');dbg.detach();app.exit(0);
}).catch(e=>{console.error('FATAL',e);app.exit(1);});
