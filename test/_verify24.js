/* _verify24.js —— FX2.4 修复的端到端验证（独立 partition） */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'verify24' }
  });
  const errs = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errs.push(String(msg).slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);
  const run = code => win.webContents.executeJavaScript('(function(){' + code + '})()');

  await run(`try { story.done.ch0=true; story.pending=null; hideSheets(); } catch(e){} return 1;`);

  /* ---- A 菜名豁免 ---- */
  const a = await run(`
    World.w().scene='diner';
    try { UI.renderWorld(true); } catch(e){}
    const sb=document.getElementById('sceneBody');
    const t=sb?sb.textContent:'';
    return {
      maskExact: UI21.maskNames('菜包'),
      maskInToast: UI21.maskNames('买下 菜包'),
      locked: FX21.lockedEggNames(),
      maskableCaibao: FX25.maskable('菜包'),
      maskableGod: FX25.maskable('菜包之神'),
      maskableFengge: FX25.maskable('枫哥'),
      dinerHasCaibao: t.indexOf('菜包')>=0,
      dinerEllipsis: (t.match(/……/g)||[]).length,
      collided: FX25.collidedEggNames()
    };
  `);
  ok('A.maskExact', a.maskExact === '菜包', a.maskExact);
  ok('A.maskInToast', a.maskInToast === '买下 菜包', a.maskInToast);
  ok('A.dinerHasCaibao', a.dinerHasCaibao === true, a);
  ok('A.dinerNoEllipsis', a.dinerEllipsis === 0, a.dinerEllipsis);
  ok('A.caibaoNotMaskable', a.maskableCaibao === false);
  ok('A.godNotMaskable', a.maskableGod === false);
  ok('A.fenggeStillMaskable', a.maskableFengge === true);
  ok('A.collided', a.collided.indexOf('菜包') >= 0, a.collided);

  /* ---- B 登场浮层 ---- */
  const b = await run(`
    try { hideSheets(); } catch(e){}
    const f=FX14.ensure();
    f.caibaoDay=FX14.today(); f.caibaoToday=49; f.caibaoGodSeen=false; delete f.unlocked.caibao;
    state.coins=99999; World.add('dish_caibao',60);
    try { UI.actions.fx14Eat('dish_caibao'); } catch(e){}
    const ov=document.querySelector('.fx25-arrival');
    return {
      overlay: !!ov,
      key: ov && ov.getAttribute('data-fx25-key'),
      text: ov ? ov.textContent.slice(0,140) : '',
      pickerOpen: !document.getElementById('picker').classList.contains('hidden'),
      pending: FX25.nextPending(),
      intros: Object.keys(FX25.ensure().intros),
      queue: FX25.ensure().queue.slice(),
      arrivals: FX25.ensure().stats.arrivals
    };
  `);
  ok('B.overlayShown', b.overlay === true, b);
  ok('B.key', b.key === 'caibao', b.key);
  ok('B.hasGreetBtn', b.text.indexOf('打个招呼') >= 0, b.text);
  ok('B.noOtherPicker', b.pickerOpen === false);
  ok('B.pending', b.pending === 'caibao', b.pending);
  ok('B.introCaptured', b.intros.indexOf('caibao') >= 0, b.intros);
  ok('B.notLeakedToOldQueue', b.queue.length === 1 && b.queue[0] === 'caibao', b.queue);

  /* ---- C 初见剧情 ---- */
  const c = await run(`
    try { UI.actions.fx25Greet('caibao'); } catch(e){}
    const p=document.getElementById('picker');
    return {
      overlayGone: !document.querySelector('.fx25-arrival'),
      pickerOpen: !p.classList.contains('hidden'),
      title: document.getElementById('pickerTitle').textContent,
      text: document.getElementById('pickerBody').textContent.slice(0,180),
      hasNext: !!document.querySelector('[data-act="fx25IntroNext"]'),
      greeted: !!FX25.ensure().greeted.caibao,
      pending: FX25.nextPending()
    };
  `);
  ok('C.overlayGone', c.overlayGone === true);
  ok('C.pickerOpen', c.pickerOpen === true, c);
  ok('C.introText', c.text.indexOf('竹篮') >= 0 || c.text.indexOf('本子') >= 0, c.text);
  ok('C.hasNextBtn', c.hasNext === true);
  ok('C.greeted', c.greeted === true);
  ok('C.queueCleared', c.pending === null, c.pending);

  /* ---- D 队列卡死修复 ---- */
  const d = await run(`
    try { UI.actions.fx25IntroNext(); } catch(e){}
    UI10._showing=true; UI10._queue=[];
    Hooks.fire('fx14Event',{title:'TEST-EVENT',lines:['QUEUE-OK']});
    const p=document.getElementById('picker');
    return { open: !p.classList.contains('hidden'), text: p.textContent.slice(0,80), showing: UI10._showing };
  `);
  ok('D.queueUnstuck', d.open === true && d.text.indexOf('QUEUE-OK') >= 0, d);

  /* ---- E 枫哥在农庄林场 ---- */
  const e = await run(`
    try { hideSheets(); } catch(e){}
    FX14.unlock('fengge');
    World.w().scene='grange';
    if (typeof UI5!=='undefined') UI5.hsub='forestry';
    try { UI.renderWorld(true); } catch(err){}
    const sb=document.getElementById('sceneBody');
    const card=sb?sb.querySelector('.fx25-forest-card'):null;
    return {
      card: !!card,
      hasFengge: !!(card && card.textContent.indexOf('枫哥')>=0),
      hasBtn: !!(card && card.querySelector('[data-act="fx25Fengge"]')),
      hidden: !!(card && card.classList.contains('fx21-hidden')),
      dup: sb ? sb.querySelectorAll('.fx25-forest-card').length : 0
    };
  `);
  ok('E.cardShown', e.card === true, e);
  ok('E.hasFengge', e.hasFengge === true);
  ok('E.hasBtn', e.hasBtn === true);
  ok('E.notHiddenByPlacement', e.hidden === false);
  ok('E.noDuplicate', e.dup === 1, e.dup);

  /* ---- F 其它出场事件也被截获 ---- */
  const f = await run(`
    const out={};
    [['yiluo',{onDone:'yiluo'},'L-Y'],['orange95',{onDone:'orange95'},'L-O'],['fengge',{leaves:true},'L-F']].forEach(function(x){
      FX14.toastEvent('T-'+x[0],[x[2]],x[1]);
      out[x[0]] = FX25.ensure().queue.indexOf(x[0])>=0;
    });
    FX14.toastEvent('T-OTHER',['L-X'],{onDone:'sxwedding'});
    const p=document.getElementById('picker');
    out.otherWentToOldQueue = !p.classList.contains('hidden') && p.textContent.indexOf('L-X')>=0;
    return out;
  `);
  ok('F.yiluo', f.yiluo === true, f);
  ok('F.orange95', f.orange95 === true, f);
  ok('F.fengge', f.fengge === true, f);
  ok('F.otherPassThrough', f.otherWentToOldQueue === true, f);

  /* ---- G 无触发暗示（Node 侧） ---- */
  const d21 = fs.readFileSync(path.join(__dirname, '..', 'js', 'data21.js'), 'utf8');
  const w21 = fs.readFileSync(path.join(__dirname, '..', 'js', 'world21.js'), 'utf8');
  const hints = ['第五十','50 次','五十个','九十五','95 个','仓鼠','乐天','枫树满格','橘子数','吃满','解锁条件'];
  const hit = hints.filter(h => d21.indexOf(h) >= 0);
  ok('G.noTriggerHints', hit.length === 0, hit);
  ok('G.noTriggerLogic', w21.indexOf('caibaoToday') < 0 && w21.indexOf('orangeCount') < 0);

  /* ---- H CSS 纪律 ---- */
  const css = fs.readFileSync(path.join(__dirname, '..', 'style25.css'), 'utf8');
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
  ok('H.hasKeyframes', body.indexOf('@keyframes') >= 0);
  ok('H.noOpacityDecl', !/(^|[;{])\s*opacity\s*:/im.test(body));
  ok('H.noFillBoth', !/animation-fill-mode\s*:\s*both/i.test(body) && !/\bboth\b/i.test(body));
  ok('H.noImportant', body.indexOf('!important') < 0);

  ok('Z.noConsoleErrors', errs.length === 0, errs.slice(0, 3));
  console.log('VERIFY24 PASS=' + pass.length + ' FAIL=' + fail.length);
  fail.forEach(x => console.log('  FAIL ' + x));
  console.log('DETAIL=' + JSON.stringify({ A:a, B:b, C:c, D:d, E:e, F:f }, null, 1));
  app.exit(0);
});
