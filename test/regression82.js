'use strict';
/* =========================================================
   regression82.js —— 导入数值脏档清洗回归（无版本升级）
   skills 负数/NaN/null -> 0；inv 负数/NaN -> 删除；
   合法进度不误清；与 world79/80/81 叠栈；幂等；无 console 错误。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg82-' + Date.now()));
const R=[]; const ok=(n,c,x)=>R.push({n,pass:!!c,x:x===undefined?undefined:x});

app.whenReady().then(async () => {
  const win=new BrowserWindow({width:480,height:760,show:false,
    webPreferences:{contextIsolation:false,nodeIntegration:false}});
  const errs=[];
  win.webContents.on('console-message',(e,l,m)=>{const s=String(m||'');if((l===2||l===3)&&s.trim()&&!/Security Warning|Not allowed|favicon|CSP/i.test(s))errs.push(s);});
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2400);
  const o=await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var O={};
    O.init=FX82._init===true;
    O.wraps=FX82.diagnostics().wraps;
    O.contract=FX82.contract().skillNonNeg===true && FX82.contract().invNonNeg===true;
    O.stack=!!World.migrateWorld._fx82Wrapped && !!World.migrateWorld._fx81Wrapped &&
      !!World.migrateWorld._fx79Wrapped;
    function imp(mut){ var s=JSON.parse(buildSaveText()); mut(s.data); applyImport(JSON.stringify(s)); }
    var item=(DATA.ITEMS&&Object.keys(DATA.ITEMS)[0])||'wood';
    function inv(id){ return World.w().inv[id]; }
    function cleanNum(v,d){ return (typeof v==='number'&&isFinite(v)&&v>=0)?v:d; }

    // 1) skills 脏值 -> 0
    imp(function(d){ d.world.skills=d.world.skills||{}; d.world.skills.farming=-1000;
      d.world.skills.mining=null; d.world.skills.brewing='abc'; });
    var sk=World.w().skills;
    O.skills=[cleanNum(sk.farming,-1),cleanNum(sk.mining,-1),cleanNum(sk.brewing,-1)];
    O.skillLv=World.skillLv('farming');

    // 2) inv 脏值 -> 删除
    imp(function(d){ d.inv=d.inv||{}; d.inv[item]=-5; d.inv[item+'_x']=null; });
    O.invNeg=(inv(item)===undefined||inv(item)===0);
    O.invNull=(inv(item+'_x')===undefined||inv(item+'_x')===0);

    // 3) 合法进度不误清（直接对 clean 做单元级验证，避开导入后业务钩子对 inv 的再消费）
    var fake={skills:{farming:123,mining:7},inv:{wood:7,stone:3}};
    FX82.clean(fake);
    O.keep={skill:fake.skills.farming,inv:fake.inv.wood,inv2:fake.inv.stone};

    // 4) 世界层数值脏档归一
    imp(function(d){ d.exp=null; d.pomoToday=-9; d.focusMinToday=null; d.harvestTotal=-100;
      d.world.petCoins=-50; d.world.casino.chips=null; d.world.diner.lv=-5;
      d.world.farmLevel=-5; d.world.stats.gamble=-10; });
    O.nums={exp:state.exp,pomo:state.pomoToday,focus:state.focusMinToday,harvest:state.harvestTotal,
      petCoins:World.w().petCoins,chips:World.w().casino.chips,diner:World.w().diner.lv,
      farmLv:World.w().farmLevel,gamble:World.w().stats.gamble};

    // 5) 幂等：多次导入脏档不累积异常
    for(var i=0;i<3;i++){ imp(function(d){ d.world.skills.farming=-50; d.inv[item]=-2; }); }
    O.after={skill:World.skillLv('farming'),inv:inv(item)};
    O.errors=FX82.diagnostics().errors;
    return O;
  })()`);

  ok('A.init',o.init===true);
  ok('A.wraps',o.wraps===1,o.wraps);
  ok('A.contract',o.contract===true);
  ok('A.stack',o.stack===true,o.stack);
  ok('B.skillsZero',Array.isArray(o.skills)&&o.skills.every(v=>v===0),o.skills);
  ok('B.skillLvZero',o.skillLv===0,o.skillLv);
  ok('B.invNegGone',o.invNeg===true,o.invNeg);
  ok('B.invNullGone',o.invNull===true,o.invNull);
  ok('C.keepSkill',o.keep&&o.keep.skill===123,o.keep);
  ok('C.keepInv',o.keep&&o.keep.inv===7&&o.keep.inv2===3,o.keep);
  ok('C2.numsNonNeg',o.nums&&Object.keys(o.nums).every(k=>typeof o.nums[k]==='number'&&isFinite(o.nums[k])&&o.nums[k]>=0),o.nums);
  ok('C2.dinerMin1',o.nums&&o.nums.diner===1,o.nums&&o.nums.diner);
  ok('D.idempotent',o.after&&o.after.skill===0&&(o.after.inv===undefined||o.after.inv===0),o.after);
  ok('E.noErrors',o.errors===0,o.errors);
  ok('F.consoleClean',errs.length===0,errs.slice(0,3));

  const total=R.length,pass=R.filter(r=>r.pass).length;
  R.forEach(r=>console.log((r.pass?'PASS ':'FAIL ')+r.n+(r.x!==undefined?' :: '+JSON.stringify(r.x):'')));
  console.log('TOTAL='+total+' PASS='+pass+' FAIL='+(total-pass)+' CONSOLE_ERRORS='+errs.length);
  app.exit(pass===total?0:1);
}).catch(e=>{console.error(e);app.exit(1);});
