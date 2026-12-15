/* =========================================================
   verify.js —— 移动版实机冒烟（Electron 当无头浏览器用）
   自包含：临时 HTTP 服务随本进程起、随本进程关，不依赖常驻预览服务。
   覆盖：手机竖屏 / 手机横屏 / 横屏全屏开 / 关 / 平板竖屏 / 平板横屏
   运行：env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron mobile/verify.js
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const WWW = path.join(__dirname, 'www');
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 ' +
           '(KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf'
};

const server = http.createServer((req, res) => {
  let p = '/';
  try { p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch (e) {}
  if (!p || p === '/') p = '/index.html';
  if (p.indexOf('..') >= 0) { res.writeHead(403); res.end(); return; }
  fs.readFile(path.join(WWW, p), (err, buf) => {
    if (err) { res.writeHead(404); res.end('404'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] ||
                                       'application/octet-stream',
                         'Cache-Control': 'no-store' });
    res.end(buf);
  });
});

const listen = new Promise(resolve =>
  server.listen(0, '127.0.0.1', () => resolve(server.address().port)));

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 每个视口都会跑一遍：画布必须完整落在视口内且视觉居中。
   canvasCentered + bodyFlex 是直接抓「is-full 把画布推出屏幕」的断言。 */
const COMMON = `
    var appEl = document.getElementById('app');
    var vw = window.innerWidth, vh = window.innerHeight;
    var r = appEl ? appEl.getBoundingClientRect() : null;
    var scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-scale')) || 0;
    var st = window.__fxMobileState ? window.__fxMobileState() : {};
    out.dbg = {
      scale: scale,
      rect: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null,
      viewport: [vw, vh], device: st.device, orient: st.orient,
      full: st.full, locked: st.locked
    };
    ok('appExists', !!appEl);
    ok('scalePositive', scale > 0.25 && scale <= 2.65, scale);
    ok('noOverflow', !!r && r.width <= vw + 2 && r.height <= vh + 2, out.dbg.rect);
    ok('canvasCentered', !!r &&
        Math.abs((r.left + r.width / 2) - vw / 2) <= 3 &&
        Math.abs((r.top + r.height / 2) - vh / 2) <= 3, out.dbg.rect);
    ok('bodyFlex', getComputedStyle(document.body).display === 'flex',
        getComputedStyle(document.body).display);
    ok('noDesktopFullClass', !document.body.classList.contains('is-full') &&
        !(appEl && appEl.classList.contains('is-full')));
    ok('noBrowserFullscreen', !document.fullscreenElement);
    ok('fitHook', typeof window.__fxFit === 'function');
`;

function phaseExpr(extra) {
  return '(function(){\n' +
    "  var out={pass:[],fail:[],dbg:{}};\n" +
    "  var ok=function(n,v,x){if(v)out.pass.push(n);else out.fail.push(n+(x!==undefined?' :: '+x:''));};\n" +
    COMMON + (extra || '') +
    '  return out;\n})()';
}

const results = { pass: [], fail: [], dbg: {} };
function merge(label, r) {
  if (!r || typeof r !== 'object') { results.fail.push(label + '.NO_RESULT'); return; }
  (r.pass || []).forEach(n => results.pass.push(label + '.' + n));
  (r.fail || []).forEach(n => results.fail.push(label + '.' + n));
  if (r.dbg) Object.keys(r.dbg).forEach(k => { results.dbg[label + '.' + k] = r.dbg[k]; });
}

async function evalJS(win, src) {
  try { return await win.webContents.executeJavaScript(src, true); }
  catch (e) { return { pass: [], fail: ['eval:' + String(e && e.message)], dbg: {} }; }
}

/* show:false 的 Electron 窗口连改尺寸时不一定派发 resize，
   真实设备旋转由 window resize + 原生 onConfigurationChanged 双触发，
   这里显式补一次 fit，保证测的是缩放规则而不是窗口事件时序。 */
async function resize(win, w, h) {
  win.setContentSize(w, h);
  await sleep(800);
  await evalJS(win, '(function(){window.__fxFit&&window.__fxFit();return true})()');
  await sleep(150);
}

function stOk(name, cond, extra) {
  if (cond) results.pass.push('static.' + name);
  else results.fail.push('static.' + name + (extra !== undefined ? ' :: ' + extra : ''));
}

