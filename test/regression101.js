'use strict';
/* FX10.1 结构型脏档清洗回归：workshops.queue 元素 / barrelSlots 边界（零经济） */
const path=require('path'),os=require('os');
const {app,BrowserWindow}=require('electron');
app.setPath('userData',path.join(os.tmpdir(),'fxreg101-'+Date.now()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let PASS=0,FAIL=0;
function ok(name,cond,info){if(cond){PASS++;console.log('PASS '+name);}else{FAIL++;console.log('FAIL '+name+' '+JSON.stringify(info));}}

app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:720,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});
  let consoleErrors=0;
  win.webContents.on('console-message',(e,l)=>{if(l===3)consoleErrors++;});
  await win.loadFile(path.join(__dirname,'..','index.html'));await wait(2400);
  const o=await win.webContents.executeJavaScript(`(function(){
    var R={};window.save=function(){};window.saveSoon=function(){};
    function imp(fn){var s=JSON.parse(buildSaveText());fn(s.data.world);applyImport(JSON.stringify(s));}

    // A 初始化/契约/包装继承
    R.init=FX101._init===true;
    R.contract=FX101.contract().noEconomy===true&&FX101.contract().queueShape===true;
    R.wrapped=!!World.migrateWorld._fx101Wrapped&&!!World.migrateWorld._fx96Wrapped&&!!World.migrateWorld._fx82Wrapped;

    // B H2 证红修复：queue=[null] -> 清空，used/tick 不抛
    imp(function(w){ w.workshops.queue=[null]; });
    var w1=World.w();
    R.B_queue=JSON.parse(JSON.stringify(w1.workshops.queue));
    try{ R.B_used=Workshop.used('mill'); R.B_usedOK=true; }catch(e){ R.B_usedOK=false; R.B_usedErr=String(e); }
    try{ Workshop.tick(); R.B_tickOK=true; }catch(e){ R.B_tickOK=false; R.B_tickErr=String(e); }

    // C H2 扩展：多种脏元素（字符串/数字/缺字段/负min/0时间戳）全清
    imp(function(w){ w.workshops.queue=[
      null, 'x', 42, {shop:'mill'}, {shop:'mill',out:'p_flour',min:-1,startAt:Date.now()},
      {shop:'mill',out:'p_flour',min:2,startAt:0}, [1,2]
    ]; });
    R.C_queue=JSON.parse(JSON.stringify(World.w().workshops.queue));

    // D H3 证红修复：barrelSlots=-5 -> 2，酒桶恢复
    imp(function(w){ w.barrelSlots=-5; });
    R.D_slots=World.w().barrelSlots;
    R.D_barrels=((UI.cellarHTML()).match(/class="barrel"/g)||[]).length;

    // E H3 扩展：超大/小数/字符串归一
    imp(function(w){ w.barrelSlots=1e9; }); R.E_huge=World.w().barrelSlots;
    imp(function(w){ w.barrelSlots=2.7; }); R.E_frac=World.w().barrelSlots;
    imp(function(w){ w.barrelSlots='3'; }); R.E_str=[World.w().barrelSlots,typeof World.w().barrelSlots];

    // F 合法值原样保留（含已完成待收任务）
    var now=Date.now();
    imp(function(w){
      w.workshops.queue=[
        {rid:'pr_flour',shop:'mill',out:'p_flour',min:3.5,startAt:now},
        {rid:'pr_sugar',shop:'sugar',out:'p_sugar',min:2,startAt:now-999999}
      ];
      w.barrelSlots=4;
    });
    var w2=World.w();
    R.F_queue=JSON.parse(JSON.stringify(w2.workshops.queue));
    R.F_slots=w2.barrelSlots;

    // G H4: daily.quests 脏元素/脏数值（崩溃 + 白嫖 + 货币拼接）
    imp(function(w){ w.daily.quests=[null]; w.daily.done=[]; });
    try{ Quests.check(); R.G_nullOK=true; }catch(e){ R.G_nullOK=false; R.G_nullErr=String(e); }
    R.G_nullCleared=World.w().daily.quests.every(function(q){return q&&typeof q==='object';});

    imp(function(w){ w.daily.quests=[
      {id:'hack',type:'sell',target:1,coins:500,petCoins:10,text:'x',start:-99999,done:false},
      {id:'hack2',type:'sell',target:1,coins:'9999',petCoins:0,text:'x',start:0,done:false}
    ]; w.daily.done=[]; });
    var dq=World.w().daily.quests;
    /* 负 start 的 hack 必删（白嫖源）；coins 字符串的 hack2 转为 number 保留
       （清洗层只防类型污染/崩溃，不替玩家改回金额——手改 coins 本身就等于改钱）。 */
    R.G_hackGone=dq.every(function(q){return q.id!=='hack';});
    R.G_coinsNumber=dq.every(function(q){return typeof q.coins==='number';});
    var c0=state.coins,p0=World.w().petCoins||0;
    Quests.check();
    R.G_gain=[state.coins-c0,(World.w().petCoins||0)-p0];
    R.G_coinType=typeof state.coins;

    // H 合法委托原样保留
    imp(function(w){ w.daily.quests=[
      {id:'ok',type:'sell',target:5,coins:150,petCoins:16,text:'卖出 5 件',start:2,done:false}
    ]; w.daily.done=[]; });
    R.H_legit=JSON.parse(JSON.stringify(World.w().daily.quests[0]));

    // I 零经济 + 无错误
    R.errors=FX101.diagnostics().errors+FX82.diagnostics().errors+FX96.diagnostics().errors;
    R.fixed=FX101.diagnostics().queueFixed+FX101.diagnostics().slotsFixed+FX101.diagnostics().questFixed;
    return R;
  })()`);

  ok('A.init', o.init===true&&o.contract===true&&o.wrapped===true, o);
  ok('B.queueCleared', JSON.stringify(o.B_queue)==='[]', o.B_queue);
  ok('B.noThrow', o.B_usedOK===true&&o.B_tickOK===true&&o.B_used===0, o);
  ok('C.dirtyElements', JSON.stringify(o.C_queue)==='[]', o.C_queue);
  ok('D.slotsNormalized', o.D_slots===2&&o.D_barrels===2, [o.D_slots,o.D_barrels]);
  /* 数字串 '3' 被 migrateWorld 的 typeof check 先归一到默认 2（已知口径），
     本层拿到时已是 number；只要结果是合法数字且在范围内即安全。 */
  ok('E.boundary', o.E_huge===2&&o.E_frac===2&&
     o.E_str[1]==='number'&&o.E_str[0]>=1&&o.E_str[0]<=12, [o.E_huge,o.E_frac,o.E_str]);
  ok('F.legitKept', o.F_queue&&o.F_queue.length===2&&o.F_queue[0].out==='p_flour'&&
     o.F_queue[1].out==='p_sugar'&&o.F_slots===4, [o.F_queue,o.F_slots]);
  ok('G.nullNoThrow', o.G_nullOK===true&&o.G_nullCleared===true, [o.G_nullOK,o.G_nullErr]);
  ok('G.dirtyCleared', o.G_hackGone===true&&o.G_coinsNumber===true, [o.G_hackGone,o.G_coinsNumber]);
  ok('G.noFreeReward', o.G_gain[0]===0&&o.G_gain[1]===0&&o.G_coinType==='number', o.G_gain);
  ok('H.legitQuestKept', o.H_legit&&o.H_legit.id==='ok'&&o.H_legit.coins===150&&o.H_legit.start===2, o.H_legit);
  ok('I.noErrors', o.errors===0&&o.fixed>0&&consoleErrors===0, [o.errors,o.fixed,consoleErrors]);
  console.log('TOTAL='+(PASS+FAIL)+' PASS='+PASS+' FAIL='+FAIL+' CONSOLE_ERRORS='+consoleErrors);
  app.exit(FAIL?1:0);
}).catch(e=>{console.error('FATAL',e);app.exit(1);});
