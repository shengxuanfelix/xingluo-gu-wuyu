/* 打包版实机验证 FX1.3：只读 UI / 数据，不触发发戒指、不碰真实存档 */
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const PORT = 9334;

async function target(){
  for (let i = 0; i < 40; i++){
    try{
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/list');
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
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n, v, x) => { if (v) out.pass.push(n); else out.fail.push(n + (x !== undefined ? ' :: ' + x : '')); };
    const QUOTE = '去寻找那个用机械的旋律带动你灵魂共鸣的那个人，给TA戒指带TA去看看这个世界吧';
    try{
      /* 版本 */
      ok('title', document.title === '星洛谷狂想曲');
      ok('verChip', (document.querySelector('.ver-chip')||{}).textContent === 'FX1.4');
      ok('helpVer', (document.querySelector('.help-ver')||{}).textContent.indexOf('FX1.4') >= 0);

      /* 八卦数据（只读，不调用 tellGossip，避免写存档） */
      const G = DATA.SX_GOSSIPS;
      ok('gossipsLoaded', Array.isArray(G) && G.length === 15, G && G.length);
      ok('quoteExact', DATA.SX_GOSSIP_QUOTE === QUOTE);
      const f = G && G[0];
      ok('firstId', !!f && f.id === 'sg01');
      ok('firstWho', !!f && f.who === '洛天依 × 乐正绫');
      ok('firstTitle', !!f && f.title === '天生一对');
      ok('firstSaysPair', !!f && f.lines.join('').indexOf('洛天依和乐正绫是天生一对') >= 0);
      ok('firstGiftRing', !!f && !!f.gift && f.gift.id === 'diva_ring');
      ok('ringItem', !!DATA.ITEMS['diva_ring'] && DATA.ITEMS['diva_ring'].name === '次元戒');
      ok('allLines', !!G && G.every(g => Array.isArray(g.lines) && g.lines.length >= 2));

      /* 规则层 API */
      ok('sxApi', typeof Shengxuan.nextGossip === 'function' &&
        typeof Shengxuan.tellGossip === 'function' &&
        typeof Shengxuan.hasGossipRing === 'function');
      ok('uiApi', typeof UI7.openGossip === 'function' &&
        typeof UI.actions.sxGossip === 'function');

      /* 村长家卡片与聊天面板都有入口 */
      const vh = UI7.villageHTML();
      ok('cardGossipBtn', vh.indexOf('data-act="sxGossip"') >= 0 && vh.indexOf('聊八卦') >= 0);
      ok('cssGossip', (function(){
        let found = false;
        for (const s of document.styleSheets){
          try{
            for (const r of s.cssRules){
              if (r.cssText && r.cssText.indexOf('.gx-gift') >= 0) found = true;
            }
          }catch(e){}
        }
        return found;
      })());

      /* 清档功能仍在（FX1.2 修复不回退） */
      ok('wipeBtn', !!document.getElementById('btnWipe'));
      ok('noDupId', document.getElementById('btnReset') === null);
      ok('timerBtn', !!document.getElementById('btnTimerReset'));

      /* 只读确认：没有动过真实存档 */
      out.dbg = {
        day: state.day,
        ver: (document.querySelector('.ver-chip')||{}).textContent,
        gossipTotal: G && G.length,
        ringInBag: World.inv('diva_ring'),
        seen: Shengxuan.gossipCount()
      };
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
