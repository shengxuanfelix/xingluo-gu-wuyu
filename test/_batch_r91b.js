'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),os=require('os');
app.setPath('userData',path.join(os.tmpdir(),'batchr91b-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{const w=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
await w.loadFile(path.join('D:/WorkBuddy/farm-pet','index.html'));await wait(2400);
const o=await w.webContents.executeJavaScript(`(function(){window.save=function(){};window.saveSoon=function(){};
var out=[];function C(id,b,a,illegal){out.push({id:id,before:b,after:a,illegal:!!illegal});}
function imp(fn){var s=JSON.parse(buildSaveText());fn(s.data);applyImport(JSON.stringify(s));}
// O: state.level 负数
imp(function(d){d.level=-5;});
C('O.levelNeg',-5,{level:state.level,max:state.maxStamina},state.level<1);
// P: state.level NaN
imp(function(d){d.level='__nan__';});
C('P.levelNan','__nan__',{level:state.level,isNum:typeof state.level==='number'},typeof state.level!=='number');
// Q: state.maxStamina 负数
imp(function(d){d.maxStamina=-10;d.stamina=-10;});
C('Q.staminaNeg',-10,{stamina:state.stamina,max:state.maxStamina},state.stamina<0||state.maxStamina<1);
// R: world.happiness 负数（宠物心情）
imp(function(d){d.world.happiness=-50;});
C('R.happyNeg',-50,World.w().happiness,World.w().happiness<0);
// S: world.petCoins NaN字符串
imp(function(d){d.world.petCoins='abc';});
C('S.petCoinsStr','abc',World.w().petCoins,typeof World.w().petCoins!=='number'||!isFinite(World.w().petCoins));
// T: state.day 超大（sanitize 只保 >=1，不设上限）
imp(function(d){d.day=99999999;});
C('T.dayHuge',99999999,state.day,state.day>100000);
return {all:out,illegal:out.filter(x=>x.illegal).length,errors:FX82.diagnostics().errors+FX83.diagnostics().errors};})()`);
console.log(JSON.stringify(o,null,2));app.exit(0);}).catch(e=>{console.error(e);app.exit(1);});
