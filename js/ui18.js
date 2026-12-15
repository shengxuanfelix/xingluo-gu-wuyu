/* =========================================================
   ui18.js —— FX2.1 深渊「下潜前的打算」界面层
   ---------------------------------------------------------
   加载位置：js/ui17.js 之后、js/boot.js 之前。
   只拼接 HTML 与注册动作，规则全部问 world18.js（FX22）。

   做三件事：
     1. 把 FX2.0 那张路线卡并进 FX1.8 的准备页：路线 / 旧物 / 契约
        三件事挨着放，一次选完再下去。
     2. 底下补声望条、今日深渊、上一趟的战绩。
     3. 走下去之后，岔路页顶上挂一条「这一局的规则」。
   ========================================================= */
'use strict';

const UI22 = {
  /* 取依赖：全部走 typeof 守卫，缺一个也不抛异常 */
  U(){ return (typeof UI15 !== 'undefined') ? UI15 : null; },
  F(){ return (typeof FX22 !== 'undefined') ? FX22 : null; },
  esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },
  n(v, d){ const x = Number(v); return isFinite(x) ? x : (d || 0); },

  /* =========================================================
     一、下潜前：路线 / 旧物 / 契约
     ========================================================= */
  routesCard(){
    const F = this.F();
    if (!F) return '';
    const cur = F.currentRoute() || {};
    const list = F.routes();
    let h = '<div class="fx22-h">🪜 走哪条路</div>' +
      '<div class="fx22-routes">';
    list.forEach(r => {
      const on = String(r.id) === String(cur.id);
      h += '<button class="fx22-route' + (on ? ' on' : '') + '" data-act="fx22Route" data-id="' +
        this.esc(r.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="fx22-em" aria-hidden="true">' + this.esc(r.emoji) + '</span>' +
        '<b>' + this.esc(r.name) + (on ? ' <em>· 当前</em>' : '') + '</b>' +
        '<i>' + this.esc(r.line) + '</i>' +
        '<u>' + this.esc(r.desc || '') + '</u>' +
      '</button>';
    });
    h += '</div>';
    return h;
  },

  carriesCard(){
    const F = this.F();
    if (!F) return '';
    const M = F.mod();
    const curId = String((F.ensure() && F.ensure().relic) || '');
    const carry = F.carryDef();
    const list = F.relicOptions();
    let h = '<div class="fx22-h">🕯️ 带哪件旧东西</div>';
    if (M.carryOff){
      h += '<div class="card-d fx22-off">这一局的契约不让你带东西。空着手下去。</div>';
      return h;
    }
    if (!list.length){
      h += '<div class="card-d">' + this.esc(F.text('relic_none', '手里还没有能带下去的东西。')) + '</div>';
      return h;
    }
    h += '<div class="fx22-carries">';
    list.forEach(r => {
      const on = String(r.id) === curId;
      h += '<button class="fx22-carry' + (on ? ' on' : '') + '" data-act="fx22Carry" data-id="' +
        this.esc(r.id) + '" title="' + this.esc(r.desc || '') + '" aria-pressed="' +
        (on ? 'true' : 'false') + '">' +
        '<span aria-hidden="true">' + this.esc(r.emoji) + '</span>' + this.esc(r.name) +
        (on ? ' <em>· 当前</em>' : '') + '</button>';
    });
    h += '<button class="fx22-carry ghost' + (curId ? '' : ' on') + '" data-act="fx22Carry" data-id="">空手下去</button>';
    h += '</div>';
    h += '<div class="card-d fx22-hint">' + this.esc(F.text('relic_carry_hint', '这件不占本局六件的名额。')) +
      (carry && carry.desc ? ' <span class="fx22-dim">' + this.esc(carry.desc) + '</span>' : '') + '</div>';
    return h;
  },

  pactsCard(){
    const F = this.F();
    if (!F) return '';
    const cur = F.currentPact();
    const list = F.pacts();
    let h = '<div class="fx22-h">📜 要不要给自己加点难</div>' +
      '<div class="card-d fx22-hint">' + this.esc(F.text('pact_warned', '契约定下就不退了，奖励会跟着涨。')) + '</div>' +
      '<div class="fx22-pacts">';
    h += '<button class="fx22-pact none' + (!cur ? ' on' : '') + '" data-act="fx22Pact" data-id="" aria-pressed="' +
      (!cur ? 'true' : 'false') + '">不加快</button>';
    list.forEach(p => {
      const on = !!cur && String(cur.id) === String(p.id);
      h += '<button class="fx22-pact' + (on ? ' on' : '') + '" data-act="fx22Pact" data-id="' +
        this.esc(p.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span aria-hidden="true">' + this.esc(p.emoji) + '</span>' +
        '<b>' + this.esc(p.name) + '</b>' +
        '<i>' + this.esc(p.line) + '</i>' +
        '<u>' + this.esc(p.desc || '') + '</u>' +
      '</button>';
    });
    h += '</div>';
    return h;
  },

  prepCard(){
    const F = this.F();
    if (!F) return '';
    const stats = F.prepStats();
    if (!stats) return '';
    const M = F.mod();
    let h = '<div class="card-d">' + this.esc(F.text('prep_intro',
      '走下去之前先把三件事定下来：走哪条路、带哪件旧东西、要不要给自己加点难。')) + '</div>';
    h += '<div class="fx22-sum">' +
      '<span>每层 <b>' + M.nodes + '</b> 段</span>' +
      '<span>敌人生命 <b>×' + (Math.round(M.hpMul * 100) / 100) + '</b></span>' +
      '<span>敌人伤害 <b>×' + (Math.round(M.dmgMul * 100) / 100) + '</b></span>' +
      '<span>金币 <b>×' + (Math.round(stats.coinsMul * 100) / 100) + '</b></span>' +
      '<span>生命上限 <b>' + stats.maxHp + '</b></span>' +
    '</div>';
    h += this.routesCard();
    h += this.carriesCard();
    h += this.pactsCard();
    return '<div class="card fx22-prep"><div class="card-t">🧭 ' +
      this.esc(F.text('prep_title', '下潜前的打算')) +
      ' <span class="ct-x">定了就照着走</span></div>' + h + '</div>';
  },

  /* =========================================================
     二、下潜后：声望 / 今日深渊 / 上一趟
     ========================================================= */
  rankCard(){
    const F = this.F();
    if (!F) return '';
    const pts = F.rankPts();
    const cur = F.rankOf(pts);
    const next = F.rankNext(pts);
    const from = this.n(cur.need, 0);
    const to = next ? this.n(next.need, 0) : from;
    const pct = next ? Math.max(0, Math.min(100, (pts - from) / Math.max(1, to - from) * 100)) : 100;
    const bonus = F.rankBonus();
    const parts = [];
    if (bonus.maxHp) parts.push('生命 +' + bonus.maxHp);
    if (bonus.draw) parts.push('抽牌 +' + bonus.draw);
    if (bonus.energy) parts.push('能量 +' + bonus.energy);
    if (bonus.strength) parts.push('力量 +' + bonus.strength);
    if (bonus.damage) parts.push('攻击 +' + bonus.damage);
    if (bonus.coinsPct) parts.push('金币 +' + Math.round(bonus.coinsPct * 100) + '%');

    let h = '<div class="fx22-bar"><i style="width:' + pct.toFixed(1) + '%"></i>' +
      '<b>' + (next ? (pts + ' / ' + to) : (pts + ' · 满级')) + '</b></div>' +
      '<div class="card-d">' +
      (parts.length ? '累计加成：' + this.esc(parts.join(' · '))
                    : '还没有加成，再往下走几趟。') + '</div>';
    if (next) h += '<div class="card-d fx22-dim">下一级「' + this.esc(next.name) + '」还差 ' + (to - pts) + ' 点 · ' + this.esc(next.desc || '') + '</div>';
    return '<div class="card fx22-rank"><div class="card-t">🪜 声望 <span class="ct-x">Lv.' +
      this.n(cur.lv, 1) + ' ' + this.esc(cur.name || '') + '</span></div>' + h + '</div>';
  },

  dailyCard(){
    const F = this.F();
    if (!F) return '';
    const d = F.daily();
    const fl = F.dailyFloors();
    const day = F.day();
    let h = '<div class="card-d">';
    if (d.active) h += '正在今日深渊里（第 ' + fl + ' 层那次）。';
    else if (d.done) h += this.esc(F.text('daily_done', '今天已经通关了。再走一遍只能练手，不再发东西。'));
    else h += this.esc(F.text('daily_ready', '今天还没下去。这一局的岔路是固定的，跟别人一样。'));
    h += '</div>';
    if (d.best) h += '<div class="card-d">今天最深走到第 <b>' + d.best + '</b> 层。</div>';
    if (d.lastResult && d.lastResult.got && d.lastResult.got.length){
      h += '<div class="card-d fx22-dim">上次拿到：' + this.esc(d.lastResult.got.join(' · ')) + '</div>';
    }
    const rw = (F.dailyCfg().reward) || {};
    h += '<div class="card-d fx22-dim">固定 ' + fl + ' 层 · ' +
      '首次通关 金币 +' + this.n(rw.coins, 0) +
      (rw.exp ? ' / 阅历 +' + this.n(rw.exp, 0) : '') +
      (rw.relic ? ' / 一件遗物' : '') + '</div>';
    if (!d.active){
      h += '<div class="fx22-acts"><button class="fx22-go' + (d.done ? ' ghost' : '') +
        '" data-act="fx22Daily"' + (d.done ? ' disabled' : '') + '>📅 ' +
        (d.done ? '今天来过了' : '走一趟今日深渊') + '</button></div>';
    }
    return '<div class="card fx22-daily"><div class="card-t">📅 ' +
      this.esc(F.text('daily_head', '今日深渊')) +
      ' <span class="ct-x">今天 · 第 ' + day + ' 天</span></div>' + h + '</div>';
  },

  lastRunCard(){
    const F = this.F();
    if (!F) return '';
    const f = F.ensure();
    if (!f) return '';
    const last = f.lastRun;
    let h = '';
    if (!last){
      h = '<div class="card-d">' + this.esc(F.text('no_last_run', '还没下过潜。')) + '</div>';
    } else {
      const route = F.routeDef(last.route);
      const pact = F.pactDef(last.pact);
      h = '<div class="card-d">' + this.esc(F.fmt('last_run',
        { floor:last.floor, pts:last.pts }, '上一趟：第 ' + last.floor + ' 层 · 声望 +' + last.pts)) +
        (last.win ? ' · 通了' : ' · 没走完') + '</div>' +
        (route || pact ? '<div class="card-d fx22-dim">' +
          (route ? this.esc(route.emoji + ' ' + route.name) : '') +
          (route && pact ? ' · ' : '') +
          (pact ? this.esc('📜 ' + pact.name) : '') + '</div>' : '');
    }
    const st = f.stats || {};
    h += '<div class="card-d fx22-dim">下潜 ' + this.n(st.runs, 0) + ' 次 · 通关 ' +
      this.n(st.clears, 0) + ' 次 · 最深 ' + this.n(st.bestFloor, 0) + ' 层' +
      (st.dailyRuns ? ' · 今日深渊 ' + this.n(st.dailyRuns, 0) + ' 次' : '') + '</div>';
    return '<div class="card fx22-last"><div class="card-t">🧾 上一趟</div>' + h + '</div>';
  },

  /* =========================================================
     三、走进深渊之后：这一局的规则挂一条在顶上
     ========================================================= */
  runBarHTML(){
    const F = this.F();
    if (!F) return '';
    const M = F.mod();
    const route = F.currentRoute();
    const pact = F.currentPact();
    const carry = F.carryDef();
    const d = F.daily();
    const chips = [];
    if (route) chips.push('<span class="fx22-chip r"><span aria-hidden="true">' + this.esc(route.emoji) +
      '</span>' + this.esc(route.name) + '</span>');
    if (pact) chips.push('<span class="fx22-chip p"><span aria-hidden="true">' + this.esc(pact.emoji) +
      '</span>' + this.esc(pact.name) + '</span>');
    if (carry) chips.push('<span class="fx22-chip c" title="' + this.esc(carry.desc || '') + '"><span aria-hidden="true">' +
      this.esc(carry.emoji) + '</span>' + this.esc(carry.name) + '</span>');
    if (d && d.active) chips.push('<span class="fx22-chip d">📅 今日 · 共 ' + F.dailyFloors() + ' 层</span>');
    if (!chips.length) return '';
    return '<div class="fx22-runbar">' + chips.join('') +
      '<span class="fx22-chip x">每层 ' + M.nodes + ' 段</span></div>';
  },

  /* =========================================================
     四、接管：准备页 / 岔路页 / 段落圆点
     ========================================================= */
  patch(){
    const U = this.U(), F = this.F();
    if (!U || !F || U._fx22Patched) return;
    const self = this;

    /* 4.1 段落圆点：UI15 里读的是 DATA.FX18.nodesPerFloor，
           路线改成 4 段 / 2 段之后就对不上了。这里给它一份改过的配置。 */
    if (typeof U.cfg === 'function'){
      const origCfg = U.cfg.bind(U);
      U.cfg = function(){
        const c = origCfg() || {};
        let n = c.nodesPerFloor;
        try { n = FX18.nodesPerFloor(); } catch(e){ n = c.nodesPerFloor; }
        if (n === c.nodesPerFloor) return c;
        const out = {};
        Object.keys(c).forEach(k => { out[k] = c[k]; });
        out.nodesPerFloor = n;
        return out;
      };
    }

    /* 4.2 准备页：上面三件事，下面声望 / 今日 / 上一趟 */
    const prevStart = U.startHTML.bind(U);
    U.startHTML = function(){
      let mid = '';
      try { mid = prevStart(); } catch(e){ mid = ''; }
      let head = '';
      try { head = self.prepCard(); } catch(e){ console.error('[fx22 prep]', e); }
      let tail = '';
      try { tail = self.rankCard() + self.dailyCard() + self.lastRunCard(); } catch(e){ console.error('[fx22 tail]', e); }
      return head + mid + tail;
    };

    /* 4.3 岔路页：顶上加一条本局规则 */
    const prevFork = U.forkHTML.bind(U);
    U.forkHTML = function(){
      let mid = '';
      try { mid = prevFork(); } catch(e){ mid = ''; }
      try { return self.runBarHTML() + mid; } catch(e){ return mid; }
    };

    /* 4.4 FX2.0 那张独立的准备卡被并进来了，别再画第二份 */
    try {
      if (typeof UI21 !== 'undefined' && UI21 && typeof UI21.routeCardHTML === 'function'){
        UI21.routeCardHTML = function(){ return ''; };
      }
      /* 下潜途中不必再挂一张「第七区」介绍卡：那几段说明是给第一次
         下来的人看的，进了岔路只会把真正要点的东西挤出屏幕。 */
      if (UI21 && typeof UI21.regionCardHTML === 'function'){
        const origRegion = UI21.regionCardHTML.bind(UI21);
        UI21.regionCardHTML = function(){
          try { if (FX18.ensure().active) return ''; } catch(e){}
          return origRegion();
        };
      }
    } catch(e){}

    /* 4.4b 场景头：FX2.0 往上追加的那块和原生头挤在一个 flex 行里，
           「谷底深渊」被压成竖排；加上它和第 3 行的第七区卡内容重复，
           这里只保留原生头（层数 / 层名 / 战斗中血量 / 最深记录）。 */
    try {
      if (typeof UI !== 'undefined' && UI && UI.headRenderers &&
          typeof UI.headRenderers.abyss === 'function'){
        UI.headRenderers.abyss = function(){
          try {
            return (typeof UI10 !== 'undefined' && UI10.abyssHead) ? UI10.abyssHead() : '';
          } catch(e){ return ''; }
        };
      }
    } catch(e){}

    /* 4.5 动作 */
    const A = (typeof UI !== 'undefined' && UI && UI.actions) ? UI.actions : null;
    if (A){
      A.fx22Route = (id) => {
        const r = F.setRoute(id);
        if (!r.ok){ this.toast(r.msg || '换不了'); return; }
        try { Sound.play('ui'); } catch(e){}
        this.refresh();
      };
      A.fx22Carry = (id) => {
        const r = F.setCarry(id);
        if (!r.ok){ this.toast(r.msg || '带不了'); return; }
        try { Sound.play('ui'); } catch(e){}
        this.refresh();
      };
      A.fx22Pact = (id) => {
        const r = F.setPact(id);
        if (!r.ok){ this.toast(r.msg || '立不了这个契约'); return; }
        try { Sound.play('ui'); } catch(e){}
        this.refresh();
      };
      A.fx22Daily = () => {
        const r = F.dailyEnter();
        if (!r.ok){ this.toast(r.msg || '今天下不去'); return; }
        this.toast('📅 今日深渊 · ' + F.dailyFloors() + ' 层 · 岔路固定');
        this.refresh();
      };
    }

    U._fx22Patched = true;
  },

  refresh(){
    try { if (typeof UI !== 'undefined' && UI && UI.renderWorld) UI.renderWorld(true); } catch(e){}
  },
  toast(msg){
    try { if (typeof toast === 'function') toast(msg); } catch(e){}
  },

  init(){
    try { this.patch(); } catch(e){ console.error('[fx22 ui]', e); }
  }
};

UI22.init();
