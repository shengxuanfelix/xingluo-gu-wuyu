'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),os=require('os');
app.setPath('userData',path.join(os.tmpdir(),'b94b-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{const w=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
await w.loadFile(path.join('D:/WorkBuddy/farm-pet','index.html'));await wait(2400);
const o=await w.webContents.executeJavaScript(`(function(){window.save=function(){};window.saveSoon=function(){};
var out=[];function C(id,b,a,illegal){out.push({id:id,before:b,after:a,illegal:!!illegal});}
function chk(id,fn,illegalFn){try{var a=fn();C(id,'run',a,illegalFn?illegalFn(a):false);}catch(e){C(id,'run',String(e).slice(0,70),true);}}
var w=World.w();
// CA: 同日多次 sceneSwitch 到新场景，day 记录是否为当前天
chk('CA.dayRecord',function(){w._fx83Foot={};var d0=state.day;Hooks.fire('sceneSwitch',{id:'museum'});
  return {d0:d0,recorded:(w._fx83Foot.museum||{}).day};},
  function(a){return a.recorded!==a.d0;});
// CB: 跨游戏日后旧足迹 day 不应变
chk('CB.dayStable',function(){w._fx83Foot={town:{day:1,at:100}};var before=w._fx83Foot.town.day;
  state.day++;Hooks.fire('newDay',{day:state.day});
  return {before:before,after:w._fx83Foot.town.day};},
  function(a){return a.before!==a.after;});
// CC: 里程碑触发只发一次 toast（同一次 record 跨两档）
chk('CC.msOnce',function(){w._fx83Foot={};var m0=FX83.diagnostics().milestones;
  DATA.SCENES.slice(0,16).forEach(function(s){Hooks.fire('sceneSwitch',{id:s.id});});
  return {delta:FX83.diagnostics().milestones-m0,got:FX83.milestonesGot().map(function(x){return x.n;})};},
  function(a){return a.delta!==2||a.got.join(',')!=='5,15';});
// CD: FX88 去重下，展开态切场景后是否仍刷新（内容变）
chk('CD.expandRefresh',function(){w._fx83Foot={};DATA.SCENES.slice(0,3).forEach(function(s){Hooks.fire('sceneSwitch',{id:s.id});});
  UI.renderWorld(true);var host=document.querySelector('[data-extra="fx83-foot"]');
  if(host&&!host._fx83Open&&UI.actions.fx83Toggle)UI.actions.fx83Toggle('x:foot');
  var r0=FX88UI.diagnostics().renders;
  Hooks.fire('sceneSwitch',{id:DATA.SCENES[3].id});UI.renderWorld(true);
  return {delta:FX88UI.diagnostics().renders-r0,rows:(document.querySelector('[data-extra="fx83-foot"] .fx83-list')||{children:[]}).children.length};},
  function(a){return a.delta<1||a.rows<4;});
// CE: 快速连续 toggle + render，签名是否跟随
chk('CE.toggleSig',function(){var host=document.querySelector('[data-extra="fx83-foot"]');
  for(var i=0;i<5;i++){if(UI.actions.fx83Toggle)UI.actions.fx83Toggle('x:foot');UI.renderWorld(true);}
  var h=document.querySelector('[data-extra="fx83-foot"]');
  return {open:!!h._fx83Open,list:h.querySelectorAll('.fx83-list').length};},
  function(a){return a.list>1;});
return {all:out,illegal:out.filter(x=>x.illegal).length,errors:FX83.diagnostics().errors+FX88UI.diagnostics().errors};})()`);
console.log(JSON.stringify(o,null,2));app.exit(0);}).catch(e=>{console.error(e);app.exit(1);});
