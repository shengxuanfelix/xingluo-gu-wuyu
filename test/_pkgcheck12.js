/* 打包版实机验证：只读 UI，不执行清档，不碰真实存档 */
const wait = (ms) => new Promise(r => setTimeout(r, ms));

async function target(){
  for (let i = 0; i < 40; i++){
    try{
      const r = await fetch('http://127.0.0.1:9333/json/list');
      const list = await r.json();
      const p = list.find(t => t.type === 'page' && t.url.indexOf('index.html') >= 0)
             || list.find(t => t.type === 'page');
      if (p) return p;
    }catch(e){}
    await wait(500);
  }
  throw new Error('CDP target not ready');
}

(async () => {
  const t = await target();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)){ pending.get(m.id)(m); pending.delete(m.id); }
  };
  const call = (method, params) => new Promise(res => {
    const id = ++seq;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });

  const expr = `(() => {
    const out = { pass:[], fail:[] };
    const ok = (n, v, x) => { if (v) out.pass.push(n); else out.fail.push(n + (x !== undefined ? ' :: ' + x : '')); };
    try{
      ok('title', document.title === '星洛谷狂想曲');
      ok('verChip', (document.querySelector('.ver-chip')||{}).textContent === 'FX1.3');
      ok('helpVer', (document.querySelector('.help-ver')||{}).textContent.indexOf('FX1.3') >= 0);
      ok('wipeBtn', !!document.getElementById('btnWipe'));
      ok('noDupId', document.getElementById('btnReset') === null);
      ok('timerBtn', !!document.getElementById('btnTimerReset'));
      ok('helpers', typeof wipeSaveNow === 'function' && typeof confirmSheet === 'function');
      document.getElementById('btnTimerReset').click();
      ok('timerNoConfirm', document.getElementById('confirmSheet').classList.contains('hidden'));
      document.getElementById('setBtn').click();
      document.getElementById('btnWipe').click();
      ok('confirmShown', !document.getElementById('confirmSheet').classList.contains('hidden'));
      ok('warnText', (document.getElementById('cfWarn').textContent||'').indexOf('非常危险') >= 0);
      ok('okText', (document.getElementById('cfOk').textContent||'').indexOf('确认清除') >= 0);
      document.getElementById('cfCancel').click();
      ok('cancelWorks', document.getElementById('confirmSheet').classList.contains('hidden'));
      ok('saveNotWiped', wiping === false && typeof save === 'function');
      out.dbg = { day: state.day, ver: (document.querySelector('.ver-chip')||{}).textContent };
    }catch(e){ out.fail.push('EXCEPTION :: ' + e); }
    return out;
  })()`;

  const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true });
  const out = r.result && r.result.result && r.result.result.value;
  if (!out){ console.log('NO_RESULT', JSON.stringify(r).slice(0, 500)); ws.close(); process.exit(1); }
  console.log('TOTAL=' + (out.pass.length + out.fail.length) + ' PASS=' + out.pass.length + ' FAIL=' + out.fail.length);
  if (out.fail.length) console.log('FAILED:\n' + out.fail.join('\n'));
  console.log('DBG', JSON.stringify(out.dbg));
  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.log('ERROR', e.message); process.exit(1); });
