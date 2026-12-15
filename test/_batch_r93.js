'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),os=require('os');
app.setPath('userData',path.join(os.tmpdir(),'batchr93-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{const w=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
await w.loadFile(path.join('D:/WorkBuddy/farm-pet','index.html'));await wait(2400);
const o=await w.webContents.executeJavaScript(`(function(){window.save=function(){};window.saveSoon=function(){};
var out=[];function C(id,b,a,illegal){out.push({id:id,before:b,after:a,illegal:!!illegal});}
function imp(fn){var s=JSON.parse(buildSaveText());fn(s.data);applyImport(JSON.stringify(s));}
function chk(id,fn,illegalFn){
  try{var a=fn();C(id,'run',a,illegalFn?illegalFn(a):false);}
  catch(e){C(id,'run',String(e).slice(0,70),true);}
}
// BA: casino.chips 超大数 + plays 字符串
chk('BA.casino',function(){imp(function(d){d.world.casino={chips:1e15,plays:'abc'};});
  var x=World.w().casino;try{World.refresh();}catch(e){}
  return {chips:x.chips,plays:x.plays,err:FX82.diagnostics().errors};},
  function(a){return typeof a.plays!=='number'||!isFinite(a.plays);});
// BB: workshops.queue 脏条目
chk('BB.queue',function(){imp(function(d){d.world.workshops={queue:[{shop:'__ghost__',rid:'__ghost__',left:-5}]};});
  try{Workshop.tick();World.refresh();}catch(e){return {threw:String(e).slice(0,70)};}
  return {q:JSON.parse(JSON.stringify(World.w().workshops.queue)),err:FX82.diagnostics().errors};},
  function(a){return a.threw;});
// BC: bundles 脏值
chk('BC.bundles',function(){imp(function(d){d.world.bundles={b1:{done:'yes'},b2:null};});
  var s=JSON.parse(buildSaveText());return {bundlesOK:!!s.summary,err:FX82.diagnostics().errors};},
  function(a){return !a.bundlesOK;});
// BD: season.seen 字符串（summary 里 Object.keys）
chk('BD.seenStr',function(){imp(function(d){d.world.season={seen:'abcdef',today:null,festSeen:null};});
  var s=JSON.parse(buildSaveText());return {solarTerms:s.summary.solarTerms,err:FX82.diagnostics().errors};},
  function(a){return a.solarTerms!==0&&a.solarTerms!==undefined;});
// BE: unlockedScenes 脏值致 summary.length
chk('BE.scenes',function(){imp(function(d){d.world.unlockedScenes='abcdef';});
  var s=JSON.parse(buildSaveText());return {scenes:s.summary.scenes,err:FX82.diagnostics().errors};},
  function(a){return a.scenes!==0&&a.scenes!==undefined;});
// BF: todos/notes 脏值致 summary.length
chk('BF.todos',function(){imp(function(d){d.todos='abcdef';d.notes=null;});
  var s=JSON.parse(buildSaveText());return {todos:s.summary.todos,notes:s.summary.notes};},
  function(a){return typeof a.todos!=='number'||typeof a.notes!=='number';});
// BG: collection.found 脏值
chk('BG.collection',function(){imp(function(d){d.world.collection={found:'abcdef'};});
  var s=JSON.parse(buildSaveText());return {collection:s.summary.collection};},
  function(a){return typeof a.collection!=='number';});
return {all:out,illegal:out.filter(x=>x.illegal).length,errors:FX82.diagnostics().errors+FX83.diagnostics().errors};})()`);
console.log(JSON.stringify(o,null,2));app.exit(0);}).catch(e=>{console.error(e);app.exit(1);});
