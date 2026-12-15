/* FX1.6 全场景排版审计：480x720 下逐场景找「文字被裁 / 横向溢出 / 元素压出容器」 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2400));
  await win.webContents.executeJavaScript(`(function(){ try{hideSheets();}catch(e){}
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().story.chapter = Math.max(6, World.w().story.chapter||1);
    return true; })()`);
  await new Promise(r=>setTimeout(r,600));

  const rows = await win.webContents.executeJavaScript(`(function(){
    const ids = DATA.SCENES.map(s=>s.id);
    const res = [];
    const cw = document.documentElement.clientWidth;
    ids.forEach(id => {
      try {
        hideSheets();
        World.w().scene = id;
        UI.renderWorld(true);
        const page = document.getElementById('page-world');
        const clipped = [];
        const inScroll = el => {
          let p = el.parentElement;
          while (p && p !== page){
            const st2 = getComputedStyle(p);
            if (st2.overflowX === 'auto' || st2.overflowX === 'scroll') return true;
            p = p.parentElement;
          }
          return false;
        };
        page.querySelectorAll('*').forEach(el => {
          if (el.children.length) return;                 // 只看叶子节点
          if (inScroll(el)) return;                       // 横向滚动容器里的越界是正常的
          if (el.classList.contains('scene-chip') || el.classList.contains('cat-chip')) return;  // 场景栏/图鉴分类栏本身就可横滑
          if (!el.textContent || !el.textContent.trim()) return;
          const st = getComputedStyle(el);
          if (st.overflow === 'hidden' || st.overflowX === 'hidden'){
            if (el.scrollWidth > el.clientWidth + 2)
              clipped.push(el.className + '[' + el.textContent.trim().slice(0,14) + ']' + el.clientWidth + '<' + el.scrollWidth);
          }
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.right > cw + 2)
            clipped.push('OVER:' + el.className + '[' + el.textContent.trim().slice(0,10) + ']' + Math.round(r.right));
        });
        /* 竖排特征：一段超过 12 个字符的中文被拆成每行 1 字 */
        let vertical = 0;
        page.querySelectorAll('.card-t,.card-d,.r-t,.r-d,.stage-name,.stage-note').forEach(el=>{
          const lines = el.innerText.split('\\n').filter(x=>x.trim());
          const oneChar = lines.filter(x=>x.trim().length === 1).length;
          if (lines.length >= 6 && oneChar >= lines.length * 0.7) vertical++;
        });
        res.push({ id: id, cards: page.querySelectorAll('.card').length, issues: clipped.slice(0, 6), vertical: vertical });
      } catch(e){ res.push({ id:id, err: e.message }); }
    });
    return res;
  })()`);

  let bad = 0;
  rows.forEach(r => {
    if (r.err){ console.log('ERR ', r.id, r.err); bad++; return; }
    if (r.issues.length || r.vertical){ bad++; console.log('WARN', r.id, 'cards=' + r.cards, 'vertical=' + r.vertical); (r.issues||[]).forEach(x => console.log('     ', x)); }
    else console.log('ok  ', r.id, 'cards=' + r.cards);
  });
  console.log('SUMMARY scenes=' + rows.length + ' withIssues=' + bad);
  app.exit(0);
});
