'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),os=require('os');
app.setPath('userData',path.join(os.tmpdir(),'b95-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{const w=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
await w.loadFile(path.join('D:/WorkBuddy/farm-pet','index.html'));await wait(2400);
const o=await w.webContents.executeJavaScript(`(function(){window.save=function(){};window.saveSoon=function(){};
var out=[];function C(id,b,a,illegal){out.push({id:id,before:b,after:a,illegal:!!illegal});}
function chk(id,fn,illegalFn){try{var a=fn();C(id,'run',a,illegalFn?illegalFn(a):false);}catch(e){C(id,'run',String(e).slice(0,70),true);}}
// DA: 导入旧档后 statDate 对齐（R80 已修），再触发 seasonDay 不重复清
chk('DA.statAlign',function(){var s=JSON.parse(buildSaveText());s.data.statDate='2000-01-01';s.data.pomoToday=9;applyImport(JSON.stringify(s));
  var a={stat:state.statDate,pomo:state.pomoToday};Hooks.fire('seasonDay',{day:state.day});
  a.pomo2=state.pomoToday;return a;},
  function(a){return a.pomo!==0||a.stat==='2000-01-01';});
// DB: 导入带足迹的档后离线 day 推进，足迹 day 不超过当前
chk('DB.footOffline',function(){var s=JSON.parse(buildSaveText());s.data.world._fx83Foot={town:{day:5,at:100}};
  s.data.day=5;s.data.lastTick=Date.now()-8*86400000;applyImport(JSON.stringify(s));
  var f=World.w()._fx83Foot;return {day:state.day,footDay:(f.town||{}).day,seen:FX83.seenCount()};},
  function(a){return a.footDay>a.day;});
// DC: 导入后 tips 同日锁（R77）与 statDate 不冲突
chk('DC.tipStat',function(){var s=JSON.parse(buildSaveText());s.data.world._fx77TipDay='2000-01-01';s.data.statDate='2000-01-01';
  applyImport(JSON.stringify(s));return {tip:World.w()._fx77TipDay,stat:state.statDate};},
  function(a){return a.stat==='2000-01-01';});
// DD: 连续两次导入（幂等），足迹/里程碑不累积异常
chk('DD.doubleImport',function(){var s=JSON.parse(buildSaveText());s.data.world._fx83Foot={town:{day:1,at:100},_ms5:1};
  var txt=JSON.stringify(s);applyImport(txt);applyImport(txt);
  return {seen:FX83.seenCount(),ms:FX83.foot()._ms5,errors:FX83.diagnostics().errors+FX82.diagnostics().errors};},
  function(a){return a.errors>0;});
// DE: 导入未来 lastTick（时钟回拨场景）后 day 不倒退
chk('DE.futureTick',function(){var s=JSON.parse(buildSaveText());s.data.day=3;s.data.lastTick=Date.now()+86400000;
  applyImport(JSON.stringify(s));return {day:state.day,lastTick:state.lastTick<=Date.now()+1000};},
  function(a){return a.day<3;});
return {all:out,illegal:out.filter(x=>x.illegal).length,errors:FX80.diagnostics().errors+FX82.diagnostics().errors+FX83.diagnostics().errors};})()`);
console.log(JSON.stringify(o,null,2));app.exit(0);}).catch(e=>{console.error(e);app.exit(1);});
