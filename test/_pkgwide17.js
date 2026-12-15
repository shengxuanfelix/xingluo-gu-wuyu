/* FX1.7 宽屏两栏取证：CDP 模拟 1120x760，把已开始的战斗面板挂进真实 #app 内的 .scene-body（只读，不动存档/场景） */
const fs = require('fs');
const PORT = 9338;
(async () => {
  let t = null;
  for (let i = 0; i < 40 && !t; i++){
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const list = await r.json();
      t = list.find(x => x.type === 'page' && x.url.indexOf('index.html') >= 0);
    } catch(e){}
    if (!t) await new Promise(r => setTimeout(r, 500));
  }
  if (!t) throw new Error('no target');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pend = new Map();
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)){ pend.get(m.id)(m); pend.delete(m.id); } };
  const call = (m, p) => new Promise(res => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method: m, params: p || {} })); });
  const evalJs = async (expr) => {
    const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result && r.result.result ? r.result.result.value : null;
  };
  const shot = async (name) => {
    const s = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    if (s.result && s.result.data){
      fs.writeFileSync(__dirname + '/' + name + '.png', Buffer.from(s.result.data, 'base64'));
      console.log('saved', name);
    }
  };

  await call('Emulation.setDeviceMetricsOverride', { width: 1120, height: 760, deviceScaleFactor: 1, mobile: false });
  await new Promise(r => setTimeout(r, 400));

  const info = await evalJs(`(function(){
    const app = document.getElementById('app');
    app.classList.add('is-full');
    const enemy = DATA.ABYSS.enemies.find(e => /slime|rat/.test(e.id)) || DATA.ABYSS.enemies[0];
    const b = CardBattle.createBattle(enemy, {});
    b.startBattle(enemy, { floor: 3, seed: 20240501 });
    const old = document.getElementById('fx17-probe'); if (old) old.remove();
    const box = document.createElement('div');
    box.id = 'fx17-probe';
    box.className = 'scene-body';
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#120c1c;overflow:auto;padding:12px;box-sizing:border-box;display:grid;grid-template-columns:1fr 1fr;gap:12px;';
    box.innerHTML = UI14.battleHTML(b);
    app.appendChild(box);
    const pane = box.querySelector('.fx17-battle');
    const cs = getComputedStyle(pane);
    const o = box.querySelector('.fx17-foes').getBoundingClientRect();
    const m = box.querySelector('.fx17-me').getBoundingClientRect();
    const hd = box.querySelector('.fx17-hand').getBoundingClientRect();
    return { disp: cs.display, grid: cs.gridTemplateAreas,
      span: getComputedStyle(pane).gridColumn,
      foes: [Math.round(o.left), Math.round(o.top), Math.round(o.width)],
      me: [Math.round(m.left), Math.round(m.top), Math.round(m.width)],
      hand: [Math.round(hd.left), Math.round(hd.top), Math.round(hd.width)],
      sideBySide: m.left > o.right - 2,
      handBelow: hd.top > Math.max(o.bottom, m.bottom) - 4,
      pips: box.querySelectorAll('.fx17-pips i').length,
      cards: box.querySelectorAll('.fx17-card').length,
      energy: (b.getState() || {}).energy };
  })()`);
  console.log('LAYOUT', JSON.stringify(info));
  await new Promise(r => setTimeout(r, 600));
  await shot('_p17_wide');

  await evalJs(`(function(){ const b=document.getElementById('fx17-probe'); if(b) b.remove();
    document.getElementById('app').classList.remove('is-full'); return 1; })()`);
  await call('Emulation.clearDeviceMetricsOverride');
  ws.close();
  process.exit(0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
