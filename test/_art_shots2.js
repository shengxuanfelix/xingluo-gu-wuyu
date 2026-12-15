'use strict';
/* 美术评审截图 v2：CDP debugger 抓实时帧，四主页面，无头隔离 */
const {app,BrowserWindow}=require('electron');
const path=require('path'),fs=require('fs'),os=require('os');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const OUT=path.join(__dirname,'artshots');
if(!fs.existsSync(OUT))fs.mkdirSync(OUT);
app.setPath('userData',path.join(os.tmpdir(),'artshot2-'+Date.now()));
app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:720,show:false,
    webPreferences:{contextIsolation:false,nodeIntegration:false}});
  const dbg=win.webContents.debugger;
  dbg.attach('1.3');
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2400);
  const shot=async(name)=>{
    const {data}=await dbg.sendCommand('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    fs.writeFileSync(path.join(OUT,name),Buffer.from(data,'base64'));
    console.log('shot',name);
  };
  const tabs=[['farm','农场'],['world','世界'],['focus','专注'],['notes','记录']];
  for(const [id,label] of tabs){
    await win.webContents.executeJavaScript(`(()=>{
      try{if(typeof hideSheets==='function')hideSheets();}catch(e){}
      var t=Array.prototype.find.call(document.querySelectorAll('.tab'),function(x){return x.dataset.tab==='${id}';});
      if(t)t.click();
      return document.querySelector('.page:not(.hidden)').id;})()`);
    await wait(1200);
    await shot('p2-'+id+'.png');
  }
  dbg.detach();
  app.exit(0);
}).catch(e=>{console.error('FATAL',e);app.exit(1);});
