/* _fx47_obs.js —— FX4.5 观星台满级商路是否存在确定性套利（纯 Node + vm，只读）
   现有 regression45 只测了 pay=1.8 且无「输了返 0.2」的基础情形。   */
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..');
function load(){
  const DATA={},state={day:1,coins:1e6,world:{}};
  const Hooks={on(){},emit(){}};
  const World={w(){return state.world;},has(){return true;},pay(){return true;},addExp(){},maxHp(){return 100;}};
  const s={DATA,state,World,Hooks,console,toast(){},setHTML(){},document:null,Math,JSON,Number,String,Array,Object,isFinite,Date};
  s.window=s;s.globalThis=s;vm.createContext(s);
  ['js/data45.js','js/world45.js','js/data46.js','js/world46.js'].forEach(f=>
    vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),s,{filename:f}));
  try{s.FX45.install();}catch(e){}
  try{s.FX46.install();}catch(e){}
  return {F:s.FX45,DATA,state};
}
const out={};
/* 每个 trade 阶：跟亮星押 3000 天，真实走 obsResolve（含 4 阶输返 0.2） */
(function(){
  const {F,DATA,state}=load();
  const rows=[];
  for(let lv=0;lv<=5;lv++){
    const f=F.ensure();
    f.spec={trade:lv};
    f.obs.pending=[];f.obs.history=[];f.obs.last=null;
    const pay=F.obsPay();
    let stake=0,back=0;
    for(let day=1000;day<4000;day++){
      state.day=day;
      f.obs.pending=[{day:day,stake:100,dir:F.brightDir(day),pay:pay}];
      const r=F.obsResolve(f);
      stake+=100;back+=(r?r.back:0);
    }
    rows.push({lv,pay:+pay.toFixed(2),rate:+(back/stake).toFixed(4),
               profitable:back>stake});
  }
  out.followBrightByTradeLv=rows;
})();
/* 押固定方向（不看线索）各阶 */
(function(){
  const {F,state}=load();
  const rows=[];
  for(let lv=0;lv<=5;lv++){
    const f=F.ensure();f.spec={trade:lv};f.obs.pending=[];f.obs.history=[];
    let stake=0,back=0;
    for(let day=1000;day<3000;day++){
      state.day=day;
      f.obs.pending=[{day:day,stake:100,dir:'east',pay:F.obsPay()}];
      const r=F.obsResolve(f);stake+=100;back+=(r?r.back:0);
    }
    rows.push({lv,rate:+(back/stake).toFixed(4),profitable:back>stake});
  }
  out.fixedDirByTradeLv=rows;
})();
console.log(JSON.stringify(out,null,2));
