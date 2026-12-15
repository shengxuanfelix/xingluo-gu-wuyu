/* =========================================================
   ui13.js —— FX1.6 界面层（山谷社区 / 深渊纪念柜 / 排版修复 / 真实立绘头像）
   ---------------------------------------------------------
   加载位置：world13.js 之后、boot.js 之前。
   全部走增量注册（UI.sceneRenderers / headRenderers / actions /
   afterRender / Hooks），不删除任何旧渲染分支。
   ========================================================= */
'use strict';

const UI13 = {
  /* ---------------- 工具 ---------------- */
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  card(title, inner, cls){
    return '<div class="card ' + (cls || '') + '"><div class="card-t">' + title + '</div>' + inner + '</div>';
  },
  btn(act, label, id, id2, cls){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + act + '"' +
      (id !== undefined ? ' data-id="' + this.esc(id) + '"' : '') +
      (id2 !== undefined ? ' data-id2="' + this.esc(id2) + '"' : '') + '>' + label + '</button>';
  },
  bar(pct, cls){
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    return '<div class="prog fx-bar ' + (cls || '') + '" style="--fx-bar:' + p.toFixed(1) + '%">' +
      '<i style="width:' + p.toFixed(1) + '%"></i></div>';
  },
  F(){ return (typeof FX16 !== 'undefined') ? FX16 : null; },
  toast(m){ try { if (typeof toast === 'function') toast(m); } catch(e){} },
  sound(n){ try { if (typeof Sound !== 'undefined') Sound.play(n); } catch(e){} },
  refresh(force){ try { UI.renderWorld(!!force); } catch(e){} },
  gain(t, k){
    try { if (typeof FX !== 'undefined' && FX.gain) FX.gain(t, k); } catch(e){}
  },
  open(title, html){
    try { UI.openPicker(title, html); } catch(e){}
  },

  /* =========================================================
     一、社区中心
     ========================================================= */
  head(){
    const F = this.F();
    if (!F) return '';
    const f = F.ensure();
    const lv = F.levelOf(f.points);
    const nx = F.nextLevel();
    const pct = nx ? ((f.points - lv.need) / Math.max(1, nx.need - lv.need) * 100) : 100;
    return '<div class="scene-head-inner"><span class="sh-em">🏘️</span>' +
      '<div class="sh-main"><div class="sh-t">社区中心 ' +
        '<span class="ct-x">Lv.' + lv.lv + ' · ' + this.esc(lv.name) + '</span></div>' +
        '<div class="sh-d">' + this.esc(F.cfg().tagline || '') + '</div>' +
        '<div class="fx16-lvbar">' + this.bar(pct) +
        '<span>' + f.points + (nx ? ' / ' + nx.need : ' · 已满') + '</span></div></div>' +
      '<div class="sh-r">🏘️ ' + this.esc(lv.emoji) + '</div></div>';
  },

  html(){
    const F = this.F();
    if (!F) return this.card('⚠️ 社区不可用', '<div class="card-d">规则层未加载（world13.js）。</div>');
    let html = '';
    html += this.postsCard();
    html += this.wishCard();
    html += this.boardCard();
    html += this.wallCard();
    html += this.memoryCard();
    return html;
  },

  postsCard(){
    const F = this.F();
    const list = F.posts();
    let h = '<div class="card-d">公告板今天贴了 ' + list.length + ' 张。点赞一次 +2 社区值，同一条一天只能点一次。</div>' +
      '<div class="fx16-posts">';
    list.forEach(p => {
      const liked = F.likedToday(p.id);
      h += '<div class="fx16-post' + (liked ? ' liked' : '') + '">' +
        '<span class="fx16p-em">' + this.esc(p.emoji || '📌') + '</span>' +
        '<div class="fx16p-main"><div class="fx16p-top"><b>' + this.esc(p.who) + '</b>' +
          '<span class="pill">' + this.esc(p.tag) + '</span></div>' +
          '<div class="fx16p-tx">' + this.esc(p.text) + '</div></div>' +
        '<button class="fx16p-like" data-act="fx16Like" data-id="' + this.esc(p.id) + '"' +
          (liked ? ' disabled' : '') + ' title="点个赞">' + (liked ? '✅' : '👍') + '</button>' +
        '</div>';
    });
    h += '</div>';
    return this.card('📌 邻里动态 <span class="ct-x">第 ' + ((typeof state !== 'undefined' && state) ? state.day : 1) + ' 天</span>', h);
  },

  wishCard(){
    const F = this.F();
    const wishes = F.weekWishes();
    if (!wishes.length) return '';
    let h = '<div class="card-d">每周一换三条，做完了记得回来领。周结算不做惩罚，只是板子会换新的。</div>';
    wishes.forEach(w => {
      const st = F.wishState(w);
      const pct = st.need ? (st.have / st.need * 100) : 0;
      h += '<div class="fx16-wish' + (st.claimed ? ' done' : '') + '">' +
        '<div class="fx16w-top"><b>' + this.esc(w.name) + '</b>' +
          '<span class="ct-x">' + st.have + '/' + st.need + '</span></div>' +
        '<div class="fx16w-d">' + this.esc(w.desc) + ' · 奖励 ' + (w.reward.points || 0) + ' 社区值 + ' + (w.reward.coins || 0) + '🪙</div>' +
        this.bar(pct) +
        '<div class="fx16w-act">' +
          (st.claimed ? '<span class="pill">已领取</span>'
            : (st.done ? this.btn('fx16Claim', '领取', w.id, undefined, 'gold')
                       : '<span class="pill warn">还差 ' + Math.max(0, st.need - st.have) + '</span>')) +
        '</div></div>';
    });
    return this.card('🧾 本周心愿', h);
  },

  boardCard(){
    const F = this.F();
    const rows = F.board();
    let h = '<div class="card-d">榜单只看社区值，不含金币。名次没有奖励，只是让人知道你在这儿。</div>' +
      '<div class="fx16-board">';
    rows.forEach((r, i) => {
      h += '<div class="fx16b-row' + (r.me ? ' me' : '') + '">' +
        '<span class="fx16b-n">' + (i + 1) + '</span>' +
        '<span class="fx16b-em">' + r.emoji + '</span>' +
        '<span class="fx16b-name">' + this.esc(r.name) + '</span>' +
        '<span class="fx16b-score">' + r.score + '</span></div>';
    });
    h += '</div>';
    return this.card('🏅 贡献榜', h);
  },

  wallCard(){
    const F = this.F();
    const all = F.wall();
    const unlocked = all.filter(x => x.unlocked).length;
    let h = '<div class="card-d">社区中心后墙钉着一排木牌，名字有新有旧。不是每个人都被划掉过，也不是每个被划掉的人都走了。</div>' +
      '<div class="fx16-wall">';
    all.forEach(x => {
      const w = x.w;
      h += x.unlocked
        ? '<div class="fx16-wall-row"><span class="fx16wl-n">' + this.esc(w.name) + '</span>' +
          '<span class="pill' + (w.mark === '被划掉' ? ' warn' : '') + '">' + this.esc(w.mark) + '</span>' +
          '<div class="fx16wl-t">' + this.esc(w.text) + '</div></div>'
        : '<div class="fx16-wall-row locked"><span class="fx16wl-n">？？？</span>' +
          '<span class="pill">社区 Lv.' + (all.indexOf(x) + 1) + ' 才开</span></div>';
    });
    h += '</div>';
    return this.card('🪨 墙上的名字 <span class="ct-x">' + unlocked + '/' + all.length + '</span>', h, 'fx16-wall-card');
  },

  /* 深渊纪念柜（社区与深渊场景各出现一次） */
  memoryCard(){
    const F = this.F();
    if (!F) return '';
    const list = F.abyssMem();
    if (!list.length) return '';
    const got = F.memCount();
    let h = '<div class="card-d">' + this.esc(F.memCfg().intro || '') +
      ' 拿到 ' + got + '/' + list.length + '。</div><div class="fx16-mem">';
    list.forEach(x => {
      const it = x.item;
      h += '<div class="fx16-mem-cell' + (x.got ? ' on' : '') + '" title="' + this.esc(x.got ? (it.desc || it.text || '') : '还没拿到') + '">' +
        '<span class="fx16m-em">' + (x.got ? it.emoji : '❔') + '</span>' +
        '<span class="fx16m-n">' + (x.got ? this.esc(it.name) : '还没拿到') + '</span></div>';
    });
    h += '</div>' + (got >= list.length
      ? '<div class="card-d">🕳️ 全部纪念品都收齐了。柜子最下面那格还空着，留着放别的东西。</div>'
      : '<div class="card-d">每往下三层会多一件。打通第 12 层额外给两件。</div>');
    return this.card('🎖 深渊纪念柜 <span class="ct-x">' + got + '/' + list.length + '</span>', h, 'fx16-mem-card');
  },

  /* =========================================================
     二、动作
     ========================================================= */
  like(id){
    const F = this.F();
    const r = F.likePost(id);
    if (!r.ok){ this.toast('✅ ' + r.msg); return; }
    this.sound('click');
    this.toast('👍 点了个赞 · 社区值 +' + r.points);
    this.refresh(true);
  },
  claim(id){
    const F = this.F();
    const r = F.claimWish(id);
    if (!r.ok){ this.toast('⚠️ ' + r.msg); this.sound('error'); return; }
    this.gain('🧾 心愿完成 +' + (r.reward.points || 0), 'event');
    this.refresh(true);
  },
  openBoard(){
    const F = this.F();
    const rows = F.board();
    let h = '<div class="card-d">社区值来自：邻里动态点赞、本周心愿、以及每一次下潜。</div><div class="fx16-board big">';
    rows.forEach((r, i) => {
      h += '<div class="fx16b-row' + (r.me ? ' me' : '') + '"><span class="fx16b-n">' + (i + 1) + '</span>' +
        '<span class="fx16b-em">' + r.emoji + '</span><span class="fx16b-name">' + this.esc(r.name) + '</span>' +
        '<span class="fx16b-score">' + r.score + '</span></div>';
    });
    h += '</div>';
    this.open('🏅 贡献榜', h);
  },

  /* =========================================================
     三、排版修复：相处进度块不再塞进 flex 行
     ---------------------------------------------------------
     FX1.5 的 appendBondLines 会把进度块 append 进 .row / .fxn-b /
     .stage-card，把 flex 子项挤成 0 宽 —— 表现就是「今日舞台」
     整块变成竖排、广场行被撑到 60px 高。这里整体替换为
     「插在该行之后的整块」，任何情况下都不作为 flex 子项参与挤压。
     ========================================================= */
  bondEl(id, kind){
    const F = this.F();
    if (!F || typeof F.affinityText !== 'function') return null;
    const pct = F.affinityProgress(id, kind);
    const d = document.createElement('div');
    d.className = 'fx15-bond-line-inline';
    d.setAttribute('data-extra', 'fx15-bond');
    d.setAttribute('data-bond-for', String(id));
    d.innerHTML = '<span class="fx15-bond-t">💞 ' + this.esc(F.affinityText(id, kind)) + '</span>' +
      this.bar(pct);
    return d;
  },
  appendBondLines(){
    const F = this.F();
    const body = document.getElementById('sceneBody');
    if (!F || !body || typeof F.bondIds !== 'function') return;
    const D = (typeof DATA !== 'undefined') ? DATA : {};
    const roster = [];
    (D.ROMANCE || []).forEach(x => { if (x && x.id) roster.push({ id:String(x.id), kind:'npc' }); });
    (D.DIVAS || []).forEach(x => { if (x && x.id) roster.push({ id:String(x.id), kind:'diva' }); });
    (D.FX14_NPCS || []).forEach(x => { if (x && x.id) roster.push({ id:String(x.id), kind:'egg' }); });
    try {
      const C = F.xianglingCfg ? F.xianglingCfg() : null;
      if (C && C.id) roster.push({ id:String(C.id), kind:'xiangling' });
    } catch(e){}
    try {
      F.bondIds().forEach(x => { if (!roster.some(r => r.id === x.id)) roster.push({ id:x.id, kind:x.kind }); });
    } catch(e){}

    roster.forEach(x => {
      if (!/^[a-zA-Z0-9_\-]+$/.test(x.id)) return;
      let a = null;
      try { a = body.querySelector('[data-id="' + x.id + '"]'); } catch(e){ return; }
      if (!a) return;
      if (body.querySelector('[data-bond-for="' + x.id + '"]')) return;
      const el = this.bondEl(x.id, x.kind);
      if (!el) return;

      /* 1) 今日舞台：整块插在卡片下面，绝不作为 .stage-card 的第 4 个子项 */
      const stage = a.closest ? a.closest('.stage-card') : null;
      if (stage && stage.parentNode){ stage.parentNode.insertBefore(el, stage.nextSibling); return; }

      /* 2) 列表行：插在 .row（或紧跟其后的 .r-sub）之后 */
      const row = a.closest ? a.closest('.row') : null;
      if (row && row.parentNode){
        let anchor = row;
        const nx = row.nextElementSibling;
        if (nx && nx.classList && nx.classList.contains('r-sub')) anchor = nx;
        anchor.parentNode.insertBefore(el, anchor.nextSibling);
        return;
      }

      /* 3) 歌姬卡 / 新面孔卡：块级容器内追加，容器自带 min-width:0 */
      const blk = a.closest ? (a.closest('.dv-main') || a.closest('.fxn-m') || a.closest('.fx15-rel-row')) : null;
      if (blk){ blk.appendChild(el); return; }

      /* 4) 其他：退到最近的 .card 末尾 */
      const c = a.closest ? a.closest('.card') : null;
      if (c) c.appendChild(el);
    });
  },

  /* =========================================================
     四、真实立绘 → 头像层
     ---------------------------------------------------------
     不替换原 SVG，只在其上叠一张圆形裁切的真实立绘；
     图片加载失败自动移除，绝不出现空白框。
     ========================================================= */
  photoTag(id){
    if (typeof Portrait15 === 'undefined' || !Portrait15 || typeof Portrait15.hasImage !== 'function') return '';
    if (!Portrait15.hasImage(id)) return '';
    const src = (typeof Portrait15.faceOf === 'function') ? Portrait15.faceOf(id) : Portrait15.images[id];
    if (!src) return '';
    return '<img class="dva-img" src="' + this.esc(src) + '" alt="" aria-hidden="true" decoding="async" ' +
      'onload="this.classList.add(\'is-ready\')" onerror="this.parentNode.removeChild(this)">';
  },
  wrapAvatar(html, id){
    if (typeof html !== 'string' || html.indexOf('class="dva"') < 0) return html;
    const tag = this.photoTag(id);
    if (!tag) return html;
    const i = html.lastIndexOf('</span>');
    if (i < 0) return html;
    return html.slice(0, i) + tag + html.slice(i);
  },
  patchAvatars(){
    if (typeof UI9 === 'undefined' || UI9._fx16Avatar) return;
    const self = this;
    const origA = UI9.avatar.bind(UI9);
    UI9.avatar = function(id, size){ return self.wrapAvatar(origA(id, size), String(id)); };
    const origS = UI9.sxAvatar.bind(UI9);
    UI9.sxAvatar = function(size){ return self.wrapAvatar(origS(size), 'shengxuan'); };
    UI9._fx16Avatar = true;
    /* UI6 / UI7 / UI8 在 ui9.js 里已被指向 UI9，无需重复覆盖 */
  },

  /* =========================================================
     五、深渊场景补丁：纪念柜 + 里程碑
     ========================================================= */
  patchAbyss(){
    if (typeof UI10 === 'undefined' || UI10._fx16Patched) return;
    const self = this;
    const orig = UI10.abyssHTML.bind(UI10);
    UI10.abyssHTML = function(){
      let h = orig();
      try {
        let inBattle = false;
        try { inBattle = !!(typeof FX14 !== 'undefined' && FX14.abyss().inBattle); } catch(e){}
        if (inBattle){ UI10._lastAbyssHTML = h; return h; }
        const F = self.F();
        if (F && typeof F.memoryCard !== 'function'){
          /* 用 ui13 自己的纪念柜，避免与 ui10 的卡片重复 */
        }
        h += self.memoryCard();
      } catch(e){ console.error('[fx16 abyssHTML]', e); }
      return h;
    };
    UI10._fx16Patched = true;
  },

  /* 矿洞底部补一张「裂隙」入口，让没逛过地图的人也能发现深渊 */
  mineEntry(){
    const body = document.getElementById('sceneBody');
    if (!body || body.querySelector('[data-extra="fx16-mine-entry"]')) return;
    const W = (typeof World !== 'undefined') ? World : null;
    if (!W) return;
    const ok = W.sceneUnlocked('abyss');
    const d = document.createElement('div');
    d.setAttribute('data-extra', 'fx16-mine-entry');
    d.className = 'fx16-mine-entry';
    d.innerHTML = '<div class="card-t">🕳️ 矿洞深处 · 一道裂隙</div>' +
      '<div class="card-d">' + (ok
        ? '铁轨尽头有一道不往下挖就进不去的缝。风是从里面吹出来的，带着一点温。'
        : '铁轨尽头有一道缝，黑得看不见底。要先把矿洞挖开才敢靠过去。') + '</div>' +
      '<div class="fx16-acts">' +
        (ok ? this.btn('switchScene', '🕳️ 下到谷底深渊', 'abyss', undefined, 'gold')
            : '<span class="pill warn">' + this.esc(W.reqText('ch:2')) + '</span>') +
      '</div>';
    body.appendChild(d);
  },

  /* =========================================================
     六、注册
     ========================================================= */
  init(){
    const self = this;
    if (typeof UI === 'undefined') return;
    try { this.patchAvatars(); } catch(e){ console.error('[fx16 avatars]', e); }
    try { this.patchAbyss(); } catch(e){ console.error('[fx16 abyss]', e); }

    /* 场景 / 头部 */
    UI.headRenderers.community = () => this.head();
    UI.sceneRenderers.community = () => this.html();

    /* 覆盖 FX1.5 的相处进度注入（排版修复） */
    if (typeof UI12 !== 'undefined') UI12.appendBondLines = function(){ return self.appendBondLines(); };

    /* 动作 */
    const A = UI.actions;
    A.fx16Like   = (id) => this.like(id);
    A.fx16Claim  = (id) => this.claim(id);
    A.fx16Board  = () => this.openBoard();
    A.fx16Mem    = () => this.open('🎖 深渊纪念柜', this.memoryCard());

    /* afterRender：矿洞入口 / 相处进度 / 社区常驻按钮 */
    UI.afterRender.push(() => {
      try {
        const scene = (World.w() || {}).scene;
        if (scene === 'mine') self.mineEntry();
      } catch(e){}
      try { self.appendBondLines(); } catch(e){ console.error('[fx16 bond]', e); }
      try { self.patchHudEntry(); } catch(e){}
    });

    if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
      Hooks.on('loaded', () => { setTimeout(() => { try { self.appendBondLines(); } catch(e){} }, 60); });
    }
  },

  /* FX1.5 的 💞 是绝对定位浮在 HUD 上的，会挡住时钟；
     FX1.6 把它收进状态栏（index.html 里的 #hudRelations），旧节点隐藏。 */
  patchHudEntry(){
    const el = document.getElementById('fx15HudEntry');
    if (el && !el.classList.contains('hidden')) el.classList.add('hidden');
    const btn = document.getElementById('hudRelations');
    if (btn && !btn.getAttribute('data-act')) btn.setAttribute('data-act', 'fx15Relations');
  }
};

UI13.init();
