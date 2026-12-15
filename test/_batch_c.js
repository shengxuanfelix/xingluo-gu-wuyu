'use strict';
/* 批量审计探针 C：时间/导入/存档字段深度边界（30 检查点） */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'batchC-' + Date.now()));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2200);
  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var C=[], w=World.w();
    function chk(id,fn,observe){var b,a,t=false,msg='';try{b=observe();}catch(e){b='OBS';}try{fn();}catch(e){t=true;msg=String(e).slice(0,80);}try{a=observe();}catch(e){a='OBS';}C.push({id,before:b,after:a,threw:t,msg:msg});}
    function imp(mut){var s=JSON.parse(buildSaveText());mut(s.data);applyImport(JSON.stringify(s));}

    // 导入各字段脏值，观察是否归零/删除
    chk('C01.day_neg',()=>imp(d=>d.day=-5),()=>state.day);
    chk('C02.day_nan',()=>imp(d=>d.day=null),()=>state.day);
    chk('C03.lv_neg',()=>imp(d=>d.level=-10),()=>state.level);
    chk('C04.exp_nan',()=>imp(d=>d.exp=null),()=>state.exp);
    chk('C05.stamina_big',()=>imp(d=>d.stamina=1e9),()=>state.stamina);
    chk('C06.maxsta_neg',()=>imp(d=>d.maxStamina=-50),()=>state.maxStamina);
    chk('C07.pomo_nan',()=>imp(d=>d.pomoToday=null),()=>state.pomoToday);
    chk('C08.pomo_neg',()=>imp(d=>d.pomoToday=-9),()=>state.pomoToday);
    chk('C09.focus_nan',()=>imp(d=>d.focusMinToday=null),()=>state.focusMinToday);
    chk('C10.harvest_neg',()=>imp(d=>d.harvestTotal=-100),()=>state.harvestTotal);
    // world 层字段
    chk('C11.petCoins_neg',()=>imp(d=>d.world.petCoins=-50),()=>World.w().petCoins);
    chk('C12.chips_neg',()=>imp(d=>d.world.casino.chips=-50),()=>World.w().casino.chips);
    chk('C13.chips_nan',()=>imp(d=>d.world.casino.chips=null),()=>World.w().casino.chips);
    chk('C14.diner_neg',()=>imp(d=>d.world.diner.lv=-5),()=>World.w().diner.lv);
    chk('C15.farmLv_neg',()=>imp(d=>d.world.farmLevel=-5),()=>World.w().farmLevel);
    chk('C16.storyChapter_neg',()=>imp(d=>d.world.story.chapter=-5),()=>World.w().story.chapter);
    chk('C17.gamble_neg',()=>imp(d=>d.world.stats.gamble=-10),()=>World.w().stats.gamble);
    chk('C18.solar_bad',()=>imp(d=>d.world.season={seen:null,today:null}),()=>typeof World.w().season.seen);
    // 集合脏类型
    chk('C19.todos_str',()=>imp(d=>d.todos='bad'),()=>Array.isArray(state.todos));
    chk('C20.notes_num',()=>imp(d=>d.notes=42),()=>Array.isArray(state.notes));
    chk('C21.doneLog_obj',()=>imp(d=>d.doneLog={}),()=>Array.isArray(state.doneLog));
    chk('C22.order_bad',()=>imp(d=>d.order='bad'),()=>Array.isArray(state.order)||typeof state.order);
    // 时间边界
    chk('C23.lasttick_future',()=>imp(d=>d.lastTick=Date.now()+1e9),()=>state.lastTick<=Date.now()+60000);
    chk('C24.daystart_future',()=>imp(d=>d.dayStart=Date.now()+1e9),()=>state.dayStart<=Date.now()+60000);
    chk('C25.statdate_future',()=>imp(d=>d.statDate='2099-01-01'),()=>state.statDate);
    // 场景非法
    chk('C26.scene_bad',()=>imp(d=>d.world.scene='__ghost__'),()=>World.w().scene);
    // 背包脏值（world82 已修）
    chk('C27.inv_neg',()=>imp(d=>{d.inv=d.inv||{};d.inv.wood=-3;}),()=>World.w().inv.wood===undefined||World.w().inv.wood===0);
    // skills 脏值（world82 已修）
    chk('C28.skill_neg',()=>imp(d=>{d.world.skills.farming=-5;}),()=>World.skillLv('farming'));
    //  dub 层叠栈：导入后诊断计数
    chk('C29.stack',()=>imp(d=>d.world.divas={tianyi:'dirty'}),()=>({f79:FX79.diagnostics().errors,f80:FX80.diagnostics().errors,f81:FX81.diagnostics().errors,f82:FX82.diagnostics().errors}));
    chk('C30.noThrow',()=>{},()=>true);
    C.forEach(x=>{x.illegal=x.threw;});
    return C;
  })()`);
  const illegal=out.filter(x=>x.illegal);
  console.log(JSON.stringify({total:out.length,illegal:illegal.length,illegalList:illegal,all:out},null,2));
  app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
