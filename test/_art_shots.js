'use strict';
/* 美术评审截图：四主页面，无头隔离，不弹窗 */
const { app, BrowserWindow } = require('electron');
const path=require('path'), fs=require('fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const OUT=path.join(__dirname,'artshots');
if(!fs.existsSync(OUT))fs.mkdirSync(OUT);
app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:720,show:false,
    webPreferences:{contextIsolation:false,nodeIntegration:false,partition:'artshot'}});
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2400);
  const shot=async(name)=>{
    const img=await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT,name),img.toPNG());
    console.log('shot',name);
  };
  const tabs=[['farm','农场'],['world','世界'],['focus','专注'],['notes','记录']];
  for(const [id,label] of tabs){
    await win.webContents.executeJavaScript(`(()=>{
      try{ if(typeof hideSheets==='function')hideSheets(); }catch(e){}
      var t=Array.prototype.find.call(document.querySelectorAll('.tab'),function(x){return x.dataset.tab==='${id}';});
      if(t)t.click();
      return !!t;})()`);
    await wait(80);
    await shot('ui-'+id+'.png');
  }
  app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
