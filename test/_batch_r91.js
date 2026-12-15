'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),os=require('os');
app.setPath('userData',path.join(os.tmpdir(),'batchr91-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{const w=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
await w.loadFile(path.join('D:/WorkBuddy/farm-pet','index.html'));await wait(2400);
const o=await w.webContents.executeJavaScript(`(function(){window.save=function(){};window.saveSoon=function(){};
var out=[];function C(id,b,a,illegal){out.push({id:id,before:b,after:a,illegal:!!illegal});}
var w=World.w();
// I: 里程碑文本含尖括号 -> UI 是否转义（XSS 防御）
var old=DATA.FX83.milestones;
DATA.FX83.milestones=[{n:5,text:'<img src=x onerror=1>'}];
w._fx83Foot={town:{day:1,at:1},_ms5:1};
try{UI83.afterRender();}catch(e){}
var host=document.querySelector('[data-extra="fx83-foot"]');
var h=host?host.innerHTML:'';
C('I.xss', 'raw', {hasImg:h.indexOf('<img')>=0,escaped:h.indexOf('&lt;img')>=0}, h.indexOf('<img src=x')>=0);
DATA.FX83.milestones=old;
// J: 场景名含尖括号 -> esc（DATA.SCENES 只读，构造临时）
var oldS=DATA.SCENES[0];
DATA.SCENES[0]={id:'town',name:'<b>x</b>',emoji:'·'};
w._fx83Foot={town:{day:1,at:1}};
if(host._fx83Open===false||true)host._fx83Open=false;
UI83.afterRender();
host=document.querySelector('[data-extra="fx83-foot"]');
if(UI.actions.fx83Toggle)UI.actions.fx83Toggle('x:foot');
host=document.querySelector('[data-extra="fx83-foot"]');
var h2=host?host.innerHTML:'';
C('J.sceneEsc','raw',{hasB:h2.indexOf('<b>x</b>')>=0,escaped:h2.indexOf('&lt;b&gt;x')>=0},h2.indexOf('<b>x</b>')>=0);
DATA.SCENES[0]=oldS;
// K: FXDiag.all 遇到 diagnostics() 抛异常的模块
globalThis.__badMod={diagnostics:function(){throw new Error('boom');}};
var d=FXDiag.all();
C('K.diagThrow','none',{failed:d.failed.length,count:d.count},d.failed.length===0);
delete globalThis.__badMod;
// L: FXDiag.all 遇到 diagnostics() 返回 null
globalThis.__nullMod={diagnostics:function(){return null;}};
var d2=FXDiag.all();
C('L.diagNull','none',{count:d2.count,total:d2.totalErrors},false);
delete globalThis.__nullMod;
// M: 里程碑同一次 record 跨两档（从4直接到16）
w._fx83Foot={};var before=FX83.diagnostics().milestones;
DATA.SCENES.slice(0,16).forEach(function(s){Hooks.fire('sceneSwitch',{id:s.id});});
var got=FX83.milestonesGot().map(function(x){return x.n;});
C('M.twoMiles','none',{got:got,delta:FX83.diagnostics().milestones-before}, !(got.indexOf(5)>=0&&got.indexOf(15)>=0));
// N: 导出往返足迹完整
var snap=JSON.parse(JSON.stringify(World.w()._fx83Foot));
var txt=buildSaveText();var parsed=JSON.parse(txt);
C('N.export','snap',{inSave:!!(parsed.data.world&&parsed.data.world._fx83Foot),keys:Object.keys(parsed.data.world._fx83Foot||{}).length},!parsed.data.world._fx83Foot);
w._fx83Foot=snap;
return {all:out,illegal:out.filter(x=>x.illegal).length,errors:FX83.diagnostics().errors+UI83.diagnostics().errors+FX88UI.diagnostics().errors+FXDiag.diagnostics().errors};})()`);
console.log(JSON.stringify(o,null,2));app.exit(0);}).catch(e=>{console.error(e);app.exit(1);});
