'use strict';
/* FX9.7 农场体检卡（只读创新，零经济）：门面汇总 / 卡渲染 / 折叠 / 去重 / 不剧透 */
const path = require('path'), os = require('os');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', path.join(os.tmpdir(), 'fxreg97-' + Date.now()));
const wait = ms => new Promise(r => setTimeout(r, ms));
let PASS = 0, FAIL = 0;
function ok(name, cond, info){ if (cond) { PASS++; console.log('PASS ' + name); } else { FAIL++; console.log('FAIL ' + name + ' ' + JSON.stringify(info)); } }

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false, webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  let consoleErrors = 0;
  win.webContents.on('console-message', (e, level) => { if (level === 3) consoleErrors++; });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2300);
  const o = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){}; window.saveSoon=function(){};
    var R={};
    // A 初始化/契约
    R.init=FXHealth._init===true&&UI97._init===true;
    R.contract=FXHealth.contract().readOnly===true&&FXHealth.contract().noEconomy===true&&FXHealth.contract().noSpoiler===true;
    R.cfg=!!(typeof DATA!=='undefined'&&DATA.FX97&&DATA.FX97.title);
    // B 标记继承（叠加在 ui94 之上，所有 _fx* 标记都要继承）
    R.wrapped=!!UI83.afterRender._fx97Wrapped&&!!UI83.afterRender._fx94Wrapped&&!!UI83.afterRender._fx88Wrapped;
    R.action=!!(UI.actions.fx97Toggle&&UI.actions.fx97Toggle._fx97Wrapped);
    // C 门面只读：summary 结构 + 状态
    var c0=state.coins, p0=World.w().petCoins||0;
    var s=FXHealth.summary();
    R.summary={status:s.status,fixed:s.fixed,errors:s.errors,modules:s.modules};
    R.readOnly=(state.coins===c0&&(World.w().petCoins||0)===p0);
    // D 门面不改状态：多次调用幂等
    var s2=FXHealth.summary();
    R.idempotent=(s2.status===s.status&&s2.fixed===s.fixed&&s2.errors===s.errors);
    // E UI 卡：渲染 + 折叠
    UI.renderWorld(true);
    var host=document.querySelector('[data-extra="fx97-health"]');
    R.dom=!!host;
    R.title=host&&host.querySelector('.fx97-t')?host.querySelector('.fx97-t').textContent:'';
    R.st=host&&host.querySelector('.fx97-st')?host.querySelector('.fx97-st').textContent:'';
    R.sub=host&&host.querySelector('.fx97-sub')?host.querySelector('.fx97-sub').textContent:'';
    if(UI.actions.fx97Toggle)UI.actions.fx97Toggle('x:fx97Toggle');
    host=document.querySelector('[data-extra="fx97-health"]');
    R.detail=host?host.querySelectorAll('.fx97-detail').length:0;
    R.foot=host&&host.querySelector('.fx97-foot')?host.querySelector('.fx97-foot').textContent:'';
    // F 签名去重：内容没变重复渲染应跳过，且保留同一按钮节点
    var btn=host.querySelector('.fx97-btn');
    var sk0=UI97.diagnostics().skipped;
    UI.renderWorld(true);UI.renderWorld(true);
    R.skipped=UI97.diagnostics().skipped-sk0;
    host=document.querySelector('[data-extra="fx97-health"]');
    R.btnKept=(btn===host.querySelector('.fx97-btn'));
    // G 不剧透：文案只讲体检，不含剧情关键词
    var txt=(DATA.FX97.title+DATA.FX97.ok+DATA.FX97.fixedTpl+DATA.FX97.clean+DATA.FX97.detailFixed+DATA.FX97.detailOk+DATA.FX97.footnote);
    R.noSpoiler=/绝望|贾巴沃克|学级裁判|触发条件|五十|九十五/.test(txt)===false;
    // H 无错误
    R.errors=FXHealth.diagnostics().errors+UI97.diagnostics().errors+FX96.diagnostics().errors+FX82.diagnostics().errors;
    return R;
  })()`);

  ok('A.init', o.init === true && o.contract === true && o.cfg === true, o);
  ok('B.inherit', o.wrapped === true && o.action === true, [o.wrapped, o.action]);
  ok('C.summary', o.summary && o.summary.status === 'ok' && o.summary.modules > 0, o.summary);
  ok('C.readOnly', o.readOnly === true, o.readOnly);
  ok('D.idempotent', o.idempotent === true, o.idempotent);
  ok('E.dom', o.dom === true && o.title === '农场体检' && o.st === '一切正常', [o.dom, o.title, o.st]);
  ok('E.sub', typeof o.sub === 'string' && o.sub.length > 0, o.sub);
  ok('E.toggle', o.detail === 1 && o.foot === '这张卡只读，不改动存档。', [o.detail, o.foot]);
  ok('F.dedup', o.skipped >= 2 && o.btnKept === true, [o.skipped, o.btnKept]);
  ok('G.noSpoiler', o.noSpoiler === true, o.noSpoiler);
  ok('H.noErrors', o.errors === 0 && consoleErrors === 0, [o.errors, consoleErrors]);
  console.log('TOTAL=' + (PASS + FAIL) + ' PASS=' + PASS + ' FAIL=' + FAIL + ' CONSOLE_ERRORS=' + consoleErrors);
  app.exit(FAIL ? 1 : 0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
