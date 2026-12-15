'use strict';
const {app,BrowserWindow}=require('electron');const path=require('path'),os=require('os');
app.setPath('userData',path.join(os.tmpdir(),'batchr94-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{const w=new BrowserWindow({width:480,height:760,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
await w.loadFile(path.join('D:/WorkBuddy/farm-pet','index.html'));await wait(2400);
const o=await w.webContents.executeJavaScript(`(function(){window.save=function(){};window.saveSoon=function(){};
var out=[];function C(id,b,a,illegal){out.push({id:id,before:b,after:a,illegal:!!illegal});}
function imp(fn){var s=JSON.parse(buildSaveText());fn(s.data);applyImport(JSON.stringify(s));}
var dish=(DATA.DISHES&&DATA.DISHES[0])?DATA.DISHES[0].id:'dish_milk';
try{
// AA: shop.stock price 负数 -> 购买加钱
imp(function(d){ d.world.shop.stock=[{id:'wood',price:-100,limit:99}]; d.world.shop.boughtToday={}; });
var c0=state.coins;Market.buy(0);var c1=state.coins;
C('AA.negPrice',c0,{c1:c1,delta:c1-c0},c1>c0);
}catch(e){C('AA.negPrice','err',String(e).slice(0,60),true);}
try{
// AB: shop.stock limit 字符串 -> 无限购买
imp(function(d){ d.world.shop.stock=[{id:'wood',price:1,limit:'abc'}]; d.world.shop.boughtToday={}; });
var c2=state.coins;for(var i=0;i<5;i++)Market.buy(0);
C('AB.strLimit',c2,{delta:c2-state.coins,bought:World.w().shop.boughtToday[0]},World.w().shop.boughtToday[0]>1);
}catch(e){C('AB.strLimit','err',String(e).slice(0,60),true);}
try{
// AC: diner.orders reward 负数 -> 上菜倒扣
imp(function(d){ d.world.diner.orders=[{dish:dish,qty:1,reward:-500,done:false,guest:'g1'}];World.add(dish,10);});
var c3=state.coins;Diner.serve(0);var c4=state.coins;
C('AC.negReward',c3,{c4:c4,delta:c4-c3},c4<c3);
}catch(e){C('AC.negReward','err',String(e).slice(0,60),true);}
try{
// AD: diner.orders qty 负数 -> 上菜加物品
imp(function(d){ d.world.diner.orders=[{dish:dish,qty:-5,reward:10,done:false,guest:'g1'}];});
var inv0=World.inv(dish);Diner.serve(0);var inv1=World.inv(dish);
C('AD.negQty',inv0,{inv1:inv1},inv1>inv0);
}catch(e){C('AD.negQty','err',String(e).slice(0,60),true);}
return {all:out,illegal:out.filter(x=>x.illegal).length,errors:FX82.diagnostics().errors};})()`);
console.log(JSON.stringify(o,null,2));app.exit(0);}).catch(e=>{console.error(e);app.exit(1);});