function staticChecks() {
  const read = p => fs.readFileSync(p, 'utf-8');
  const w = f => read(path.join(WWW, f));
  const d = f => read(path.join(ROOT, f));

  const css = w('style.css');
  stOk('desktopFullRulesIsolated',
    css.indexOf('is-full') < 0 && css.indexOf('desk-full-off') > 0,
    'is-full=' + css.split('is-full').length);
  ['style16.css', 'style17.css', 'style18.css', 'style21.css'].forEach(f => {
    stOk('isolated_' + f, w(f).indexOf('is-full') < 0);
  });
  const html = w('index.html');
  stOk('fullBtnTitle', html.indexOf('title="横屏全屏（F）"') >= 0);
  stOk('settingsText', html.indexOf('横过来玩') >= 0);
  stOk('mobileCSSLast', html.indexOf('mobile.css') < html.indexOf('</head>') &&
       html.lastIndexOf('mobile.css') > html.lastIndexOf('style36.css'));
  stOk('viewportMeta', html.indexOf('viewport-fit=cover') >= 0);
  stOk('setRowKept', html.indexOf('id="swFull"') >= 0);
  const sw = w('sw.js');
  stOk('swCacheNotFixed', sw.indexOf("'FX25'") < 0 &&
       sw.indexOf('xingluogu-mobile-') > 0);
  const mjs = w('mobile.js');
  stOk('bridgeHooks', mjs.indexOf('__fxFit') > 0 && mjs.indexOf('XingluoguShell') > 0 &&
       mjs.indexOf('MAX_TABLET') > 0);
  stOk('staticFx78TouchTip', mjs.indexOf('pointerdown') > 0 && mjs.indexOf('FX._fx78Touch') > 0);
  stOk('staticFx78SwReload', mjs.indexOf('controllerchange') > 0 && mjs.indexOf('fxMobReloaded') > 0);
  const mcss = w('mobile.css');
  stOk('tabletCSS', mcss.indexOf('data-device="tablet"') > 0 &&
       mcss.indexOf('fx-mob-exit') > 0);
  const man = JSON.parse(w('manifest.webmanifest'));
  stOk('manifestOrientationAny', man.orientation === 'any', man.orientation);
  stOk('manifestIcons', Array.isArray(man.icons) && man.icons.length >= 3);
  ['js/data23.js','js/world23.js','js/ui23.js','style27.css',
   'js/data24.js','js/world24.js','js/ui24.js','style28.css',
   'js/data25.js','js/world25.js','js/ui25.js','style29.css',
   'js/data26.js','js/world26.js','js/ui26.js','style30.css',
   'js/data27.js','js/world27.js','js/ui27.js','style31.css',
   'js/data28.js','js/world28.js','js/ui28.js','style32.css',
   'js/data29.js','js/world29.js','js/ui29.js','style33.css',
   'js/data30.js','js/world30.js','js/ui30.js','style34.css',
   'js/data31.js','js/world31.js','js/ui31.js','style35.css',
   'js/data32.js','js/world32.js','js/ui36.js','style36.css',
   'js/data33.js','js/world33.js','js/ui37.js','style37.css',
   'js/data34.js','js/world34.js','js/ui38.js','style38.css'].forEach(f =>
    stOk('newModule_' + f, fs.existsSync(path.join(WWW, f))));
  stOk('style27Isolated', w('style27.css').indexOf('is-full') < 0);
  stOk('style28Isolated', w('style28.css').indexOf('is-full') < 0);
  stOk('style29Isolated', w('style29.css').indexOf('is-full') < 0);
  stOk('style30Isolated', w('style30.css').indexOf('is-full') < 0);
  stOk('style31Isolated', w('style31.css').indexOf('is-full') < 0);
  stOk('style32Isolated', w('style32.css').indexOf('is-full') < 0);
  stOk('style33Isolated', w('style33.css').indexOf('is-full') < 0);
  stOk('style34Isolated', w('style34.css').indexOf('is-full') < 0);
  stOk('style35Isolated', w('style35.css').indexOf('is-full') < 0);
  stOk('style36Isolated', w('style36.css').indexOf('is-full') < 0);
  const c37 = w('style37.css').replace(/\/\*[\s\S]*?\*\//g, '');
  stOk('style37Isolated', c37.indexOf('is-full') < 0 && c37.indexOf('!important') < 0);
  const c38 = w('style38.css').replace(/\/\*[\s\S]*?\*\//g, '');
  stOk('style38Isolated', c38.indexOf('is-full') < 0 && c38.indexOf('!important') < 0 &&
       c38.indexOf('transition') < 0);
  stOk('fx31Loaded', w('js/world27.js').indexOf('FX31_VERSION') < 0 &&
       w('js/ui27.js').indexOf('fx18Flee') > 0);
  stOk('fx32Module', w('js/world28.js').indexOf('FX32') > 0 &&
       w('js/ui28.js').indexOf('UI32') > 0);
  stOk('fx33Module', w('js/world29.js').indexOf('FX33') > 0 &&
       w('js/ui29.js').indexOf('UI33') > 0);
  stOk('fx34Module', w('js/world30.js').indexOf('FX34') > 0 &&
       w('js/ui30.js').indexOf('UI34') > 0);
  stOk('fx35Module', w('js/world31.js').indexOf('FX35') > 0 &&
       w('js/ui31.js').indexOf('UI35') > 0);
  stOk('fx36Module', w('js/world32.js').indexOf('FX36') > 0 &&
       w('js/ui36.js').indexOf('UI36') > 0);
  stOk('fx37Module', w('js/world33.js').indexOf('FX37') > 0 &&
       w('js/ui37.js').indexOf('UI37') > 0);
  stOk('fx37Chart', w('index.html').lastIndexOf('style37.css') >
       w('index.html').lastIndexOf('style36.css'));
  stOk('fx38Module', w('js/world34.js').indexOf('FX38') > 0 &&
       w('js/ui38.js').indexOf('UI38') > 0);
  stOk('fx38Last', w('index.html').lastIndexOf('style38.css') >
       w('index.html').lastIndexOf('style37.css'));
  /* FX4.0：新层四件套进 www、样式相对顺序、纯浏览器可加载、无 is-full */
  stOk('fx40DataModule', w('js/data40.js').indexOf('FX40_VERSION') > 0);
  stOk('fx40WorldModule', w('js/world40.js').indexOf('const FX40') > 0);
  stOk('fx40UiModule', w('js/ui40.js').indexOf('const UI40') > 0);
  stOk('fx40StyleLast', w('index.html').lastIndexOf('style40.css') >
       w('index.html').lastIndexOf('style39.css'));
  stOk('fx40StyleIsolated', w('style40.css').indexOf('is-full') < 0);
  stOk('fx40Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data40.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world40.js') > h.indexOf('js/world39.js') &&
      h.indexOf('js/ui40.js') > h.indexOf('js/ui39.js') &&
      h.indexOf('js/ui40.js') < h.indexOf('js/boot.js');
  })());
  /* 酒馆增量层：同样四件套进 www，排在交割层之后，纯静态 */
  stOk('fx41DataModule', w('js/data41.js').indexOf('FX41_GUESTS') > 0);
  stOk('fx41WorldModule', w('js/world41.js').indexOf('const FX41') > 0);
  stOk('fx41UiModule', w('js/ui41.js').indexOf('const UI41') > 0);
  stOk('fx41StyleLast', w('index.html').lastIndexOf('style41.css') >
       w('index.html').lastIndexOf('style40.css'));
  stOk('fx41StyleIsolated', w('style41.css').indexOf('is-full') < 0);
  stOk('fx41Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data41.js') > h.indexOf('js/data40.js') &&
      h.indexOf('js/data41.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world41.js') > h.indexOf('js/world40.js') &&
      h.indexOf('js/ui41.js') > h.indexOf('js/ui40.js') &&
      h.indexOf('js/ui41.js') < h.indexOf('js/boot.js');
  })());
  /* FX4.4：图鉴里程碑层，四件套进 www，样式排在最后 */
  stOk('fx44DataModule', w('js/data44.js').indexOf('FX44_VERSION') > 0);
  stOk('fx44WorldModule', w('js/world44.js').indexOf('const FX44') > 0);
  stOk('fx44UiModule', w('js/ui44.js').indexOf('const UI44') > 0);
  stOk('fx44StyleLast', w('index.html').lastIndexOf('style44.css') >
       w('index.html').lastIndexOf('style41.css'));
  stOk('fx44StyleIsolated', w('style44.css').indexOf('is-full') < 0 &&
       w('style44.css').indexOf('!important') < 0 &&
       w('style44.css').indexOf('@keyframes') < 0);
  stOk('fx44Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data44.js') > h.indexOf('js/data41.js') &&
      h.indexOf('js/data44.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world44.js') > h.indexOf('js/world41.js') &&
      h.indexOf('js/ui44.js') > h.indexOf('js/world44.js') &&
      h.indexOf('js/ui44.js') < h.indexOf('js/boot.js');
  })());
  /* FX4.5：星尘、路牌、两处去处，四件套进 www，样式排在最后一张 */
  stOk('fx45DataModule', w('js/data45.js').indexOf('FX45_VERSION') > 0);
  stOk('fx45WorldModule', w('js/world45.js').indexOf('const FX45') > 0);
  stOk('fx45UiModule', w('js/ui45.js').indexOf('const UI45') > 0);
  stOk('fx45StyleLast', w('index.html').lastIndexOf('style45.css') >
       w('index.html').lastIndexOf('style44.css'));
  stOk('fx45StyleIsolated', w('style45.css').indexOf('is-full') < 0 &&
       w('style45.css').indexOf('!important') < 0 &&
       w('style45.css').indexOf('@keyframes') < 0);
  stOk('fx45Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data45.js') > h.indexOf('js/data44.js') &&
      h.indexOf('js/data45.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world45.js') > h.indexOf('js/world44.js') &&
      h.indexOf('js/ui45.js') > h.indexOf('js/world45.js') &&
      h.indexOf('js/ui45.js') < h.indexOf('js/boot.js');
  })());
  stOk('fx45BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style45.css') >= 0);
  /* FX4.6：谷口夜市，四件套进 www，样式排在最后一张 */
  stOk('fx46DataModule', w('js/data46.js').indexOf('FX46_VERSION') > 0);
  stOk('fx46WorldModule', w('js/world46.js').indexOf('const FX46') > 0);
  stOk('fx46UiModule', w('js/ui46.js').indexOf('const UI46') > 0);
  stOk('fx46StyleLast', w('index.html').lastIndexOf('style46.css') >
       w('index.html').lastIndexOf('style45.css'));
  stOk('fx46StyleIsolated', w('style46.css').indexOf('is-full') < 0 &&
       w('style46.css').indexOf('!important') < 0 &&
       w('style46.css').indexOf('@keyframes') < 0);
  stOk('fx46Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data46.js') > h.indexOf('js/data45.js') &&
      h.indexOf('js/data46.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world46.js') > h.indexOf('js/ui45.js') &&
      h.indexOf('js/ui46.js') > h.indexOf('js/world46.js') &&
      h.indexOf('js/ui46.js') < h.indexOf('js/boot.js');
  })());
  stOk('fx46BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style46.css') >= 0);
  /* FX4.7：流程收口，四件套进 www，样式排在最后一张 */
  stOk('fx47DataModule', w('js/data47.js').indexOf('FX47_VERSION') > 0);
  stOk('fx47WorldModule', w('js/world47.js').indexOf('const FX47') > 0);
  stOk('fx47UiModule', w('js/ui47.js').indexOf('const UI47') > 0);
  stOk('fx47StyleLast', w('index.html').lastIndexOf('style47.css') >
       w('index.html').lastIndexOf('style46.css'));
  stOk('fx47StyleIsolated', w('style47.css').indexOf('is-full') < 0 &&
       w('style47.css').indexOf('!important') < 0 &&
       w('style47.css').indexOf('@keyframes') < 0);
  stOk('fx47Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data47.js') > h.indexOf('js/data46.js') &&
      h.indexOf('js/data47.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world47.js') > h.indexOf('js/world46.js') &&
      h.indexOf('js/ui47.js') > h.indexOf('js/ui46.js') &&
      h.indexOf('js/ui47.js') < h.indexOf('js/boot.js');
  })());
  stOk('fx47BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style47.css') >= 0);
  /* FX4.8：岁时两处，四件套进 www，新样式排在最后一张 */
  stOk('fx48DataModule', w('js/data48.js').indexOf('FX48_VERSION') > 0);
  stOk('fx48WorldModule', w('js/world48.js').indexOf('const FX48') > 0);
  stOk('fx48UiModule', w('js/ui48.js').indexOf('const UI48') > 0);
  stOk('fx48StyleLast', w('index.html').lastIndexOf('style48.css') >
       w('index.html').lastIndexOf('style47.css'));
  stOk('fx48StyleIsolated', w('style48.css').indexOf('is-full') < 0 &&
       w('style48.css').indexOf('!important') < 0 &&
       w('style48.css').indexOf('@keyframes') < 0);
  stOk('fx48Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data48.js') > h.indexOf('js/data47.js') &&
      h.indexOf('js/data48.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world48.js') > h.indexOf('js/world47.js') &&
      h.indexOf('js/ui48.js') > h.indexOf('js/ui47.js') &&
      h.indexOf('js/ui48.js') < h.indexOf('js/boot.js');
  })());
  stOk('fx48BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style48.css') >= 0);
  /* FX4.9：夜谈与后台四件套 */
  stOk('fx49DataModule', w('js/data49.js').indexOf('FX49_VERSION') > 0);
  stOk('fx49WorldModule', w('js/world49.js').indexOf('const FX49') > 0);
  stOk('fx49UiModule', w('js/ui49.js').indexOf('const UI49') > 0);
  stOk('fx49StyleLast', w('index.html').lastIndexOf('style49.css') >
       w('index.html').lastIndexOf('style48.css'));
  stOk('fx49StyleIsolated', w('style49.css').indexOf('is-full') < 0 &&
       w('style49.css').indexOf('!important') < 0 &&
       w('style49.css').indexOf('@keyframes') < 0);
  stOk('fx49Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data49.js') > h.indexOf('js/data48.js') &&
      h.indexOf('js/data49.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world49.js') > h.indexOf('js/world48.js') &&
      h.indexOf('js/ui49.js') > h.indexOf('js/ui48.js') &&
      h.indexOf('js/ui49.js') < h.indexOf('js/boot.js');
  })());
  stOk('fx49BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style49.css') >= 0);
  /* FX5.0：盘面与谷底四件套 */
  stOk('fx50DataModule', w('js/data50.js').indexOf('FX50_VERSION') > 0);
  stOk('fx50WorldModule', w('js/world50.js').indexOf('const FX50') > 0);
  stOk('fx50UiModule', w('js/ui50.js').indexOf('const UI50') > 0);
  stOk('fx50StyleLast', w('index.html').lastIndexOf('style50.css') >
       w('index.html').lastIndexOf('style49.css'));
  stOk('fx50StyleIsolated', w('style50.css').indexOf('is-full') < 0 &&
       w('style50.css').indexOf('!important') < 0 &&
       w('style50.css').indexOf('@keyframes') < 0 &&
       w('style50.css').indexOf('opacity') < 0 &&
       w('style50.css').indexOf('animation') < 0 &&
       w('style50.css').indexOf('transition') < 0 &&
       w('style50.css').indexOf('transform') < 0);
  stOk('fx50Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data49.js') < h.indexOf('js/data50.js') &&
      h.indexOf('js/data50.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world49.js') < h.indexOf('js/world50.js') &&
      h.indexOf('js/ui49.js') < h.indexOf('js/ui50.js') &&
      h.indexOf('js/ui50.js') < h.indexOf('js/boot.js');
  })());
  stOk('fx50BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style50.css') >= 0);
  /* FX5.1：上线前收口四件套 */
  stOk('fx51DataModule', w('js/data51.js').indexOf('FX51_VERSION') > 0);
  stOk('fx52DataModule', w('js/data52.js').indexOf('FX52_VERSION') > 0);
  stOk('fx52Order', (function(){ const h=w('index.html');
    return h.indexOf('js/data52.js') > h.indexOf('js/data51.js') &&
      h.indexOf('js/data52.js') < h.indexOf('js/core.js'); })());
  stOk('fx51WorldModule', w('js/world51.js').indexOf('const FX51') > 0);
  stOk('fx51UiModule', w('js/ui51.js').indexOf('const UI51') > 0);
  stOk('fx51StyleLast', w('index.html').lastIndexOf('style51.css') >
       w('index.html').lastIndexOf('style50.css'));
  stOk('fx51StyleIsolated', w('style51.css').indexOf('is-full') < 0 &&
       w('style51.css').indexOf('!important') < 0 &&
       w('style51.css').indexOf('@keyframes') < 0 &&
       w('style51.css').indexOf('opacity') < 0 &&
       w('style51.css').indexOf('animation') < 0 &&
       w('style51.css').indexOf('transition') < 0 &&
       w('style51.css').indexOf('transform') < 0);
  stOk('fx51Order', (function(){
    const h = w('index.html');
    return h.indexOf('js/data50.js') < h.indexOf('js/data51.js') &&
      h.indexOf('js/data51.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world50.js') < h.indexOf('js/world51.js') &&
      h.indexOf('js/ui50.js') < h.indexOf('js/ui51.js') &&
      h.indexOf('js/ui51.js') < h.indexOf('js/boot.js');
  })());
  stOk('fx51BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style51.css') >= 0);
  /* FX5.3：回响挑战（暂未 bump 版本，只验新层结构进 www） */
  stOk('fx53DataModule', w('js/data53.js').indexOf('FX53_VERSION') > 0);
  stOk('fx53WorldModule', w('js/world53.js').indexOf('const FX53') > 0);
  stOk('fx53UiModule', w('js/ui53.js').indexOf('const UI53') > 0);
  stOk('fx53StyleIsolated', w('style53.css').indexOf('!important') < 0 &&
       w('style53.css').indexOf('opacity') < 0 &&
       w('style53.css').indexOf('animation') < 0 &&
       w('style53.css').indexOf('transition') < 0 &&
       w('style53.css').indexOf('transform') < 0 &&
       w('style53.css').indexOf('is-full') < 0);
  stOk('fx53Order', (function(){ const h = w('index.html');
    return h.indexOf('js/data53.js') > h.indexOf('js/data52.js') &&
      h.indexOf('js/data53.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world53.js') < h.indexOf('js/ui46.js') &&
      h.indexOf('js/ui53.js') < h.indexOf('js/boot.js') &&
      h.lastIndexOf('style53.css') > h.lastIndexOf('style51.css'); })());
  stOk('fx53BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style53.css') >= 0);
  stOk('fx54DataModule', w('js/data54.js').indexOf('FX54_VERSION') > 0);
  stOk('fx54WorldModule', w('js/world54.js').indexOf('const FX54') > 0);
  stOk('fx54UiModule', w('js/ui54.js').indexOf('const UI54') > 0);
  stOk('fx54StyleIsolated', w('style54.css').indexOf('!important') < 0 &&
       w('style54.css').indexOf('opacity') < 0 &&
       w('style54.css').indexOf('animation') < 0 &&
       w('style54.css').indexOf('transition') < 0 &&
       w('style54.css').indexOf('transform') < 0 &&
       w('style54.css').indexOf('is-full') < 0);
  stOk('fx54Order', (function(){ const h = w('index.html');
    return h.indexOf('js/data54.js') > h.indexOf('js/data53.js') &&
      h.indexOf('js/data54.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world54.js') < h.indexOf('js/ui46.js') &&
      h.indexOf('js/ui54.js') < h.indexOf('js/boot.js') &&
      h.lastIndexOf('style54.css') > h.lastIndexOf('style53.css'); })());
  stOk('fx54BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style54.css') >= 0);
  ['55','56','57'].forEach(function(n){
    stOk('fx'+n+'DataModule', w('js/data'+n+'.js').indexOf('FX'+n+'_VERSION') > 0);
    stOk('fx'+n+'WorldModule', w('js/world'+n+'.js').indexOf('const FX'+n) > 0);
    stOk('fx'+n+'UiModule', w('js/ui'+n+'.js').indexOf('const UI'+n) > 0);
    stOk('fx'+n+'StyleIsolated', ['!important','opacity','animation','transition','transform','is-full'].every(function(ban){
      return w('style'+n+'.css').indexOf(ban) < 0;
    }));
    stOk('fx'+n+'BuildFile', JSON.parse(d('package.json')).build.files.indexOf('style'+n+'.css') >= 0);
  });
  stOk('fx57Order', (function(){ const h = w('index.html');
    return h.indexOf('js/data57.js') > h.indexOf('js/data56.js') &&
      h.indexOf('js/data57.js') < h.indexOf('js/core.js') &&
      h.indexOf('js/world57.js') > h.indexOf('js/world56.js') &&
      h.indexOf('js/ui57.js') > h.indexOf('js/ui56.js') &&
      h.indexOf('js/ui57.js') < h.indexOf('js/boot.js') &&
      h.lastIndexOf('style57.css') > h.lastIndexOf('style56.css'); })());
  stOk('labPortraits', ['okarin','mayuri','darwin','kurisu'].every(function(id){
    return fs.existsSync(path.join(WWW, 'assets', 'portraits', 'lab', id + '.png'));
  }));
  stOk('chiakiAssets', fs.existsSync(path.join(WWW, 'assets', 'portraits', 'chiaki.png')) &&
       fs.existsSync(path.join(WWW, 'assets', 'portraits', 'chiaki_cine.png')) &&
       fs.existsSync(path.join(WWW, 'assets', 'portraits', 'chiaki_hug.jpg')));
  stOk('kurumiPortrait', fs.existsSync(path.join(WWW, 'assets', 'portraits', 'kurumi.png')) &&
    fs.existsSync(path.join(WWW, 'assets', 'portraits', 'kurumi_face.png')));
  const pk = JSON.parse(d('package.json'));
  const vk = String(pk.version).split('.').map(Number);
  const vcode = vk[0] * 100 + vk[1] * 10 + vk[2];
  stOk('pkg35', /^[0-9]+\.[0-9]+\.[0-9]+$/.test(pk.version) && !('portable' in pk.build));
  const am = d('mobile-apk/app/AndroidManifest.xml');
  stOk('apk35', am.indexOf('versionCode="' + vcode + '"') > 0 &&
    am.indexOf('versionName="' + pk.version + '"') > 0);

  /* 桌面版一个文件都不能被动过 */
  stOk('desktopStyleUntouched', (d('style.css').match(/is-full/g) || []).length > 100);
  stOk('desktopHtmlUntouched', d('index.html').indexOf('title="全屏 / 小窗（F）"') >= 0);
  const java = read(path.join(ROOT, 'mobile-apk/app/src/cn/xingluogu/farmpet/MainActivity.java'));
  stOk('javaBridge', java.indexOf('JavascriptInterface') > 0 &&
       java.indexOf('setOrientation') > 0 && java.indexOf('IMMERSIVE_STICKY') > 0 &&
       java.indexOf('onConfigurationChanged') > 0);
  const mf = read(path.join(ROOT, 'mobile-apk/app/AndroidManifest.xml'));
  stOk('tabletManifest', mf.indexOf('xlargeScreens="true"') > 0 &&
       mf.indexOf('resizeableActivity="true"') > 0);
}

