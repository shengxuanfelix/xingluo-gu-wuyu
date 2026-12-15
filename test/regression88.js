'use strict';
/* FX8.8 回归：里程碑徽章（R88，扩展 FX83 层）+ 足迹卡渲染去重（R89，ui88 层） */
const path = require('path'), os = require('os');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', path.join(os.tmpdir(), 'fxreg88-' + Date.now()));
const wait = ms => new Promise(r => setTimeout(r, ms));
let PASS = 0, FAIL = 0;
function ok(name, cond, info){ if (cond) { PASS++; console.log('PASS ' + name); } else { FAIL++; console.log('FAIL ' + name + ' ' + JSON.stringify(info)); } }

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false, webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  let consoleErrors = 0;
  win.webContents.on('console-message', (e, level) => { if (level === 3) consoleErrors++; });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);
  const o = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){}; window.saveSoon=function(){};
    var R={}; var w=World.w();
    R.has83=(typeof FX83!=='undefined');
    R.has88=(typeof FX88UI!=='undefined');
    if(!R.has83||!R.has88) return R;
    R.wrapped=!!UI83.afterRender._fx88Wrapped;
    R.contract=FX88UI.contract().renderDedup===true && FX88UI.contract().noEconomy===true;
    var gotAPI=typeof FX83.milestonesGot==='function';
    R.gotAPI=gotAPI;
    // --- R88 里程碑徽章 ---
    w._fx83Foot={};
    var c0=state.coins,p0=w.petCoins||0;
    DATA.SCENES.slice(0,7).forEach(function(s){Hooks.fire('sceneSwitch',{id:s.id});});
    UI.renderWorld(true);
    var host=document.querySelector('[data-extra="fx83-foot"]');
    R.badges=host?host.querySelectorAll('.fx83-badge').length:0;
    R.got=FX83.milestonesGot();
    R.gotLen=R.got.length;
    R.gotDay=(R.got[0]&&R.got[0].day)||0;
    if(UI.actions.fx83Toggle)UI.actions.fx83Toggle('x:foot');
    host=document.querySelector('[data-extra="fx83-foot"]');
    R.mstones=host?host.querySelectorAll('.fx83-mstone').length:0;
    R.msday=host&&host.querySelector('.fx83-msday')?host.querySelector('.fx83-msday').textContent:'';
    // --- R89 渲染去重 ---
    var btn1=host.querySelector('.fx83-btn');
    var sk0=FX88UI.diagnostics().skipped;
    UI.renderWorld(true); UI.renderWorld(true);
    var h2=document.querySelector('[data-extra="fx83-foot"]');
    R.skipped=FX88UI.diagnostics().skipped-sk0;
    R.btnKept=(btn1===h2.querySelector('.fx83-btn'));
    // 内容变化触发刷新：再加一个场景
    var more=DATA.SCENES.find(function(s){return !w._fx83Foot[s.id];});
    if(more)Hooks.fire('sceneSwitch',{id:more.id});
    var renders0=FX88UI.diagnostics().renders;
    UI.renderWorld(true);
    R.refreshOnChange=(FX88UI.diagnostics().renders>renders0);
    // 收起仍工作
    if(UI.actions.fx83Toggle)UI.actions.fx83Toggle('x:foot');
    var h3=document.querySelector('[data-extra="fx83-foot"]');
    R.closed=!!h3&&h3.querySelectorAll('.fx83-list').length===0;
    R.noEconomy=(state.coins===c0&&(w.petCoins||0)===p0);
    R.errors=FX88UI.diagnostics().errors+FX83.diagnostics().errors+UI83.diagnostics().errors;
    return R;
  })()`);
  ok('A.loaded', o.has83 === true && o.has88 === true, o);
  ok('A.wrapper', o.wrapped === true, o.wrapped);
  ok('A.contract', o.contract === true, o.contract);
  ok('B.milestonesGot', o.gotAPI === true && o.gotLen === 1, o);
  ok('B.mstoneDay', o.gotDay >= 1, o.gotDay);
  ok('B.badgeShown', o.badges === 1, o.badges);
  ok('B.mstoneShown', o.mstones === 1 && /第\s*\d+\s*天/.test(o.msday || ''), o);
  ok('C.dedupSkip', o.skipped === 2, o.skipped);
  ok('C.nodeKept', o.btnKept === true, o.btnKept);
  ok('C.refreshOnChange', o.refreshOnChange === true, o.refreshOnChange);
  ok('C.toggleWorks', o.closed === true, o.closed);
  ok('D.noEconomy', o.noEconomy === true, o.noEconomy);
  ok('D.noErrors', o.errors === 0 && consoleErrors === 0, [o.errors, consoleErrors]);
  console.log('TOTAL=' + (PASS + FAIL) + ' PASS=' + PASS + ' FAIL=' + FAIL + ' CONSOLE_ERRORS=' + consoleErrors);
  app.exit(FAIL ? 1 : 0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
