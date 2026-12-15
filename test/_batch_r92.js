'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),os=require('os');
app.setPath('userData',path.join(os.tmpdir(),'batchr92-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{const w=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
await w.loadFile(path.join('D:/WorkBuddy/farm-pet','index.html'));await wait(2400);
const o=await w.webContents.executeJavaScript(`(function(){window.save=function(){};window.saveSoon=function(){};
var out=[];function C(id,b,a,illegal){out.push({id:id,before:b,after:a,illegal:!!illegal});}
var w=World.w();w._fx83Foot={};DATA.SCENES.slice(0,6).forEach(function(s){Hooks.fire('sceneSwitch',{id:s.id});});
UI.renderWorld(true);
var host=document.querySelector('[data-extra="fx83-foot"]');
if(UI.actions.fx83Toggle)UI.actions.fx83Toggle('x:foot'); // 展开
host=document.querySelector('[data-extra="fx83-foot"]');
C('U.openState',false,{open:!!host._fx83Open,list:host.querySelectorAll('.fx83-list').length},false);
// U2: 切到别的 tab 再回来（切页不重置），展开态是否保留——设计如此还是 bug？
var before=host._fx83Open;
if(typeof activeTab!=='undefined'){} // activeTab 只读
UI.renderWorld(false);
var h2=document.querySelector('[data-extra="fx83-foot"]');
C('V.tabReturn',before,{open:!!h2._fx83Open},false);
// W: 连续两次 toggle 回折叠
if(UI.actions.fx83Toggle)UI.actions.fx83Toggle('x:foot');
var h3=document.querySelector('[data-extra="fx83-foot"]');
C('W.closeBack',true,{open:!!h3._fx83Open,list:h3.querySelectorAll('.fx83-list').length},!!h3._fx83Open);
// X: 里程碑徽章在足迹清空后是否残留（脏档导入空足迹但有_ms标记）
var s=JSON.parse(buildSaveText());s.data.world._fx83Foot={_ms5:1};applyImport(JSON.stringify(s));
UI.renderWorld(true);
var h4=document.querySelector('[data-extra="fx83-foot"]');
C('X.orphanBadge',{foot:'empty+ms'},{badges:h4.querySelectorAll('.fx83-badge').length,seen:FX83.seenCount()},h4.querySelectorAll('.fx83-badge').length>0&&FX83.seenCount()===0);
// Y: 里程碑 day 上限：当前day较小时，脏档_ms15=当前day但只见5处 -> 徽章显示15处但只走5处
w._fx83Foot={town:{day:1,at:1},_ms15:state.day};
UI.renderWorld(true);
var h5=document.querySelector('[data-extra="fx83-foot"]');
C('Y.mismatch',{seen:1,ms15:true},{badges:h5.querySelectorAll('.fx83-badge').length,seen:FX83.seenCount()},false);
return {all:out,illegal:out.filter(x=>x.illegal).length,errors:FX83.diagnostics().errors+UI83.diagnostics().errors+FX88UI.diagnostics().errors};})()`);
console.log(JSON.stringify(o,null,2));app.exit(0);}).catch(e=>{console.error(e);app.exit(1);});