app.whenReady().then(async () => {
  const port = await listen;
  const URL = 'http://127.0.0.1:' + port + '/index.html';
  const errors = [];
  const win = new BrowserWindow({
    width: 412, height: 915, show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true }
  });
  win.webContents.setUserAgent(UA);
  win.webContents.on('console-message', (e, level, msg) => {
    const m = String(msg);
    // Electron 自己给 http 页面加的 CSP 提示，与游戏代码无关
    if (m.indexOf('Electron Security Warning') >= 0) return;
    if (level >= 2) errors.push('console: ' + m.slice(0, 200));
  });
  win.webContents.on('did-fail-load', (e, code, desc) =>
    errors.push('load: ' + code + ' ' + desc));

  try {
    await win.loadURL(URL, { userAgent: UA });
    await sleep(4000);

    /* 1 手机竖屏：原有基础冒烟 + 布局基线 */
    merge('phonePortrait', await evalJS(win, phaseExpr(`
      var save = null;
      try { save = localStorage.getItem('petfarm_save_v5'); } catch(e){}
      var bodyTxt = document.body.innerText || '';
      ok('noElectronBodyClass', !document.body.classList.contains('is-electron'));
      ok('noPetAPI', typeof window.petAPI === 'undefined');
      ok('dataLoaded', typeof DATA !== 'undefined' && !!DATA.ITEMS);
      ok('worldLoaded', typeof World !== 'undefined' && typeof World.w === 'function');
      ok('uiLoaded', typeof UI !== 'undefined' && typeof UI.renderWorld === 'function');
      ok('fx25Loaded', typeof FX25 !== 'undefined');
      ok('fx26Loaded', typeof FX26 !== 'undefined');
      ok('fx26Version', typeof DATA.FX26_VERSION === 'string' && DATA.FX26_VERSION === '2.5.0', DATA.FX26_VERSION);
      ok('fx27Loaded', typeof FX27 !== 'undefined' && typeof UI27 !== 'undefined');
      ok('fx27Version', typeof DATA.FX27_VERSION === 'string' && DATA.FX27_VERSION === '2.6.0', DATA.FX27_VERSION);
      /* 取当前版本常量，不从历史版本里猜 */
      ok('verChip', ((document.querySelector('.ver-chip')||{}).textContent||'') ===
        ('FX' + String(DATA.FX103_VERSION || DATA.FX79_VERSION || DATA.FX78_VERSION || DATA.FX77_VERSION || DATA.FX76_VERSION || DATA.FX75_VERSION || DATA.FX74_VERSION || DATA.FX73_VERSION || DATA.FX72_VERSION || DATA.FX71_VERSION || DATA.FX70_VERSION || DATA.FX69_VERSION || DATA.FX68_VERSION || DATA.FX67_VERSION || DATA.FX66_VERSION || DATA.FX65_VERSION || DATA.FX64_VERSION || DATA.FX63_VERSION || DATA.FX62_VERSION || DATA.FX61_VERSION || DATA.FX60_VERSION || DATA.FX59_VERSION || DATA.FX58_VERSION || DATA.FX57_VERSION || DATA.FX56_VERSION || DATA.FX55_VERSION || DATA.FX54_VERSION || DATA.FX53_VERSION || DATA.FX52_VERSION || DATA.FX51_VERSION || DATA.FX50_VERSION || DATA.FX49_VERSION || DATA.FX48_VERSION || DATA.FX47_VERSION || DATA.FX46_VERSION || DATA.FX45_VERSION || DATA.FX44_VERSION || DATA.FX41_VERSION || DATA.FX40_VERSION || DATA.FX39_VERSION || DATA.FX38_VERSION || '').split('.').slice(0,2).join('.')),
        (document.querySelector('.ver-chip')||{}).textContent);
      ok('fx28Loaded', typeof FX28 !== 'undefined' && typeof UI28 !== 'undefined');
      ok('fx28Version', typeof DATA.FX28_VERSION === 'string' && DATA.FX28_VERSION === '2.7.0', DATA.FX28_VERSION);
      ok('fx28DayCard', !!document.querySelector('.fx28-day-card'));
      ok('fx29Loaded', typeof FX29 !== 'undefined' && typeof UI29 !== 'undefined');
      ok('fx30Loaded', typeof FX30 !== 'undefined' && typeof UI30 !== 'undefined');
      ok('fx29Version', DATA.FX29_VERSION === '2.7.0' && DATA.FX30_VERSION === '2.7.0');
      /* FX4.0：纯浏览器环境里钱包访问器与交割包装都装上了 */
      ok('fx40Loaded', typeof FX40 !== 'undefined' && typeof UI40 !== 'undefined');
      ok('fx40WalletOn', typeof state !== 'undefined' && state.__fx40Wallet === true);
      ok('fx40Wrap', typeof FX29 !== 'undefined' && !!FX29.buy._fx40Wrapped && !!FX29.sell._fx40Wrapped);
      ok('fx40IntCoins', (function(){ var c = state.coins; state.coins = 88.6;
        var good = Number.isInteger(state.coins) && state.coins === 89; state.coins = c; return good; })());
      /* FX4.0 酒馆层：纯浏览器里虚拟场景、包装标记、行情日兜底都在 */
      ok('fx41Loaded', typeof FX41 !== 'undefined' && typeof UI41 !== 'undefined');
      ok('fx41SceneWrapped', UI.renderScene._fx41Wrapped === true);
      ok('fx41KeepsMarks', UI.renderScene._fx29Wrapped === true && UI.renderScene._fx38Wrapped === true);
      ok('fx41Unlocked', World.sceneUnlocked('tavern') === true);
      ok('fx41Guests3', FX41.guests().length === 3);
      ok('fx41TavernHTML', UI41.tavernHTML().indexOf('fx41-guests') >= 0);
      ok('fx41Acts', typeof UI.actions.fx41GoBar === 'function' && typeof UI.actions.fx41Serve === 'function');
      ok('fx41BarChip', !!document.querySelector('.fx41-chip'));
      ok('fx41MarketSync', typeof FX41.syncMarketDay === 'function' &&
        !FX29.rollDay._fx41Wrapped && !!FX29.rollDay._fx37);
      ok('fx44Loaded', typeof FX44 !== 'undefined' && typeof UI44 !== 'undefined');
      ok('fx44Version', DATA.FX44_VERSION === '4.4.0');
      ok('fx44Tiers4', Array.isArray(DATA.FX44_CFG && DATA.FX44_CFG.tiers) &&
        DATA.FX44_CFG.tiers.length === 4);
      ok('fx44Hooks', UI.renderWorld._fx44Wrapped === true && UI.museumHTML._fx44Wrapped === true);
      ok('fx44MarksKept', UI.renderWorld._fx40Wrapped === true && UI.renderWorld._fx44Wrapped === true);
      ok('fx44Strip', UI.museumHTML().indexOf('fx44-strip') >= 0);
      ok('fx44DenomReachable', FX44.total() === DATA.collectTotal &&
        FX44.total() === Object.keys((function(){ var m={}; ITEM_LIST.forEach(function(i){ if (i.collect) m[i.id]=1; }); return m; })()).length);
      /* FX4.5：纯浏览器里星尘、路牌、两处去处同样装得上 */
      ok('fx45Loaded', typeof FX45 !== 'undefined' && typeof UI45 !== 'undefined');
      ok('fx45Version', DATA.FX45_VERSION === '4.5.0');
      ok('fx45ExpWrapped', typeof addExp === 'function' && addExp._fx45Wrapped === true);
      ok('fx45FloorMarks', FX18.afterFloorWin._fx45Wrapped === true &&
        FX18.afterFloorWin._fx30Wrapped === true);
      ok('fx45RenderMarks', UI.renderWorld._fx45Wrapped === true &&
        UI.renderWorld._fx40Wrapped === true && UI.renderWorld._fx44Wrapped === true);
      ok('fx45Scenes', World.sceneUnlocked('guild') === true &&
        World.sceneUnlocked('observatory') === true);
      ok('fx45Chips', !!document.querySelector('.fx17-bar-row .fx45-chip-guild') &&
        !!document.querySelector('.fx17-bar-row .fx45-chip-obs'));
      ok('fx45Acts', ['fx45GoGuild','fx45Learn','fx45Deliver','fx45Bet','fx45Sign','fx45Relic']
        .every(k => typeof UI.actions[k] === 'function'));
      ok('fx45Boards', FX45.guildBoards().length === 3);
      ok('fx45Sign', (function(){ var sp = FX45.openSignpost(2); return !!sp && sp.opts.length === 3; })());
      ok('fx45ChipCompact', document.querySelectorAll('#sceneBar .scene-chip').length <= 10);
      ok('fx45Wallet', state.__fx40Wallet === true && Number.isInteger(state.coins));
      /* FX4.6：纯浏览器里夜市三摊、包装标记与经济通式都在 */
      /* FX4.7：纯浏览器里修复层的包装标记与文案键都在 */
      ok('fx47Loaded', typeof FX47 !== 'undefined' && typeof UI47 !== 'undefined');
      ok('fx47Version', DATA.FX47_VERSION === '4.7.0');
      ok('fx47Wraps', FX46.raceCard._fx47Wrapped === true &&
        FX45.obsPay._fx47Wrapped === true &&
        FX46.boothRedeem._fx47Wrapped === true &&
        UI46.whyLine._fx47Wrapped === true);
      ok('fx47GossipNoLeak', (function(){
        var names = DATA.FX46_RUNNERS.map(function(r){ return r.name; });
        for (var d = 1; d <= 40; d++){
          var c = FX46.raceCard(d, 0);
          var named = c.gossip.filter(function(g){
            return names.some(function(n){ return g.indexOf(n) >= 0; }); });
          if (named.length !== 3) return false;
        }
        return true;
      })());
      ok('fx47ObsCap', FX45.obsPay() <= 1.6);
      ok('fx47TextKeys', ['journalFirst','journalPity','journalSet','journalLong','journalSplit']
        .every(function(k){ return typeof DATA.FX46_TEXTS[k] === 'string' && DATA.FX46_TEXTS[k].length > 0; }));
      ok('fx47BoothRejectsProto', FX46.boothRedeem('__proto__').ok === false);
      /* FX4.8：纯浏览器里岁时两处同样装得上 */
      ok('fx48Loaded', typeof FX48 !== 'undefined' && typeof UI48 !== 'undefined');
      ok('fx48Version', DATA.FX48_VERSION === '4.8.0');
      ok('fx48SceneMarks', UI.renderScene._fx48Wrapped === true &&
        UI.renderScene._fx46Wrapped === true && UI.renderSceneBar._fx48Wrapped === true);
      ok('fx48Scenes', World.sceneUnlocked('riverbank') === true &&
        World.sceneUnlocked('square') === true);
      ok('fx48Chips', !!document.querySelector('.fx17-bar-row .fx48-chip-river') &&
        !!document.querySelector('.fx17-bar-row .fx48-chip-square'));
      ok('fx48Acts', ['fx48GoRiver','fx48GoSquare','fx48Flip','fx48Answer','fx48Listen']
        .every(k => typeof UI.actions[k] === 'function'));
      ok('fx48Events7', Object.keys(DATA.FX48_EVENTS).length === 7 &&
        [4,8,13,18,28,33,38].every(d => !!FX48.event(d)));
      ok('fx48NoAnswerInState', (function(){
        var q = FX48.state().riddle; return !q || (!('answer' in q) && !('who' in q)); })());
      ok('fx48Cap', DATA.FX48_CFG.dailyCoinCap === 60);
      ok('fx48Stones6', DATA.FX48_STONES.length === 6);
      ok('fx48ChipCompact', document.querySelectorAll('#sceneBar .scene-chip').length <= 10);
      /* FX4.9：纯浏览器里夜谈与后台装得上 */
      ok('fx49Loaded', typeof FX49 !== 'undefined' && typeof UI49 !== 'undefined');
      ok('fx49Version', String(DATA.FX49_VERSION || '') === '4.9.0');
      ok('fx50Version', String(DATA.FX50_VERSION || '') === '5.0.0');
      ok('fx49Wraps', UI38.netcafeHTML._fx49Wrapped === true &&
        UI.sceneRenderers.theatre._fx49Wrapped === true &&
        World.migrateWorld._fx49Wrapped === true);
      ok('fx49Chapters', DATA.FX49_CHAPTERS.nanami.length === 8 &&
        DATA.FX49_CHAPTERS.tianyi.length === 7 && DATA.FX49_CHAPTERS.theatre.length === 5);
      ok('fx49Rewrites', FX49._rewriteHits === 21);
      ok('fx49Acts', ['fx49Open','fx49Again','fx49Next','fx49Fold','fx49Pick']
        .every(k => typeof UI.actions[k] === 'function'));
      ok('fx49HardTables', DATA.DIVAS.reduce(function(s,d){ return s + (d.events||[]).length; },0) === 35);
      /* FX5.0：纯浏览器里盘面与谷底装得上 */
      ok('fx50Loaded', typeof FX50 !== 'undefined' && typeof UI50 !== 'undefined');
      ok('fx50Patches', typeof FX50 !== 'undefined' && FX50._init &&
        Object.keys(FX50._init).length === 8 &&
        Object.keys(FX50._init).every(function(k){ return FX50._init[k] === true; }));
      ok('fx50Wraps', typeof FX50 !== 'undefined' && FX14.endRun._fx50Wrapped === true &&
        FX22.finishHook._fx50Wrapped === true && FX33.settleOrders._fx50Wrapped === true);
      ok('fx50Note', typeof FX50 !== 'undefined' && FX50.noteText().length > 0);
      ok('fx50Acts', typeof UI.actions.fx50Echo === 'function' &&
        typeof UI.actions.fx50Fold === 'function');
      ok('fx50HardTables', FX38.storyList().length === 3 && FX38.dateList().length === 6);
      /* FX5.1：纯浏览器里上线收口装得上 */
      ok('fx51Loaded', typeof FX51 !== 'undefined' && typeof UI51 !== 'undefined');
      ok('fx51Version', String(DATA.FX51_VERSION || '') === '5.1.0');
      ok('fx52Version', String(DATA.FX52_VERSION || '') === '5.2.0');
      ok('fx54Version', String(DATA.FX54_VERSION || '') === '5.4.0');
      ok('fx55Version', String(DATA.FX55_VERSION || '') === '5.5.0');
      ok('fx56Version', String(DATA.FX56_VERSION || '') === '5.6.0');
      ok('fx57Version', String(DATA.FX57_VERSION || '') === '5.7.0');
      ok('fx58Version', String(DATA.FX58_VERSION || '') === '5.8.0');
      ok('fx58Loaded', typeof FX58 !== 'undefined' && typeof UI58 !== 'undefined');
      ok('fx59Version', String(DATA.FX59_VERSION || '') === '5.9.0');
      ok('fx59Loaded', typeof FX59 !== 'undefined' && !!FX59._init && FX59._init.hopepeak && FX59._init.lab);
      ok('fx60Version', String(DATA.FX60_VERSION || '') === '6.0.0');
      ok('fx60Loaded', typeof UI60 !== 'undefined' && !!UI60._init && UI60._init.esc && UI60._init.meeting);
      ok('fx61Version', String(DATA.FX61_VERSION || '') === '6.1.0');
      ok('fx61Loaded', typeof UI61 !== 'undefined' && !!UI61._init && UI61._init.label && UI61._init.tab);
      ok('fx62Version', String(DATA.FX62_VERSION || '') === '6.2.0');
      ok('fx63Version', String(DATA.FX63_VERSION || '') === '6.3.0');
      ok('fx63Loaded', typeof UI63 !== 'undefined' && !!UI63._init && UI63._init.portrait);
      ok('fx64Version', String(DATA.FX64_VERSION || '') === '6.4.0');
      ok('fx65Version', String(DATA.FX65_VERSION || '') === '6.5.0');
      ok('fx65Loaded', typeof FX65 !== 'undefined' && typeof UI65 !== 'undefined' && typeof FX65.story === 'function');
      ok('fx66Version', String(DATA.FX66_VERSION || '') === '6.6.0');
      ok('fx66Loaded', typeof FX66 !== 'undefined' && typeof UI66 !== 'undefined' && typeof FX66.story === 'function');
      ok('fx67Version', String(DATA.FX67_VERSION || '') === '6.7.0');
      ok('fx67Loaded', typeof FX67 !== 'undefined' && typeof UI67 !== 'undefined' &&
        typeof FX67.story === 'function' && typeof FX67.diagnostics === 'function');
      ok('fx68Version', String(DATA.FX68_VERSION || '') === '6.8.0');
      ok('fx68Loaded', typeof UI68 !== 'undefined' && typeof UI68.diagnostics === 'function' &&
        !!UI56.nextBeat._fx68Wrapped);
      ok('fx69Version', String(DATA.FX69_VERSION || '') === '6.9.0');
      ok('fx70Version', String(DATA.FX70_VERSION || '') === '7.0.0');
      ok('fx71Version', String(DATA.FX71_VERSION || '') === '7.1.0');
      ok('fx72Version', String(DATA.FX72_VERSION || '') === '7.2.0');
      ok('fx73Version', String(DATA.FX73_VERSION || '') === '7.3.0');
      ok('fx74Version', String(DATA.FX74_VERSION || '') === '7.4.0');
      ok('fx75Version', String(DATA.FX75_VERSION || '') === '7.5.0');
      ok('fx75Loaded', typeof FX75 !== 'undefined' && typeof UI75 !== 'undefined' && !!UI72.render._fx75Wrapped);
      ok('fx76Version', String(DATA.FX76_VERSION || '') === '7.6.0');
      ok('fx76Loaded', typeof FX76 !== 'undefined' && typeof UI76 !== 'undefined' &&
        !!FX73.canSwitch._fx76Wrapped && !!FX73.switchMate._fx76Wrapped &&
        !!UI71.renderMood._fx76MoodWrapped && !!UI72.render._fx76PanelWrapped);
      ok('fx76NoErrors', FX76.diagnostics().errors === 0 && UI76.diagnostics().errors === 0);
      ok('fx77Version', String(DATA.FX77_VERSION || '') === '7.7.0');
      ok('fx77Loaded', typeof FX77 !== 'undefined' && FX77._init === true &&
        FX77.diagnostics().wraps === 2 && !!Diner.tip._fx77Wrapped && !!toggleTodo._fx77Wrapped);
      ok('fx77NoErrors', FX77.diagnostics().errors === 0);
      ok('fx78Version', String(DATA.FX78_VERSION || '') === '7.8.0');
      ok('fx78Loaded', typeof FX78 !== 'undefined' && typeof UI78 !== 'undefined' &&
        FX78._init === true && UI78._init === true && FX78.diagnostics().wraps === 5 &&
        !!Pets.show._fx78Wrapped && !!Market.joinMember._fx78Wrapped &&
        !!UI71.go._fx78Wrapped && !!UI72.render._fx78Wrapped && !!UI3.dinerHTML._fx78Wrapped);
      ok('fx78NoErrors', FX78.diagnostics().errors === 0 && UI78.diagnostics().errors === 0);
      ok('fx79VersionMark', String(DATA.FX79_VERSION || '') === '7.9.0');
      ok('fx103VersionMark', String(DATA.FX103_VERSION || '') === '8.0.0');
      ok('fx103Loaded', typeof DATA.FX103_VERSION === 'string' && DATA.FX103_VERSION === '8.0.0');
      ok('fx79Loaded', typeof FX79 !== 'undefined' && FX79._init === true &&
        !!FX38.eggFinish._fx79Wrapped && !!UI38.closeEgg._fx79Wrapped &&
        !!Wedding.ensure._fx79Wrapped && !!World.migrateWorld._fx79Wrapped);
      ok('fx79NoErrors', FX79.diagnostics().errors === 0);
      /* 触屏 tooltip：桌面只听 mouseover，移动版必须能点出说明 */
      try {
        var tipEl = document.getElementById('coins');
        if (tipEl && typeof PointerEvent === 'function'){
          tipEl.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true}));
        }
        ok('fx78TouchTip', !!(typeof FX !== 'undefined' && FX._fx78Touch) &&
          !!document.getElementById('fxTip') && document.getElementById('fxTip').classList.contains('show'));
      } catch(e){ ok('fx78TouchTip', false, String(e && e.message)); }
      ok('fx74Loaded', typeof FX74 !== 'undefined' && typeof UI74 !== 'undefined' && typeof FX74.eggWho === 'function');
      ok('fx73Loaded', typeof FX73 !== 'undefined' && typeof UI73 !== 'undefined' && typeof FX73.who === 'function');
      ok('fx72Loaded', typeof FX72 !== 'undefined' && typeof UI72 !== 'undefined' && typeof FX72.scan === 'function');
      ok('fx71Loaded', typeof FX71 !== 'undefined' && typeof UI71 !== 'undefined' && FX71._init === true);
      ok('fx70Loaded', typeof FX70 !== 'undefined' && typeof UI70 !== 'undefined' &&
        typeof FX70.diagnostics === 'function' && !!advanceDay._fx70Wrapped);
      ok('fx64Loaded', typeof FX64 !== 'undefined' && typeof UI64 !== 'undefined' && !!FX64._init && !!UI64._init);
      ok('fx54Loaded', typeof FX54 !== 'undefined' && typeof UI54 !== 'undefined');
      ok('fx54Sanitize', typeof sanitizeLoadedState !== 'undefined' && !!sanitizeLoadedState._fx54Wrapped);
      ok('fx52DayInt', Number.isInteger(state.day) && state.day >= 1, state.day);
      ok('fx52NameClean', (function(){ var b = state.world.playerName; state.world.playerName = '<b>x</b>';
        var s2 = PlayerName.get(); state.world.playerName = b; return s2.indexOf('<') < 0 && s2.indexOf('>') < 0; })());
      ok('fx51Patches', typeof FX51 !== 'undefined' && FX51._init &&
        FX51._init.ensure === true && FX51._init.order === true && FX51._init.hooks === 3);
      ok('fx51Wraps', typeof FX51 !== 'undefined' && FX29.ensure._fx51Wrapped === true &&
        FX33.order._fx51Wrapped === true && UI.renderScene._fx51Wrapped === true);
      ok('fx51Sanitize', typeof FX51 !== 'undefined' && (function(){
        const f = FX29.ensure(), old = f.day;
        f.day = null; FX51.sanitize();
        const good = isFinite(f.day) && f.day >= 0;
        f.day = old; return good;
      })());
      ok('fx51Acts', typeof UI.actions.fx51Tidy === 'function');
      ok('fx46Loaded', typeof FX46 !== 'undefined' && typeof UI46 !== 'undefined');
      ok('fx46Version', DATA.FX46_VERSION === '4.6.0');
      ok('fx46SceneMarks', UI.renderScene._fx46Wrapped === true &&
        UI.renderScene._fx29Wrapped === true && UI.renderScene._fx45Wrapped === true);
      ok('fx46BarMarks', UI.renderSceneBar._fx46Wrapped === true &&
        UI.renderSceneBar._fx41Wrapped === true);
      ok('fx46Scenes', World.sceneUnlocked('festival') === true);
      ok('fx46Chip', !!document.querySelector('.fx17-bar-row .fx46-chip-festival'));
      ok('fx46ChipCompact', document.querySelectorAll('#sceneBar .scene-chip').length <= 10);
      ok('fx46Acts', ['fx46GoFest','fx46Tab','fx46Machine','fx46Claw','fx46RaceBet',
        'fx46TossPick','fx46TossBet','fx46Redeem'].every(k => typeof UI.actions[k] === 'function'));
      ok('fx46Payout', FX46.payout() === 0.9);
      ok('fx46Odds', (function(){ var o = FX46.oddsOf([34,27,22,17]);
        return o.length === 4 && o.every(function(x){ return isFinite(x) && x > 0; }); })());
      ok('fx46TossOdds', (function(){ var cs = FX46.tossCard(7,0).cells;
        return cs.length === 9 && cs.every(function(c){ return c.odds > 0; }); })());
      ok('fx46CardSame', JSON.stringify(FX46.raceCard(7,0)) === JSON.stringify(FX46.raceCard(7,0)));
      ok('fx46Plush', DATA.FX46_PLUSH.length === 12 && DATA.FX46_RUNNERS.length === 4);
      ok('fx46HTML', UI46.festivalHTML().indexOf('fx46-fest') >= 0);
      ok('fx46Town', UI.townHTML().indexOf('fx46-town') >= 0);
      ok('fx32Loaded', typeof FX32 !== 'undefined' && typeof UI32 !== 'undefined');
      ok('fx32Version', DATA.FX32_VERSION === '2.9.0');
      ok('fx32Events', Array.isArray(DATA.FX32_RANDOM_EVENTS) && DATA.FX32_RANDOM_EVENTS.length === 40);
      ok('fx33Loaded', typeof FX33 !== 'undefined' && typeof UI33 !== 'undefined');
      ok('fx33Version', DATA.FX33_VERSION === '3.0.0');
      ok('fx33ScratchEV', FX33.scratchDefs().every(d => FX33.scratchEV(d) < 1));
      ok('fx34Loaded', typeof FX34 !== 'undefined' && typeof UI34 !== 'undefined');
      ok('fx34Version', DATA.FX34_VERSION === '3.1.0');
      ok('fx34Book', FX34.book() && typeof FX34.bookTotal() === 'number');
      ok('fx35Loaded', typeof FX35 !== 'undefined' && typeof UI35 !== 'undefined');
      ok('fx35Version', DATA.FX35_VERSION === '3.3.0');
      ok('fx35Missions8', DATA.FX33_MISSIONS.length === 8);
      ok('fx36Loaded', typeof FX36 !== 'undefined' && typeof UI36 !== 'undefined');
      ok('fx36Version', DATA.FX36_VERSION === '3.4.0');
      ok('fx36Maps', DATA.MAPS.length === 9 && DATA.MAP_TOTAL === 9);
      ok('kurumiImage', !!Portrait15.hasImage('kurumi') && !!Portrait15.faceOf('kurumi'));
      ok('exchangeSearchable', FX29.search('股票').some(e => e.scene === 'exchange'));
      ok('hideBtnGone', getComputedStyle(document.getElementById('hideBtn')).display === 'none');
      ok('scriptsLoaded', document.querySelectorAll('script').length >= 70);
      ok('saveWritten', !!save && save.length > 100, save ? save.length : 0);
      ok('hasGameText', bodyTxt.length > 100, bodyTxt.length);
      ok('manifestLinked', !!document.querySelector('link[rel=manifest]'));
      ok('devicePhone', st.device === 'phone', st.device);
      ok('orientPortrait', st.orient === 'portrait', st.orient);
      out.dbg.saveLen = save ? save.length : 0;
    `)));

    /* 2 手机横屏（还没开全屏） */
    await resize(win, 915, 412);
    merge('phoneLandscape', await evalJS(win, phaseExpr(`
      ok('devicePhone', st.device === 'phone', st.device);
      ok('orientLandscape', st.orient === 'landscape', st.orient);
      ok('scaleShrunk', scale < 1, scale);
      ok('exitBtnHidden', getComputedStyle(document.getElementById('fxMobExit')).display === 'none');
    `)));

    /* 3 点标题栏全屏按钮 → 横屏沉浸 */
    await evalJS(win, "(function(){document.getElementById('fullBtn').click();return true})()");
    await sleep(1500);   // 让 Hooks render 跑几轮，确认 syncFullClass 没把 is-full 加回来
    merge('fullOn', await evalJS(win, phaseExpr(`
      ok('fullClass', document.body.classList.contains('fx-mob-full'));
      ok('stateFull', st.full === true, st.full);
      ok('savedFull', st.saved === true, st.saved);
      ok('fullBtnIcon', (document.getElementById('fullBtn').textContent||'').indexOf('▯') >= 0,
          document.getElementById('fullBtn').textContent);
      ok('exitBtnVisible', getComputedStyle(document.getElementById('fxMobExit')).display === 'flex');
      ok('swFullOn', document.getElementById('swFull').dataset.on === '1');
      ok('stillCentered', Math.abs((r.left + r.width/2) - vw/2) <= 3);
    `)));

    /* 4 点退出横屏浮标 → 回竖屏态 */
    await evalJS(win, "(function(){document.getElementById('fxMobExit').click();return true})()");
    await sleep(900);
    merge('fullOff', await evalJS(win, phaseExpr(`
      ok('fullClassOff', !document.body.classList.contains('fx-mob-full'));
      ok('stateOff', st.full === false, st.full);
      ok('fullBtnIcon', (document.getElementById('fullBtn').textContent||'').indexOf('⤢') >= 0,
          document.getElementById('fullBtn').textContent);
      ok('exitBtnHidden', getComputedStyle(document.getElementById('fxMobExit')).display === 'none');
    `)));

    /* 5 平板竖屏：缩放上限必须放宽，别卡在手机的 1.8× */
    await resize(win, 800, 1280);
    merge('tabletPortrait', await evalJS(win, phaseExpr(`
      ok('deviceTablet', st.device === 'tablet', st.device);
      ok('orientPortrait', st.orient === 'portrait', st.orient);
      ok('scaleAbovePhoneCap', scale > 1.5, scale);
      ok('fillsWidth', r.width >= vw - 4, [r.width, vw]);
    `)));

    /* 6 平板横屏：高度撑满、左右留白但画布完整居中 */
    await resize(win, 1280, 800);
    merge('tabletLandscape', await evalJS(win, phaseExpr(`
      ok('deviceTablet', st.device === 'tablet', st.device);
      ok('orientLandscape', st.orient === 'landscape', st.orient);
      ok('fillsHeight', r.height >= vh - 4, [r.height, vh]);
      ok('noHorizontalOverflow', r.left >= -1 && r.right <= vw + 2, out.dbg.rect);
    `)));

    staticChecks();
  } catch (e) {
    results.fail.push('fatal: ' + String(e && e.message));
  }

  errors.forEach(m => results.fail.push(m));
  console.log('MOBILE_VERIFY PASS=' + results.pass.length +
              ' FAIL=' + results.fail.length);
  results.fail.forEach(f => console.log('  FAIL -', f));
  console.log('DBG ' + JSON.stringify(results.dbg));
  win.destroy();
  server.close();
  app.exit(results.fail.length ? 1 : 0);
});
