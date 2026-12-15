/* 打包版截图 FX2.0：真实窗口 480×720，用 CDP Page.captureScreenshot（不回退旧帧） */
const fs = require('fs');
const path = require('path');
const PORT = 9339;
const wait = ms => new Promise(r => setTimeout(r, ms));

async function target(){
  for (let i = 0; i < 40; i++){
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const list = await r.json();
      const p = list.find(t => t.type === 'page' && t.url.indexOf('index.html') >= 0);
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
  const ev = async (expr) => {
    const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result && r.result.result && r.result.result.value;
  };
  const shot = async (name) => {
    const r = await call('Page.captureScreenshot', { format: 'png' });
    const d = r.result && r.result.data;
    if (!d) { console.log('SHOT FAIL', name); return; }
    const p = path.join(__dirname, name);
    fs.writeFileSync(p, Buffer.from(d, 'base64'));
    console.log('SHOT', name, fs.statSync(p).size);
  };
  await call('Page.enable');
  await call('Runtime.enable');

  /* ★ 安全闸（FX2.0 踩过一次，务必保留）：
     本脚本会改内存态（w.scene / w.unlockedScenes），而 UI.renderWorld 会触发 saveSoon，
     600ms 后把内存态写进真实存档。所以先掐断 save / saveSoon，收尾再把 localStorage
     原样写回并 reload —— reload 会重建 JS 上下文，等于把 no-op 的 save 一并丢掉。 */
  const gate = await ev(`(function(){
    window.__shotSnap = localStorage.getItem('petfarm_save_v5');
    window.__shotSave = window.save; window.__shotSaveSoon = window.saveSoon;
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    return { hasSnap: !!window.__shotSnap };
  })()`);
  console.log('GATE', JSON.stringify(gate));

  /* 立绘卡三档 + 圆头像三档（纯 DOM 拼装，不动存档） */
  await ev(`(function(){
    hideSheets();
    const w = World.w();
    w.story.done = w.story.done || {}; w.story.pending = null;
    const src = Portrait15.images.fengge, face = Portrait15.faceOf('fengge');
    const box = document.createElement('div');
    box.id = 'fx20probe';
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#f6efe4;padding:18px 16px;overflow:auto;font-family:system-ui';
    box.innerHTML = '<div style="font-size:15px;font-weight:700;color:#4a3a24;margin-bottom:10px">枫哥 · 立绘卡三档</div>' +
      '<div style="display:flex;gap:10px;align-items:flex-end;margin-bottom:18px">' +
        [132,88,56].map((s,i)=>'<div style="text-align:center"><img src="'+src+'" style="width:'+s+'px;height:'+Math.round(s*720/512)+'px;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,.15);display:block"><div style="font-size:10px;color:#8a7455;margin-top:4px">'+s+'px</div></div>').join('') +
      '</div>' +
      '<div style="font-size:15px;font-weight:700;color:#4a3a24;margin-bottom:10px">脸特写 · 圆形头像三档</div>' +
      '<div style="display:flex;gap:14px;align-items:center">' +
        [132,88,56].map(s=>'<div style="text-align:center"><div style="width:'+s+'px;height:'+s+'px;border-radius:50%;overflow:hidden;background:#efe2cd;box-shadow:0 2px 8px rgba(0,0,0,.15)"><img src="'+face+'" style="width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block"></div><div style="font-size:10px;color:#8a7455;margin-top:4px">'+s+'px</div></div>').join('') +
      '</div>';
    document.body.appendChild(box);
    return 1;
  })()`);
  await wait(900);
  await shot('_f20_pack_card.png');
  await ev(`(function(){ const b=document.getElementById('fx20probe'); if(b) b.remove(); return 1; })()`);

  /* 林场场景（有枫哥在场时的常规页面） */
  await ev(`(function(){
    hideSheets();
    World.w().scene = 'forest';
    World.w().unlockedScenes = DATA.SCENES.map(s=>s.id);
    UI.tab = 'world';
    try { document.querySelector('[data-tab="world"]').click(); } catch(e){}
    UI.renderWorld(true);
    return 1;
  })()`);
  await wait(700);
  await shot('_f20_pack_forest.png');

  /* 枫哥详情页（大图立绘 + 文字同排，本轮加固的主战场） */
  await ev(`(function(){
    try { UI.actions.fx14Npc('fengge'); } catch(e){}
    return 1;
  })()`);
  await wait(900);
  await shot('_f20_pack_detail.png');

  /* 剧院（头像 + 文字同排的另一处） */
  await ev(`(function(){
    hideSheets();
    World.w().scene = 'theatre';
    UI.tab = 'world';
    try { document.querySelector('[data-tab="world"]').click(); } catch(e){}
    UI.renderWorld(true);
    return 1;
  })()`);
  await wait(700);
  await shot('_f20_pack_theatre.png');
  await ev(`hideSheets()`);

  /* 收闸：存档原样写回 + reload（同一同步块内完成，中间不会跑 timer） */
  const closed = await ev(`(function(){
    try { if (window.__shotSnap !== null) localStorage.setItem('petfarm_save_v5', window.__shotSnap); } catch(e){}
    location.reload();
    return 'reloaded';
  })()`);
  console.log('GATE_CLOSE', closed);
  await wait(1600);

  ws.close();
  process.exit(0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
