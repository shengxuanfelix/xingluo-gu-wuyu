/* =========================================================
   ui7.js —— 星洛谷狂想曲 FX1.4 界面
   村长家 / 晟轩 / 小知识 / 婚礼仪式 / 离婚 / 天依婚礼
   ========================================================= */
'use strict';

const UI7 = {
  init(){
    this.registerScenes();
    this.registerActions();
    this.registerHooks();
  },

  refresh(){ if (typeof UI !== 'undefined') UI.renderWorld(true); },

  avatar(size){
    const s = size || 58;
    return '<span class="sx-av" style="width:' + s + 'px;height:' + s + 'px">' +
      '<svg viewBox="0 0 64 64"><defs><radialGradient id="sxg" cx="50%" cy="28%" r="80%">' +
      '<stop offset="0%" stop-color="#fff7e6"/><stop offset="70%" stop-color="#f0d9b0"/>' +
      '<stop offset="100%" stop-color="#c9a877"/></radialGradient></defs>' +
      '<circle cx="32" cy="32" r="31" fill="url(#sxg)"/>' +
      '<path d="M14 64 Q15 51 32 49 Q49 51 50 64Z" fill="#5b7a9c"/>' +
      '<path d="M27 49 L32 56 L37 49 L34 47 L30 47Z" fill="#fffaf0"/>' +
      '<ellipse cx="32" cy="33" rx="12" ry="13" fill="#ffe4cf"/>' +
      '<path d="M19 28 Q19 16 32 16 Q45 16 45 28 Q40 21 32 23 Q24 21 19 28Z" fill="#3a2a20"/>' +
      '<ellipse cx="27" cy="34" rx="1.8" ry="2.2" fill="#3a2a20"/>' +
      '<ellipse cx="37" cy="34" rx="1.8" ry="2.2" fill="#3a2a20"/>' +
      '<path d="M29 39 Q32 42 35 39" stroke="#c4736b" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M20 26 Q32 18 44 26" stroke="#5a4030" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/>' +
      '</svg><i class="sx-badge">🎩</i></span>';
  },

  playerAvatar(size){
    const s = size || 58;
    return '<span class="sx-av ply-av" style="width:' + s + 'px;height:' + s + 'px">' +
      '<svg viewBox="0 0 64 64"><defs><radialGradient id="plyg" cx="50%" cy="28%" r="80%">' +
      '<stop offset="0%" stop-color="#ffffff"/><stop offset="72%" stop-color="#dff0c8"/>' +
      '<stop offset="100%" stop-color="#8fbf6a"/></radialGradient></defs>' +
      '<circle cx="32" cy="32" r="31" fill="url(#plyg)"/>' +
      '<path d="M15 64 Q16 52 32 50 Q48 52 49 64Z" fill="#6b8ba8"/>' +
      '<ellipse cx="32" cy="34" rx="12" ry="13" fill="#ffe4cf"/>' +
      '<path d="M18 26 Q32 13 46 26 Q32 21 18 26Z" fill="#c9a877"/>' +
      '<path d="M15 26 Q32 20 49 26 Q32 23 15 26Z" fill="#e8c98f"/>' +
      '<ellipse cx="27" cy="35" rx="1.8" ry="2.2" fill="#3a2a20"/>' +
      '<ellipse cx="37" cy="35" rx="1.8" ry="2.2" fill="#3a2a20"/>' +
      '<path d="M29 40 Q32 43 35 40" stroke="#c4736b" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="23" cy="39" rx="2.6" ry="1.4" fill="#ff9aa2" opacity=".4"/>' +
      '<ellipse cx="41" cy="39" rx="2.6" ry="1.4" fill="#ff9aa2" opacity=".4"/>' +
      '</svg><i class="sx-badge">🌱</i></span>';
  },

  hearts(){
    const h = Shengxuan.hearts();
    return '<span class="dh-h">' + '♥'.repeat(h) + '<i>' + '♡'.repeat(5 - h) + '</i></span>';
  },

  /* =========================================================
     场景
     ========================================================= */
  registerScenes(){
    UI.sceneRenderers.villagehome = () => this.villageHTML();
    UI.headRenderers.villagehome = () => {
      const g = Wedding.ensure();
      const st = Wedding.partnerId()
        ? '伴侣 · ' + Wedding.partnerName()
        : (g.pending ? '有一场婚礼等着办' : '村务与婚礼');
      return '<span class="sh-em">🏡</span>' +
        '<div style="min-width:0;flex:1"><div class="sh-t">村长家</div>' +
        '<div class="sh-d">晟轩住的地方 · 茶一直温着</div></div>' +
        '<span class="sh-v">' + esc(st) + '</span>';
    };
  },

  villageHTML(){
    const w = World.w();
    const g = Wedding.ensure();
    const sx = Shengxuan.rec();
    const tips = Shengxuan.tipCount();
    const next = Shengxuan.nextStory();
    let html = '';

    /* 晟轩 */
    let sxInner = '<div class="sx-hero">' + this.avatar(62) +
      '<div class="sx-main"><div class="sx-name">晟轩 <span class="pill">村长</span>' +
        (next ? ' <span class="pill gold">有话想说</span>' : '') + '</div>' +
        '<div class="sx-tag">' + esc(Shengxuan.def().tag) + '</div>' +
        '<div class="sx-h">' + this.hearts() + ' <b>' + sx.hearts + '/5</b>' +
          ' <span class="sx-met">听过 ' + tips + ' 条小知识</span></div></div></div>';
    const gCount = Shengxuan.gossipCount ? Shengxuan.gossipCount() : 0;
    const gTotal = Shengxuan.gossips ? Shengxuan.gossips().length : 0;
    sxInner += '<div class="sx-acts">' +
      btn('sxTalk', '💬 聊两句', 'daily', undefined, 'gold') +
      btn('sxGossip', '🗣 聊八卦' + (gCount ? ' <i class="g-num">' + gCount + '/' + gTotal + '</i>' : ''), undefined, undefined) +
      btn('sxTip', '📓 讨教', undefined, undefined) +
      btn('sxStory', '📖 故事', undefined, undefined) +
      btn('sxGuide', '📚 攻略本', undefined, undefined, 'gray') +
      '</div>';
    sxInner += '<div class="sx-quote">「' + esc(Shengxuan.fanLine()) + '」</div>';
    html += card('🎩 村长晟轩', sxInner, 'sx-card');

    /* 婚礼台 */
    const pending = g.pending;
    const partner = Wedding.partnerId();
    let wed = '';
    if (pending){
      const isDiva = pending.kind === 'diva';
      const def = isDiva ? DATA.divaById(pending.id) : DATA.ROMANCE.find(r => r.id === pending.id);
      const av = isDiva ? UI6.avatar(pending.id, 54) : '<span class="pd-em" style="--c:' + ((def && def.color) || '#e8a13a') + '">' + (def ? def.emoji : '💍') + '</span>';
      wed += '<div class="wedding-pending">' + av +
        '<div class="wp-main"><b>' + esc(def ? def.name : '那个人') + '</b>' +
        '<span>红布已经铺好了，就等你们站过来。</span></div></div>';
      wed += '<div class="card-d">' + esc(DATA.WEDDING_TEXT.open[0]) + '</div>' +
        '<div class="card-d">' + esc(DATA.WEDDING_TEXT.open[1]) + '</div>' +
        '<div class="row-btns">' + btn('weddingHost', '💍 开始仪式', undefined, undefined, 'gold') +
        btn('weddingCancel', '再等等', undefined, undefined, 'gray') + '</div>';
    } else if (partner){
      const isDiva = Wedding.kind() === 'diva';
      const def = isDiva ? DATA.divaById(partner) : DATA.ROMANCE.find(r => r.id === partner);
      wed += '<div class="wedding-pending">' +
        (isDiva ? UI6.avatar(partner, 54) : '<span class="pd-em" style="--c:' + ((def && def.color) || '#e8a13a') + '">' + (def ? def.emoji : '💞') + '</span>') +
        '<div class="wp-main"><b>' + esc(def ? def.name : '伴侣') + '</b>' +
        '<span>第 ' + ((def && (isDiva ? Diva.rec(partner) : Romance.rec(partner)).marriedDay) || '?') + ' 天，在村长家办的。</span></div></div>';
      wed += '<div class="card-d">村规第一页：一个人只能有一位伴侣。过不下去，也可以在我这儿把话说清楚。</div>';
      wed += '<div class="row-btns">' + btn('divorceOpen', '💔 把话说清楚', undefined, undefined, 'gray') + '</div>';
      if (isDiva && partner === 'tianyi'){
        wed += '<div class="vow-box">「感谢你跨越次元壁来见我。」</div>';
      }
    } else {
      wed += '<div class="wedding-empty"><span>🕯️</span><div>红布叠在柜子里，烛台擦得很亮。' +
        '等你和谁走到 10 心、带上戒指，来这儿说一声。</div></div>';
      if (g.pending === null && World.w().divaLover && !World.w().divaPartner){
        wed += '<div class="card-d">晟轩看了你一眼：「剧院那位……你打算怎么办？」</div>';
      }
    }
    html += card('💍 婚礼台', wed, 'wedding-altar');

    /* 天依倒计时 / 已婚后 */
    let wall = '';
    if (World.w().tianyiLocked){
      wall += '<div class="tianyi-wall married">' +
        '<div class="tw-em">📷</div><div class="tw-main"><b>墙上多了一张合影</b>' +
        '<span>晟轩和洛天依，站在那块红布前面。照片上三个人都在笑。</span></div></div>' +
        '<div class="card-d">天依还是会唱歌，还是会跟你聊天。只是有些话，她不能再对你说了。</div>' +
        btn('tianyiWeddingRead', '看看那天', undefined, undefined, 'gray');
    } else if (g.tianyiDay && !g.tianyiDone){
      const left = Wedding.tianyiDaysLeft();
      wall += '<div class="tianyi-wall count"><div class="tw-em">🎤</div>' +
        '<div class="tw-main"><b>晟轩这几天一直心不在焉</b>' +
        '<span>他柜子里那根没拆封的应援棒，被拿出来了。' +
        (left > 0 ? '还有 ' + left + ' 天。' : '就是今天。') + '</span></div></div>' +
        '<div class="card-d">「你别问。」他说，「等我办完这场，再跟你说。」</div>';
    } else {
      wall += '<div class="tianyi-wall"><div class="tw-em">🌠</div>' +
        '<div class="tw-main"><b>那面墙</b><span>海报、票根、一根没拆封的应援棒。' +
        '他说这些是「另一半屋子」。</span></div></div>' +
        '<div class="sx-quote">「我不怕你笑。人总得有个远远看着的东西。」</div>';
    }
    html += card('🌠 洛天依的那面墙', wall, 'tianyi-wall-card');

    /* 小知识 */
    const last = Shengxuan.tips()[tips - 1];
    let tipBox = '<div class="tip-count"><b>' + tips + '</b><span>/ ' + DATA.SX_TIPS.length + ' 条</span>' +
      progHTML(tips, DATA.SX_TIPS.length, 'gold') + '</div>';
    if (last){
      tipBox += '<div class="tip-last"><span class="tip-tag">' + esc(last.tag) + '</span>' +
        '<b>' + esc(last.title) + '</b><div>' + esc(last.text) + '</div></div>';
    } else {
      tipBox += '<div class="card-d">他还没开始讲。去聊两句，他会忍不住的。</div>';
    }
    tipBox += '<div class="row-btns">' + btn('sxGuide', '📚 翻攻略本', undefined, undefined, 'gold') + '</div>';
    html += card('📓 小知识', tipBox, 'sx-tips-card');

    return html;
  },

  /* =========================================================
     对话
     ========================================================= */
  openTalk(topic){
    /* FX1.4：聊天里的「聊八卦」统一走八卦本面板 */
    if (topic === 'gossip'){ this.openGossip(); return; }
    const def = Shengxuan.def();
    const s = Shengxuan.ensure();
    const sx = Shengxuan.rec();
    if (topic === 'ask'){
      const ask = def.talk.ask;
      let html = '<div class="sx-hero big">' + this.avatar(78) +
        '<div class="sx-main"><div class="sx-name">晟轩</div>' +
        '<div class="sx-tag">' + esc(def.role) + '</div>' +
        '<div class="sx-h">' + this.hearts() + '</div></div></div>' +
        '<div class="talk-q">' + esc(ask.q) + '</div>';
      ask.opts.forEach((o, i) => {
        html += '<button class="ev-choice" data-act="sxAnswer" data-id="' + i + '">' + esc(o.t) + '</button>';
      });
      UI.openPicker('🎩 晟轩', html);
      return;
    }
    let pool = def.talk.daily;
    let label = '聊两句';
    if (topic === 'heart'){ pool = def.talk.heart; label = '说点心里话'; }
    /* FX1.4：gossip 已改为八卦本（在函数开头重定向），旧的闲话池保留备用 */
    else if (topic === 'fan'){ pool = DATA.SX_LINES.fan; label = '聊洛天依'; }
    let line = pool[Math.floor(Math.random() * pool.length)];
    line = PlayerName.fill(line);
    const q = def.persona.quirk[Math.floor(Math.random() * def.persona.quirk.length)];
    if (Math.random() < 0.45) line = q + '，' + line;

    let html = '<div class="sx-hero big">' + this.avatar(78) +
      '<div class="sx-main"><div class="sx-name">晟轩</div>' +
      '<div class="sx-tag">' + esc(def.role) + '</div>' +
      '<div class="sx-h">' + this.hearts() + ' <b>' + sx.hearts + '/5</b></div></div></div>';
    html += '<div class="dv-speak big"><span class="dvs-av">' + this.avatar(40) + '</span>' +
      '<div class="dvs-bubble">' + esc(line) + '</div></div>';

    /* 聊日常或讨教时，顺手讲一条小知识 */
    let tip = null;
    if (topic === 'daily' || topic === 'tip') tip = Shengxuan.dailyTip();
    if (tip){
      html += '<div class="tip-reveal"><div class="tr-head"><span class="tip-tag">' + esc(tip.tag) + '</span>' +
        '<b>小知识 · ' + esc(tip.title) + '</b></div>' +
        '<div class="tr-text">' + esc(tip.text) + '</div>' +
        (tip.reward ? '<div class="tr-reward">' + (tip.reward.coins ? '+' + tip.reward.coins + '🪙 ' : '') +
          (tip.reward.exp ? '+' + tip.reward.exp + ' exp' : '') + '</div>' : '') + '</div>';
    } else if (topic === 'tip'){
      html += '<div class="card-d">' + (Shengxuan.tipCount() >= DATA.SX_TIPS.length
        ? '本子上的都教完了。他拍拍封面：「剩下的靠你自己摸。」'
        : '他想了想，把笔帽扣上：「今天先到这儿。好东西一天讲一条，讲快了你不记。」') + '</div>';
    } else if (topic === 'daily' && Shengxuan.tipCount() >= DATA.SX_TIPS.length){
      html += '<div class="card-d">小知识都讲完了。剩下的，他打算慢慢说。</div>';
    }
    if (topic === 'daily') Shengxuan.addHearts(1);
    html += '<div class="row-btns">' +
      btn('sxTalk', '再聊一句', 'daily') +
      btn('sxGossip', '🗣 聊八卦', undefined, undefined) +
      btn('sxTalk', '聊洛天依', 'fan') +
      btn('sxTalk', '说点心里话', 'heart') +
      btn('sxStory', '听故事', undefined, undefined, 'gold') + '</div>';
    UI.openPicker('🎩 ' + label, html);
  },

  /* =========================================================
     FX1.4 · 聊八卦
     第一条固定「洛天依 × 乐正绫 · 天生一对」，读完赠次元戒
     ========================================================= */
  openGossip(){
    const g = Shengxuan.nextGossip();
    if (!g){
      UI.openPicker('🗣 聊八卦', '<div class="card-d">他今天没翻着什么新鲜事。</div>');
      return;
    }
    const r = Shengxuan.tellGossip(g.id);
    const seen = Shengxuan.gossipCount();
    const total = Shengxuan.gossips().length;

    let html = '<div class="gx-head"><span class="gx-tag">' + esc(g.tag) + '</span>' +
      '<b>' + esc(g.who) + '</b><span class="gx-title">' + esc(g.title) + '</span>' +
      '<span class="gx-count">八卦 ' + seen + '/' + total + '</span></div>';
    html += '<div class="gx-hero">' + this.avatar(62) +
      '<div class="gx-hero-t">晟轩把茶推过来，压低了声音：<br><i>「这事儿你听过就算，别外传。」</i></div></div>';
    g.lines.forEach(l => {
      html += '<div class="gx-line">' + esc(PlayerName.fill(l)) + '</div>';
    });

    /* 第一条：发放次元戒 + 用户指定的寄语（逐字） */
    if (r && r.reward && r.reward.quote){
      html += '<div class="gx-gift"><div class="gxg-em">💍</div>' +
        '<div class="gxg-main"><b>获得「' + esc(r.reward.name) + '」 ×' + r.reward.n + '</b>' +
        '<span>虚拟歌姬结婚用的戒指 · 已放进背包</span></div></div>';
      html += '<div class="gx-quote"><div class="gxq-t">晟轩把戒指推过桌面，说：</div>' +
        '<div class="gxq-line">「' + esc(r.reward.quote) + '」</div></div>';
    } else if (g.first && Shengxuan.hasGossipRing()){
      html += '<div class="gx-gift done"><div class="gxg-em">💍</div>' +
        '<div class="gxg-main"><b>次元戒已经给你了</b>' +
        '<span>「别弄丢。那句话我再念一遍你该嫌我啰嗦了。」</span></div></div>';
    }

    html += '<div class="row-btns">' +
      btn('sxGossip', '🗣 再听一条', undefined, undefined, 'gold') +
      btn('weddingClose', '回村长家', undefined, undefined, 'gray') + '</div>';
    UI.openPicker('🗣 村长的八卦本', html);
  },

  answer(idx){
    const ask = Shengxuan.def().talk.ask;
    const o = ask.opts[idx];
    if (!o) return;
    Shengxuan.addHearts(o.d || 0);
    UI.openPicker('🎩 晟轩',
      '<div class="dv-speak big"><span class="dvs-av">' + this.avatar(40) + '</span>' +
      '<div class="dvs-bubble">' + esc(PlayerName.fill(o.reply)) + '</div></div>' +
      '<div class="row-btns">' + btn('sxTalk', '再聊两句', 'daily', undefined, 'gold') +
      btn('sxGuide', '翻攻略本') + '</div>');
  },

  /* =========================================================
     故事
     ========================================================= */
  openStory(){
    const st = Shengxuan.nextStory();
    if (!st){
      UI.openPicker('📖 晟轩的故事',
        '<div class="card-d">他最近没有新的故事。也许是你还没听到那么多，也许是他还没准备好。</div>' +
        '<div class="row-btns">' + btn('sxTalk', '先聊两句', 'daily', undefined, 'gold') +
        btn('sxGuide', '翻攻略本') + '</div>');
      return;
    }
    let html = '<div class="ev-hero">🎩</div><div class="ev-title">' + esc(st.title) + '</div>';
    st.lines.forEach(l => {
      html += '<div class="ev-text">' + esc(PlayerName.fill(l)) + '</div>';
    });
    st.choices.forEach((c, i) => {
      html += '<button class="ev-choice" data-act="sxStoryPick" data-id="' + st.id + '" data-id2="' + i + '">' + esc(c.t) + '</button>';
    });
    UI.openPicker('📖 ' + st.title, html);
  },

  storyPick(id, idx){
    const st = DATA.SX_STORY_MAP[id];
    if (!st) return;
    const c = st.choices[idx];
    Shengxuan.finishStory(id);
    UI.openPicker('📖 ' + st.title,
      '<div class="dv-speak big"><span class="dvs-av">' + this.avatar(40) + '</span>' +
      '<div class="dvs-bubble">' + esc(PlayerName.fill(c.reply)) + '</div></div>' +
      '<div class="story-goal">好感 +1♥　·　又听懂了一点</div>' +
      '<div class="row-btns">' + btn('sxStory', '还有吗', undefined, undefined, 'gold') +
      btn('sxTalk', '陪他坐会儿', 'daily') + '</div>');
  },

  /* =========================================================
     小知识册
     ========================================================= */
  openGuide(){
    const seen = Shengxuan.ensure().tips;
    let html = '<div class="guide-head">📓 晟轩的手写攻略本 · ' + seen.length + '/' + DATA.SX_TIPS.length + '</div>' +
      '<div class="card-d">他讲过的会记在这里，点开能再看一遍。没讲过的，他画了个问号。</div>';
    html += '<div class="guide-list">';
    DATA.SX_TIPS.forEach(t => {
      const got = seen.indexOf(t.id) >= 0;
      html += '<button class="guide-row' + (got ? '' : ' locked') + '"' +
        (got ? ' data-act="sxTipRead" data-id="' + t.id + '"' : ' disabled') + '>' +
        '<span class="tip-tag">' + esc(t.tag) + '</span>' +
        '<span class="gr-main"><b>' + (got ? esc(t.title) : '？？？') + '</b>' +
        '<span>' + (got ? esc(t.text.slice(0, 26)) + '…' : '还没讲到') + '</span></span>' +
        (got ? '<i class="gr-more">›</i>' : '') + '</button>';
    });
    html += '</div>';
    UI.openPicker('📚 手写攻略本', html);
  },

  readTip(id){
    const t = DATA.SX_TIP_MAP[id];
    if (!t) return;
    UI.openPicker('📓 ' + t.title,
      '<div class="tip-reveal"><div class="tr-head"><span class="tip-tag">' + esc(t.tag) + '</span>' +
      '<b>' + esc(t.title) + '</b></div><div class="tr-text">' + esc(t.text) + '</div></div>' +
      '<div class="row-btns">' + btn('sxGuide', '回攻略本', undefined, undefined, 'gold') + '</div>');
  },

  /* =========================================================
     婚礼
     ========================================================= */
  openWedding(){
    const p = Wedding.pending();
    if (!p){
      toast('现在没有要办的婚礼');
      return;
    }
    const isDiva = p.kind === 'diva';
    const def = isDiva ? DATA.divaById(p.id) : DATA.ROMANCE.find(r => r.id === p.id);
    const av = isDiva ? UI6.avatar(p.id, 74) : '<span class="pd-em big" style="--c:' + ((def && def.color) || '#e8a13a') + '">' + (def ? def.emoji : '💍') + '</span>';
    let html = '<div class="wedding-scene">' +
      '<div class="ws-candles">🕯️　🕯️</div>' +
      '<div class="ws-couple">' + this.playerAvatar(74) + '<div class="ws-x">×</div>' + av + '</div>' +
      '<div class="ws-names">' + esc(PlayerName.get()) + ' × ' + esc(def ? def.name : '') + '</div>' +
      '<div class="ws-line">' + esc(DATA.WEDDING_TEXT.open[0]) + '</div>' +
      '<div class="ws-line">' + esc(DATA.WEDDING_TEXT.open[1]) + '</div>' +
      '<div class="ws-vow">「' + esc((isDiva ? DATA.WEDDING_TEXT.vowDiva : DATA.WEDDING_TEXT.vowNpc)
        .replace('{name}', PlayerName.get())
        .replace('{partner}', def ? def.name : '')) + '」</div>' +
      '<div class="ws-answer">' + esc(DATA.WEDDING_TEXT.answer) + '</div>' +
      '</div>';
    html += '<div class="row-btns">' + btn('weddingConfirm', '💍 我愿意', undefined, undefined, 'gold') +
      btn('weddingCancel', '再想想', undefined, undefined, 'gray') + '</div>';
    UI.openPicker('💍 婚礼 · 晟轩主持', html);
  },

  weddingConfirm(){
    const r = Wedding.host();
    if (!r || !r.ok){
      toast(r && r.msg ? r.msg : '现在还不能举行');
      return;
    }
    const isDiva = r.kind === 'diva';
    const def = isDiva ? DATA.divaById(r.id) : DATA.ROMANCE.find(x => x.id === r.id);
    let html = '<div class="wedding-scene done">' +
      '<div class="ws-candles">🕯️　🕯️</div>' +
      '<div class="wed-em">💍</div>' +
      '<div class="ws-names">' + esc(PlayerName.get()) + ' × ' + esc(def ? def.name : '') + '</div>' +
      '<div class="ws-line">' + esc(DATA.WEDDING_TEXT.close[0]) + '</div>' +
      '<div class="ws-line">' + esc(DATA.WEDDING_TEXT.close[1]) + '</div>';
    if (isDiva && r.id === 'tianyi'){
      html += '<div class="ws-vow">「感谢你跨越次元壁来见我。」</div>';
    }
    html += '</div>';
    html += '<div class="story-goal">😊 幸福 +12　·　获得 🍬 喜糖 ×3</div>';
    const g = Wedding.ensure();
    if (g.tianyiDay && !g.tianyiDone && r.id !== 'tianyi'){
      html += '<div class="card-d">晟轩把本子合上，忽然问了一句：「剧院那位……最近还好吗？」' +
        '他没等你回答，就转身去收烛台了。</div>';
    }
    html += '<div class="row-btns">' + btn('weddingClose', '回村长家', undefined, undefined, 'gold') + '</div>';
    UI.openPicker('💍 礼成', html);
  },

  openDivorce(){
    const name = Wedding.partnerName();
    if (!name){ toast('你现在没有伴侣'); return; }
    UI.openPicker('💔 把话说清楚',
      '<div class="divorce-warn">⚠️ 这段关系会结束。好感 -3，幸福 -8。戒指不会退。</div>' +
      '<div class="card-d">' + esc(DATA.WEDDING_TEXT.divorce[0]) + '</div>' +
      '<div class="card-d">' + esc(DATA.WEDDING_TEXT.divorce[1]) + '</div>' +
      '<div class="row-btns">' + btn('divorceConfirm', '我想好了', undefined, undefined, 'gray') +
      btn('weddingClose', '再坐会儿', undefined, undefined, 'gold') + '</div>');
  },

  divorceConfirm(){
    const r = Wedding.divorce();
    if (!r || !r.ok){ toast(r && r.msg ? r.msg : '现在不能这么做'); return; }
    UI.openPicker('💔 说完了',
      '<div class="dv-speak big"><span class="dvs-av">' + this.avatar(40) + '</span>' +
      '<div class="dvs-bubble">「茶还热着。以后路上见了，还是要打招呼的。」</div></div>' +
      '<div class="story-goal">和 ' + esc(r.name) + ' 分开了　·　幸福 -8</div>' +
      '<div class="row-btns">' + btn('weddingClose', '回村长家', undefined, undefined, 'gold') + '</div>');
  },

  /* =========================================================
     晟轩 × 洛天依 的婚礼
     ========================================================= */
  openTianyiWedding(){
    const lines = DATA.WEDDING_TEXT.tianyi;
    let html = '<div class="tianyi-wedding">' +
      '<div class="ty-em">🌠</div>' +
      '<div class="ty-title">村长家的第三天</div>' +
      '<div class="ty-sub">晟轩 × 洛天依</div>';
    lines.forEach((l, i) => {
      html += '<div class="ty-line' + (i >= lines.length - 2 ? ' last' : '') + '">' + esc(PlayerName.fill(l)) + '</div>';
    });
    html += '<div class="ty-photo">📷 获得「婚礼合影」</div></div>';
    html += '<div class="card-d">从今往后，洛天依仍然可以听歌、聊天、送礼，' +
      '但不能再约会、告白或结婚。她成了晟轩的新娘。</div>';
    html += '<div class="row-btns">' + btn('weddingClose', '把照片收好', undefined, undefined, 'gold') + '</div>';
    UI.openPicker('🌠 晟轩与洛天依', html);
  },

  /* 邀请 */
  openInvite(tryCount){
    const w = World.w();
    const it = w.sxInvite;
    if (!it) return;
    /* 手上有别的弹层：等一会儿再敲一次门，最多三次 */
    const sheet = document.getElementById('picker');
    const sheetOpen = !!(sheet && !sheet.classList.contains('hidden'));
    if (sheetOpen && !it.openedDay){
      const n = tryCount || 0;
      if (n < 3){ setTimeout(() => this.openInvite(n + 1), 6000); return; }
    }
    it.openedDay = state.day;
    let html = '<div class="sx-invite-hero">' + this.avatar(72) + '</div>' +
      '<div class="ev-title">晟轩找上门来</div>' +
      '<div class="ev-text">' + esc(PlayerName.fill(it.line)) + '</div>';
    html += '<div class="row-btns">' + btn('sxInviteGo', '去坐坐', undefined, undefined, 'gold') +
      btn('sxInviteNo', '改天吧', undefined, undefined, 'gray') + '</div>';
    UI.openPicker('🎩 晟轩', html);
  },

  /* =========================================================
     动作与钩子
     ========================================================= */
  registerActions(){
    const A = UI.actions;
    A.sxTalk = (topic) => this.openTalk(topic || 'daily');
    /* FX1.4：聊八卦（第一条赠次元戒） */
    A.sxGossip = () => this.openGossip();
    A.sxAnswer = (idx) => this.answer(parseInt(idx, 10));
    A.sxTip = () => this.openTalk('tip');
    A.sxStory = () => this.openStory();
    A.sxStoryPick = (id, idx) => this.storyPick(id, parseInt(idx, 10));
    A.sxGuide = () => this.openGuide();
    A.sxTipRead = (id) => this.readTip(id);
    A.sxInviteGo = () => { Shengxuan.acceptInvite(); setTimeout(() => this.openTalk('daily'), 500); };
    A.sxInviteNo = () => { Shengxuan.declineInvite(); hideSheets(); };
    A.weddingHost = () => this.openWedding();
    A.weddingConfirm = () => this.weddingConfirm();
    A.weddingCancel = () => { Wedding.cancel(); hideSheets(); UI._resetScroll = true; UI.renderWorld(true); };
    A.weddingClose = () => { hideSheets(); UI._resetScroll = true; UI.renderWorld(true); };
    A.divorceOpen = () => this.openDivorce();
    A.divorceConfirm = () => this.divorceConfirm();
    A.tianyiWeddingRead = () => this.openTianyiWedding();
    A.goVillageHome = () => {
      if (typeof UI5 !== 'undefined' && UI5.goScene){
        UI5.goScene('villagehome');
      } else {
        hideSheets();
        World.w().scene = 'villagehome';
        UI._resetScroll = true;
        UI.renderWorld(true);
      }
    };
  },

  registerHooks(){
    const maybeShow = () => {
      const g = Wedding.ensure();
      if (!g._showPending) return;
      g._showPending = false;
      setTimeout(() => this.openTianyiWedding(), 1500);
    };
    Hooks.on('newDay', maybeShow);
    Hooks.on('loaded', () => setTimeout(maybeShow, 900));
  }
};

UI7.init();
