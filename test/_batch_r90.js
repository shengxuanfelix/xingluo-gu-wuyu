'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),os=require('os');
app.setPath('userData',path.join(os.tmpdir(),'batchr90-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{const w=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
await w.loadFile(path.join('D:/WorkBuddy/farm-pet','index.html'));await wait(2400);
const o=await w.webContents.executeJavaScript(`(function(){window.save=function(){};window.saveSoon=function(){};
var out=[];function C(id,b,a,illegal){out.push({id:id,before:b,after:a,illegal:!!illegal});}
function imp(fn){var s=JSON.parse(buildSaveText());fn(s.data);applyImport(JSON.stringify(s));}
var w=World.w();
// A: 里程碑达成日脏值上限
imp(function(d){d.world._fx83Foot={_ms5:99999};});
C('A.msFuture',99999,(FX83.milestonesGot()[0]||{}).day,Number((FX83.milestonesGot()[0]||{}).day)>state.day+1000);
// B: at 时间戳脏值（字符串）
imp(function(d){d.world._fx83Foot={town:{day:1,at:'__bad__'}};});
C('B.atStr','__bad__',(FX83.foot().town||{}).at,typeof (FX83.foot().town||{}).at!=='number');
// C: 里程碑 day=0 / 负
imp(function(d){d.world._fx83Foot={_ms5:0,_ms15:-3};});
C('C.msZero',{m5:0,m15:-3},{m5:FX83.foot()._ms5,m15:FX83.foot()._ms15},FX83.foot()._ms5!==undefined||FX83.foot()._ms15!==undefined);
// D: footprint day 未来值
imp(function(d){d.world._fx83Foot={town:{day:9999,at:Date.now()}};});
C('D.dayFuture',9999,(FX83.foot().town||{}).day,Number((FX83.foot().town||{}).day)>state.day+1000);
// E: at 负数
imp(function(d){d.world._fx83Foot={town:{day:1,at:-5}};});
C('E.atNeg',-5,(FX83.foot().town||{}).at,Number((FX83.foot().town||{}).at)<0);
// F: 里程碑文本 key 缺失DATA时UI不崩
var old=DATA.FX83.milestones;DATA.FX83.milestones=[{n:5}];w._fx83Foot={town:{day:1,at:1},_ms5:1};
var r={};try{FX83.milestonesGot();UI83.afterRender();r.ok=true;}catch(e){r.err=String(e);}
C('F.noText','has-text',r.ok?'ok':r.err,!r.ok);DATA.FX83.milestones=old;
// G: FX88 签名在 DATA.SCENES 缺失时不崩
var oldS=DATA.SCENES;DATA.SCENES=null;var g={};try{FX88UI.sig();g.ok=true;}catch(e){g.err=String(e);}
C('G.noScenes','has-scenes',g.ok?'ok':g.err,!g.ok);DATA.SCENES=oldS;
// H: 里程碑重复触发防护（_ms 标记非数字但 truthy 字符串）
imp(function(d){d.world._fx83Foot={_ms5:'yes'};});
var before=FX83.diagnostics().milestones;
DATA.SCENES.slice(0,5).forEach(function(s){Hooks.fire('sceneSwitch',{id:s.id});});
C('H.msString','yes',{kept:FX83.foot()._ms5,delta:FX83.diagnostics().milestones-before},FX83.foot()._ms5==='yes');
return {all:out,illegal:out.filter(x=>x.illegal).length,errors:FX83.diagnostics().errors+UI83.diagnostics().errors+FX88UI.diagnostics().errors};})()`);
console.log(JSON.stringify(o,null,2));app.exit(0);}).catch(e=>{console.error(e);app.exit(1);});
