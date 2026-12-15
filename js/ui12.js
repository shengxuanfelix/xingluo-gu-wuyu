/* =========================================================
   ui12.js —— FX1.5 界面层（全增量注册，不改动任何旧文件）
   ---------------------------------------------------------
   加载位置：js/world12.js 之后、js/boot.js 之前。
   通过 UI.sceneRenderers / UI.headRenderers / UI.actions /
   UI.afterRender / Hooks 挂载；所有新增 action 键名统一 fx15 前缀。
   依赖 FX15（world12.js），缺失时全部降级，不抛异常、不白屏。
   ========================================================= */
'use strict';

const UI12 = {
  _drainRetries: 0,

  /* ---------------- 基础工具（与 ui.js 同契约） ---------------- */
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  card(title, inner, cls){
    return '<div class="card ' + (cls || '') + '"><div class="card-t">' + title + '</div>' + inner + '</div>';
  },
  btn(act, label, id, id2, cls, disabled){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + act + '"' +
      (id !== undefined ? ' data-id="' + this.esc(id) + '"' : '') +
      (id2 !== undefined ? ' data-id2="' + this.esc(id2) + '"' : '') +
      (disabled ? ' disabled' : '') + '>' + label + '</button>';
  },
  bar(pct){
    const p = Math.max(0, Math.min(100, this.n(pct)));
    return '<div class="prog fx-bar" style="--fx-bar:' + p.toFixed(1) + '%"><i style="width:' + p.toFixed(1) + '%"></i></div>';
  },
  n(v){ const x = Number(v); return isFinite(x) ? x : 0; },
  F(){ return (typeof FX15 !== 'undefined' && FX15) ? FX15 : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : {}; },
  W(){ const F = this.F(); return F ? F.world() : null; },
  U(){ const F = this.F(); return F ? F.ui() : ((typeof UI !== 'undefined' && UI) ? UI : null); },
  toast(msg){ try { if (typeof toast === 'function') toast(msg); } catch(e){} },
  hide(){ try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){} },
  refresh(force){
    const U = this.U();
    if (U && typeof U.renderWorld === 'function'){ try { U.renderWorld(!!force); } catch(e){} }
  },
  fx(){
    return (typeof FX !== 'undefined' && FX) ? FX : null;
  },
  gain(text, kind){
    const fx = this.fx();
    if (fx && typeof fx.gain === 'function'){ try { fx.gain(text, kind); } catch(e){} }
  },
  inv(id){
    const W = this.W();
    if (!W || typeof W.inv !== 'function') return 0;
    try { return W.inv(id) || 0; } catch(e){ return 0; }
  },
  typeInto(el){
    const fx = this.fx();
    if (el && fx && typeof fx.typeInto === 'function'){ try { fx.typeInto(el); } catch(e){} }
  },

  /* =========================================================
     A1. 餐厅头：包装 UI.headRenderers.diner，升级标题 + 副标题
     ========================================================= */
  patchHead(){
    const U = this.U();
    if (!U || !U.headRenderers || typeof U.headRenderers.diner !== 'function') return;
    const prev = U.headRenderers.diner;
    const self = this;
    U.headRenderers.diner = function(){
      let h = '';
      try { h = prev ? prev() : ''; } catch(e){ h = ''; }
      const F = self.F();
      const R = F ? F.restaurantCfg() : { name:'星洛谷餐厅', desc:'' };
      const name = R.name || '星洛谷餐厅';
      const desc = R.desc || '谷口那间空屋改的，灶台自己砌，后院种着辣椒。';
      if (!h){
        return '<span class="sh-em">🍜</span>' +
          '<div style="min-width:0;flex:1"><div class="sh-t">' + self.esc(name) + '</div>' +
          '<div class="sh-d">' + self.esc(desc) + '</div></div>' +
          '<span class="sh-v">FX8.0</span>';
      }
      h = h.replace(/<div class="sh-t">[\s\S]*?<\/div>/,
        '<div class="sh-t">' + self.esc(name) + ' <span class="fx15-hd-chip">FX8.0</span></div>');
      h = h.replace(/<div class="sh-d">[\s\S]*?<\/div>/, m =>
        m + '<div class="fx15-hd-sub">' + self.esc(desc) + '</div>');
      return h;
    };
  },

  /* =========================================================
     A2. 餐厅场景：包装（不是覆盖）UI.sceneRenderers.diner
         前插「餐厅前台」，后追加三块；保留 ui3.js + ui10.js 全部输出
     ========================================================= */
  patchDiner(){
    const U = this.U();
    if (!U || !U.sceneRenderers || typeof U.sceneRenderers.diner !== 'function') return;
    const prev = U.sceneRenderers.diner;
    const self = this;
    U.sceneRenderers.diner = function(){
      let orig = '';
      try { orig = prev ? prev() : ''; } catch(e){ orig = ''; }
      return self.frontDeskHTML() + orig +
             self.menuHTML() + self.chefHTML() + self.peopleHTML();
    };
  },

  frontDeskHTML(){
    const F = this.F();
    const R = F ? F.restaurantCfg() : { name:'星洛谷餐厅', desc:'谷口那间空屋改的。' };
    const rname = R.name || '星洛谷餐厅';   /* 餐厅名必须出现在 scene HTML 里，不能只在 head */
    const openLine = F ? F.text('restaurant_open', '门口木牌挂上了，锅先烧着，菜单还没写完。') : '';
    const C = F ? F.xianglingCfg() : null;
    const accent = (C && C.color) || '#E8792B';
    /* 映射 art-director 的 .art-reception-card / .art-rc-title / .art-rc-sub，
       顶部应援色细条由内联 --art-accent 驱动；副文允许 2~3 行，不裁字 */
    return '<div class="card fx15-card fx15-front-card art-reception-card" style="--art-accent:' +
        this.esc(accent) + '">' +
      '<div class="card-t art-rc-title">🏮 ' + this.esc(rname) + ' · 餐厅前台</div>' +
      '<div class="art-rc-sub">' + this.esc(R.desc || '') + '</div>' +
      '<div class="fx15-front"><div class="fx15-front-em">🍜</div>' +
      '<div class="fx15-front-main">' +
        '<div class="card-d fx15-note">' + this.esc(openLine) + '</div>' +
        '<div class="fx15-acts">' +
          this.btn('fx15Relations', '💞 关系 · 相处进度', undefined, undefined, 'gold') +
          this.btn('fx15Friends', '🗣 聊聊朋友们') +
        '</div>' +
      '</div></div></div>';
  },

  menuHTML(){
    const D = this.D(), F = this.F(), U = this.U();
    if (!D.dishById || !F) return '';
    const R = F.restaurantCfg();
    const ids = ['dish_caibao'];
    (D.FX14_FOOD_IDS || []).forEach(x => { if (ids.indexOf(x) < 0) ids.push(x); });
    const hasEat = !!(U && U.actions && U.actions.fx14Eat);
    const hasGift = !!(U && U.actions && U.actions.fx14GiftFood);
    let h = '<div class="card-d">' + this.esc(R.menuNote || '菜单每天换一页。') + '</div><div class="fx15-menu">';
    ids.forEach(id => {
      let d = null;
      try { d = D.dishById(id); } catch(e){}
      if (!d) return;
      h += '<div class="fx15-dish art-dish-card">' +
        '<span class="fx15-dish-em art-dish-thumb art-dish-thumb-icon">' + F.dishIcon(d) + '</span>' +
        '<div class="fx15-dish-m"><b class="art-dish-name">' + this.esc(d.name) + '</b>' +
          '<span class="art-dish-price">' + this.n(d.price) + '🪙 · +' + this.n(d.stamina) + ' 体力 · 持有 ' + this.inv(id) + '</span></div>' +
        '<div class="fx15-dish-b">' +
          this.btn('fx15BuyDish', '买下', id, undefined, 'gold') +
          (hasEat ? this.btn('fx14Eat', '吃', id) : '') +
          (hasGift ? this.btn('fx14GiftFood', '送', id) : '') +
        '</div></div>';
    });
    h += '</div>';
    return this.card('📋 今日菜单 · 可直接购买', h, 'fx15-card');
  },

  chefHTML(){
    const F = this.F();
    if (!F) return '';
    const C = F.xianglingCfg();
    const id = C.id || 'xiangling';
    const b = F.bond(id, 'xiangling');
    const pct = F.affinityProgress(id, 'xiangling');
    const cfg = F.affinityCfg();
    const pts = Math.min(this.n(b.pts), cfg.needPerHeart);
    /* 显式传 size:'sm'：art-pt-frame 不继承 .fxd-portrait 的旧尺寸规则 */
    const pt = F.portrait(id, { label:false, size:'sm' });
    const R = F.restaurantCfg();
    const name = C.name || '香菱';
    const accent = C.color || '#E8792B';
    let h = '<div class="fx15-chef art-aff-card" style="--art-accent:' + this.esc(accent) + '">' +
      (pt ? '<div class="fx15-chef-pt art-story-portrait">' + pt + '</div>' : '') +
      '<div class="fx15-chef-main">' +
        '<div class="art-aff-head">' +
          '<span class="art-aff-name">' + this.esc(name) + '</span>' +
          '<span class="art-aff-tag">主厨 · 可攻略</span>' +
          '<span class="art-aff-heart">💛 ' + this.n(b.hearts) + ' 心</span>' +
        '</div>' +
        '<div class="card-d">' + this.esc(C.bio || '') + '</div>' +
        (R.chefNote ? '<div class="card-d fx15-note">「' + this.esc(R.chefNote) + '」</div>' : '') +
        '<div class="fx15-bond-line"><span>💛 ' + this.n(b.hearts) + ' 心</span>' +
          '<span>' + this.esc(F.affinityText(id, 'xiangling')) + '</span></div>' +
        /* 数值三重编码：可见心数 + 可见相处值 x/y + 可见百分比，不只靠颜色条 */
        '<div class="art-aff-bar"><div class="art-aff-bar-fill" style="--art-progress:' + pct.toFixed(1) + '%"></div></div>' +
        '<div class="art-aff-bar-scale"><span>' + this.esc(cfg.label) + ' ' + pts + '/' + cfg.needPerHeart + '</span>' +
          '<span>' + Math.round(pct) + '%</span></div>' +
        '<div class="fx15-acts">' +
          this.btn('fx15XianglingChat', '💬 聊两句') +
          this.btn('fx15XianglingGift', '🎁 送份吃的') +
          this.btn('fx15XianglingDate', '💐 坐一会儿') +
          this.btn('fx15XianglingStory', '📖 专属剧情') +
        '</div>' +
      '</div></div>';
    return this.card('🍳 主厨香菱', h, 'fx15-card');
  },

  peopleHTML(){
    const F = this.F();
    if (!F) return '';
    const C = F.xianglingCfg();
    const R = F.restaurantCfg();
    let h = '<div class="card-d">饭点一过凳子还留着，谁坐下都能添一双筷子。</div><div class="fx15-people">';
    h += '<div class="fx15-person"><span class="fx15-p-em">' + this.esc(C.emoji || '🍳') + '</span>' +
      '<div class="fx15-p-m"><b>' + this.esc(C.name || '香菱') + '</b>' +
      '<span>灶台后面那个人 · ' + this.esc(C.role || '主厨') + '</span></div></div>';
    if (F.caibaoUnlocked()){
      const join = Array.isArray(R.caibaoJoin) && R.caibaoJoin.length
        ? R.caibaoJoin[0]
        : F.text('restaurant_caibao', '菜包姑娘把竹篮搁在灶边，掀开布，数了一遍。');
      h += '<div class="fx15-person"><span class="fx15-p-em">🥬</span>' +
        '<div class="fx15-p-m"><b>菜包姑娘</b><span>' + this.esc(String(join)) + '</span></div>' +
        '<div class="fx15-p-b">' + this.btn('fx15CaibaoTalk', '💬 说两句', undefined, undefined, 'gold') + '</div></div>';
    } else {
      h += '<div class="fx15-person locked"><span class="fx15-p-em">❔</span>' +
        '<div class="fx15-p-m"><b>还有个位置空着</b><span>听说要吃够五十个菜包，她才肯来。</span></div></div>';
    }
    h += '</div>';
    return this.card('🪑 在店里的人', h, 'fx15-card');
  },

  /* =========================================================
     A3. 菜品购买：扣金币 → World.add → 即时 save()
     ========================================================= */
  buyDish(id){
    const D = this.D(), F = this.F(), W = this.W(), U = this.U();
    if (!F || !W || typeof id !== 'string' || !id) return;
    let d = null;
    try { d = D.dishById ? D.dishById(id) : null; } catch(e){}
    if (!d){ this.toast('没有这道菜'); return; }
    if (typeof state === 'undefined' || !state){ this.toast('还没读档'); return; }
    const price = this.n(d.price);
    if (state.coins < price){ this.toast('🪙 金币不够'); try { F.sound('error'); } catch(e){} return; }
    state.coins -= price;
    try { W.add(id, 1); } catch(e){ state.coins += price; this.toast('⚠️ 背包放不下'); return; }
    if (typeof W.discover === 'function'){ try { W.discover(id); } catch(e){} }
    F.saveNow();                                    /* 即时落盘 */
    try { if (typeof renderHUD === 'function') renderHUD(); } catch(e){}
    this.toast('🛍️ 买下 ' + d.name);
    this.gain('获得 ' + d.name, 'gain');
    this.refresh(true);
  },

  /* =========================================================
     B. 关系面板 / 朋友们 / 相处进度
     ========================================================= */
  openRelations(){
    const F = this.F(), D = this.D(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return;
    const C = F.xianglingCfg();
    const groups = [
      { label:'💌 山谷里的可攻略角色', kind:'npc', list:D.ROMANCE || [] },
      { label:'🎭 星海剧院', kind:'diva', list:D.DIVAS || [] },
      { label:'✨ 山谷新面孔', kind:'egg', list:D.FX14_NPCS || [] },
      { label:'🍳 星洛谷餐厅', kind:'xiangling', list:[C] }
    ];
    let h = '<div class="card-d">' + this.esc(F.affinityCfg().desc || '一颗心要慢慢攒。') + '</div>';
    groups.forEach(g => {
      const rows = (g.list || []).filter(x => x && x.id);
      if (!rows.length) return;
      h += '<div class="fx15-rel-group"><div class="fx15-rel-h">' + this.esc(g.label) + '</div>';
      rows.forEach(d => {
        const id = String(d.id);
        const b = F.bond(id, g.kind);
        const pct = F.affinityProgress(id, g.kind);
        h += '<div class="fx15-rel-row art-rel-card" style="--art-accent:#C88A3C">' +
          '<span class="fx15-rel-em">' + this.esc(d.emoji || '💛') + '</span>' +
          '<div class="fx15-rel-m"><b>' + this.esc(d.name || id) + '</b>' +
            '<span class="fx15-rel-sub">💛 ' + this.n(b.hearts) + ' 心 · ' +
              this.esc(F.affinityText(id, g.kind)) + '</span>' +
            '<span class="fx15-rel-need">下一心：' + this.esc(F.affinityNeedText(id, g.kind)) + '</span>' +
            this.bar(pct) +
          '</div></div>';
      });
      h += '</div>';
    });
    h += '<div class="fxd-btns">' + this.btn('fx15Friends', '🗣 聊聊朋友们') + '</div>';
    U.openPicker('💞 关系 · 相处进度', h);
  },

  openFriends(){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return;
    const list = F.relationList();
    const unlocked = list.filter(r => r.unlocked);
    let h = '<div class="card-d">晟轩聊到老朋友时，话会慢慢多起来。已能聊到 ' +
            unlocked.length + '/' + list.length + ' 段。</div>';
    if (!unlocked.length)
      h += '<div class="card-d">还没聊到谁。等山谷里的人出现，再去找他。</div>';
    unlocked.forEach(r => {
      h += '<div class="fx15-friend art-rel-card" style="--art-accent:#C88A3C">' +
        '<span class="art-rel-dot"></span>' +
        '<div class="art-rel-name">' + this.esc(r.title || r.id) +
          ' <span class="fx15-chip">' + this.esc(r.about || '') + '</span></div>' +
        /* .art-rel-meta 允许 3~4 行自然折行，关系网最长 42 字不截断 */
        r.lines.map(l => '<div class="art-rel-meta">' + this.esc(l) + '</div>').join('') +
        '</div>';
      const f = F.ensure();
      if (f && f.relationsSeen) f.relationsSeen[r.id] = true;
    });
    h += '<div class="fxd-btns">' + this.btn('fx15Relations', '💞 看相处进度') + '</div>';
    U.openPicker('🗣 聊聊朋友们', h);
    F.saveQuiet();
  },

  /* =========================================================
     D. 晟轩「聊一聊」：daily 台词池掺入关系条目 + 独立入口
     ========================================================= */
  patchSxTalk(){
    const U = this.U();
    if (!U || !U.actions || typeof U.actions.sxTalk !== 'function') return;
    const prev = U.actions.sxTalk;
    const self = this;
    U.actions.sxTalk = function(topic){
      const t = topic || 'daily';
      if (t !== 'daily') return prev ? prev(t) : undefined;
      const F = self.F();
      const lines = F ? F.relationLines() : [];
      let pool = null, backup = null;
      try {
        if (lines.length && typeof Shengxuan !== 'undefined' && Shengxuan &&
            typeof Shengxuan.def === 'function'){
          const def = Shengxuan.def();
          if (def && def.talk && Array.isArray(def.talk.daily)){
            pool = def.talk.daily;
            backup = pool.slice();
            lines.forEach(l => pool.push(l));   /* 临时掺入，finally 恢复 */
          }
        }
      } catch(e){ pool = null; }
      let r;
      try { r = prev ? prev(t) : undefined; }
      finally {
        if (pool && backup){ pool.length = 0; Array.prototype.push.apply(pool, backup); }
      }
      self.appendFriendsEntry();
      return r;
    };
    U.actions.sxTalk._fx15Wrapped = true;
  },
  appendFriendsEntry(){
    if (typeof document === 'undefined') return;
    const body = document.getElementById('pickerBody');
    if (!body || body.querySelector('[data-fx15-extra="friends"]')) return;
    const F = this.F();
    const n = F ? F.relationList().filter(r => r.unlocked).length : 0;
    const d = document.createElement('div');
    d.setAttribute('data-fx15-extra', 'friends');
    d.setAttribute('data-extra', 'fx15-friends');   /* ui.js afterRender 幂等约定 */
    d.className = 'fx15-friends-entry';
    d.innerHTML = '<div class="card-d">他聊起老朋友时话会多起来 · 已能聊到 ' + n + ' 段。</div>' +
      '<div class="fxd-btns">' + this.btn('fx15Friends', '🗣 聊聊朋友们', undefined, undefined, 'gold') + '</div>';
    body.appendChild(d);
  },

  /* =========================================================
     C. 婚礼：邀请 / 提醒 / 到场
     ========================================================= */
  finishStory(){
    this.hide();
    const F = this.F();
    if (F && typeof F.closeStory === 'function') F.closeStory();
    const self = this;
    setTimeout(() => self.drainStory(), 160);
  },
  acceptWedding(){
    const F = this.F();
    if (!F) return;
    const r = F.weddingAccept();
    this.toast('💌 ' + (r.msg || '那天留出来了。'));
    this.finishStory();
    this.refresh(true);
  },
  declineWedding(){
    const F = this.F();
    if (!F) return;
    const r = F.weddingDecline();
    this.toast('💌 ' + (r.msg || '茶照温着。'));
    this.finishStory();
    this.refresh(true);
  },
  attendWedding(){
    const F = this.F();
    if (!F) return;
    const r = F.attendWedding();
    if (!r.ok){ this.toast(r.msg || '这场席已经散了。'); return; }
    this.toast('💐 ' + (F.text('wedding_attend', '前排那张椅子摆得最正。')));
    this.gain('💐 到场 · 合影', 'event');
    this.finishStory();
    this.refresh(true);
  },

  /* =========================================================
     E. 统一事件队列的展示端（去重 + 优先级 + 与 UI10 队列互斥）
     ========================================================= */
  storyHTML(item){
    const F = this.F();
    if (!F) return '';
    const o = item.opts || {};
    const lines = Array.isArray(item.lines) ? item.lines : [String(item.lines || '')];
    /* 每心剧情立绘：art-story-portrait + 显式 size:'sm'（96×126） */
    const portrait = o.portraitId ? F.portrait(o.portraitId, { label:false, size:'sm', mood:o.mood }) : '';
    let h = '<div class="fx-dialog fx15-dialog' + (portrait ? ' with-pt' : '') + '">';
    if (portrait) h += '<div class="fxd-portrait art-story-portrait">' + portrait + '</div>';
    h += '<div class="fxd-main">';
    if (o.emoji || o.speaker)
      h += '<div class="fxd-head">' +
        (o.emoji ? '<span class="fxd-em">' + this.esc(o.emoji) + '</span>' : '') +
        (o.speaker ? '<b>' + this.esc(o.speaker) + '</b>' : '') + '</div>';
    /* 婚礼邀请函 / 仪式：映射 .art-invite；正文允许 2~3 行，不裁字 */
    const invite = o.kind === 'weddingInvite' || o.kind === 'weddingCeremony';
    if (invite){
      h += '<div class="art-invite">' +
        '<div class="art-invite-kicker">山谷来信 · ' + (o.kind === 'weddingInvite' ? '邀请' : '到场') + '</div>' +
        '<div class="art-invite-title">' + this.esc(String(item.title || '')) + '</div>' +
        '<div class="art-invite-rule"></div>';
      lines.forEach(l => { h += '<div class="fxd-line art-invite-line" data-tw>' + this.esc(l) + '</div>'; });
      h += '</div>';
    } else {
      lines.forEach(l => { h += '<div class="fxd-line" data-tw>' + this.esc(l) + '</div>'; });
    }
    if (o.badge || o.place)
      h += '<div class="fxd-note">' +
        (o.badge ? '<span class="fx-badge">' + this.esc(o.badge) + '</span> ' : '') +
        (o.place ? this.esc(o.place) : '') + '</div>';
    const buttons = (Array.isArray(o.buttons) && o.buttons.length)
      ? o.buttons : [{ act:'fx15StoryNext', label:'继续', cls:'gold' }];
    h += '<div class="fxd-btns">' + buttons.map(b =>
      this.btn(b.act, this.esc(b.label), b.id, b.id2, b.cls || '')).join('') + '</div>';
    h += '<div class="fxd-tip">点一下显示全部 ▾</div>';
    h += '</div></div>';
    return h;
  },
  retryDrain(){
    const self = this;
    if (this._drainRetries > 24){ this._drainRetries = 0; return; }
    this._drainRetries++;
    setTimeout(() => self.drainStory(), 220);
  },
  drainStory(){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return;
    if (F.storyBusy && F.storyBusy()) return;
    if (typeof document === 'undefined') return;
    /* 与 UI10 / 其它弹层互斥：picker 正开着就延后，绝不覆盖 */
    const picker = document.getElementById('picker');
    if (picker && !picker.classList.contains('hidden')){ this.retryDrain(); return; }
    /* UI10 队列里还有待播事件时也先让路，优先复用既有队列，避免同帧弹层互相覆盖 */
    if (typeof UI10 !== 'undefined' && UI10 &&
        (UI10._showing || (Array.isArray(UI10._queue) && UI10._queue.length))){
      this.retryDrain(); return;
    }
    const item = F.nextStory();
    if (!item) return;
    this._drainRetries = 0;
    F.storyShown(item);
    U.openPicker(item.title || '山谷来信', this.storyHTML(item));
    const body = document.getElementById('pickerBody');
    const sheet = document.getElementById('picker');
    /* showSheet 的 fx14 包装已自动启用打字机；仅当它没接管时兜底，避免同一弹层跑两遍 */
    if (body && body.querySelector && body.querySelector('[data-tw]') &&
        sheet && !sheet.classList.contains('fx-running') && !sheet.classList.contains('tw-done')){
      this.typeInto(body);
    }
  },

  /* =========================================================
     香菱 / 菜包交互
     ========================================================= */
  xianglingChat(){
    const F = this.F();
    if (!F) return;
    const C = F.xianglingCfg();
    const r = F.xianglingChat();
    if (!r.ok){ this.toast(r.msg); return; }
    F.pushStory({
      key:'xiangling:chat:' + F.today() + ':' + Math.random().toString(36).slice(2, 6),
      priority:4,
      title:'🍳 ' + (C.name || '香菱'),
      lines:[r.line, r.upgraded ? F.text('affinity_day', '隔了一天，她把上次那句话接着说完了。')
                               : F.text('affinity_gate', '相处值还差一点，明天再来。')],
      opts:{ speaker:C.name || '香菱', emoji:C.emoji || '🍳', badge:'灶台边',
             portraitId:'xiangling', kind:'xianglingChat' },
      id:'xiangling', kind:'xiangling'
    });
    this.refresh(true);
  },
  openGiftPicker(){
    const D = this.D(), F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function' || !D.dishById) return;
    const ids = ['dish_caibao'];
    (D.FX14_FOOD_IDS || []).forEach(x => { if (ids.indexOf(x) < 0) ids.push(x); });
    const C = F.xianglingCfg();
    let h = '<div class="card-d">挑一份吃的递过去。她记口味，送对了好感涨得多。</div><div class="fx15-gift-list">';
    ids.forEach(id => {
      let d = null;
      try { d = D.dishById(id); } catch(e){}
      if (!d) return;
      const n = this.inv(id);
      const loved = (C.loveFoods || []).indexOf(id) >= 0;
      h += '<button class="btn-s' + (loved ? ' gold' : '') + '" data-act="fx15XianglingGiftDo" data-id="' +
        this.esc(id) + '"' + (n < 1 ? ' disabled' : '') + '>' +
        this.esc((d.emoji || '🍽️') + ' ' + d.name) + (loved ? ' ♥' : '') + ' ×' + n + '</button>';
    });
    h += '</div>';
    U.openPicker('🎁 给香菱送份吃的', h);
  },
  doGift(id){
    const F = this.F();
    if (!F) return;
    const r = F.xianglingGift(id);
    if (!r.ok){ this.toast('⚠️ ' + r.msg); return; }
    this.toast('🎁 ' + r.line);
    this.gain(r.loved ? '她记本子上了' : '相处 +', 'love');
    this.hide();
    this.refresh(true);
  },
  xianglingDate(){
    const F = this.F();
    if (!F) return;
    const C = F.xianglingCfg();
    const r = F.xianglingDate();
    if (!r.ok){ this.toast('⚠️ ' + r.msg); return; }
    F.pushStory({
      key:'xiangling:date:' + F.today(),
      priority:8,
      title:'💐 ' + (C.name || '香菱') + ' · 灶台外',
      lines:[r.line, F.text('date_quiet', '坐了半晌，只听见炉子里柴火响了一声。')],
      opts:{ speaker:C.name || '香菱', emoji:C.emoji || '🍳', badge:'约会',
             portraitId:'xiangling', kind:'xianglingDate' },
      id:'xiangling', kind:'xiangling'
    });
    this.refresh(true);
  },
  xianglingStory(){
    const F = this.F();
    if (!F) return;
    const r = F.xianglingHeartEvent();
    if (!r.ok) this.toast('📖 等等再来');
  },
  caibaoTalk(){
    const F = this.F();
    if (!F) return;
    const r = F.caibaoTalk();
    if (!r.ok){ this.toast(r.msg); return; }
  },

  /* =========================================================
     afterRender：常驻入口 / 行内相处进度 / 婚礼提醒（全部幂等）
     ========================================================= */
  afterRender(){
    if (typeof document === 'undefined') return;
    const F = this.F();
    if (!F) return;
    try { this.ensureHudEntry(); } catch(e){}
    try { this.appendBondLines(); } catch(e){}
    try { this.renderWeddingReminder(); } catch(e){}
    try { this.appendVillageCard(); } catch(e){}
  },
  ensureHudEntry(){
    const host = document.getElementById('app');
    if (!host) return;
    let el = document.getElementById('fx15HudEntry');
    if (el) return;
    el = document.createElement('div');
    el.id = 'fx15HudEntry';
    el.setAttribute('data-extra', 'fx15-hud-entry');
    el.className = 'fx15-hud-entry';
    el.innerHTML = '<button class="mini-btn fx15-hud-btn" data-act="fx15Relations" ' +
      'title="关系 · 相处进度">💞</button>';
    host.appendChild(el);
  },
  appendBondLines(){
    const F = this.F(), D = this.D();
    const body = document.getElementById('sceneBody');
    if (!F || !body) return;
    /* 覆盖歌姬 / 村民 / 彩蛋 / 香菱：只要当前场景里出现了该 id 就追加一行相处进度 */
    const roster = [];
    (D.ROMANCE || []).forEach(x => { if (x && x.id) roster.push({ id:String(x.id), kind:'npc' }); });
    (D.DIVAS || []).forEach(x => { if (x && x.id) roster.push({ id:String(x.id), kind:'diva' }); });
    (D.FX14_NPCS || []).forEach(x => { if (x && x.id) roster.push({ id:String(x.id), kind:'egg' }); });
    roster.push({ id:String(F.xianglingCfg().id || 'xiangling'), kind:'xiangling' });
    F.bondIds().forEach(x => {
      if (!roster.some(r => r.id === x.id)) roster.push({ id:x.id, kind:x.kind });
    });
    roster.forEach(x => {
      if (!/^[a-zA-Z0-9_\-]+$/.test(x.id)) return;
      let a = null;
      try { a = body.querySelector('[data-id="' + x.id + '"]'); } catch(e){ return; }
      if (!a) return;   /* 当前场景没展示这个角色就跳过，避免无谓创建记录 */
      const host = a.closest ? (a.closest('.row') || a.closest('.fxn-m') || a.parentElement) : a.parentElement;
      if (!host || host.querySelector('[data-fx15-extra="bond"]')) return;
      const pct = F.affinityProgress(x.id, x.kind);
      const div = document.createElement('div');
        div.className = 'fx15-bond-line-inline';
        div.setAttribute('data-fx15-extra', 'bond');
        div.setAttribute('data-extra', 'fx15-bond');
      div.innerHTML = '<span class="fx15-bond-t">💞 ' + this.esc(F.affinityText(x.id, x.kind)) + '</span>' +
        this.bar(pct);
      host.appendChild(div);
    });
  },
  renderWeddingReminder(){
    const F = this.F();
    const host = document.getElementById('app');
    if (!F || !host) return;
    const w = F.wedding();
    const active = !!w.reminderDay && !w.ceremonyDone;
    let el = document.getElementById('fx15WeddingReminder');
    if (!active){ if (el) el.classList.add('hidden'); return; }
    if (!el){
      el = document.createElement('div');
      el.id = 'fx15WeddingReminder';
      el.setAttribute('data-extra', 'fx15-wedding-reminder');
      el.className = 'fx15-reminder hidden';
      host.appendChild(el);
    }
    /* hud 钩子触发频繁：内容没变就不重写 innerHTML，避免无谓重排 */
    const html = '<span class="fx15-rem-t">💌 ' + this.esc(F.weddingReminderText()) + '</span>' +
      this.btn('fx15WeddingAttend', '到场', undefined, undefined, 'gold');
    if (el._fx15HTML !== html){ el._fx15HTML = html; el.innerHTML = html; }
    el.classList.remove('hidden');
  },
  appendVillageCard(){
    const F = this.F(), W = this.W();
    if (!F || !W || typeof W.w !== 'function') return;
    let scene = '';
    try { scene = (W.w() || {}).scene || ''; } catch(e){ return; }
    if (scene !== 'villagehome') return;
    const body = document.getElementById('sceneBody');
    if (!body || body.querySelector('[data-fx15-extra="village"]')) return;
    const w = F.wedding();
    const d = document.createElement('div');
    d.setAttribute('data-fx15-extra', 'village');
    d.setAttribute('data-extra', 'fx15-village');
    d.className = 'fx15-village-card';
    let h = '<div class="card-t">🗣 村长家的闲话</div>' +
      '<div class="card-d">他的本子边上总压着几张旧纸，聊到朋友就顺手翻给你看。</div>' +
      '<div class="fx15-acts">' + this.btn('fx15Friends', '🗣 聊聊朋友们', undefined, undefined, 'gold') +
      this.btn('fx15Relations', '💞 关系 · 相处进度') + '</div>';
    if (w.reminderDay && !w.ceremonyDone){
      h += '<div class="fx15-rem-inline">💌 ' + this.esc(F.weddingReminderText()) + '</div>' +
        '<div class="fx15-acts">' + this.btn('fx15WeddingAttend', '💐 到场', undefined, undefined, 'gold') + '</div>';
    }
    d.innerHTML = h;
    body.appendChild(d);
  },

  /* =========================================================
     注册
     ========================================================= */
  init(){
    const U = this.U();
    if (!U || !U.actions || !U.afterRender || !U.sceneRenderers) return;
    const A = U.actions;
    const F = this.F();

    /* --- 场景包装（保留 ui3.js / ui10.js 全部输出） --- */
    try { this.patchHead(); } catch(e){}
    try { this.patchDiner(); } catch(e){}

    /* --- 动作：键名统一 fx15 前缀 --- */
    A.fx15BuyDish          = (id) => this.buyDish(id);
    A.fx15Relations        = () => this.openRelations();
    A.fx15Friends          = () => this.openFriends();
    A.fx15XianglingChat    = () => this.xianglingChat();
    A.fx15XianglingGift    = () => this.openGiftPicker();
    A.fx15XianglingGiftDo  = (id) => this.doGift(id);
    A.fx15XianglingDate    = () => this.xianglingDate();
    A.fx15XianglingStory   = () => this.xianglingStory();
    A.fx15CaibaoTalk       = () => this.caibaoTalk();
    A.fx15StoryNext        = () => this.finishStory();
    A.fx15WeddingAccept    = () => this.acceptWedding();
    A.fx15WeddingDecline   = () => this.declineWedding();
    A.fx15WeddingAttend    = () => this.attendWedding();

    /* --- 晟轩「聊一聊」关系网 --- */
    try { this.patchSxTalk(); } catch(e){}

    /* --- afterRender：常驻入口 / 进度行 / 婚礼提醒 --- */
    U.afterRender.push(() => this.afterRender());

    /* --- 事件钩子 --- */
    if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
      const self = this;
      Hooks.on('fx15Story', () => setTimeout(() => self.drainStory(), 0));
      Hooks.on('fx15Heart', (p) => {
        if (p && p.heart) self.gain('💛 第 ' + p.heart + ' 颗心', 'love');
      });
      Hooks.on('fx15WeddingAttend', () => self.gain('💐 到场 · 合影', 'event'));
      Hooks.on('fx15Bond', (p) => {
        /* 旧 toast 仍写「+N♥」，这里补一条真实的新规则反馈，避免玩家误解 */
        if (!p || p.amount <= 0) return;
        self.gain(p.upgraded ? '💛 升了 1 颗心' : ('相处 +' + p.amount), 'love');
      });
      Hooks.on('hud', () => { try { self.renderWeddingReminder(); } catch(e){} });
      Hooks.on('loaded', () => { setTimeout(() => self.afterRender(), 80); });
    }

    /* --- 首屏兜底 --- */
    if (typeof setTimeout === 'function'){
      const self = this;
      setTimeout(() => { try { self.afterRender(); self.drainStory(); } catch(e){} }, 200);
    }
    if (F && F.flags) F.flags.uiReady = true;
  }
};

/* world12.js 已先加载；UI / FX15 就绪，state 尚未载入（boot.js 负责）。
   init() 只注册函数与钩子，不读存档、不触碰 DOM 结构之外的旧节点。 */
UI12.init();
