'use strict';
/* =========================================================
   _designcheck.js —— 设计门禁（纯 Node，不启动游戏）
   校验 style98/99 设计收口层：禁用属性/禁词/token 色板/双端一致/
   加载顺序/SW 缓存/风格提案存在。防止增量层把风格锚点改回去。
   ========================================================= */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const pass=[],fail=[];
const ok=(n,c,x)=>c?pass.push(n):fail.push(n+(x!==undefined?' :: '+x:''));

const idx=read('index.html'), mIdx=read('mobile/www/index.html'), sw=read('mobile/www/sw.js');
const proposalPath='design/星洛谷狂想曲-美术风格提案与UI评审.md';
let proposal='';try{proposal=read(proposalPath);}catch(e){}

/* 1 风格提案存在且含四件套 */
ok('proposal.exists', proposal.length>200, proposal.length);
['风格锚点','色彩板','禁忌清单','六维评审'].forEach(k=>ok('proposal.'+k, proposal.indexOf(k)>0));

/* 2 两个新样式层 */
const layers=['style98.css','style99.css','style100.css'];
const BAN_PROP=/!important|@keyframes|\bopacity\s*:|\banimation\s*:|\btransition\s*:|\btransform\s*:|is-full/;
const BAN_WORD=/触发条件|五十|九十五|仓鼠|乐天|枫树满格|数到/;
const PALETTE=['#FFF9EC','#F3E4C4','#8A5A35','#4A3018','#6FA34A','#8FB8D0'];
layers.forEach(f=>{
  const src=read(f), mSrc=read('mobile/www/'+f);
  ok(f+'.exists', src.length>300, src.length);
  ok(f+'.noBanProp', !BAN_PROP.test(src));
  ok(f+'.noBanWord', !BAN_WORD.test(src.replace(/\/\*[\s\S]*?\*\//g,'')));
  ok(f+'.byteEqual', crypto.createHash('sha256').update(src).digest('hex')===crypto.createHash('sha256').update(mSrc).digest('hex'));
  ok(f+'.desktopLoad', idx.indexOf(f)>0);
  ok(f+'.mobileLoad', mIdx.indexOf(f)>0);
  ok(f+'.inSW', sw.indexOf('./'+f)>0);
  // 圆角只用四级阶梯（6/8/10/14/16）——允许 4px 用于角标计数，其余禁用中间值
  const radii=src.match(/border-radius:\s*(\d+)px/g)||[];
  const badRadii=radii.filter(r=>{const n=Number(r.match(/\d+/)[0]);return ![4,6,8,10,14,16,999].includes(n);});
  ok(f+'.radiusLadder', badRadii.length===0, badRadii);
  // 色号：板内色 + 明确的同色系阶梯扩展（已在提案登记）
  const colors=[...new Set((src.match(/#[0-9A-Fa-f]{6}/g)||[]).map(c=>c.toUpperCase()))];
  const EXT=['#C9B48F','#8A6A45','#3F5A6B','#A8784C','#523A22','#6E5236','#E0A93C','#6A5238','#EAF3DC','#6E4425','#9C8A70'];
  const bad=colors.filter(c=>!PALETTE.includes(c)&&!EXT.includes(c));
  ok(f+'.palette', bad.length===0, bad);
});

/* 3 加载顺序：style74 -> 98 -> 99 -> js */
ok('order.desktop', idx.indexOf('style74.css')<idx.indexOf('style98.css') &&
  idx.indexOf('style98.css')<idx.indexOf('style99.css'));
ok('order.mobile', mIdx.indexOf('style74.css')<mIdx.indexOf('style98.css') &&
  mIdx.indexOf('style98.css')<mIdx.indexOf('style99.css'));

/* 4 SW 缓存名按内容重算 */
const h=crypto.createHash('sha256');
function walk(dir,base){
  fs.readdirSync(dir).sort().forEach(name=>{
    const p=path.join(dir,name), rel=path.relative(base,p).split(path.sep).join('/');
    if(fs.statSync(p).isDirectory()) return walk(p,base);
    if(name==='sw.js') return;
    h.update(rel);h.update(fs.readFileSync(p));
  });
}
walk(path.join(ROOT,'mobile/www'),path.join(ROOT,'mobile/www'));
const expect='xingluogu-mobile-'+h.digest('hex').slice(0,12);
const actual=(sw.match(/const CACHE = "([^"]+)"/)||[])[1];
ok('sw.cacheFresh', actual===expect, [actual,expect]);

console.log('DESIGN PASS='+pass.length+' FAIL='+fail.length+' TOTAL='+(pass.length+fail.length));
fail.forEach(f=>console.log('  - '+f));
process.exit(fail.length?1:0);
