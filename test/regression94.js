'use strict';
/* FX9.4 初见回顾（创新功能，零经济）：重访计数 / 时间轴 / 初见回顾 / 不剧透 / 脏档清洗 */
const path = require('path'), os = require('os');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', path.join(os.tmpdir(), 'fxreg94-' + Date.now()));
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
    var R={};var w=World.w();
    R.init=FX94._init===true&&UI94._init===true;
    R.contract=FX94.contract().noEconomy===true&&FX94.contract().noSpoiler===true;
    R.wrapped=!!FX83.record._fx94Wrapped&&!!UI83.afterRender._fx94Wrapped;
    var c0=state.coins,p0=w.petCoins||0;
    w._fx83Foot={};w._fx94Visits={};
    // A 时间轴按初到 at 升序（倒序布置）
    var now=Date.now();
    w._fx83Foot={town:{day:1,at:now-3000},museum:{day:2,at:now-2000},forge:{day:3,at:now-1000}};
    R.timeline=FX94.timeline().map(function(x){return x.id;});
    // B 重访计数（首次数据不覆盖）
    state.day=6;
    FX83.record('forge');FX83.record('forge');
    R.visit=JSON.parse(JSON.stringify(w._fx94Visits.forge||{}));
    R.firstKept=JSON.parse(JSON.stringify(w._fx83Foot.forge));
    // C 初见回顾：真实日期 + 回访
    R.detail=FX94.detail('forge');
    // D 不剧透：未去过的地方 / 非法 id 返回 null
    R.ghost=FX94.detail('__ghost__');
    // E 脏 at 不显示 1970
    var validOld=(DATA.SCENES.find(function(x){return x.id!=='town'&&x.id!=='museum'&&x.id!=='forge';})||{}).id;
    w._fx83Foot[validOld]={day:1,at:1000};
    R.oldDate=FX94.detail(validOld);
    // F UI：卡片 + peek + 展开 + 点击回顾
    UI.renderWorld(true);
    var host=document.querySelector('[data-extra="fx94-timeline"]');
    R.dom=!!host;R.peek=host?host.querySelectorAll('.fx94-chip').length:0;
    if(UI.actions.fx94Toggle)UI.actions.fx94Toggle('x:tl');
    host=document.querySelector('[data-extra="fx94-timeline"]');
    R.rows=host?host.querySelectorAll('.fx94-row').length:0;
    if(UI.actions.fx94Detail)UI.actions.fx94Detail('x:forge');
    host=document.querySelector('[data-extra="fx94-timeline"]');
    R.detailShown=host?host.querySelectorAll('.fx94-detail').length:0;
    // G 签名去重：内容不变不重建
    var chip=host.querySelector('.fx94-btn');
    var sk0=UI94.diagnostics().skipped;
    UI.renderWorld(true);UI.renderWorld(true);
    var h2=document.querySelector('[data-extra="fx94-timeline"]');
    R.skipped=UI94.diagnostics().skipped-sk0;
    R.btnKept=(chip===h2.querySelector('.fx94-btn'));
    // H 脏档清洗 + 零经济
    imp(function(d){d.world._fx94Visits={town:{n:-3,last:1},museum:{n:2,last:'x'},forge:{n:1,last:2},__ghost__:{n:1,last:1}};});
    R.cleaned=JSON.parse(JSON.stringify(World.w()._fx94Visits));
    R.noEconomy=(state.coins===c0&&(w.petCoins||0)===p0);
    R.errors=FX94.diagnostics().errors+UI94.diagnostics().errors+FX83.diagnostics().errors+FX88UI.diagnostics().errors+FX82.diagnostics().errors;
    function imp(fn){var s=JSON.parse(buildSaveText());fn(s.data);applyImport(JSON.stringify(s));}
    return R;
  })()`);
  ok('A.init', o.init === true && o.contract === true && o.wrapped === true, o);
  ok('B.timelineSort', JSON.stringify(o.timeline) === JSON.stringify(['town','museum','forge']), o.timeline);
  ok('C.revisitCount', o.visit && o.visit.n === 3 && o.visit.last === 6, o.visit);
  ok('C.firstKept', o.firstKept && o.firstKept.day === 3, o.firstKept);
  ok('D.detail', o.detail && o.detail.n === 3 && o.detail.day === 3 && o.detail.date >= '2000-01-01', o.detail);
  ok('E.noSpoiler', o.ghost === null, o.ghost);
  ok('E2.oldDateHidden', o.oldDate && o.oldDate.date === '', o.oldDate);
  ok('F.uiCard', o.dom === true && o.peek === 3 && (o.rows === 3 || o.rows === 4) && o.detailShown === 1, o);
  ok('G.dedup', o.skipped === 2 && o.btnKept === true, [o.skipped, o.btnKept]);
  ok('H.cleanDirty', o.cleaned && o.cleaned.town === undefined && o.cleaned.museum === undefined && o.cleaned.forge && o.cleaned.forge.n === 1 && o.cleaned.__ghost__ === undefined, o.cleaned);
  ok('I.noEconomy', o.noEconomy === true, o.noEconomy);
  ok('J.noErrors', o.errors === 0 && consoleErrors === 0, [o.errors, consoleErrors]);
  console.log('TOTAL=' + (PASS + FAIL) + ' PASS=' + PASS + ' FAIL=' + FAIL + ' CONSOLE_ERRORS=' + consoleErrors);
  app.exit(FAIL ? 1 : 0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
