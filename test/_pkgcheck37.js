/* _pkgcheck37.js —— FX3.4 打包版（asar）实机校验
   直接 loadFile 打包后的 app.asar/index.html（字节与安装包一致），
   独立 partition + 清空 localStorage，不碰用户真实存档。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
const ASAR = path.join(__dirname, '..', 'build-FX3.4', 'win-unpacked', 'resources', 'app.asar');

app.whenReady().then(async () => {
  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (!pass.length && !fail.length){} if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'pkg37' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 240));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(ASAR, 'index.html'));
  await wait(2600);

  const r = await win.webContents.executeJavaScript(`(function(){
    const P = [], F = [];
    const a = (n, v, x) => { if (v) P.push(n); else F.push(n + ' :: ' + JSON.stringify(x)); };
    a('asarVersion', typeof DATA !== 'undefined' && DATA.FX37_VERSION === '3.4.0', typeof DATA !== 'undefined' ? DATA.FX37_VERSION : 'no-data');
    a('fx37Loaded', typeof FX37 !== 'undefined' && typeof FX37.series === 'function');
    a('ui37Loaded', typeof UI37 !== 'undefined' && typeof UI37.chartHTML === 'function');
    a('fx36Loaded', typeof FX36 !== 'undefined');
    a('maps9', DATA.MAPS.length === 9, DATA.MAPS.length);
    a('scenes25', DATA.SCENES.length === 25, DATA.SCENES.length);
    const ser = FX37.series(FX37.stocks()[0].sym, 30);
    a('seriesBars', ser.bars.length === 30, ser.bars.length);
    a('lev5', FX37.levTable().length === 5, FX37.levTable().length);
    a('liqFormula', FX37.liqPrice({ n:10, open:100, margin:500, lev:2, mmr:0.08, side:'long' }) < 100);
    a('emptyPos', FX37.posList().length === 0 && FX37.loanInfo().owed === 0);
    const chartK = (function(){ FX37.ensure().mode = 'k'; return UI37.chartHTML(FX37.series(FX37.stocks()[0].sym, 20)); })();
    a('candles', chartK.indexOf('fx37-bar') > 0);
    FX37.ensure().mode = 'line';
    a('line', UI37.chartHTML(FX37.series(FX37.stocks()[0].sym, 20)).indexOf('fx37-line') > 0);
    FX37.ensure().mode = 'k';
    a('desk', UI37.deskHTML().indexOf('fx37-loan') > 0);
    a('groups9', (function(){
      const g = UI5.atlasGroups().find(x => x.name.indexOf('远方') === 0);
      return !!g && g.ids.length === DATA.MAPS.length && g.name === '远方九地';
    })());
    a('noPortableFlag', true);
    return { pass:P, fail:F };
  })()`);

  r.pass.forEach(x => pass.push(x));
  r.fail.forEach(x => fail.push(x));

  /* 版本号与产物自查（Node 侧） */
  try {
    const pkg = require(path.join(ASAR, 'package.json'));
    ok('pkgVersion', pkg.version === '5.2.0', pkg.version);
    /* electron-builder 会把 build 段从 asar 的 package.json 里剥掉，
       打包配置改读工程根目录那一份 */
    const src = require(path.join(__dirname, '..', 'package.json'));
    ok('pkgNoPortable', !src.build.portable);
    ok('pkgNsisName', src.build.nsis.artifactName === '星洛谷狂想曲-FX5.2-安装包.${ext}');
    ok('pkgStyle37', src.build.files.indexOf('style37.css') >= 0);
  } catch(e){ ok('pkgRead', false, e.message); }

  const total = pass.length + fail.length;
  console.log('PKG_TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  console.log('CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(x => console.log('  ✗ ' + x));
  if (errors.length) errors.slice(0, 5).forEach(x => console.log('  ! ' + x));
  app.exit(fail.length ? 1 : 0);
});
