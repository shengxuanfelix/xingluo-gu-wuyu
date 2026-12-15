'use strict';
/* 批量审计探针 A：核心经济/背包/市场/宠物/料理系统边界
   每个检查点返回 {id,before,after,threw,illegal}，供 R11~R40 逐轮取证 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'batchA-' + Date.now()));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  const errs=[];
  win.webContents.on('console-message',(e,l,m)=>{ if((l===2||l===3)) errs.push(String(m)); });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2200);
  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var C=[], w=World.w();
    function finite(n){ return typeof n==='number' && isFinite(n) && n>=0; }
    function chk(id, fn, observe){
      var before, after, threw=false, msg='';
      try{ before=observe(); }catch(e){ before='OBS:'+String(e); }
      try{ fn(); }catch(e){ threw=true; msg=String(e).slice(0,90); }
      try{ after=observe(); }catch(e){ after='OBS:'+String(e); }
      C.push({id:id,before:before,after:after,threw:threw,msg:msg});
    }
    function num(id){ return isFinite(id)?id:0; }

    // --- 背包 add/take 边界 ---
    chk('A01.add_neg', ()=>World.add('stone',-5), ()=>World.inv('stone'));
    chk('A02.add_nan', ()=>World.add('stone',NaN), ()=>World.inv('stone'));
    chk('A03.add_str', ()=>World.add('stone','3'), ()=>World.inv('stone'));
    chk('A04.take_gt', ()=>World.take('stone',999999), ()=>World.inv('stone'));
    chk('A05.take_neg', ()=>World.take('stone',-5), ()=>World.inv('stone'));
    // --- 金币边界（钱包访问器） ---
    var c0=state.coins;
    chk('A06.coins_nan', ()=>{ state.coins=NaN; }, ()=>state.coins);
    state.coins=c0;
    chk('A07.coins_neg', ()=>{ state.coins=-100; }, ()=>state.coins);
    state.coins=c0;
    chk('A08.coins_str', ()=>{ state.coins='abc'; }, ()=>state.coins);
    state.coins=c0;
    // --- 宠物币 ---
    var pc0=w.petCoins||0;
    chk('A09.petcoins_nan', ()=>Pets.coins(NaN), ()=>w.petCoins);
    w.petCoins=pc0;
    chk('A10.petcoins_big', ()=>Pets.coins(1e309), ()=>w.petCoins);
    w.petCoins=pc0;
    // --- 市场索引越界 ---
    chk('A11.buy_oob', ()=>Market.buy(9999), ()=>state.coins);
    chk('A12.buy_neg', ()=>Market.buy(-1), ()=>state.coins);
    // --- 料理非法 id ---
    chk('A13.cook_bad', ()=>Cook.cook('__nope__'), ()=>world_inv_count());
    chk('A14.eat_bad', ()=>Cook.eat('__nope__'), ()=>state.stamina);
    function world_inv_count(){ return Object.keys(World.w().inv||{}).length; }
    // --- 赌场 bet 边界 ---
    chk('A15.bet_neg', ()=>Casino.bet(-100), ()=>Casino.bet(-100));
    chk('A16.bet_big', ()=>Casino.bet(1e9), ()=>Casino.bet(1e9));
    chk('A17.bet_nan', ()=>Casino.bet(NaN), ()=>Casino.bet(NaN));
    // --- 委托/成就 check 幂等 ---
    chk('A18.quest_check', ()=>{Quests.check();Quests.check();}, ()=>state.coins);
    chk('A19.ach_check', ()=>{Achievements.check();Achievements.check();}, ()=>state.coins);
    // --- 幸福度边界 ---
    chk('A20.happy_nan', ()=>Happiness.add(NaN,true), ()=>Happiness.get());
    chk('A21.happy_neg', ()=>Happiness.add(-99999,true), ()=>Happiness.get());
    chk('A22.happy_big', ()=>Happiness.add(1e9,true), ()=>Happiness.get());
    // --- 经验边界 ---
    var lv0=state.level;
    chk('A23.exp_nan', ()=>addExp(NaN), ()=>state.exp);
    chk('A24.exp_neg', ()=>addExp(-99999), ()=>state.level);
    // --- 技能经验边界 ---
    chk('A25.skill_neg', ()=>World.skillExp('farming',-1e9), ()=>World.w().skills.farming);
    // --- 作坊非法 id ---
    chk('A26.workshop_bad', ()=>World.w().workshops&&Workshop.start('__nope__'), ()=>World.w().workshops.queue.length);
    // --- 季节/天气非法输入 ---
    chk('A27.weather_bad', ()=>Season.weather('__nope__'), ()=>state.weather);
    chk('A28.festival_bad', ()=>Season.festival('__nope__'), ()=>w.season.festId);
    // --- 场景非法导航 ---
    chk('A29.visit_bad', ()=>World.visit('__nope__'), ()=>w.scene);
    // --- 献祭包非法 id ---
    chk('A30.bundle_bad', ()=>SideBundles.donate('__nope__','__nope__'), ()=>Object.keys(w.sideBundles||{}).length);
    // 标记非法状态
    C.forEach(x=>{ x.illegal = (typeof x.after==='number' && !finite(x.after)) || x.threw; });
    return C;
  })()`);
  const illegal = out.filter(x=>x.illegal);
  console.log(JSON.stringify({total:out.length, illegal:illegal.length, illegalList:illegal, all:out}, null, 2));
  console.log('CONSOLE_ERRORS='+errs.length);
  app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
