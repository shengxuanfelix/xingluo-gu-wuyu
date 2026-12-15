/* FX1.6 全场景排版审计：逐场景渲染并检测溢出 / 竖排 / 零宽 flex 子项 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 560, height: 900, show: false,
    webPreferences: { contextIsolation:false, nodeIntegration:false, partition:'audit16' }
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const js = s => win.webContents.executeJavaScript(s);
  await js(`World.w().unlockedScenes = DATA.SCENES.map(s=>s.id)`);

  const scenes = await js(`DATA.SCENES.map(s=>s.id)`);
  const report = {};
  for (const sc of scenes){
    const r = await js(`(() => {
      try {
        if (typeof FX14 !== 'undefined' && FX14.abyss) FX14.abyss().inBattle = false;
        World.w().scene = '${sc}';
        document.querySelector('[data-tab="world"]').click();
        UI._resetScroll = true; UI.renderWorld(true);
        const body = document.getElementById('sceneBody');
        const br = body.getBoundingClientRect();
        const bad = [];
        body.querySelectorAll('*').forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.width < 1 && r.height < 1) return;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') return;
          const tag = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
          /* 横向溢出容器 */
          if (r.right > br.right + 2 && r.width > 8) bad.push({ t:'overflow-x', tag:tag.slice(0,60), w:Math.round(r.width), over:Math.round(r.right - br.right) });
          /* 零宽容器里塞了很高的文字 = 竖排 */
          if (r.width < 26 && r.height > 60) bad.push({ t:'vertical', tag:tag.slice(0,60), w:Math.round(r.width), h:Math.round(r.height) });
        });
        /* 去重 + 截断 */
        const seen = new Set(); const uniq = [];
        bad.forEach(b => { const k = b.t + b.tag; if (!seen.has(k)){ seen.add(k); uniq.push(b); } });
        return { scene:'${sc}', cards: body.querySelectorAll('.card').length, problems: uniq.slice(0, 12), total: uniq.length };
      } catch(e){ return { scene:'${sc}', err:String(e && e.message || e) }; }
    })()`);
    report[sc] = r;
  }

  Object.keys(report).forEach(k => {
    const r = report[k];
    if (!r.total && !r.err) return;
    console.log('### ' + k + ' problems=' + (r.total || 0) + (r.err ? ' ERR:' + r.err : ''));
    (r.problems || []).forEach(p => console.log('   -', p.t, p.tag, 'w=' + p.w, p.h ? 'h=' + p.h : '', p.over ? 'over=' + p.over : ''));
  });
  console.log('SCENES_AUDITED', scenes.length);
  fs.writeFileSync(path.join(__dirname, '_audit16.json'), JSON.stringify(report, null, 1));
  app.exit(0);
});
