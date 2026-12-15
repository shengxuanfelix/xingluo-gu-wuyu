/* 打包版截图：初音在剧院出场 + 顶栏数字跟随 */
const fs = require('fs');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9339;

async function target(){
  for (let i = 0; i < 60; i++){
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const list = await r.json();
      const p = list.find(t => t.type === 'page' && t.url.indexOf('index.html') >= 0)
             || list.find(t => t.type === 'page');
      if (p) return p;
    } catch(e){}
    await wait(500);
  }
  throw new Error('CDP target not ready');
}

(async () => {
  const t = await target();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)){ pending.get(m.id)(m); pending.delete(m.id); }
  };
  const call = (method, params) => new Promise(res => {
    const id = ++seq; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });

  /* ★ 安全闸（FX2.0 踩过一次，务必保留）：
     下面的 setup 会改内存态（day / coins / divas / unlockedScenes），
     UI.renderWorld 会触发 saveSoon，600ms 后把内存态写进真实存档。
     所以先掐断 save / saveSoon，收尾再把 localStorage 原样写回并 reload。 */
  const gate = await call('Runtime.evaluate', { expression: `(function(){
    window.__shotSnap = localStorage.getItem('petfarm_save_v5');
    window.__shotSave = window.save; window.__shotSaveSoon = window.saveSoon;
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    return { hasSnap: !!window.__shotSnap };
  })()`, returnByValue: true });
  console.log('GATE', JSON.stringify(gate.result.result.value));

  const setup = `(function(){
    const w = World.w();
    w.story.done = w.story.done || {}; w.story.done.ch0 = true; w.story.pending = null;
    w.unlockedScenes = DATA.SCENES.map(s => s.id);
    try { hideSheets(); } catch(e){}
    document.body.classList.add('tw-done');
    w.divas = w.divas || {};
    state.day = Math.max(2, state.day);
    Diva.rec('tianyi').hearts = 2;
    state.coins = 12345; renderHUD();
    w.scene = 'theatre'; UI.tab = 'world';
    try { document.querySelector('[data-tab="world"]').click(); } catch(e){}
    UI._resetScroll = true; UI.renderWorld(true);
    return 1;
  })()`;
  await call('Runtime.evaluate', { expression: setup, returnByValue: true });
  await wait(1200);
  /* 滚到初音那张卡 */
  await call('Runtime.evaluate', { expression: `(function(){
    const b = document.getElementById('sceneBody');
    const card = document.querySelector('[data-act="divaChat"][data-id="miku"]');
    if (!b || !card) return 0;
    const host = card.closest('.diva-card') || card.parentElement;
    b.scrollTop = Math.max(0, host.offsetTop - 90);
    return b.scrollTop;
  })()`, returnByValue: true });
  await wait(700);
  const shot = await call('Page.captureScreenshot', { format: 'png' });
  const b64 = shot.result && shot.result.data;
  if (b64){
    const p = path.join(__dirname, '_f21_theatre.png');
    fs.writeFileSync(p, Buffer.from(b64, 'base64'));
    console.log('saved', p);
  } else console.log('NO_SHOT', JSON.stringify(shot).slice(0, 300));

  /* 收闸：存档原样写回 + reload（同一同步块内完成，中间不会跑 timer） */
  const closed = await call('Runtime.evaluate', { expression: `(function(){
    try { if (window.__shotSnap !== null) localStorage.setItem('petfarm_save_v5', window.__shotSnap); } catch(e){}
    location.reload();
    return 'reloaded';
  })()`, returnByValue: true });
  console.log('GATE_CLOSE', closed.result.result.value);
  await wait(1600);

  ws.close();
  process.exit(0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
