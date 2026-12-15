/* 打包版截图：证实真实立绘在安装包里可见 */
const fs = require('fs');
const PORT = 9337;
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

  const st = await call('Runtime.evaluate', { expression:
    `(function(){ hideSheets(); const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
      World.w().scene='theatre'; UI.renderWorld(true); return World.w().scene; })()`, returnByValue: true });
  console.log('scene', JSON.stringify(st.result && st.result.result && st.result.result.value));
  await new Promise(r => setTimeout(r, 1500));
  const info = await call('Runtime.evaluate', { expression:
    `(function(){ const im=document.querySelector('#page-world .dva-img');
      return im ? { nw: im.naturalWidth, op: getComputedStyle(im).opacity, ready: im.classList.contains('is-ready') } : 'none'; })()`,
    returnByValue: true });
  console.log('img', JSON.stringify(info.result && info.result.result && info.result.result.value));
  const shot = await call('Page.captureScreenshot', { format: 'png' });
  if (shot.result && shot.result.data){
    fs.writeFileSync(__dirname + '/_pkg_theatre.png', Buffer.from(shot.result.data, 'base64'));
    console.log('saved _pkg_theatre.png');
  }
  ws.close();
  process.exit(0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
