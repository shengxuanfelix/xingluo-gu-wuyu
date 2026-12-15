/* =========================================================
   ui38.js —— FX3.5「网吧」界面层（UI38）
   · 虚拟场景 netcafe：店长七海千秋 + 扫雷
   · 深夜彩蛋：名字是「日向创」时强制播的那一段
   加载位置：js/ui37.js 之后、js/boot.js 之前。
   ========================================================= */
'use strict';

const UI38 = {
  SCENE: 'netcafe',
  flagMode: false,
  _tw: null,
  _beats: null,
  _idx: 0,
  _mood: 'calm',
  _kind: 'egg',

  S(){
    if (typeof FX38 !== 'undefined' && FX38) return FX38;
    return (typeof globalThis !== 'undefined' && globalThis.FX38) ? globalThis.FX38 : null;
  },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[c]));
  },
  txt(k, d){ const S = this.S(); return S ? S.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const S = this.S(); return S ? S.fmt(k, v, d) : (d || ''); },
  coins(){ try { return Math.floor(Number(state.coins || 0)); } catch(e){ return 0; } },
  b(act, label, id, id2, cls){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + this.esc(act) + '"' +
      ' data-id="' + this.esc(id == null ? '' : id) + '"' +
      (id2 === undefined || id2 === '' ? '' : ' data-id2="' + this.esc(id2) + '"') + '>' +
      this.esc(label) + '</button>';
  },
  refresh(){
    let keep = 0;
    try { const b = document.getElementById('sceneBody'); keep = b ? b.scrollTop : 0; } catch(e){ keep = 0; }
    try { if (typeof UI !== 'undefined' && UI) UI.renderWorld(true); } catch(e){}
    try {
      const b2 = document.getElementById('sceneBody');
      if (b2){
        b2.scrollTop = keep;
        if (typeof requestAnimationFrame === 'function')
          requestAnimationFrame(() => {
            const b3 = document.getElementById('sceneBody');
            if (b3) b3.scrollTop = keep;
          });
      }
    } catch(e){}
  },
  toast(s){ try { if (typeof toast === 'function') toast(s); } catch(e){} },
  sound(k){ try { if (typeof Sound !== 'undefined' && Sound) Sound.play(k); } catch(e){} },

  /* ---------------- 立绘注入 ---------------- */
  injectPortraits(){
    const P = (typeof Portrait15 !== 'undefined' && Portrait15) ? Portrait15 : null;
    if (!P || !P.images || !P.faces) return 0;
    const ids = {
      chiaki:      'assets/portraits/chiaki.png',
      chiaki_shy:  'assets/portraits/chiaki_shy.png',
      chiaki_hood: 'assets/portraits/chiaki_hood.png'
    };
    let n = 0;
    Object.keys(ids).forEach(k => {
      if (!P.images[k]){ P.images[k] = ids[k]; n++; }
      if (!P.faces[k]) P.faces[k] = 'assets/portraits/' + k + '_face.png';
      if (P.colors && !P.colors[k]) P.colors[k] = '#E7A6B8';
      if (P.names && !P.names[k]) P.names[k] = '七海千秋';
    });
    return n;
  },
  portraitSrc(ctx){
    const S = this.S();
    const id = S ? S.portraitId(ctx) : 'chiaki';
    return 'assets/portraits/' + id + '.png';
  },
  /* 暗场用透明底那张：米底立绘叠在纯黑上会看成一块方卡 */
  cineSrc(ctx){
    const S = this.S();
    const id = S ? S.portraitId(ctx) : 'chiaki';
    return 'assets/portraits/' + id + '_cine.png';
  },
  portraitHTML(ctx){
    const S = this.S();
    const id = S ? S.portraitId(ctx) : 'chiaki';
    const P = (typeof Portrait15 !== 'undefined' && Portrait15) ? Portrait15 : null;
    if (P && typeof P.frame === 'function'){
      try { return P.frame(id, { label:false, size:'lg' }); } catch(e){}
    }
    return '<div class="fx38-pt-fallback">🎮</div>';
  },

  /* ---------------- 场景头 ---------------- */
  headHTML(){
    const N = (this.D() && this.D().FX38_NANAMI) || {};
    return '<div class="sh-em">🎮</div><div class="sh-txt">' +
      '<div class="sh-t">' + this.esc(this.txt('sceneTitle', '🎮 网吧')) + '</div>' +
      '<div class="sh-d">' + this.esc(N.name || '七海千秋') + ' 看着店 · 🪙 ' + this.coins() + '</div></div>';
  },

  /* ---------------- 柜台 ---------------- */
  counterHTML(){
    const S = this.S(); if (!S) return '';
    const N = (this.D() && this.D().FX38_NANAMI) || {};
    const f = S.ensure();
    const tier = S.tier();
    const ctx = (tier === 'lover' || tier === 'warm') ? 'soft' : 'calm';
    const line = S.talk ? this.lineOfDay() : '';
    const hearts = S.hearts();
    const maxH = Math.floor(S.affMax() / S.perHeart());

    let h = '<div class="card fx38-counter">';
    const badge = (f && f.married) ? this.txt('wifeTag', '♥ 妻子')
      : ((f && f.lover) ? ('♥ ' + this.txt('loverTag', '恋人')) : '');
    h += '<div class="card-t">' + this.esc(this.txt('sceneTitle', '🎮 网吧')) +
      (badge ? '<span class="fx38-tag">' + this.esc(badge) + '</span>' : '') + '</div>';
    h += '<div class="fx38-shop">';
    h += '<div class="fx38-pt">' + this.portraitHTML(ctx) + '</div>';
    h += '<div class="fx38-main">';
    h += '<div class="fx38-name">' + this.esc(N.name || '七海千秋') +
      '<span class="fx38-badge">' + this.esc(N.tagline || '') + '</span></div>';
    h += '<div class="fx38-bio">' + this.esc(N.bio || '') + '</div>';
    h += '<div class="fx38-line">' + this.esc(line) + '</div>';
    h += '<div class="fx38-btns">' +
      this.b('fx38Talk', this.txt('talk', '聊两句'), '', '', 'gold') +
      this.b('fx38Topics', this.txt('topic', '问她'), '', '', '') +
      this.b('fx38GiftOpen', this.txt('gift', '递点东西'), '', '', 'gray') +
      this.b('fx38StoryOpen', '📖 ' + this.txt('storyTitle', '故事'), '', '', '') +
      (S.isMarried() ? this.b('fx38DateOpen', '☕ ' + this.txt('dateTitle', '约她出去'), '', '', 'gold') : '') +
      (S.confessReady() && !S.isMarried() ? this.b('fx38Serious', this.txt('serious', '说点认真的'), '', '', 'gold') : '') +
      (S.canPropose() ? this.b('fx38Propose', '💍 ' + this.txt('propose', '求婚'), '', '', 'gold') : '') +
      '</div>';
    h += '</div></div>';

    /* 她给的两样东西 */
    const keeps = S.keepsakeList().filter(x => S.hasKeepsake(x.id));
    if (keeps.length){
      h += '<div class="fx38-keeps"><span class="fx38-keeps-t">' +
        this.esc(this.txt('keepsakeTitle', '她给的两样东西')) + '</span>';
      keeps.forEach(x => {
        h += '<span class="fx38-keep" title="' + this.esc(x.desc || '') + '">' +
          (x.emoji || '🎁') + ' ' + this.esc(x.name) + '</span>';
      });
      h += '</div>';
    }

    /* 进度 */
    const pg = S.sceneProgress();
    h += '<div class="fx38-prog"><span>📖 ' + pg.story + '/' + pg.storyTotal + '</span>' +
      (S.isMarried() ? '<span>☕ ' + pg.date + '/' + pg.dateTotal + '</span>' : '') + '</div>';

    /* 好感 */
    const pct = Math.round(S.aff() / Math.max(1, S.affMax()) * 100);
    h += '<div class="fx38-aff"><span>' + this.esc(this.txt('affLabel', '好感')) + '</span>' +
      '<div class="fx38-bar"><i style="width:' + pct + '%"></i></div>' +
      '<b>' + S.aff() + '</b><em>' + '♥'.repeat(Math.max(0, Math.min(maxH, hearts))) + '</em></div>';
    h += '</div>';
    return h;
  },
  /* 柜台那句：按心情取池子里的一天一句，不消耗好感 */
  lineOfDay(){
    const S = this.S(); if (!S) return '';
    const pool = S.talkPool();
    if (!pool.length) return '';
    return S.pick(pool, 'home:' + S.day() + ':' + S.tier());
  },

  /* ---------------- 故事 / 约会 ---------------- */
  openScenes(kind){
    const S = this.S(); if (!S) return;
    const U = this.U(); if (!U || typeof U.openPicker !== 'function') return;
    const isDate = kind === 'date';
    const list = isDate ? S.dateList() : S.storyList();
    let h = '<div class="card-d">' +
      this.esc(this.txt(isDate ? 'dateHint' : 'storyHint', '')) + '</div>';
    if (!list.length){
      h += '<div class="fx38-empty">' + this.esc(this.txt('storyLocked', '')) + '</div>';
    } else {
      h += '<div class="fx38-scenes">';
      list.forEach(x => {
        const st = S.sceneState(x.id);
        const cls = st.ok ? '' : (st.done ? ' done' : ' off');
        const note = st.done ? '看过了' : (st.ok ? ('♥ +' + this.num(x.aff, 0)) : (st.msg || ''));
        h += '<div class="fx38-scene' + cls + '">' +
          '<div class="fx38-scene-t"><b>' + this.esc(x.label || '') + '</b>' +
          '<span>' + this.esc(note) + '</span></div>' +
          (st.ok ? '<div class="fx38-scene-b">' + this.b('fx38Scene', '看', x.id, '', 'gold') + '</div>' : '') +
          '</div>';
      });
      h += '</div>';
    }
    U.openPicker((isDate ? '☕ ' : '📖 ') + this.txt(isDate ? 'dateTitle' : 'storyTitle', ''), h);
  },

  /* ---------------- 扫雷 ---------------- */
  mineHTML(){
    const S = this.S(); if (!S) return '';
    const levels = S.mineLevels();
    if (!levels.length) return '';
    const m = S.mine();
    const cur = m ? S.mineLevel(m.id) : null;
    let h = '<div class="card fx38-mine">';
    h += '<div class="card-t">🕹️ ' + this.esc(this.txt('mineTitle', '扫雷')) +
      (cur ? '<span class="fx38-mstat">' + this.esc(this.fmt('mineLeft', { n:S.mineLeft() }, '')) +
        ' · ' + this.esc(this.fmt('mineTime', { t:this.timeTxt(m) }, '')) + '</span>' : '') + '</div>';
    h += '<div class="card-d">' + this.esc(this.txt('mineHint', '')) + '</div>';

    /* 难度 */
    h += '<div class="fx38-btns">';
    levels.forEach(L => {
      const open = S.mineUnlocked(L.id);
      const on = m && m.id === L.id;
      h += '<button class="btn-s' + (on ? ' on' : '') + (open ? '' : ' off') + '"' +
        (open ? ' data-act="fx38MineNew" data-id="' + this.esc(L.id) + '"'
              : ' data-act="fx38MineLocked" data-id="' + this.esc(L.id) + '"') +
        '>' + this.esc(L.name) + ' ' + L.w + '×' + L.h + '</button>';
    });
    h += '</div>';

    if (!m){
      h += '<div class="fx38-empty">' + this.esc(this.fmt('mineFee', { n:S.cfg('seatFee', 5) }, '')) + '</div>';
      h += '</div>';
      return h;
    }

    /* 棋盘 */
    const total = m.w * m.h;
    h += '<div class="fx38-board" style="grid-template-columns:repeat(' + m.w + ',1fr)">';
    for (let i = 0; i < total; i++){
      const isOpen = m.open.indexOf(i) >= 0;
      const isFlag = m.flags.indexOf(i) >= 0;
      const isMine = m.minesAt.indexOf(i) >= 0;
      let cls = 'fx38-cell', body = '';
      if (m.boom && isMine && !isOpen){ cls += ' mine'; body = '💥'; }
      else if (isOpen){
        cls += ' open';
        const n = this.num(m.nums[i], 0);
        if (n > 0){ cls += ' n' + n; body = String(n); }
      } else if (isFlag){ cls += ' flag'; body = '🚩'; }
      else if (m.win && isMine){ cls += ' mine'; body = '💣'; }
      h += '<button class="' + cls + '"' +
        (isOpen || m.win || m.boom ? '' : ' data-act="fx38MineCell" data-id="' + i + '"') +
        '>' + body + '</button>';
    }
    h += '</div>';

    /* 操作条 */
    h += '<div class="fx38-btns fx38-mops">' +
      '<button class="btn-s' + (this.flagMode ? ' on' : '') + '" data-act="fx38MineMode">' +
        this.esc(this.flagMode ? this.txt('mineFlagOn', '🚩 插旗中') : this.txt('mineFlagOff', '⛏️ 翻格')) + '</button>' +
      this.b('fx38MineRestart', this.txt('mineRestart', '重开'), '', '', '') +
      '</div>';

    if (m.win) h += '<div class="fx38-result win">' + this.esc(this.txt('mineWin', '')) + '</div>';
    if (m.boom) h += '<div class="fx38-result lose">' + this.esc(this.txt('mineLose', '')) + '</div>';
    h += '</div>';
    return h;
  },
  timeTxt(m){
    const S = this.S();
    const sec = S ? (m.win || m.boom ? this.num(m.elapsed, 0) : S.mineElapsed(m)) : 0;
    if (!m.started && !m.win && !m.boom) return '--:--';
    const mm = Math.floor(sec / 60), ss = sec % 60;
    return ('0' + mm).slice(-2) + ':' + ('0' + ss).slice(-2);
  },

  /* ---------------- 记录 ---------------- */
  recordHTML(){
    const S = this.S(); if (!S) return '';
    const levels = S.mineLevels();
    const st = S.mineStats();
    let h = '<div class="card fx38-record"><div class="card-t">🏆 记录</div><div class="fx38-rlist">';
    levels.forEach(L => {
      const best = S.mineBest(L.id);
      const mm = Math.floor(best / 60), ss = best % 60;
      h += '<div class="fx38-rrow"><span>' + this.esc(L.name) + '</span>' +
        '<b>' + (best ? ('0' + mm).slice(-2) + ':' + ('0' + ss).slice(-2) : this.esc(this.txt('mineNone', ''))) + '</b></div>';
    });
    h += '</div><div class="card-d">赢 ' + st.wins + ' 局 · 输 ' + st.loses + ' 局 · 一共开台 ' + st.plays + ' 次</div></div>';
    return h;
  },

  netcafeHTML(){
    return this.counterHTML() + this.mineHTML() + this.recordHTML();
  },

  /* ---------------- 进入场景 ---------------- */
  enterNetcafe(){
    const w = (typeof World !== 'undefined' && World.w) ? World.w() : null;
    if (w) w.scene = this.SCENE;
    try { if (typeof World !== 'undefined' && World.visit) World.visit(this.SCENE); } catch(e){}
    try { if (typeof Hooks !== 'undefined' && Hooks.fire) Hooks.fire('sceneSwitch', { id:this.SCENE }); } catch(e){}
    const U = this.U();
    if (U){ U._resetScroll = true; try { U.renderWorld(true); } catch(e){} }
    const S = this.S();
    const f = S ? S.ensure() : null;
    if (f && !f.met) f.met = true;
    /* 名字是「日向创」→ 强制走另一条线 */
    if (S && S.eggReady()) setTimeout(() => { try { this.openEgg(); } catch(e){} }, 320);
  },

  /* ---------------- 彩蛋 ---------------- */
  /* 播片外壳：彩蛋 / 婚礼 / 故事约会 共用 */
  _mountCine(o){
    const old = document.getElementById('fx38Cine');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    this._kind = o.kind || 'egg';
    this._beats = o.beats || [];
    this._idx = -1;
    this._mood = 'calm';
    this._guest = '';
    this._cg = o.cg || 'assets/portraits/chiaki_hug.jpg';
    const host = document.getElementById('app') || document.body;
    const html = '<div class="fx38-cine' + (o.kind === 'wedding' ? ' is-wedding' : '') +
      '" id="fx38Cine" data-act="fx38EggNext">' +
      '<div class="fx38-cine-top"><span>' + this.esc(o.tag || '') + '</span>' +
        (o.canSkip ? '<button class="btn-s fx38-cine-skip" data-act="fx38EggSkip">' +
          this.esc(this.txt('eggSkip', '跳过')) + '</button>' : '') + '</div>' +
      '<div class="fx38-cine-stage">' +
        '<img class="fx38-cine-pt" alt="七海千秋" src="assets/portraits/chiaki_cine.png" />' +
        '<div class="fx38-cine-card"><img alt="" src="" /><span class="fx38-cine-card-nm"></span></div>' +
      '</div>' +
      '<div class="fx38-cine-cg"><img alt="CG" src="' + this.esc(this._cg) + '" /></div>' +
      '<div class="fx38-cine-box">' +
        '<div class="fx38-cine-who"></div>' +
        '<div class="fx38-cine-txt" id="fx38CineTxt"></div>' +
        '<div class="fx38-cine-tip">' + this.esc(this.txt('eggContinue', '点一下继续')) + '</div>' +
      '</div></div>';
    host.insertAdjacentHTML('beforeend', html);
    this.nextBeat();
    return true;
  },
  openEgg(kind){
    const S = this.S(); if (!S) return false;
    const isWed = String(kind) === 'wedding';
    const beats = isWed ? S.weddingScript() : S.eggScript();
    if (!beats.length) return false;
    /* 正片那张是第一次见面的重头戏，留着；后续每次拥抱换成小图 */
    const first = isWed ? false : (S.eggKind() === 'first');
    const cg = isWed ? 'assets/portraits/chiaki_wedding.jpg'
      : (first ? 'assets/portraits/chiaki_hug.jpg' : 'assets/portraits/chiaki_hug_cute.jpg');
    return this._mountCine({
      beats: beats,
      kind: isWed ? 'wedding' : 'egg',
      cg: cg,
      tag: isWed ? this.txt('eggWeddingTag', '网吧 · 门口那盏灯先亮了')
                 : (this.txt('eggSkipTag', '深夜 · 网吧') + ' · 第 ' + (S.eggSeen() + 1) + ' 次'),
      canSkip: isWed ? false : (S.eggSeen() > 0)
    });
  },
  /* 一段故事或一次约会 */
  openScene(id){
    const S = this.S(); if (!S) return false;
    const r = S.openScene(id);
    if (!r.ok){ this.toast(r.msg || ''); return false; }
    this._sceneAff = r.aff;
    this._sceneKind = r.kind;
    this._sceneLabel = r.label || '';
    return this._mountCine({
      beats: r.script,
      kind: 'scene',
      cg: 'assets/portraits/chiaki_hug.jpg',
      tag: r.label || '',
      canSkip: true
    });
  },
  nextBeat(){
    const beats = this._beats;
    if (!beats) return false;
    /* 打字中：先补全，不跳段 */
    const el = document.getElementById('fx38CineTxt');
    if (this._tw && el){
      clearInterval(this._tw); this._tw = null;
      el.textContent = el.getAttribute('data-full') || '';
      return true;
    }
    this._idx++;
    if (this._idx >= beats.length) return this.closeEgg(true);
    const b = beats[this._idx] || {};
    const root = document.getElementById('fx38Cine');
    if (!root) return false;
    const stage = root.querySelector('.fx38-cine-stage');
    const cg = root.querySelector('.fx38-cine-cg');
    const pt = root.querySelector('.fx38-cine-pt');
    const who = root.querySelector('.fx38-cine-who');
    const isCG = b.t === 'cg';
    const isBig = b.t === 'big';
    const who2 = String(b.w || '');
    const isChiaki = who2 === '七海';
    const speakName = isChiaki ? '七海千秋' : who2;
    /* 晟轩 / 伊洛：透明底主体（tools/portrait_cut.py），和七海同一层立绘 */
    const GUEST = {
      '晟轩': 'assets/portraits/shengxuan_cut.png',
      '伊洛': 'assets/portraits/yiluo_cut.png'
    };
    /* 谁站在台上，跟着上一拍走：旁白不换人，七海/日向开口就换回她 */
    if (GUEST[who2]) this._guest = who2;
    else if (who2 === '七海' || who2 === '日向') this._guest = '';
    const guestSrc = (isCG || !this._guest) ? '' : (GUEST[this._guest] || '');
    if (b.m) this._mood = b.m;
    if (cg) cg.style.display = isCG ? 'flex' : 'none';
    if (stage){
      stage.style.display = isCG ? 'none' : 'flex';
      /* 旁白时她还在画面里，只是压暗一点 —— 空舞台看着像加载失败 */
      stage.className = 'fx38-cine-stage' + ((b.t === 'n' || isBig || guestSrc) ? ' dim' : '');
    }
    const card = root.querySelector('.fx38-cine-card');
    if (card) card.style.display = 'none';
    if (pt){
      pt.style.display = 'block';
      pt.className = 'fx38-cine-pt' + (guestSrc ? ' is-guest' : '');
      pt.src = guestSrc || this.cineSrc(this._mood);
    }
    if (who){
      who.textContent = (b.t === 'q' || isBig) ? speakName : '';
      who.style.display = (b.t === 'q' || isBig) ? 'block' : 'none';
    }
    if (el){
      el.className = 'fx38-cine-txt' + (b.t === 'n' ? ' narr' : '') +
        (isCG ? ' cap' : '') + (isBig ? ' big' : '');
      this.typeText(el, isCG ? (b.cap || '') : (b.s || ''));
    }
    return true;
  },
  typeText(el, text){
    if (this._tw){ clearInterval(this._tw); this._tw = null; }
    const full = String(text || '');
    el.setAttribute('data-full', full);
    el.textContent = '';
    if (typeof setInterval !== 'function'){ el.textContent = full; return; }
    let i = 0;
    this._tw = setInterval(() => {
      i += 1;
      el.textContent = full.slice(0, i);
      if (i >= full.length){ clearInterval(this._tw); this._tw = null; }
    }, 26);
  },
  closeEgg(finished){
    const S = this.S();
    const kind = this._kind;
    if (this._tw){ clearInterval(this._tw); this._tw = null; }
    const el = document.getElementById('fx38Cine');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    this._beats = null; this._idx = 0; this._kind = 'egg';
    if (finished && S && kind !== 'wedding'){
      const r = S.eggFinish();
      const got = (r && r.got) || [];
      if (got.length >= 2){
        this.toast('🎁 ' + this.fmt('keepsakeGot', { a:got[0], b:got[1] },
          '她塞给你两样东西。'));
      } else if (got.length === 1){
        this.toast('🎁 ' + this.fmt('keepsakeOne', { a:got[0] }, got[0] + '。'));
      } else {
        this.toast(this.txt('eggToast', ''));
      }
    }
    if (finished && kind === 'wedding') this.toast('💍 ' + this.txt('weddingToast', ''));
    if (finished && kind === 'scene'){
      const aff = this.num(this._sceneAff, 0);
      const key = this._sceneKind === 'date' ? 'dateToast' : 'storyToast';
      this.toast(this.txt(key, '') + (aff > 0 ? '　♥ +' + aff : ''));
    }
    if (finished) this.refresh();
    return true;
  },

  /* ---------------- 弹层：话题 / 送礼 ---------------- */
  openTopics(){
    const S = this.S(); if (!S) return;
    const U = this.U(); if (!U || typeof U.openPicker !== 'function') return;
    let h = '<div class="fx38-pick">';
    S.topicList().forEach(t => {
      h += '<button class="btn-m" data-act="fx38Topic" data-id="' + this.esc(t.id) + '">' +
        this.esc(t.label) + '</button>';
    });
    h += '</div>';
    U.openPicker('💬 问问她', h);
  },
  showTopic(id){
    const S = this.S(); if (!S) return;
    const U = this.U(); if (!U || typeof U.openPicker !== 'function') return;
    const r = S.topic(id);
    if (!r.ok) return;
    let h = '<div class="fx38-pick">';
    r.lines.forEach(x => { h += '<div class="fx38-say">' + this.esc(x) + '</div>'; });
    h += '</div><div class="fx38-pick-foot">' + this.b('reventClose', '嗯', '', '', '') + '</div>';
    U.openPicker('💬 ' + (r.label || ''), h);
  },
  openGift(){
    const S = this.S(); if (!S) return;
    const U = this.U(); if (!U || typeof U.openPicker !== 'function') return;
    const list = S.giftCandidates();
    const left = S.giftLeft();
    let h = '<div class="card-d">今天还能递 ' + left + ' 次。</div>';
    if (!list.length){
      h += '<div class="fx38-empty">' + this.esc(this.txt('giftNone', '')) + '</div>';
    } else {
      h += '<div class="fx38-gifts">';
      list.forEach(x => {
        h += '<div class="fx38-grow"><span>' + x.emoji + '</span>' +
          '<b>' + this.esc(x.name) + '</b><i>×' + x.n + '</i>' +
          this.b('fx38GiftPick', '递过去', x.id, '', 'gold') + '</div>';
      });
      h += '</div>';
    }
    U.openPicker('🎁 递点东西', h);
  },

  /* ---------------- 镇子里的入口卡 ---------------- */
  townCardHTML(){
    let h = '<div class="card fx38-town">';
    h += '<div class="card-t">🎮 ' + this.esc(this.txt('sceneTitle', '🎮 网吧')) + '</div>';
    h += '<div class="card-d">镇口往南一间，门口挂着半旧的灯箱。靠墙那张椅子上总有人抱着掌机，' +
      '屏幕的光打在脸上，一坐就是一晚上。</div>';
    h += '<div class="fx38-btns">' + this.b('fx38GoCafe', '进去坐坐', '', '', 'gold') + '</div>';
    h += '</div>';
    return h;
  },
  patchTownCard(){
    const U = this.U();
    if (!U || typeof U.townHTML !== 'function' || U.townHTML._fx38Wrapped) return false;
    const self = this;
    const prev = U.townHTML, orig = prev.bind(U);
    const wrapped = function(){
      let h = '';
      try { h = orig(); } catch(e){ return ''; }
      try { return h + self.townCardHTML(); } catch(e){ return h; }
    };
    self._keep(wrapped, prev);
    wrapped._fx38Wrapped = true;
    U.townHTML = wrapped;
    return true;
  },

  /* 「全部场景」里也要能被搜到 */
  patchMap(){
    const F = (typeof FX29 !== 'undefined' && FX29) ? FX29 : null;
    if (!F || typeof F.mapEntries !== 'function' || F.mapEntries._fx38Wrapped) return false;
    const self = this;
    const prev = F.mapEntries, orig = prev.bind(F);
    const wrapped = function(){
      const list = orig() || [];
      if (!list.some(e => e && String(e.scene) === self.SCENE)){
        list.push({
          scene: self.SCENE, sub: '', label: '网吧', em: '🎮',
          desc: '靠墙那张椅子，屏幕的光一直亮着。',
          keys: ['网吧', '网咖', '上网', '游戏', '打游戏', '七海', '千秋', '扫雷', '掌机', '店长']
        });
      }
      return list;
    };
    self._keep(wrapped, prev);
    wrapped._fx38Wrapped = true;
    F.mapEntries = wrapped;
    return true;
  },

  /* ---------------- 包装 ---------------- */
  /* 多层包装会吃掉上一层的标记，老回归直接查 _fx29Wrapped，必须继承 */
  _keep(dst, src){
    if (!src || !dst) return dst;
    ['_fx21Wrapped','_fx29Wrapped','_fx30Wrapped','_fx31Wrapped','_fx33','_fx34',
     '_fx35','_fx36Wrapped','_fx37'].forEach(k => { if (src[k] !== undefined) dst[k] = src[k]; });
    return dst;
  },
  patchScene(){
    const U = this.U();
    if (!U || typeof U.renderScene !== 'function' || U.renderScene._fx38Wrapped) return false;
    const self = this;
    const prevScene = U.renderScene, orig = prevScene.bind(U);
    const wrapped = function(){
      let sc = '';
      try { sc = World.w().scene; } catch(e){}
      if (sc !== self.SCENE) return orig();
      const body = document.getElementById('sceneBody');
      if (!body) return orig();
      const keep = this._resetScroll ? 0 : body.scrollTop;
      this._resetScroll = false;
      const head = document.getElementById('sceneHead');
      if (head && typeof setHTML === 'function') setHTML(head, self.headHTML());
      setHTML(body, self.netcafeHTML());
      body.scrollTop = keep;
      if (Array.isArray(this.afterRender)) this.afterRender.forEach(fn => { try { fn(); } catch(e){} });
    };
    self._keep(wrapped, prevScene);
    wrapped._fx38Wrapped = true;
    U.renderScene = wrapped;

    /* 顶栏常驻入口 */
    if (typeof U.renderSceneBar === 'function' && !U.renderSceneBar._fx38Wrapped){
      const prevBar = U.renderSceneBar, ob = prevBar.bind(U);
      const wb = function(){
        ob();
        const bar = document.getElementById('sceneBar');
        if (!bar || bar.querySelector('.fx38-chip')) return;
        /* 追加到末尾会落在可视区外面（条子只有 336px 宽），
           所以紧跟当前场景后面插，一进世界页就看得见 */
        const chip = '<button class="scene-chip fx38-chip" data-act="fx38GoCafe">🎮 网吧</button>';
        const act = bar.querySelector('.scene-chip.active');
        if (act) act.insertAdjacentHTML('afterend', chip);
        else bar.insertAdjacentHTML('afterbegin', chip);
      };
      self._keep(wb, prevBar);
      wb._fx38Wrapped = true;
      U.renderSceneBar = wb;
    }

    /* 只放行 netcafe */
    if (typeof World !== 'undefined' && World.sceneUnlocked && !World.sceneUnlocked._fx38Wrapped){
      const ou = World.sceneUnlocked.bind(World);
      const wu = function(id){ if (String(id) === self.SCENE) return true; return ou(id); };
      wu._fx38Wrapped = true;
      World.sceneUnlocked = wu;
    }

    if (U.actions){
      const og = U.actions.goScene;
      U.actions.goScene = (id) => {
        if (String(id) === self.SCENE){ self.enterNetcafe(); return true; }
        if (typeof og === 'function') return og(id);
        return false;
      };
      const os = U.actions.switchScene;
      if (typeof os === 'function'){
        U.actions.switchScene = (id) => {
          if (String(id) === self.SCENE){ self.enterNetcafe(); return true; }
          return os(id);
        };
      }
    }
    return true;
  },

  /* ---------------- actions ---------------- */
  installActions(){
    if (typeof UI === 'undefined' || !UI.actions) return false;
    const A = UI.actions, self = this, S = this.S();
    const talkToast = (r) => {
      if (!r || !r.ok) return;
      self.toast('💬 ' + r.line + (r.gain ? '　♥ +' + r.gain : ''));
    };
    A.fx38GoCafe = () => self.enterNetcafe();
    A.fx38Talk = () => {
      const r = S.talk();
      if (r.ok){
        talkToast(r);
        self.sound('coin');
      }
      self.refresh();
    };
    A.fx38StoryOpen = () => self.openScenes('story');
    A.fx38DateOpen = () => self.openScenes('date');
    A.fx38Scene = (id) => {
      try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){}
      const ok = self.openScene(id);
      if (!ok) self.refresh();
    };
    A.fx38Topics = () => self.openTopics();
    A.fx38Topic = (id) => self.showTopic(id);
    A.fx38GiftOpen = () => self.openGift();
    A.fx38GiftPick = (id) => {
      const r = S.gift(id);
      if (!r.ok){ self.toast(r.msg || self.txt('giftNone', '')); return; }
      self.toast('🎁 ' + (r.msg || '') + (r.line ? '　' + r.line : ''));
      self.sound('coin');
      try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){}
      self.refresh();
    };
    A.fx38Serious = () => {
      if (!S.confessReady()){ self.toast(self.txt('confessNeed', '')); return; }
      const U = self.U();
      if (!U || typeof U.openPicker !== 'function') return;
      const h = '<div class="fx38-say">她把手里的掌机放下，屏幕还亮着。</div>' +
        '<div class="fx38-say">「……你想说什么？」</div>' +
        '<div class="fx38-pick-foot">' +
        self.b('fx38Confess', self.txt('confessYes', '说'), '', '', 'gold') +
        self.b('reventClose', self.txt('confessNo', '先不说'), '', '', '') + '</div>';
      U.openPicker('💛 说点认真的', h);
    };
    A.fx38Confess = () => {
      const r = S.confess();
      try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){}
      if (!r.ok){ self.toast(r.msg || self.txt('confessNeed', '')); return; }
      self.toast('💛 ' + (r.msg || ''));
      self.sound('level');
      self.refresh();
    };
    A.fx38Propose = () => {
      if (!S.canPropose()){ self.toast(self.txt('proposeNeed', '')); return; }
      const U = self.U();
      if (!U || typeof U.openPicker !== 'function') return;
      const h = '<div class="fx38-say">她把掌机放下，看着你。</div>' +
        '<div class="fx38-say">「……你要说什么？」</div>' +
        '<div class="fx38-pick-foot">' +
        self.b('fx38ProposeYes', self.txt('proposeYes', '说'), '', '', 'gold') +
        self.b('reventClose', self.txt('proposeNo', '等一会儿'), '', '', '') + '</div>';
      U.openPicker('💍 ' + self.txt('propose', '求婚'), h);
    };
    A.fx38ProposeYes = () => {
      const r = S.propose();
      try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){}
      if (!r.ok){ self.toast(r.msg || self.txt('proposeNeed', '')); return; }
      self.openEgg('wedding');
    };
    A.fx38MineNew = (id) => {
      const r = S.mineNew(id);
      if (!r.ok){ self.toast(r.msg || ''); return; }
      self.flagMode = false;
      self.refresh();
    };
    A.fx38MineLocked = (id) => {
      const L = S.mineLevel(id) || {};
      self.toast(self.fmt('mineLocked', { lv:L.unlockLv }, ''));
    };
    A.fx38MineMode = () => { self.flagMode = !self.flagMode; self.refresh(); };
    A.fx38MineRestart = () => {
      const r = S.mineRestart();
      if (!r.ok){ self.toast(r.msg || ''); return; }
      self.flagMode = false;
      self.refresh();
    };
    A.fx38MineCell = (idx) => {
      if (self.flagMode){ S.mineFlag(idx); self.refresh(); return; }
      const r = S.mineReveal(idx);
      if (r && r.boom){ self.toast('💥 ' + self.txt('mineLose', '')); self.sound('error'); }
      else if (r && r.win){ self.toast('🏆 ' + self.txt('mineWin', '')); self.sound('level'); }
      self.refresh();
    };
    A.fx38EggNext = () => self.nextBeat();
    A.fx38EggSkip = () => self.closeEgg(true);
    return true;
  },

  init(){
    const r = { portrait:0, scene:false, town:false, map:false, actions:false };
    try { r.portrait = this.injectPortraits(); } catch(e){ console.error('[ui38 portrait]', e); }
    try { r.scene = this.patchScene(); } catch(e){ console.error('[ui38 scene]', e); }
    try { r.town = this.patchTownCard(); } catch(e){ console.error('[ui38 town]', e); }
    try { r.map = this.patchMap(); } catch(e){ console.error('[ui38 map]', e); }
    try { r.actions = this.installActions(); } catch(e){ console.error('[ui38 actions]', e); }
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI38 = UI38;

try { UI38.init(); } catch(e){ try { console.error('[ui38 init]', e); } catch(e2){} }
