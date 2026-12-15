'use strict';
/* =========================================================
   regression79.js —— 本地内容层回归（无版本升级）
   七海普通故事不误结算彩蛋 / 正片仍能发信物 /
   双伴侣兼容开关在 ensure 与 migrate 都生效 / 剧本扩展仍在。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'reg79-' + Date.now()));
const RESULTS = [];
const ok = (n, c, x) => RESULTS.push({ name:n, pass:!!c, extra:x===undefined?undefined:x });

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  const consoleErrors = [];
  win.webContents.on('console-message', (e, l, m) => {
    const s = String(m || '');
    if ((l===2 || l===3) && s.trim() && !/Security Warning|Not allowed|favicon|CSP/i.test(s)) consoleErrors.push(s);
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var R={},w=World.w();
    R.init=FX79._init===true;
    R.wraps=FX79.diagnostics().wraps;
    R.wrapSet=!!FX38.eggFinish._fx79Wrapped && !!UI38.closeEgg._fx79Wrapped &&
      !!Wedding.ensure._fx79Wrapped && !!World.migrateWorld._fx79Wrapped;
    R.hardCollect=DATA.collectTotal;
    PlayerName.set('日向创');
    w.fx38={aff:0};

    /* 1) 普通故事播完：彩蛋状态不动 */
    var s0=FX38.eggSeen(),k0=JSON.stringify(w.fx38.keepsake||{}),p0=FX38.canPropose();
    UI38.openScene('st1');
    UI38.closeEgg(true);
    R.s1_seen=[s0,FX38.eggSeen()];
    R.s1_keepsake=[k0,JSON.stringify(w.fx38.keepsake||{})];
    R.s1_propose=[p0,FX38.canPropose()];
    R.s1_kind=FX38.eggKind();

    /* 2) 正片仍能正常结算 */
    UI38.openEgg();
    UI38.closeEgg(true);
    R.egg_seen=FX38.eggSeen();
    R.egg_keepsake=JSON.stringify(w.fx38.keepsake||{});
    R.egg_propose=FX38.canPropose();

    /* 3) 双伴侣：ensure 保留 */
    var did=(DATA.DIVAS&&DATA.DIVAS[0]&&DATA.DIVAS[0].id)||'tianyi';
    w.partner='kui';w.divaPartner=did;
    w.divas=w.divas||{};w.divas[did]={confessed:true};
    Wedding._fx14Patched=true;
    Wedding.ensure();
    R.w_ensure=w.divaPartner||'';
    R.w_confessed=!!(w.divas[did]&&w.divas[did].confessed);

    /* 4) 双伴侣：migrate 保留 */
    var clone=JSON.parse(JSON.stringify(w));
    var out=World.migrateWorld(clone,{});
    R.m_migrate=out.divaPartner||'';
    R.m_confessed=!!(out.divas&&out.divas[did]&&out.divas[did].confessed);

    /* 5) 开关关闭时旧兼容仍生效 */
    Wedding._fx14Patched=false;
    w.divaPartner=did;w.divas[did].confessed=true;
    Wedding.ensure();
    R.legacy_clear=!w.divaPartner && !w.divas[did].confessed;
    Wedding._fx14Patched=true;
    /* 未告白状态不能被恢复成已告白 */
    w.partner='kui';w.divaPartner=did;w.divas[did]={confessed:false};
    Wedding.ensure();
    R.exactConfessed=!!(w.divas[did] && w.divas[did].confessed);

    /* 6) 剧本扩展未被误挡 */
    var c5=FX67.story('chiaki').filter(function(x){return x.id==='c5';})[0];
    R.chiaki_beats=c5?c5.beats.length:-1;
    R.guardReject=FX67.diagnostics().guardReject;

    R.diag=FX79.diagnostics();
    R.pomoStill=typeof pomoTick==='function'&&typeof startTimer==='function';
    return R;
  })()`);

  if (out.fatal) ok('fatal', false, out.fatal);
  else {
    ok('A.init', out.init===true);
    ok('A.wraps', out.wraps===4 && out.wrapSet===true, {wraps:out.wraps,set:out.wrapSet});
    ok('hard.collect', out.hardCollect===294, out.hardCollect);

    ok('S1.seenUntouched', out.s1_seen[0]===out.s1_seen[1] && out.s1_seen[1]===0, out.s1_seen);
    ok('S1.keepsakeUntouched', out.s1_keepsake[0]===out.s1_keepsake[1], out.s1_keepsake);
    ok('S1.noEarlyPropose', out.s1_propose[0]===false && out.s1_propose[1]===false, out.s1_propose);
    ok('S1.firstEggIntact', out.s1_kind==='first', out.s1_kind);

    ok('S2.eggStillWorks', out.egg_seen===1 && out.egg_propose===true, {seen:out.egg_seen,propose:out.egg_propose});
    ok('S2.keepsakesGranted', out.egg_keepsake.indexOf('"nanami_console":true')>=0 &&
      out.egg_keepsake.indexOf('"nanami_token":true')>=0, out.egg_keepsake);

    ok('W1.ensureKeepsDiva', out.w_ensure.length>0 && out.w_confessed===true,
      {diva:out.w_ensure,confessed:out.w_confessed});
    ok('W2.migrateKeepsDiva', out.m_migrate.length>0 && out.m_confessed===true,
      {diva:out.m_migrate,confessed:out.m_confessed});
    ok('W3.legacyStillClears', out.legacy_clear===true, out.legacy_clear);
    ok('W4.exactConfessed', out.exactConfessed===false, out.exactConfessed);

    ok('C1.storyExtended', out.chiaki_beats===12 && out.guardReject===0,
      {beats:out.chiaki_beats,reject:out.guardReject});
    ok('diag.noErrors', out.diag.errors===0, out.diag);
    ok('old.pomoIntact', out.pomoStill===true);
  }
  ok('Z.consoleErrors', consoleErrors.length===0, consoleErrors.slice(0,3));
  const pass = RESULTS.filter(r=>r.pass).length, fail = RESULTS.length-pass;
  RESULTS.forEach(r => console.log((r.pass?'PASS':'FAIL')+' '+r.name+(r.pass?'':' :: '+JSON.stringify(r.extra))));
  console.log('TOTAL='+RESULTS.length+' PASS='+pass+' FAIL='+fail+' CONSOLE_ERRORS='+consoleErrors.length);
  app.exit(fail?1:0);
}).catch(e => { console.log('TOTAL=1 PASS=0 FAIL=1 FATAL='+e.stack); app.exit(1); });
