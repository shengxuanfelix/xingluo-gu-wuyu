/* =========================================================
   ui17.js —— FX2.0 补丁界面层（全增量注册，不改动任何旧文件）
   ---------------------------------------------------------
   加载位置：js/world17.js 之后、js/boot.js 之前。
   通过 UI.sceneRenderers / UI.headRenderers / UI.actions / UI.afterRender
   / Hooks 挂载；所有新增 action 键名统一 fx21 前缀。
   依赖 FX21（world17.js），缺失时全部降级，不抛异常、不白屏。
   ========================================================= */
'use strict';

const UI21 = {
  _drainRetries: 0,
  _textFrameMark: '',
  _textLastHTML: '',

  /* ---------------- 基础工具 ---------------- */
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  card(title, inner, cls, style){
    return '<div class="card ' + (cls || '') + '"' +
      (style ? ' style="' + this.esc(style) + '"' : '') +
      '><div class="card-t">' + title + '</div>' + inner + '</div>';
  },
  btn(act, label, id, id2, cls, disabled){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + act + '"' +
      (id !== undefined ? ' data-id="' + this.esc(id) + '"' : '') +
      (id2 !== undefined ? ' data-id2="' + this.esc(id2) + '"' : '') +
      (disabled ? ' disabled' : '') + '>' + label + '</button>';
  },
  n(v){ const x = Number(v); return isFinite(x) ? x : 0; },
  F(){ return (typeof FX21 !== 'undefined' && FX21) ? FX21 : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : {}; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  W(){ return (typeof World !== 'undefined' && World) ? World : null; },
  toast(msg){ try { if (typeof toast === 'function') toast(msg); } catch(e){} },
  hide(){ try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){} },
  refresh(force){
    const U = this.U();
    if (U && typeof U.renderWorld === 'function'){ try { U.renderWorld(!!force); } catch(e){} }
  },
  fx(){ return (typeof FX !== 'undefined' && FX) ? FX : null; },
  portrait(id, opts){
    opts = opts || { label:false, size:'sm' };
    if (typeof Portrait15 !== 'undefined' && Portrait15 && typeof Portrait15.frame === 'function'){
      try { const s = Portrait15.frame(id, opts); if (s) return s; } catch(e){}
    }
    if (typeof Portrait14 !== 'undefined' && Portrait14 && typeof Portrait14.frame === 'function'){
      try { return Portrait14.frame(id, opts); } catch(e){}
    }
    return '';
  },
  nameOf(id){
    const D = this.D();
    const all = (D.ROMANCE || []).concat(D.DIVAS || [], D.NPCS || [], D.FX14_NPCS || []);
    const hit = all.find(x => String(x.id) === String(id));
    if (hit && hit.name) return String(hit.name);
    const F = this.F();
    const h = F ? F.homeOf(id) : null;
    if (h) return String(F.field(h, ['name','npcName','owner'], id));
    return String(id);
  },
  /* 未解锁彩蛋名：toast / 日记 / 相册 / 图鉴 / 弹层等非 DOM 路径也不泄露。
     names 可由批量调用方传入，避免 TreeWalker 每个文本节点都重算一次。 */
  maskNames(s, names){
    const F = this.F();
    let out = String(s == null ? '' : s);
    if (!F || typeof F.lockedEggNames !== 'function') return out;
    if (!Array.isArray(names)){
      names = [];
      try { names = F.lockedEggNames() || []; } catch(e){ return out; }
    }
    for (let i = 0; i < names.length; i++){
      const n = String(names[i] || '');
      if (n.length >= 2 && out.indexOf(n) >= 0) out = out.split(n).join('……');
    }
    return out;
  },

  /* =========================================================
     A4 / B6 / B7. 深渊第七区：场景头 + 场景卡 + 回合外选择
     ========================================================= */
  patchAbyss(){
    const U = this.U(), F = this.F();
    if (!U || !F) return;
    const self = this;
    /* 头渲染器：保留 ui10.abyssHead 原输出，追加气候 / tagline / 当前层一句话 */
    if (typeof U.headRenderers.abyss === 'function' && !U.headRenderers.abyss._fx21Wrapped){
      const prev = U.headRenderers.abyss;
      const wrapped = function(){
        let h = '';
        try { h = prev ? prev() : ''; } catch(e){ h = ''; }
        const D = self.D();
        const m = (D.mapById && D.mapById(F.ABYSS)) || {};
        const R = F.regionCfg();
        const climate = String(F.field(R, ['climate','weather'], m.climate || '无光 · 风是往下吹的'));
        const tagline = String(F.field(R, ['tagline','slogan'], m.tagline || '往下走的那一路，没有层数，只有刻痕。'));
        let floor = 1;
        try { floor = F.num(F.fx14() && F.fx14().abyss && F.fx14().abyss().floor, 1) || 1; } catch(e){}
        const hue = F.floorHue(floor);
        const style = '--art21-h:' + hue + ';--art21-accent:#C88A3C';
        return h + '<div class="fx21-abyss-head" data-extra="fx21-abyss-head" style="' +
          self.esc(style) + '">' +
          '<span class="fx21-ah-em" aria-hidden="true">' + self.esc(m.emoji || '🕳️') + '</span>' +
          '<div class="fx21-ah-m"><b>' + self.esc(m.name || '谷底深渊') + '</b>' +
            '<span class="art21-abyss-tagline">' + self.esc(climate) + ' · ' + self.esc(tagline) + '</span>' +
            '<span class="fx21-ah-floor art21-abyss-floor art21-abyss-floor-now">当前 第 ' + floor +
              ' 层 · ' + self.esc(F.floorTitle(floor)) + '</span>' +
            '<span>' + self.esc(F.floorLine(floor)) + '</span>' +
          '</div></div>';
      };
      wrapped._fx21Wrapped = true;
      U.headRenderers.abyss = wrapped;
    }
    /* 场景渲染器：保留 ui10.abyssHTML（含 ui13 追加）原输出，前插第七区卡、后追加路线卡 */
    if (typeof U.sceneRenderers.abyss === 'function' && !U.sceneRenderers.abyss._fx21Wrapped){
      const prev = U.sceneRenderers.abyss;
      const wrapped = function(){
        let orig = '';
        try { orig = prev ? prev() : ''; } catch(e){ orig = ''; }
        return self.regionCardHTML() + orig + self.routeCardHTML();
      };
      wrapped._fx21Wrapped = true;
      U.sceneRenderers.abyss = wrapped;
    }
    /* ui5.mapHTML('abyss')：回归可能直接调用，返回我们自己的第七区卡，不读空、不抛异常 */
    if (typeof UI5 !== 'undefined' && UI5 && typeof UI5.mapHTML === 'function' &&
        !UI5.mapHTML._fx21Wrapped){
      const prev = UI5.mapHTML.bind(UI5);
      const wrapped = function(mapId){
        if (mapId === F.ABYSS) return self.regionCardHTML() + self.routeCardHTML();
        return prev(mapId);
      };
      wrapped._fx21Wrapped = true;
      UI5.mapHTML = wrapped;
      if (F._wrapped) F._wrapped.push('UI5.mapHTML');
    }
  },
  regionCardHTML(){
    const F = this.F(), D = this.D();
    if (!F) return '';
    const m = (D.mapById && D.mapById(F.ABYSS)) || {};
    const R = F.regionCfg();
    const floors = F.floors();
    const total = floors.length || 12;
    let floor = 1;
    try { floor = F.num(F.fx14() && F.fx14().abyss && F.fx14().abyss().floor, 1) || 1; } catch(e){}
    const hue = F.floorHue(floor);
    const pct = Math.max(0, Math.min(100, floor / total * 100)).toFixed(1);
    const tagline = String(this.esc(m.tagline || F.field(R, ['tagline','slogan'], '山谷之外')));
    let h = '<div class="card-d art21-abyss-tagline">' +
        this.esc(m.desc || F.field(R, ['desc','description'], '')) + '</div>' +
      '<div class="fx21-region-meta">' +
        '<span>🌡 ' + this.esc(m.climate || '无光') + '</span>' +
        '<span>🏷 ' + tagline + '</span>' +
        '<span>🪜 共 ' + total + ' 层</span>' +
        '<span>当前 ' + floor + '/' + total + ' 层</span>' +
      '</div>' +
      '<div class="fx21-floor-line">' +
        '<span class="fx21-ah-floor art21-abyss-floor art21-abyss-floor-now">第 ' + floor + ' 层</span>' +
        '<b>' + this.esc(F.floorTitle(floor)) + '</b> · ' + this.esc(F.floorLine(floor)) +
      '</div>';
    return this.card(
      '🕳️ ' + this.esc(m.name || '谷底深渊') + ' <span class="ct-x">第七处 · 山谷之外</span>',
      h,
      'fx21-region-card art21-abyss-card art21-abyss-card-now',
      '--art21-h:' + hue + ';--art21-accent:#C88A3C;--art21-progress:' + pct + '%');
  },
  routeCardHTML(){
    const F = this.F();
    if (!F) return '';
    const f = F.ensure();
    const routes = F.routeOptions();
    const relics = F.relicOptions();
    const meta = F.companionBonus();
    let h = '<div class="card-d">' + this.esc(F.text('route_intro',
      '下去之前先定一件事：走哪条路、带哪件旧东西。定了就照着走。')) + '</div>';
    h += '<div class="fx21-route-h">🪜 走哪条路</div><div class="fx21-route-list art21-abyss-prep">';
    routes.forEach(r => {
      const on = !!f && f.route === r.id;
      h += '<button class="fx21-route' + (on ? ' on' : '') + '" data-act="fx21ChooseRoute" data-id="' +
        this.esc(r.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span aria-hidden="true">' + this.esc(r.emoji) + '</span><b>' + this.esc(r.name) +
        (on ? ' <em>· 当前</em>' : '') + '</b>' +
        '<i>' + this.esc(r.line) + '</i></button>';
    });
    h += '</div>';
    if (relics.length){
      h += '<div class="fx21-route-h">🕯️ 带哪件旧东西</div><div class="fx21-relic-list art21-abyss-prep">';
      relics.forEach(r => {
        const on = !!f && f.relic === r.id;
        h += '<button class="fx21-relic' + (on ? ' on' : '') + '" data-act="fx21ChooseRelic" data-id="' +
          this.esc(r.id) + '" title="' + this.esc(r.desc) + '" aria-pressed="' +
          (on ? 'true' : 'false') + '"><span aria-hidden="true">' + this.esc(r.emoji) + '</span>' +
          this.esc(r.name) + (on ? ' <em>· 当前</em>' : '') + '</button>';
      });
      h += '</div>';
    }
    if (meta){
      h += '<div class="fx21-comp">💞 同行加成：' +
        this.esc(String(meta.partnerKind || 'none')) +
        (meta.companionBonus ? ' · ' + this.esc(String(meta.companionBonus)) : '') + '</div>';
    }
    h += '<div class="fx21-acts">' +
      this.btn('fx21StartDive', '🕳️ 按这个走法下潜', undefined, undefined, 'gold') + '</div>';
    return this.card('🧭 下潜前的准备', h, 'fx21-route-card', '--art21-accent:#C88A3C');
  },

  /* =========================================================
     D11-D14. 社区：每家每户 / 门槛 / 进家 / 留白亲密
     ========================================================= */
  patchCommunity(){
    const U = this.U(), F = this.F();
    if (!U || !F || typeof U.sceneRenderers.community !== 'function') return;
    if (U.sceneRenderers.community._fx21Wrapped) return;
    const prev = U.sceneRenderers.community;   /* ui13.html()，保留许愿墙 / 周常全部输出 */
    const self = this;
    const wrapped = function(){
      let orig = '';
      try { orig = prev ? prev() : ''; } catch(e){ orig = ''; }
      return orig + self.homesCardHTML();
    };
    wrapped._fx21Wrapped = true;
    U.sceneRenderers.community = wrapped;
    if (F._wrapped) F._wrapped.push('UI.sceneRenderers.community');
  },
  homesCardHTML(){
    const F = this.F();
    if (!F) return '';
    /* visibleHomes() 已显式排除 caibao_god 与所有未解锁彩蛋 */
    const list = F.visibleHomes();
    const night = F.isNight();
    let h = '<div class="card-d">' + this.esc(F.text('homes_intro',
      '门牌一块挨着一块。天黑以后，人都回自己屋里了。')) +
      (night ? ' <b>天已经黑了。</b>' : '') + '</div>';
    if (!list.length){
      h += '<div class="card-d">' + this.esc(F.text('homes_empty', '这会儿街上还没人。')) + '</div>';
      return this.card('🏘️ 每家每户', h, 'fx21-homes-card');
    }
    let insideCount = 0;
    h += '<div class="fx21-homes art21-homes' + (night ? ' art21-homes-night' : '') +
      '" style="--art21-accent:#C88A3C">';
    list.forEach(home => {
      const id = String(F.field(home, ['id','npc','npcId'], ''));
      if (!id) return;
      const d = F.homeDetail(id);
      const gate = F.canEnter(id);
      const at = F.npcAt(id);
      const inside = (at === 'home');
      if (inside) insideCount++;
      const hearts = Math.max(0, Math.min(10, this.n(d.hearts)));
      const need = Math.max(1, Math.min(10, this.n(d.need) || 10));
      const left = Math.max(0, need - hearts);
      const pct = Math.max(0, Math.min(100, hearts / 10 * 100)).toFixed(1);
      const opened = !!gate.ok;
      const stateText = inside ? '在家' : '不在家';
      const modCls = opened ? ' art21-home-open' : ' art21-home-locked';
      const nightCls = night ? ' art21-home-night' : '';
      h += '<div class="fx21-home art21-home' + modCls + nightCls +
          (opened ? ' open' : ' shut') + '" data-fx21-home="' + this.esc(id) + '"' +
          ' style="--art21-progress:' + pct + '%">' +
        '<span class="fx21-home-em" aria-hidden="true">' + this.esc(d.emoji) + '</span>' +
        '<div class="fx21-home-m">' +
          '<div class="fx21-home-t art21-home-head"><b>' + this.esc(d.name) + '</b>' +
            '<span class="fx21-chip">' + this.esc(d.doorplate) + '</span>' +
            '<span class="art21-home-door">' + stateText + '</span></div>' +
          '<span class="fx21-home-sub art21-home-meta" style="--art21-progress:' + pct + '%">' +
            stateText + ' · 💛 ' + hearts + '/10 心 · 还需 ' + left + ' 心</span>' +
          '<span class="fx21-home-note">' + this.esc(opened
            ? F.text('home_open', '门虚掩着，里头有人应了一声。')
            : F.blockText(id)) + '</span>' +
          '<div class="fx21-home-prog" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
        '<div class="fx21-home-b">' +
          this.btn('fx21EnterHome', opened ? '进门' : '门口站站', id, undefined, opened ? 'gold' : '') +
          this.btn('fx21LetterOpen', '留张字条', id) +
        '</div></div>';
    });
    h += '</div>';
    h += '<div class="card-d fx21-homes-foot">当前 ' + insideCount + '/' + list.length +
      ' 户在家 · ' + list.length + ' 户门牌</div>';
    return this.card('🏘️ 每家每户 <span class="ct-x">' + list.length + ' 户</span>', h,
      'fx21-homes-card');
  },
  openHome(id){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return;
    const r = F.enterHome(id);
    if (!r.ok){ this.toast(r.msg || '这会儿不方便进去。'); return; }
    const d = r.home;
    const stories = F.homeStories(id);
    const intimacy = F.intimacyFor(id);
    let h = '<div class="fx21-indoor"><div class="fx21-indoor-head">' + this.esc(d.doorplate) + '</div>' +
      (d.desc ? '<div class="fx21-indoor-line fx21-indoor-desc">' + this.esc(d.desc) + '</div>' : '');
    d.indoor.forEach(l => { h += '<div class="fx21-indoor-line">' + this.esc(l) + '</div>'; });
    if (!d.indoor.length) h += '<div class="card-d">屋里的摆设都放在顺手的地方。</div>';
    h += '<div class="fx21-talk">' + this.esc(d.night ? F.text('home_night', '灯留了一盏，说话声也放轻了。') : '') + '</div>';
    d.lines.forEach(l => { h += '<div class="fx21-indoor-line">' + this.esc(l) + '</div>'; });
    h += '</div>';
    if (stories.length){
      h += '<div class="fx21-sub-h">📖 屋里说起的事</div><div class="fx21-story-list">';
      stories.slice(0, 4).forEach(s => {
        h += this.btn('fx21HomeStory', this.esc(s.title), id, s.key, 'gold');
      });
      h += '</div>';
    }
    if (intimacy.length){
      h += '<div class="fx21-sub-h">💞 留一会儿</div><div class="fx21-story-list">';
      intimacy.forEach(x => { h += this.btn('fx21Intimacy', this.esc(x.title), id, x.kind); });
      h += '</div>';
    }
    h += '<div class="fxd-btns">' + this.btn('fx21LetterOpen', '📝 留张字条', id) + '</div>';
    U.openPicker('🏠 ' + this.esc(d.name) + ' 家', h);
  },
  playHomeStory(id, key){
    const F = this.F();
    if (!F) return;
    const r = F.playHomeStory(id, key);
    if (!r.ok) this.toast('这会儿没什么好说的。');
  },
  playIntimacy(id, kind){
    const F = this.F();
    if (!F) return;
    if (F.isDivaId(id)){ this.toast('这一步还没走到。'); return; }  /* 硬边界 */
    const one = F.intimacyFor(id).find(x => x.kind === String(kind));
    if (!one) return;
    F.pushStory({
      key:'intimacy:' + id + ':' + kind + ':' + F.day(),
      priority:10, title:'💞 ' + one.title,
      lines:one.lines.length ? one.lines : [F.text('intimacy_line', '谁也没先开口，灯就这么亮着。')],
      opts:{ speaker:String(id), badge:'留白', portraitId:String(id), kind:'intimacy' }, id:String(id)
    });
  },

  /* =========================================================
     E15. 写信留言约次日约会
     ========================================================= */
  openLetter(id){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return;
    if (!F.visible(id)) return;
    const tpls = F.letterTemplates();
    const sent = F.letterOf(id);
    let h = '<div class="card-d art21-letter-paper">' + this.esc(F.text('letter_intro',
      '字条压在门边就行。明天的事，明天再说。')) + '</div>';
    if (sent){
      h += '<div class="art21-letter-sent" data-extra="fx21-letter-sent">📮 当前留着一张字条，还没到明天</div>';
      h += '<div class="art21-letter-next">明天的回音，等新的一天开始再看</div>';
    }
    h += '<div class="fx21-letter-list art21-letter" style="--art21-accent:#C88A3C">';
    tpls.forEach(t => {
      const on = !!sent && String(sent.templateId) === String(t.id);
      h += '<button class="fx21-letter-tpl art21-letter-line' + (on ? ' art21-letter-line-on' : '') +
        '" data-act="fx21LetterSend" data-id="' + this.esc(id) +
        '" data-id2="' + this.esc(t.id) + '" aria-pressed="' + (on ? 'true' : 'false') +
        '"><b>' + this.esc(t.label) + (on ? ' · 当前' : '') + '</b>' +
        '<span>' + this.esc(t.text) + '</span></button>';
    });
    if (!tpls.length) h += '<div class="card-d">' + this.esc(F.text('letter_no_tpl', '手边没有纸。')) + '</div>';
    h += '</div>';
    U.openPicker('📝 给 ' + this.esc(this.maskNames(this.nameOf(id))) + ' 留张字条', h);
  },
  sendLetter(id, templateId){
    const F = this.F();
    if (!F) return;
    const r = F.sendLetter(id, templateId);
    if (!r.ok){ this.toast(r.msg || '没写成。'); return; }
    this.toast('📝 ' + (r.template ? r.template.text : '字条压在门边了。'));
    this.hide();
    this.refresh(true);
  },

  /* =========================================================
     D15. 星海剧院：两位歌姬的 HOME_STORIES（3 / 6 / 9 心档位）
     她们没有 FX21_HOMES 条目、不进社区家门，18 条剧情在后台触发。
     内容全是后台温柔陪伴，不走留白亲密分支、不碰红线。
     ========================================================= */
  patchTheatre(){
    const U = this.U(), F = this.F();
    if (!U || !F || typeof U.sceneRenderers.theatre !== 'function') return;
    if (U.sceneRenderers.theatre._fx21Wrapped) return;
    const prev = U.sceneRenderers.theatre;   /* ui6.js:143 theatreHTML()，保留歌姬卡 / 小卖部 */
    const self = this;
    const wrapped = function(){
      let orig = '';
      try { orig = prev ? prev() : ''; } catch(e){ orig = ''; }
      return orig + self.theatreCardHTML();
    };
    wrapped._fx21Wrapped = true;
    U.sceneRenderers.theatre = wrapped;
    if (F._wrapped) F._wrapped.push('UI.sceneRenderers.theatre');
  },
  theatreCardHTML(){
    const F = this.F();
    if (!F || !F.flags.homes) return '';
    const raw = F.cfg('FX21_HOME_STORIES') || {};
    const ids = F.divaIds();
    if (!ids.length) return '';
    /* divaStories() 是规则层按 at <= hearts 过滤后的可播清单，这里用于选中态 */
    const playable = F.divaStories();
    const playableKeys = {};
    playable.forEach(s => { playableKeys[String(s.id) + ':' + String(s.key)] = 1; });
    const f = F.ensure();
    const tiers = [3, 6, 9];
    let h = '<div class="card-d art21-letter-paper">' + this.esc(F.text('theatre_intro',
      '散场以后后台还亮着一盏灯。话说得慢，也没人催。')) + '</div>';
    tiers.forEach(tier => {
      let rows = '';
      ids.forEach(id => {
        const hearts = Math.max(0, Math.min(10, this.n(F.heartsOf(id))));
        const list = F.arr(raw[id] || []).filter(s =>
          this.n(F.field(s, ['at','hearts','need','min'], 0)) === tier);
        list.forEach((s, i) => {
          const key = String(F.field(s, ['id','key'], String(i)));
          const title = String(F.field(s, ['title','name'], '后台的一件小事'));
          const ok = hearts >= tier;
          const seen = !!(f && f.homes && f.homes[id] && Array.isArray(f.homes[id].stories) &&
            f.homes[id].stories.indexOf(key) >= 0);
          const on = !!playableKeys[String(id) + ':' + key] || ok;
          rows += '<button class="fx21-theatre-story art21-letter-line" data-act="fx21DivaStory"' +
            ' data-id="' + this.esc(id) + '" data-id2="' + this.esc(key) + '"' +
            ' aria-pressed="' + (seen ? 'true' : 'false') + '"' +
            (on && !seen ? '' : ' disabled') + '>' +
            '<b>' + this.esc(this.nameOf(id)) + ' · ' + this.esc(title) + '</b>' +
            '<span>' + (seen ? '已经说过了' : ok ? '当前 ' + hearts + '/10 心 · 可以听' :
              '当前 ' + hearts + '/10 心 · 还需 ' + (tier - hearts) + ' 心') + '</span></button>';
        });
      });
      if (!rows) return;
      h += '<div class="fx21-sub-h">🎭 ' + tier + ' 心 · 后台的小事</div>' +
        '<div class="fx21-theatre-list art21-letter" style="--art21-accent:#C88A3C">' +
        rows + '</div>';
    });
    return this.card('🎭 后台的小事 <span class="ct-x">3 / 6 / 9 心</span>', h,
      'fx21-theatre-card');
  },
  playDivaStory(id, key){
    const F = this.F();
    if (!F) return;
    const sid = String(id || '');
    if (F.divaIds().indexOf(sid) < 0){ this.toast('这出戏还没排到。'); return; }
    const f = F.ensure();
    if (f){
      if (!f.homes[sid]) f.homes[sid] = { entered:0, stories:[], intimacy:[] };
      if (!Array.isArray(f.homes[sid].stories)) f.homes[sid].stories = [];
    }
    const r = F.playHomeStory(sid, key);
    if (!r.ok){ this.toast('这会儿后台没人。'); return; }
    this.hide();
    const self = this;
    setTimeout(() => self.drainStory(), 60);
  },

  /* =========================================================
     C9 / C10. NPC 归位 + 彩蛋统一可见性门
     ========================================================= */
  patchNpcCards(){
    const F = this.F();
    if (!F) return;
    const self = this;
    /* ui14.js:107 已完整覆盖 UI10.npcHTML（内部读 DATA.FX14_NPCS.filter(n=>n.scene===scene)）。
       这里保存它的版本作为 orig，临时换成「已可见 + 归位到当前场景」的列表，再恢复。
       因为 ui14 版本内部不再调用 UI10.npcHTML，不会递归。 */
    if (typeof UI10 !== 'undefined' && UI10 && typeof UI10.npcHTML === 'function' &&
        !UI10.npcHTML._fx21Wrapped){
      const orig = UI10.npcHTML.bind(UI10);
      const D = this.D();
      const wrapped = function(scene){
        if (!F.flags.eggGate && !F.flags.npcPlacement) return orig(scene);
        const prev = D.FX14_NPCS;
        let out = '';
        try {
          D.FX14_NPCS = (Array.isArray(prev) ? prev : []).filter(n => {
            const id = String(n && n.id || '');
            if (!F.visible(id)) return false;                 /* 未解锁：连占位卡都不出现 */
            const at = F.npcAt(id);
            return !!at && (at === scene || (at === 'home' && scene === 'community'));
          });
          out = orig(scene);
        } catch(e){ out = ''; }
        finally { D.FX14_NPCS = prev; }
        return out;
      };
      wrapped._fx21Wrapped = true;
      UI10.npcHTML = wrapped;
      F._wrapped.push('UI10.npcHTML');
    }
    /* UI12 的关系面板 / 朋友们：过滤未解锁彩蛋角色 */
    if (typeof UI12 !== 'undefined' && UI12){
      const wrapPicker = (key) => {
        if (typeof UI12[key] !== 'function' || UI12[key]._fx21Wrapped) return;
        const orig = UI12[key].bind(UI12);
        const wrapped = function(){
          const U = self.U();
          const r = orig.apply(UI12, arguments);
          try {
            const body = (typeof document !== 'undefined') && document.getElementById
              ? document.getElementById('pickerBody') : null;
            if (body){
              F.lockedEggNames().forEach(name => {
                if (!name) return;
                body.querySelectorAll('.fx15-rel-row, .fx15-friend').forEach(el => {
                  if (el.textContent && el.textContent.indexOf(name) >= 0)
                    el.classList.add('fx21-hidden');
                });
              });
            }
          } catch(e){}
          return r;
        };
        wrapped._fx21Wrapped = true;
        UI12[key] = wrapped;
        F._wrapped.push('UI12.' + key);
      };
      wrapPicker('openRelations');
      wrapPicker('openFriends');
    }
  },
  /* DOM 级归位：广场等场景里，有家且此刻不在该场景的 NPC 行隐藏。
     用 data-extra 标记 + class 检查保持幂等，不重建 DOM、不抖。 */
  applyPlacement(){
    const F = this.F(), W = this.W();
    if (!F || !W || typeof document === 'undefined') return;
    if (!F.flags.npcPlacement) return;
    const body = document.getElementById('sceneBody');
    if (!body) return;
    let scene = '';
    try { scene = String((W.w() || {}).scene || ''); } catch(e){ return; }
    if (!scene) return;
    /* 虚拟场景（酒馆 / 网吧 / 交易所）里没有"这个人站在这儿"的概念，
       按 data-id 藏行会误伤插件自己生成的按钮。 */
    if (scene === 'tavern' || scene === 'netcafe' || scene === 'exchange') return;
    const ids = F.visibleHomes().map(h => String(F.field(h, ['id','npc','npcId'], ''))).filter(Boolean);
    if (!ids.length) return;      /* data17 未落地时降级：不隐藏任何人 */
    /* 好感/约会那几行是菜单，不是「站在这里的这个人」。
       它们同样带 data-id，按在场与否藏掉的话，白天进社交页会看到好感列表
       只剩当前场景的一两个人，约会和花束进度一起消失。 */
    const MENU_ACT = { rDetail:1, rTalk:1, rGift:1, rEvent:1, rBouquet:1, rPropose:1, rDate:1, rHelp:1 };
    const isMenuRow = (host) => {
      try {
        if (host.classList && (host.classList.contains('r-sub') || host.classList.contains('r-help'))) return true;
        const acts = Array.prototype.slice.call(host.querySelectorAll('[data-act]'));
        if (!acts.length) return false;
        return acts.every(b => MENU_ACT[b.getAttribute('data-act')]);
      } catch(e){ return false; }
    };
    ids.forEach(id => {
      const at = F.npcAt(id);
      const here = !!at && (at === scene || (at === 'home' && scene === 'community'));
      let nodes = [];
      try { nodes = Array.prototype.slice.call(body.querySelectorAll('[data-id="' + id + '"]')); }
      catch(e){ return; }
      nodes.forEach(node => {
        const host = node.closest ? (node.closest('.row') || node.closest('.quest') || node.parentElement) : node.parentElement;
        if (!host || host === body) return;
        if (isMenuRow(host)) return;
        if (here){
          if (host.hasAttribute('data-fx21-placed')){
            host.classList.remove('fx21-hidden');
            host.removeAttribute('data-fx21-placed');
          }
        } else {
          host.classList.add('fx21-hidden');
          host.setAttribute('data-extra', 'fx21-placement');
          host.setAttribute('data-fx21-placed', '1');
        }
      });
    });
    /* 未解锁彩蛋名字兜底：当前场景里任何直接写出名字的节点都隐藏 */
    F.lockedEggNames().forEach(name => {
      if (!name || name.length < 2) return;
      let nodes = [];
      try { nodes = Array.prototype.slice.call(body.querySelectorAll('.card-d, .row, .fx-npc, .ct-x')); }
      catch(e){ return; }
      nodes.forEach(el => {
        if (el.children && el.children.length > 3) return;
        if (el.textContent && el.textContent.indexOf(name) >= 0){
          el.classList.add('fx21-hidden');
          el.setAttribute('data-extra', 'fx21-egg-gate');
        }
      });
    });
  },

  /* =========================================================
     G19. 引导收编：帮助页 10 条 + 晟轩攻略本 12 条
     ========================================================= */
  patchGuide(){
    const F = this.F();
    if (!F || !F.flags.guide) return;
    const self = this;
    /* 帮助页：静态 .help-body 直接 append 一次，不覆盖原内容 */
    try {
      if (typeof document !== 'undefined' && document.querySelector){
        const host = document.querySelector('.help-body');
        if (host && !host.querySelector('[data-extra="fx21-help"]')){
          const list = F.guideHelp();
          if (list.length){
            const box = document.createElement('div');
            box.className = 'fx21-help-block';
            box.setAttribute('data-extra', 'fx21-help');
            let h = '<h4>🕯️ 山谷里的老规矩</h4>';
            list.forEach(g => {
              h += '<div class="fx21-help-row"><b>' + this.esc(g.title) + '</b>' +
                '<span>' + this.esc(g.text) + '</span></div>';
            });
            box.innerHTML = h;
            host.appendChild(box);
            F._profile.guideAppended++;
          }
        }
      }
    } catch(e){}
    /* 攻略本：包装 UI7.openGuide，在 orig 生成的 pickerBody 后追加 12 条。
       但这 12 条已由 FX21.installGuide() 并进 DATA.SX_TIPS，攻略本本来就会列出
       （听过才亮）。此时再追加一块，同一页会出现两遍，还会把没讲过的标题提前亮出来。 */
    const guideInPool = (() => {
      try {
        const D = F.data();
        return !!(D && Array.isArray(D.SX_TIPS) &&
          D.SX_TIPS.some(t => t && String(t.id).indexOf('g21_') === 0));
      } catch(e){ return false; }
    })();
    if (!guideInPool && typeof UI7 !== 'undefined' && UI7 && typeof UI7.openGuide === 'function' &&
        !UI7.openGuide._fx21Wrapped){
      const orig = UI7.openGuide.bind(UI7);
      const wrapped = function(){
        const r = orig.apply(UI7, arguments);
        try {
          const body = (typeof document !== 'undefined') && document.getElementById
            ? document.getElementById('pickerBody') : null;
          const list = F.guideShengxuan();
          if (body && list.length && !body.querySelector('[data-extra="fx21-guide"]')){
            const box = document.createElement('div');
            box.className = 'fx21-guide-block';
            box.setAttribute('data-extra', 'fx21-guide');
            let h = '<div class="fx21-guide-h">📓 他又补了几页</div><div class="guide-list">';
            list.forEach(g => {
              h += '<div class="guide-row"><span class="tip-tag">' + self.esc(g.tag) + '</span>' +
                '<span class="gr-main"><b>' + self.esc(g.title) + '</b><span>' +
                self.esc(g.text) + '</span></span></div>';
            });
            h += '</div>';
            box.innerHTML = h;
            body.appendChild(box);
            F._profile.guideAppended++;
          }
        } catch(e){}
        return r;
      };
      wrapped._fx21Wrapped = true;
      UI7.openGuide = wrapped;
      F._wrapped.push('UI7.openGuide');
    }
    /* 「📓 讨教」弹层追加一条通往攻略本的入口，保证功能提示不消失 */
    const U = this.U();
    if (U && U.actions && typeof U.actions.sxTip === 'function' && !U.actions.sxTip._fx21Wrapped){
      const orig = U.actions.sxTip;
      const wrapped = function(){
        const r = orig.apply(U.actions, arguments);
        try {
          const body = (typeof document !== 'undefined') && document.getElementById
            ? document.getElementById('pickerBody') : null;
          if (body && !body.querySelector('[data-extra="fx21-tip"]')){
            const d = document.createElement('div');
            d.className = 'fx21-tip-entry';
            d.setAttribute('data-extra', 'fx21-tip');
            d.innerHTML = '<div class="card-d">' + self.esc(F.text('tip_new',
              '本子后面又添了几页，翻一翻吧。')) + '</div>' +
              '<div class="fxd-btns">' + self.btn('sxGuide', '📚 翻攻略本', undefined, undefined, 'gold') + '</div>';
            body.appendChild(d);
          }
        } catch(e){}
        return r;
      };
      wrapped._fx21Wrapped = true;
      U.actions.sxTip = wrapped;
      F._wrapped.push('UI.actions.sxTip');
    }
  },

  /* =========================================================
     G20 / G21. 文本覆盖：toast 包装 + DOM 幂等替换（每帧最多一次）
     ========================================================= */
  patchText(){
    const F = this.F();
    if (!F || !F.flags.guideInline) return;
    /* toast 是全局 function 声明，跟 fx14 一样的包装方式 */
    if (typeof toast === 'function' && !toast._fx21Wrapped){
      const orig = toast;
      const self = this;
      /* 文本去 AI 味 + 未解锁彩蛋名兜底（toast 是非 DOM 路径） */
      const wrapped = function(msg){ return orig(self.maskNames(F.replaceText(msg))); };
      wrapped._fx21Wrapped = true;
      try { toast = wrapped; } catch(e){ try { window.toast = wrapped; } catch(e2){} }
      F._wrapped.push('toast');
    }
  },
  applyTextTargets(){
    const F = this.F();
    if (!F || !F.flags.guideInline || typeof document === 'undefined') return;
    /* 只扫 sceneBody 会漏掉弹层与小卖部、剧院这些常用面板，
       而「8 心后送花束解锁上限」这类提示恰恰长在面板里。
       改扫整页；靠 innerHTML 长度做幂等，同一帧不重复扫。 */
    const body = document.body;
    if (!body) return;
    const targets = F.textTargets();
    if (!targets.length) return;
    /* 幂等：同一份 innerHTML 只扫描一次 */
    const html = body.innerHTML || '';
    const frame = (typeof state !== 'undefined' && state) ? String(state.day) + ':' + html.length : html.length;
    if (body._fx21TextMark === frame && body._fx21TextHTML === html) return;
    body._fx21TextMark = frame;
    body._fx21TextHTML = html;
    body.setAttribute('data-extra', 'fx21-text');
    let walker = null;
    try { walker = document.createTreeWalker(body, 4 /* NodeFilter.SHOW_TEXT */, null, false); }
    catch(e){ return; }
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    let lockedNames = [];
    try { lockedNames = F.lockedEggNames() || []; } catch(e){}
    for (let i = 0; i < nodes.length; i++){
      const t = nodes[i];
      if (!t || !t.nodeValue) continue;
      const parent = t.parentNode;
      if (!parent || (parent.nodeName === 'SCRIPT') || (parent.nodeName === 'STYLE')) continue;
      const next = this.maskNames(F.replaceText(t.nodeValue), lockedNames);
      if (next !== t.nodeValue) t.nodeValue = next;
    }
  },

  /* =========================================================
     事件队列展示端（与 UI10 / FX15 队列互斥，不覆盖同帧弹层）
     ========================================================= */
  storyHTML(item){
    const F = this.F();
    if (!F) return '';
    const o = item.opts || {};
    const lines = Array.isArray(item.lines) ? item.lines : [String(item.lines || '')];
    const pt = o.portraitId ? this.portrait(o.portraitId, { label:false, size:'sm', mood:o.mood }) : '';
    let h = '<div class="fx-dialog fx21-dialog' + (pt ? ' with-pt' : '') + '">';
    if (pt) h += '<div class="fxd-portrait">' + pt + '</div>';
    h += '<div class="fxd-main">';
    if (o.speaker) h += '<div class="fxd-head"><b>' + this.esc(this.maskNames(this.nameOf(o.speaker))) + '</b></div>';
    lines.forEach(l => { h += '<div class="fxd-line" data-tw>' + this.esc(this.maskNames(l)) + '</div>'; });
    if (o.badge) h += '<div class="fxd-note"><span class="fx-badge">' + this.esc(o.badge) + '</span></div>';
    h += '<div class="fxd-btns">' + this.btn('fx21StoryNext', '继续', undefined, undefined, 'gold') + '</div>';
    h += '<div class="fxd-tip">点一下显示全部 ▾</div></div></div>';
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
    if (F.storyBusy()) return;
    if (typeof document === 'undefined') return;
    const picker = document.getElementById('picker');
    if (picker && !picker.classList.contains('hidden')){ this.retryDrain(); return; }
    if (typeof UI10 !== 'undefined' && UI10 &&
        (UI10._showing || (Array.isArray(UI10._queue) && UI10._queue.length))){ this.retryDrain(); return; }
    const F15 = F.fx15 ? F.fx15() : null;
    if (F15 && typeof F15.storyBusy === 'function' && F15.storyBusy()){ this.retryDrain(); return; }
    const item = F.nextStory();
    if (!item) return;
    this._drainRetries = 0;
    F.storyShown(item);
    U.openPicker(this.maskNames(item.title || '山谷来信'), this.storyHTML(item));
  },
  finishStory(){
    this.hide();
    const F = this.F();
    if (F) F.closeStory();
    const self = this;
    setTimeout(() => self.drainStory(), 160);
  },

  /* =========================================================
     afterRender：幂等追加 + 归位 + 文本覆盖
     ========================================================= */
  afterRender(){
    if (typeof document === 'undefined') return;
    try { this.applyPlacement(); } catch(e){}
    try { this.applyTextTargets(); } catch(e){}
    try { this.ensureHudEntry(); } catch(e){}
  },
  ensureHudEntry(){
    const host = document.getElementById('app');
    if (!host || document.getElementById('fx21HudEntry')) return;
    const el = document.createElement('div');
    el.id = 'fx21HudEntry';
    el.setAttribute('data-extra', 'fx21-hud-entry');
    el.className = 'fx21-hud-entry';
    el.innerHTML = '<button class="mini-btn fx21-hud-btn" data-act="fx21Homes" title="每家每户">🏘️</button>';
    host.appendChild(el);
  },

  /* =========================================================
     注册
     ========================================================= */
  init(){
    const U = this.U(), F = this.F();
    if (!U || !U.actions || !U.afterRender || !U.sceneRenderers || !F) return;
    const A = U.actions;
    try { this.patchAbyss(); } catch(e){}
    try { this.patchCommunity(); } catch(e){}
    try { this.patchTheatre(); } catch(e){}
    try { this.patchNpcCards(); } catch(e){}
    try { this.patchGuide(); } catch(e){}
    try { this.patchText(); } catch(e){}

    /* 动作：键名统一 fx21 前缀 */
    A.fx21EnterHome     = (id) => this.openHome(id);
    A.fx21HomeStory     = (id, key) => this.playHomeStory(id, key);
    A.fx21DivaStory     = (id, key) => this.playDivaStory(id, key);
    A.fx21Intimacy      = (id, kind) => this.playIntimacy(id, kind);
    A.fx21LetterOpen    = (id) => this.openLetter(id);
    A.fx21LetterSend    = (id, tpl) => this.sendLetter(id, tpl);
    A.fx21ChooseRoute   = (id) => { const r = F.chooseRoute(id, F.ensure() && F.ensure().relic);
                                     if (!r.ok) this.toast(r.msg); this.refresh(true); };
    A.fx21ChooseRelic   = (id) => { const f = F.ensure();
                                     if (f) f.relic = String(id || '');
                                     F.saveQuiet(); this.refresh(true); };
    A.fx21StartDive     = () => {
      const r = F.route();
      if (!r){ this.toast('先挑一条路。'); return; }
      if (A.fx14StartRun) { A.fx14StartRun(); return; }
      try { if (F.fx14() && F.fx14().startRun) F.fx14().startRun(); this.refresh(true); } catch(e){}
    };
    A.fx21Homes         = () => { this.hide(); this.refresh(true); };
    A.fx21StoryNext     = () => this.finishStory();
    A.fx21Diagnostics   = () => { this.toast('FX21 maps=' + F.mapCount() + ' scenes=' + F.sceneCount()); };

    U.afterRender.push(() => this.afterRender());

    if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
      const self = this;
      Hooks.on('fx21Story', () => setTimeout(() => self.drainStory(), 0));
      Hooks.on('loaded', () => setTimeout(() => { try { self.afterRender(); } catch(e){} }, 80));
      Hooks.on('hud', () => { /* afterRender 已覆盖，避免高频重复扫描 */ });
    }
    if (F.flags) F.flags.uiReady = true;
  }
};

/* world17.js 已先加载；DOM 已就绪，state 尚未载入（boot.js 负责）。
   init() 只注册函数与钩子，不读取存档。 */
UI21.init();

/* 文件名与模块名对齐：ui17.js 的对外对象同时暴露为 UI17。
   （FX2.0 的规则层叫 FX21，界面层早期只有 UI21 一个名字，排查时容易找不到） */
const UI17 = UI21;
