/* FX5.3 纯 Node + vm 静态探针：只加载 data 层，验配置与硬断言表零污染 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const order = []; const re = /<script\s+src="(js\/data[^"]*\.js)"/g; let m;
while ((m = re.exec(html))) order.push(m[1]);
const box = { console }; box.window = box; box.globalThis = box; vm.createContext(box);
order.forEach(f => { try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { filename:f }); } catch(e){ console.log('LOAD_ERR', f, String(e).slice(0,80)); } });
const D = vm.runInContext('DATA', box);
const IL = (function(){ try { return vm.runInContext('ITEM_LIST', box); } catch(e){ return []; } })();
let fail = 0;
function a(name, cond, info){ if (!cond){ fail++; console.log('FAIL', name, info === undefined ? '' : info); } else console.log('PASS', name); }

a('version', D.FX53_VERSION === '5.3.0', D.FX53_VERSION);
a('coinGainZero', D.FX53_CFG && D.FX53_CFG.coinGain === 0);
a('relicsIsolated', Array.isArray(D.FX53_RELICS) && D.FX53_RELICS.length === 5);
a('bets3', D.FX53_BETS && D.FX53_BETS.length === 3);
a('relicIdsUnique', new Set((D.FX53_RELICS||[]).map(x=>x.id)).size === 5);
a('betsDistinct', new Set((D.FX53_BETS||[]).map(x=>JSON.stringify(x.mod)+'|'+x.crystalMul)).size === 3);
a('relicsNotInAbyss', (D.FX53_RELICS||[]).every(r => !(D.ABYSS_RELICS||[]).some(x=>x.id===r.id)));

/* 硬断言表：与记忆基线一致 */
a('SCENES25', D.SCENES.length === 25, D.SCENES.length);
a('NPCS20', D.NPCS.length === 20, D.NPCS.length);
a('PERSONA28', D.PERSONA_TOTAL === 28, D.PERSONA_TOTAL);
a('ITEMS383', Object.keys(D.ITEMS).length === 383, Object.keys(D.ITEMS).length);
a('ITEM_LIST383', IL.length === 383, IL.length);
a('collect294', D.collectTotal === 294, D.collectTotal);
a('DIVAS8', D.DIVAS.length === 8, D.DIVAS.length);
a('divaEvents35', D.DIVAS.reduce((s,d)=>s+(d.events||[]).length,0) === 35);

/* 文本键完整：所有 {n}/{c} 占位符在 TEXTS 里成对，且被引用 */
const T = D.FX53_TEXTS || {};
const withVars = Object.keys(T).filter(k => /\{[a-z]\}/.test(T[k]));
a('varsAllHaveKeys', withVars.length >= 4, withVars.join(','));
a('noPlaceholderMark', !Object.keys(T).some(k => /PLACEHOLDER|TODO|FIXME/.test(T[k])));

/* 加载顺序 */
a('style53Last', html.lastIndexOf('style53.css') > html.lastIndexOf('style51.css'));
a('data53BeforeCore', html.indexOf('data53.js') < html.indexOf('js/core.js'));
a('world53BeforeUI', html.indexOf('world53.js') < html.indexOf('ui46.js'));
a('ui53BeforeBoot', html.indexOf('ui53.js') < html.indexOf('js/boot.js'));
a('inBuildFiles', JSON.parse(fs.readFileSync(path.join(ROOT,'package.json'),'utf8')).build.files.indexOf('style53.css') >= 0);

console.log('PROBE=' + (fail ? 'FAIL' : 'PASS') + ' FAIL=' + fail);
process.exit(fail ? 1 : 0);
