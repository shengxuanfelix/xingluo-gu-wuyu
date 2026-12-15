'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os'), fs = require('fs');
const wait = ms => new Promise(r=>setTimeout(r,ms));
app.setPath('userData', path.join(os.tmpdir(),'hp65vis-'+Date.now()));
app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
  await win.loadFile(path.join(__dirname,'..','index.html')); await wait(2200);
  const out=await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var U=(typeof UI56!=='undefined')?UI56:null,A=(typeof UI!=='undefined'&&UI.actions)?UI.actions:{};
    if(!U)return {err:'no UI56'};
    var f=World.w();f.fx56={people:{},sceneDay:0};
    U.enter();
    if(A.fx56Meet)A.fx56Meet('z:hinata');
    var guard=0;
    while(guard++<8){if(U._tw){clearInterval(U._tw);U._tw=null;}var w=document.getElementById('fx56Who');if(w&&w.getAttribute('data-title'))break;U.nextBeat();}
    var who=document.getElementById('fx56Who'),pt=document.getElementById('fx56Pt'),txt=document.getElementById('fx56Txt');
    var r={
      title:who?who.getAttribute('data-title'):null,
      token:who?(getComputedStyle(who,'::after').content):null,
      whoText:who?who.textContent:'',
      ptSrc:pt?pt.src.split('/').pop():'',
      txt:txt?txt.getAttribute('data-full'):'',
      ptBox:pt?{w:Math.round(pt.getBoundingClientRect().width),h:Math.round(pt.getBoundingClientRect().height)}:null
    };
    return r;
  })()`);
  console.log(JSON.stringify(out,null,2));
  app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
