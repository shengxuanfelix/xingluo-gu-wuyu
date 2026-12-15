/* 生成「希望峰学园 16 人立绘↔人名核对表」PDF。
   内嵌 16 张立绘 base64，用 Electron printToPDF，A4 横向。只做核对件，不改游戏源码。 */
'use strict';
const fs = require('fs');
const path = require('path');
const { app, BrowserWindow } = require('electron');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'output', '希望峰学园-立绘对照表.html');
const PDF = path.join(ROOT, 'output', '希望峰学园-立绘对照表.pdf');

const roster = [
  ['hinata','日向创','超高校级的？？？','第一批'],
  ['komaeda','狛枝凪斗','超高校级的幸运','第一批'],
  ['mioda','澪田唯吹','超高校级的轻音部员','第一批'],
  ['tsumiki','罪木蜜柑','超高校级的卫生委员','第一批'],
  ['enoshima','边古山边古','超高校级的剑道家','第一批'],
  ['kuzuryu','九头龙冬彦','超高校级的黑道','第二批'],
  ['nidai','贰大猫丸','超高校级的社团经理','第二批'],
  ['hanamura','花村辉辉','超高校级的厨师','第二批'],
  ['togami','十神白夜','超高校级的名门子弟','第二批'],
  ['souda','左右田和一','超高校级的机械工程师','第二批'],
  ['tanaka','田中眼蛇梦','超高校级的饲育委员','第二批'],
  ['izumi','小泉真昼','超高校级的摄影师','第三批'],
  ['saionji','西园寺日寄子','超高校级的日本舞蹈家','第三批'],
  ['chiaki','七海千秋','超高校级的游戏玩家','第三批'],
  ['sonia','索妮亚·内瓦麦','超高校级的公主','第三批'],
  ['owari','终里赤音','超高校级的体操社员','第三批']
];

function cell(r, i){
  const [id,name,title,batch] = r;
  const img = path.join(ROOT,'assets','portraits','hopefpeak',id+'.png');
  const b64 = fs.readFileSync(img).toString('base64');
  const note = id==='chiaki' ? '<div class="note">已另有 FX38 网吧独立线，本表仅加卡位</div>' : '';
  return '<div class="cell">' +
    '<div class="num">'+String(i+1).padStart(2,'0')+'</div>' +
    '<img src="data:image/png;base64,'+b64+'" />' +
    '<div class="name">'+name+'</div>' +
    '<div class="title">'+title+'</div>' +
    '<div class="meta">id: '+id+' · '+batch+'</div>' + note +
    '</div>';
}

const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
  '@page{size:A4 landscape;margin:10mm}' +
  'body{font-family:"Microsoft YaHei",sans-serif;color:#2c2a35;margin:0}' +
  'h1{font-size:18px;margin:0 0 4px;color:#3c3489}' +
  '.sub{font-size:11px;color:#6b6480;margin-bottom:10px}' +
  '.grid{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}' +
  '.cell{position:relative;border:1px solid #d8cfe8;border-radius:6px;padding:4px;text-align:center;background:#fff;break-inside:avoid}' +
  '.cell img{width:100%;height:150px;object-fit:contain;display:block;background:#f2eef8;border-radius:4px}' +
  '.num{position:absolute;top:5px;left:5px;background:#534ab7;color:#fff;font-size:10px;border-radius:7px;padding:0 5px;z-index:2}' +
  '.name{font-size:12px;font-weight:bold;margin-top:4px}' +
  '.title{font-size:9px;color:#6b6480;margin-top:1px;white-space:nowrap;overflow:hidden}' +
  '.meta{font-size:8px;color:#9a95a8;margin-top:2px}' +
  '.note{font-size:8px;color:#993c1d;margin-top:2px}' +
  '.foot{font-size:10px;color:#6b6480;margin-top:10px;border-top:1px solid #ddd;padding-top:6px}' +
  '</style></head><body>' +
  '<h1>希望峰学园 · 16 名角色立绘与人名对照表</h1>' +
  '<div class="sub">核对件 · 左起编号对应名册顺序 · 图源为分批上传的设定图裁剪件（512×720）· 内容文案下版本填充</div>' +
  '<div class="grid">' + roster.map(cell).join('') + '</div>' +
  '<div class="foot">说明：#1–#5 第一批、#6–#11 第二批、#12–#16 第三批（本次新补）。全部 16 人已落位，无占位；名册 id 稳定，后续补文案只按 id 填。七海千秋已另有 FX38 网吧独立剧情线，此处只加展示卡位与好感骨架，不改动其原有线。</div>' +
  '</body></html>';

fs.writeFileSync(OUT, html, 'utf8');

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:1600, height:1000,
    webPreferences:{ offscreen:true } });
  await win.loadFile(OUT, { waitUntil:'load' });
  await new Promise(r => setTimeout(r, 800));
  const data = await win.webContents.printToPDF({
    landscape:true, printBackground:true, preferCSSPageSize:true
  });
  fs.writeFileSync(PDF, data);
  console.log('ROSTER_PDF_OK', PDF, data.length, 'html', OUT);
  app.quit();
});
