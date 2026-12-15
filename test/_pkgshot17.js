/* 打包版取证：安装包里的立绘 / 深渊面板（只读，截图后恢复原场景） */
const fs = require('fs');
const PORT = 9338;
(async () => {
  let t = null;
  for (let i = 0; i < 40 && !t; i++){
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const list = await r.json();
      t = list.find(x => x.type === 'page' && x.url.indexOf('index.html') >= 0) || list.find(x => x.type === 'page');
    } catch(e){}
    if (!t) await new Promise(r => setTimeout(r, 500));
  }
  if (!t) throw new Error('no target');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pend = new Map();
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)){ pend.get(m.id)(m); pend.delete(m.id); } };
  const call = (method, params) => new Promise(res => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params: params || {} })); });
  const evalJs = async (expr) => {
    const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result && r.result.result ? r.result.result.value : null;
  };
  const shot = async (name) => {
    const s = await call('Page.captureScreenshot', { format: 'png' });
    if (s.result && s.result.data){
      fs.writeFileSync(__dirname + '/' + name + '.png', Buffer.from(s.result.data, 'base64'));
      console.log('saved', name);
    }
  };

  const origScene = await evalJs(`World.w().scene`);
  /* 村长家：晟轩 */
  await evalJs(`(function(){ hideSheets(); const t2=document.querySelector('.tab[data-tab="world"]'); if(t2)t2.click();
    World.w().scene='villagehome'; UI.renderWorld(true); return 1; })()`);
  await new Promise(r => setTimeout(r, 1200));
  console.log('sx img', await evalJs(`(function(){ const im=document.querySelector('#page-world .sx-av img');
    return im ? { src:(im.getAttribute('src')||'').split('/').pop(), nw: im.naturalWidth, op: getComputedStyle(im).opacity } : 'none'; })()`));
  await shot('_p17_shengxuan');

  /* 广场：新面孔 */
  await evalJs(`(function(){ World.w().scene='social'; UI.renderWorld(true);
    const c=document.querySelector('.fx-npcs'); if(c) c.scrollIntoView({block:'center'}); return 1; })()`);
  await new Promise(r => setTimeout(r, 1400));
  console.log('faces', await evalJs(`[...document.querySelectorAll('#page-world .fx17-face-img')].map(i=>(i.getAttribute('src')||'').split('/').pop()).join(',')`));
  await shot('_p17_faces');

  /* 深渊战斗 */
  await evalJs(`(function(){ World.w().story.chapter=Math.max(6, World.w().story.chapter||1);
    World.w().scene='abyss'; UI.renderWorld(true);
    if (FX14.abyss().inBattle){ try{UI.actions.fx14Flee();}catch(e){} }
    UI.actions.fx14StartRun(); UI.renderWorld(true); return 1; })()`);
  await new Promise(r => setTimeout(r, 900));
  await shot('_p17_battle');
  /* 收拾：结束这场（不写层数）并回到原场景 */
  await evalJs(`(function(){ try { if (FX14.abyss().inBattle) FX14.endRun(false); } catch(e){}
    hideSheets(); World.w().scene='${origScene}'; UI.renderWorld(true); return 1; })()`);
  await new Promise(r => setTimeout(r, 600));
  ws.close();
  process.exit(0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
