/* =========================================================
   ui6.js —— 第八轮界面
   星海剧院 / 歌姬头像与攻略 / 伴侣陪伴挂件 / 人设卡
   通过 UI.sceneRenderers / UI.actions / UI.afterRender 注册
   ========================================================= */
'use strict';

const UI6 = {
  inner: 'stage',
  presenceEl: null,

  init(){
    this.registerScenes();
    this.registerActions();
    this.registerHooks();
    this.buildPresence();
    this.patchTalk();
  },

  refresh(){ if (typeof UI !== 'undefined') UI.renderWorld(true); },

  /* =========================================================
     一、歌姬头像：应援色 + 标志性发型，一眼能认出来
     ========================================================= */
  avatar(id, size){
    const d = DATA.divaById(id);
    if (!d) return '';
    const s = size || 54;
    const c = d.color, c2 = d.color2 || '#ffffff';
    const gid = 'dvg_' + id;
    let hairBack = '', hairFront = '', face = '', extras = '';

    if (d.hair === 'twins'){
      /* 双头发型（保留的旧绘制分支，当前未被使用） */
      return '<span class="dva" style="--c:' + c + ';--c2:' + c2 + ';width:' + s + 'px;height:' + s + 'px">' +
        '<svg viewBox="0 0 64 64" class="dva-svg">' +
          '<defs><radialGradient id="' + gid + '" cx="50%" cy="30%" r="78%">' +
            '<stop offset="0%" stop-color="#ffffff"/><stop offset="72%" stop-color="' + c2 + '"/><stop offset="100%" stop-color="' + c + '"/></radialGradient></defs>' +
          '<circle cx="32" cy="32" r="31" fill="url(#' + gid + ')"/>' +
          /* 铃 */
          '<ellipse cx="21" cy="30" rx="11" ry="12" fill="#FFA500"/>' +
          '<ellipse cx="21" cy="33" rx="8.4" ry="9.4" fill="#FFE9DA"/>' +
          '<path d="M13 27 Q14 20 21 20 Q28 20 29 27 Q25 23 21 25 Q17 23 13 27Z" fill="#FFA500"/>' +
          '<circle cx="18" cy="34" r="1.5" fill="#3A2A22"/><circle cx="24" cy="34" r="1.5" fill="#3A2A22"/>' +
          '<path d="M19 38 Q21 40 23 38" stroke="#C4736B" stroke-width="1" fill="none" stroke-linecap="round"/>' +
          /* 连 */
          '<ellipse cx="43" cy="30" rx="11" ry="12" fill="#FFE211"/>' +
          '<ellipse cx="43" cy="33" rx="8.4" ry="9.4" fill="#FFE9DA"/>' +
          '<path d="M35 27 Q36 20 43 20 Q50 20 51 27 Q47 23 43 25 Q39 23 35 27Z" fill="#FFE211"/>' +
          '<circle cx="40" cy="34" r="1.5" fill="#3A2A22"/><circle cx="46" cy="34" r="1.5" fill="#3A2A22"/>' +
          '<path d="M41 38 Q43 39 45 38" stroke="#C4736B" stroke-width="1" fill="none" stroke-linecap="round"/>' +
          '<circle cx="32" cy="56" r="3.6" fill="#FFD34D"/>' +
        '</svg>' +
        '<i class="dva-badge">' + d.glyph + '</i></span>';
    }

    /* 后发 */
    if (d.hair === 'twinlong'){
      hairBack = '<ellipse cx="32" cy="30" rx="15.5" ry="14.5" fill="' + c + '"/>' +
        '<rect x="10" y="31" width="9.5" height="27" rx="4.7" fill="' + c + '"/>' +
        '<rect x="44.5" y="31" width="9.5" height="27" rx="4.7" fill="' + c + '"/>' +
        '<rect x="12" y="50" width="5.5" height="8" rx="2.7" fill="' + c2 + '" opacity=".55"/>' +
        '<rect x="46.5" y="50" width="5.5" height="8" rx="2.7" fill="' + c2 + '" opacity=".55"/>';
      hairFront = '<path d="M18 28 Q18 16 32 16 Q46 16 46 28 Q40 22 32 24 Q24 22 18 28Z" fill="' + c + '"/>';
    } else if (d.hair === 'twinshort'){
      hairBack = '<ellipse cx="32" cy="30" rx="15.5" ry="14" fill="' + c + '"/>' +
        '<path d="M14 32 Q8 38 10 48 Q14 44 18 40Z" fill="' + c + '"/>' +
        '<path d="M50 32 Q56 38 54 48 Q50 44 46 40Z" fill="' + c + '"/>';
      hairFront = '<path d="M18 28 Q19 15 32 15 Q45 15 46 28 Q41 21 32 23 Q23 21 18 28Z" fill="' + c + '"/>' +
        '<path d="M38 17 Q44 22 45 30 Q47 22 44 17Z" fill="' + c2 + '" opacity=".5"/>';
    } else if (d.hair === 'drill'){
      hairBack = '<ellipse cx="32" cy="30" rx="15" ry="14" fill="' + c + '"/>' +
        '<circle cx="14" cy="37" r="7" fill="' + c + '"/><circle cx="12" cy="45" r="6" fill="' + c + '"/>' +
        '<circle cx="14" cy="52" r="5" fill="' + c + '"/>' +
        '<circle cx="50" cy="37" r="7" fill="' + c + '"/><circle cx="52" cy="45" r="6" fill="' + c + '"/>' +
        '<circle cx="50" cy="52" r="5" fill="' + c + '"/>' +
        '<circle cx="12" cy="40" r="3" fill="' + c2 + '" opacity=".45"/>' +
        '<circle cx="52" cy="40" r="3" fill="' + c2 + '" opacity=".45"/>';
      hairFront = '<path d="M18 28 Q18 14 32 14 Q46 14 46 28 Q40 20 32 23 Q24 20 18 28Z" fill="' + c + '"/>' +
        '<path d="M29 12 Q32 7 35 12" stroke="' + c + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
    } else if (d.hair === 'sidepony'){
      hairBack = '<ellipse cx="32" cy="30" rx="15" ry="14" fill="' + c + '"/>' +
        '<path d="M46 26 Q57 30 56 44 Q55 54 48 58 Q53 48 49 40 Q47 33 44 31Z" fill="' + c + '"/>' +
        '<circle cx="47" cy="28" r="3" fill="' + c2 + '"/>';
      hairFront = '<path d="M18 28 Q19 15 32 15 Q45 15 46 28 Q41 20 34 22 Q28 18 22 24 Q19 25 18 28Z" fill="' + c + '"/>';
    } else if (d.hair === 'bob'){
      hairBack = '<path d="M16 28 Q16 13 32 13 Q48 13 48 28 L48 42 Q44 40 42 34 L42 28 Q32 24 22 28 L22 34 Q20 40 16 42Z" fill="' + c + '"/>';
      hairFront = '<path d="M18 27 Q20 15 32 15 Q44 15 46 27 Q40 21 32 23 Q24 21 18 27Z" fill="' + c + '"/>' +
        '<path d="M20 24 Q32 18 44 24 Q44 30 32 26 Q20 30 20 24Z" fill="' + c2 + '" opacity=".35"/>';
    } else {
      /* longwave */
      hairBack = '<ellipse cx="32" cy="30" rx="15.5" ry="14" fill="' + c + '"/>' +
        '<path d="M14 30 Q9 42 12 54 Q16 48 20 52 Q24 46 22 34Z" fill="' + c + '"/>' +
        '<path d="M50 30 Q55 42 52 54 Q48 48 44 52 Q40 46 42 34Z" fill="' + c + '"/>';
      hairFront = '<path d="M18 28 Q18 14 32 14 Q46 14 46 28 Q41 19 34 23 Q28 18 18 28Z" fill="' + c + '"/>';
    }

    face = '<path d="M15 64 Q16 52 32 50 Q48 52 49 64Z" fill="' + c + '" opacity=".92"/>' +
      '<ellipse cx="32" cy="33" rx="12" ry="13" fill="#FFE9DA"/>' +
      '<path d="M24 45 Q32 48 40 45" stroke="#F3C9B4" stroke-width="1" fill="none" opacity=".7"/>' +
      '<ellipse cx="23" cy="38" rx="3" ry="1.6" fill="#FF9AA2" opacity=".45"/>' +
      '<ellipse cx="41" cy="38" rx="3" ry="1.6" fill="#FF9AA2" opacity=".45"/>' +
      '<ellipse cx="27" cy="34" rx="1.9" ry="2.4" fill="#3A2A22"/>' +
      '<ellipse cx="37" cy="34" rx="1.9" ry="2.4" fill="#3A2A22"/>' +
      '<circle cx="27.5" cy="33.2" r=".6" fill="#fff"/><circle cx="37.5" cy="33.2" r=".6" fill="#fff"/>' +
      '<path d="M30 39.5 Q32 41.4 34 39.5" stroke="#C4736B" stroke-width="1.2" fill="none" stroke-linecap="round"/>';

    if (d.id === 'miku' || d.id === 'yanhe') extras = '<rect x="14" y="27" width="4" height="9" rx="2" fill="#3F3F46"/><rect x="46" y="27" width="4" height="9" rx="2" fill="#3F3F46"/>';
    extras += '<path d="M22 22 Q32 15 42 22" stroke="#ffffff" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>';

    return '<span class="dva" style="--c:' + c + ';--c2:' + c2 + ';width:' + s + 'px;height:' + s + 'px">' +
      '<svg viewBox="0 0 64 64" class="dva-svg">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="26%" r="80%">' +
          '<stop offset="0%" stop-color="#ffffff"/><stop offset="70%" stop-color="' + c2 + '"/><stop offset="100%" stop-color="' + c + '"/></radialGradient></defs>' +
        '<circle cx="32" cy="32" r="31" fill="url(#' + gid + ')"/>' +
        hairBack + face + hairFront + extras +
      '</svg>' +
      '<i class="dva-badge">' + d.glyph + '</i></span>';
  },

  hearts(h, max){
    h = Math.max(0, h | 0); max = max || 10;
    return '<span class="dh-h">' + '♥'.repeat(Math.min(h, max)) +
      '<i>' + '♡'.repeat(Math.max(0, max - h)) + '</i></span>';
  },
  /* 相处值进度：心数不是一次对话就涨，得让玩家看见还差什么 */
  bondNote(id){
    if (typeof FX15 === 'undefined' || !FX15 || !FX15.flags || !FX15.flags.affinityGate) return '';
    if (typeof FX15.affinityText !== 'function') return '';
    try { return String(FX15.affinityText(id, 'diva') || ''); } catch(e){ return ''; }
  },

  /* =========================================================
     二、剧院场景
     ========================================================= */
  registerScenes(){
    UI.sceneRenderers.theatre = () => this.theatreHTML();
    UI.headRenderers.theatre = () => {
      const w = World.w();
      const married = w.divaPartner ? DATA.divaById(w.divaPartner) : null;
      return '<span class="sh-em">🎭</span>' +
        '<div style="min-width:0;flex:1"><div class="sh-t">星海剧院</div>' +
        '<div class="sh-d">八位虚拟歌姬 · 只在这里演出与相识</div></div>' +
        '<span class="sh-v">😊 ' + Happiness.get() + ' · ' +
        (married ? '💍 ' + esc(married.name) : Diva.unlockedCount() + '/' + DATA.DIVAS.length + ' 已开演') + '</span>';
    };
  },

  theatreHTML(){
    const w = World.w();
    const h = Happiness.get();
    let html = '';

    /* 幸福指数 */
    html += card('😊 幸福指数 <span class="ct-x">' + Happiness.title() + '</span>',
      '<div class="happy-top"><div class="happy-num">' + h + '</div>' +
        '<div class="happy-bar">' + progHTML(h, 100, 'happy') + '</div></div>' +
      '<div class="happy-eff">' +
        '<span>⚡ 体力上限 +' + Happiness.staminaBonus() + '</span>' +
        '<span>✨ 经验 +' + Math.round((Happiness.expMul() - 1) * 100) + '%</span>' +
        '<span>💰 售价 +' + Math.round((Happiness.priceMul() - 1) * 100) + '%</span>' +
      '</div>' +
      '<div class="card-d">听她唱一场、和伴侣待一会儿、出去走走，都会让这个数字涨。一个人闷头干活会慢慢掉。</div>', 'happy-card');

    /* 今日舞台 */
    const unlocked = Diva.unlockedList();
    const star = unlocked.slice().sort((a, b) => Diva.hearts(b.id) - Diva.hearts(a.id))[0] || DATA.DIVAS[0];
    const todaySong = Diva.todaySong(star.id);
    const isStarNight = state.day % 7 === 0;
    html += card('🎤 今日舞台',
      '<div class="stage-card" style="--c:' + star.color + '">' +
        this.avatar(star.id, 64) +
        '<div class="stage-main"><div class="stage-name">' + esc(star.name) +
          ' <span class="pill">' + esc(Diva.status(star.id)) + '</span></div>' +
          '<div class="stage-song">今日曲目 · 《' + esc(todaySong ? todaySong.t : '未定') + '》</div>' +
          '<div class="stage-note">' + esc(todaySong ? todaySong.note : '') + '</div></div>' +
        btn('divaListen', '🎧 听她唱', star.id, undefined, 'gold') +
      '</div>' +
      '<div class="row-btns" style="margin-top:6px">' +
        btn('jbOpen', '🎼 点播台', undefined, undefined, 'gold') +
        btn('jbBook', '📔 点播记录', undefined, undefined, 'gray') +
      '</div>' +
      (isStarNight
        ? '<div class="starnight"><span>🌌 今天是星海夜</span>' +
          btn('divaStarNight', '全员合唱', undefined, undefined, 'gold') + '</div>'
        : '<div class="card-d">🌌 星海夜每 7 天一次 · 下一次在第 ' + (Math.floor(state.day / 7) * 7 + 7) + ' 天</div>'), 'stage-wrap');

    /* 八位歌姬 */
    let list = '';
    DATA.DIVAS.forEach((d, i) => {
      const ok = Diva.unlocked(d.id);
      const r = Diva.rec(d.id);
      const pending = Diva.pendingEvent(d.id);
      if (!ok){
        const st = (typeof Diva.unlockState === 'function')
          ? Diva.unlockState(d.id) : { reasons:[], prevHearts:0, prevName:'' };
        const why = (st.reasons && st.reasons.length) ? st.reasons[0] : d.unlockText;
        const bars = [];
        if (d.unlock && d.unlock.day) bars.push('第 ' + state.day + ' / ' + d.unlock.day + ' 天');
        if (d.unlock && d.unlock.happy) bars.push('幸福 ' + Happiness.get() + ' / ' + d.unlock.happy);
        if (st.prev && st.prevHearts < 2) bars.push(st.prevName + ' ' + st.prevHearts + ' / 2♥');
        list += '<div class="diva-card locked">' +
          '<div class="dv-top"><span class="dva dva-lock" style="width:46px;height:46px">❔</span>' +
          '<div class="dv-main"><div class="dv-name">？？？ <span class="dv-en">' + esc(d.en) + '</span></div>' +
          '<div class="dv-tag">' + esc(why) + '</div>' +
          '<div class="dv-lockbar">' + esc(bars.join(' · ')) + '</div></div></div></div>';
        return;
      }
      list += '<div class="diva-card" style="--c:' + d.color + '">' +
        '<div class="dv-top">' + this.avatar(d.id, 52) +
          '<div class="dv-main">' +
            '<div class="dv-name">' + esc(d.name) + ' <span class="dv-en">' + esc(d.en) + '</span>' +
              (pending ? ' <span class="pill gold">有新剧情</span>' : '') + '</div>' +
            '<div class="dv-tag">' + esc(d.tag) + '</div>' +
            '<div class="dv-hearts">' + this.hearts(r.hearts, 10) + ' <b>' + r.hearts + '/10</b>' +
              ' <span class="dv-status">' + esc(Diva.status(d.id)) + '</span></div>' +
            (this.bondNote(d.id) ? '<div class="dv-bond">' + esc(this.bondNote(d.id)) + '</div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="dv-acts">' +
          btn('divaListen', '🎧 听', d.id) +
          btn('divaChat', '💬 聊', d.id) +
          btn('divaDate', '🌇 约', d.id) +
          btn('divaDetail', '📖 资料', d.id, undefined, 'gray') +
          (pending ? btn('divaEventOpen', '✨ 剧情', d.id, undefined, 'gold') : '') +
        '</div>' +
      '</div>';
    });
    html += card('🎭 歌姬 <span class="ct-x">' + unlocked.length + '/' + DATA.DIVAS.length + ' 已开演</span>',
      '<div class="diva-grid">' + list + '</div>', 'diva-list-card');

    /* 小卖部 */
    let shop = '<div class="card-d">应援物和她们爱吃的东西。送对了，一次顶三次。</div><div class="theatre-shop">';
    DATA.THEATRE_SHOP.forEach(x => {
      const it = DATA.item(x.id);
      if (!it) return;
      shop += '<div class="ts-row"><span class="ts-em">' + it.emoji + '</span>' +
        '<div class="ts-main"><b>' + esc(it.name) + '</b><span>' + x.price + '🪙 · 持有 ' + World.inv(x.id) + '</span></div>' +
        btn('theatreBuy', '买', x.id, undefined, 'gray') + '</div>';
    });
    shop += '</div>';
    shop += '<div class="card-d" style="margin-top:6px">🎟️ 次元通行证：告白用。💍 次元戒：加工坊打造（银锭 + 星砂 + 月光石），结婚用。</div>';
    html += card('🛍️ 剧院小卖部', shop, 'theatre-shop-card');

    /* 说明 */
    html += card('📌 关于这里',
      '<div class="card-d">八位歌姬都只在剧院出现，广场和小镇的名单里不会有人。' +
      '她们按顺序开演：先认识洛天依，再认识下一位。好感、告白、结婚都在这里发生。<br>' +
      '· 每天每位歌姬可以听一场、聊一次、约一次<br>' +
      '· 听歌加幸福与体力，幸福越高，干活越顺<br>' +
      '· 结婚需要：10 心 + 已告白 + 次元戒<br>' +
      '· 村里的伴侣和跨次元的伴侣，可以同时存在——但她们都会记得。</div>', 'dark');
    return html;
  },

  /* =========================================================
     三、歌姬互动
     ========================================================= */
  openListen(id){
    const d = DATA.divaById(id); if (!d) return;
    const r = Diva.rec(id);
    const key = (typeof Diva.dayKey === 'function') ? Diva.dayKey() : '';
    const done = r.lastListenDay === key;
    let html = '<div class="dv-hero" style="--c:' + d.color + '">' + this.avatar(id, 72) +
      '<div class="dv-hero-main"><div class="dv-hero-name">' + esc(d.name) + '</div>' +
      '<div class="dv-hero-role">' + esc(d.role) + '</div>' +
      '<div class="dv-hero-h">' + this.hearts(r.hearts, 10) + ' <b>' + r.hearts + '/10</b></div></div></div>';
    if (done){
      html += '<div class="card-d">今天已经听过一场了。她还得护着嗓子，明天再来。</div>';
    } else {
      html += '<div class="card-d">选一首。不同的歌，给的体力和幸福不一样。</div>';
      d.songs.forEach((s, i) => {
        const eff = s.eff || {};
        html += '<button class="song-row" data-act="divaSong" data-id="' + id + '" data-id2="' + i + '">' +
          '<span class="song-tag t-' + (s.type || 'heal') + '">' + esc(s.tag) + '</span>' +
          '<span class="song-main"><b>《' + esc(s.t) + '》</b><span>' + esc(s.note) + '</span></span>' +
          '<span class="song-eff">😊+' + (eff.happy || 0) + ' ⚡+' + (eff.stamina || 0) + '</span>' +
          '</button>';
      });
    }
    html += '<div class="card-d" style="margin-top:6px">每天最多听四场。听一场会涨 1 心，还有机会碰上安可。</div>';
    UI.openPicker('🎧 ' + d.name + ' 的演出', html);
  },

  songResult(id, idx){
    const d = DATA.divaById(id); if (!d) return;
    const r = Diva.listen(id, idx);
    if (!r) return;
    const s = r.song;
    let html = '<div class="lyric-card" style="--c:' + d.color + '">' +
      '<div class="lyric-song">《' + esc(s.t) + '》</div>' +
      '<div class="lyric-line">' + esc(s.line) + '</div>' +
      '<div class="lyric-by">— ' + esc(d.name) + '</div></div>';
    if (r.encore) html += '<div class="encore">✨ 安可！台下不肯走，她又唱了半首。</div>';
    html += '<div class="gain-row"><span>😊 幸福 +' + r.happy + '</span><span>⚡ 体力 +' + r.stamina +
      '</span><span>♥ +' + (r.dh || 0) + '</span></div>';
    html += '<div class="dv-speak"><span class="dvs-av">' + this.avatar(id, 34) + '</span>' +
      '<div class="dvs-bubble">' + esc(r.line) + '</div></div>';
    const bn1 = this.bondNote(id);
    html += '<div class="card-d">现在是 ' + r.hearts + '/10 心 · 累计听 ' + r.total + ' 场。' +
      (bn1 ? '<br>' + esc(bn1) : '') +
      (Diva.pendingEvent(id) ? '<br>✨ 她好像有话想说。回剧院看看。' : '') + '</div>';
    html += '<div class="row-btns">' + btn('divaDetail', '看看她', id, undefined, 'gold') +
      btn('divaClose', '回剧院') + '</div>';
    UI.openPicker('🎧 听 ' + d.name + ' 唱歌', html);
  },

  openChat(id){
    const d = DATA.divaById(id); if (!d) return;
    const r = Diva.rec(id);
    const done = r.lastChatDay === ((typeof Diva.dayKey === 'function') ? Diva.dayKey() : '');
    let html = '<div class="dv-hero" style="--c:' + d.color + '">' + this.avatar(id, 64) +
      '<div class="dv-hero-main"><div class="dv-hero-name">' + esc(d.name) + '</div>' +
      '<div class="dv-hero-role">' + esc(d.tag) + '</div>' +
      '<div class="dv-hero-h">' + this.hearts(r.hearts, 10) + '</div></div></div>';
    if (done){
      html += '<div class="card-d">今天已经聊过了。她要去练声。</div>';
    } else {
      Diva.topics(id).forEach(t => {
        html += '<button class="talk-topic' + (t.ok ? '' : ' locked') + '" data-act="divaTalk" data-id="' + id + '" data-id2="' + t.id + '"' +
          (t.ok ? '' : ' disabled') + '><span class="tt-em">' + t.emoji + '</span>' +
          '<span class="tt-main"><b>' + t.name + '</b><span>' + esc(t.tip) + '</span></span></button>';
      });
    }
    html += '<div class="card-d" style="margin-top:6px">' + esc(d.speak) + '</div>';
    UI.openPicker('💬 和' + d.name + '说说话', html);
  },

  chatResult(id, topic){
    const d = DATA.divaById(id); if (!d) return;
    const r = Diva.chat(id, topic);
    if (!r) return;
    let html = '<div class="dv-speak big"><span class="dvs-av">' + this.avatar(id, 40) + '</span>' +
      '<div class="dvs-bubble">' + esc(r.line) + '</div></div>' +
      '<div class="story-goal">好感 +' + r.gained + '♥　·　现在 ' + r.hearts + '/10' +
      (this.bondNote(id) ? '<br><span class="story-sub">' + esc(this.bondNote(id)) + '</span>' : '') + '</div>';
    html += '<div class="row-btns">' + btn('divaChat', '再聊一句', id) + btn('divaClose', '回剧院') + '</div>';
    UI.openPicker('💬 ' + d.name, html);
  },

  openGift(id){
    const d = DATA.divaById(id); if (!d) return;
    const w = World.w();
    const inv = World.invList().filter(x => !!DATA.item(x.id))
      .sort((a, b) => {
        const la = (d.likes || []).indexOf(a.id) >= 0 ? 0 : 1;
        const lb = (d.likes || []).indexOf(b.id) >= 0 ? 0 : 1;
        return la - lb;
      }).slice(0, 30);
    let html = '<div class="card-d">她喜欢什么，资料页里写着。今天只能送一次。</div>';
    if (!inv.length) html += '<div class="card-d">背包里没有能送的东西。</div>';
    html += '<div class="gift-grid">';
    inv.forEach(x => {
      const it = DATA.item(x.id);
      const loved = (d.likes || []).indexOf(x.id) >= 0;
      html += '<button class="gift-cell' + (loved ? ' loved' : '') + '" data-act="divaGiftItem" data-id="' + id + '" data-id2="' + x.id + '">' +
        '<span class="gc-em">' + it.emoji + '</span><span class="gc-n">' + esc(it.name) + '</span>' +
        '<span class="gc-x">×' + x.n + '</span>' + (loved ? '<i class="gc-heart">♥</i>' : '') + '</button>';
    });
    html += '</div>';
    UI.openPicker('🎁 送' + d.name + '什么', html);
  },

  giftResult(id, itemId){
    const d = DATA.divaById(id); if (!d) return;
    const r = Diva.gift(id, itemId);
    if (!r) return;
    const it = DATA.item(itemId);
    if (r.special){
      const sp = r.special;
      let spHtml = '<div class="rain-moment" style="--c:' + d.color + '">' +
        '<div class="rm-em">' + (itemId === 'g_tianyi' ? '🥟' : '🌱') + '</div>' +
        '<div class="rm-title">' + esc(sp.title) + '</div>' +
        '<div class="rm-text">' + esc(sp.text) + '</div>' +
        '<div class="rm-line">「' + esc(sp.line) + '」</div>' +
        '<div class="rm-note">' + esc(sp.note) + '</div></div>' +
        '<div class="story-goal">好感 +' + r.delta + '♥　·　专属礼物额外 +' + sp.bonus +
        '　·　现在 ' + r.hearts + '/10</div>';
      spHtml += '<div class="row-btns">' + btn('divaDetail', '看看她', id, undefined, 'gold') +
        btn('divaClose', '回剧院') + '</div>';
      UI.openPicker('🎁 ' + d.name, spHtml);
      return;
    }
    let html = '<div class="dv-speak big"><span class="dvs-av">' + this.avatar(id, 40) + '</span>' +
      '<div class="dvs-bubble">' + esc(it.emoji + ' ' + it.name + '？' + r.word) + '</div></div>' +
      '<div class="story-goal">好感 ' + ((r.dh || 0) > 0 ? '+' : '') + (r.dh || 0) + '♥　·　现在 ' + r.hearts + '/10' +
      (this.bondNote(id) ? '<br><span class="story-sub">' + esc(this.bondNote(id)) + '</span>' : '') + '</div>';
    html += '<div class="row-btns">' + btn('divaDetail', '看看她', id, undefined, 'gold') + btn('divaClose', '回剧院') + '</div>';
    UI.openPicker('🎁 ' + d.name, html);
  },

  openDate(id){
    const d = DATA.divaById(id); if (!d) return;
    let html = '<div class="dv-hero" style="--c:' + d.color + '">' + this.avatar(id, 64) +
      '<div class="dv-hero-main"><div class="dv-hero-name">' + esc(d.name) + '</div>' +
      '<div class="dv-hero-role">出去走走 · 120🪙 · 8⚡</div>' +
      '<div class="dv-hero-h">' + this.hearts(Diva.hearts(id), 10) + '</div></div></div>';
    html += '<div class="card-d">每天只能约一次。好感 2♥ 起。她会不会说点什么，看天气，也看你们走到哪儿。</div>';
    html += '<button class="btn-m gold" data-act="divaDateGo" data-id="' + id + '">约她出去</button>';
    if (id === 'tianyi' && World.sceneUnlocked('island') && !World.w().divaSeen.tianyiIsland){
      html += '<button class="btn-m" data-act="divaIsland" data-id="' + id + '" style="margin-top:6px">🌊 带她去潮汐岛（第一次看海）</button>';
    }
    UI.openPicker('🌇 和' + d.name + '出去', html);
  },

  dateResult(id){
    const d = DATA.divaById(id); if (!d) return;
    const r = Diva.date(id);
    if (!r) return;
    let html = '<div class="date-card" style="--c:' + d.color + '">' +
      '<div class="date-em">' + d.glyph + '</div>' +
      '<div class="date-text">' + esc(r.text) + '</div></div>' +
      '<div class="story-goal">好感 +' + (r.dh || 0) + '♥　·　幸福 +8　·　现在 ' + r.hearts + '/10' +
      (this.bondNote(id) ? '<br><span class="story-sub">' + esc(this.bondNote(id)) + '</span>' : '') + '</div>';
    if (r.moment){
      html += '<div class="date-moment" style="--c:' + d.color + '">' +
        '<div class="dm-t">' + r.moment.emoji + ' ' + esc(r.moment.title) + '</div>' +
        '<div class="dm-text">' + esc(r.moment.text) + '</div>' +
        '<div class="dm-line">「' + esc(r.moment.line) + '」</div>' +
        '<div class="dm-note">' + esc(r.moment.note) + '</div></div>';
      Happiness.add(r.moment.happy || 6, true);
    }
    html += '<div class="row-btns">' + btn('divaDetail', '看看她', id, undefined, 'gold') + btn('divaClose', '回剧院') + '</div>';
    UI.openPicker('🌇 和' + d.name + '的一天', html);
  },

  openDetail(id){
    const d = DATA.divaById(id); if (!d) return;
    const r = Diva.rec(id);
    let html = '<div class="dv-hero big" style="--c:' + d.color + '">' + this.avatar(id, 88) +
      '<div class="dv-hero-main"><div class="dv-hero-name">' + esc(d.name) + ' <span class="dv-en">' + esc(d.en) + '</span></div>' +
      '<div class="dv-hero-role">' + esc(d.role) + '</div>' +
      '<div class="dv-hero-h">' + this.hearts(r.hearts, 10) + ' <b>' + r.hearts + '/10</b> · ' + esc(Diva.status(id)) + '</div></div></div>';

    html += '<div class="dv-profile">' +
      '<span>年龄 ' + esc(d.age) + '</span><span>身高 ' + esc(d.height) + '</span>' +
      '<span>生日 ' + esc(d.birthday) + '</span><span>声源 ' + esc(d.voice) + '</span>' +
      '</div>';

    html += '<div class="dv-bio">' + esc(d.bio) + '</div>';

    html += '<div class="persona">' +
      '<div class="persona-tag">' + esc(d.tag) + '</div>' +
      '<div class="persona-row"><b>说话</b><span>' + esc(d.speak) + '</span></div>' +
      '<div class="persona-row"><b>口癖</b><span>' + (d.quirk || []).map(q => '<i class="quirk">' + esc(q) + '</i>').join('') + '</span></div>' +
      '<div class="persona-row"><b>日常</b><span>' + esc(d.habit) + '</span></div>' +
      '<div class="persona-row"><b>软肋</b><span>' + esc(d.soft) + '</span></div>' +
      '<div class="persona-row"><b>底线</b><span>' + esc(d.bottom) + '</span></div>' +
      '</div>';

    html += '<div class="card-sep"></div><div class="card-d">代表曲</div><div class="song-list">';
    d.songs.forEach(s => {
      html += '<div class="song-mini"><span class="song-tag t-' + (s.type || 'heal') + '">' + esc(s.tag) + '</span>' +
        '<b>《' + esc(s.t) + '》</b><i>听过 ' + (r.songs[s.t] || 0) + ' 次</i></div>';
    });
    html += '</div>';

    html += '<div class="row-btns">' +
      btn('divaListen', '🎧 听歌', id) + btn('divaChat', '💬 聊天', id) +
      btn('divaGift', '🎁 送礼', id) + btn('divaDate', '🌇 约会', id) + '</div>';

    /* 告白 / 结婚 */
    if (!r.confessed){
      const can = r.hearts >= 10;
      html += '<div class="card-sep"></div>' +
        (can ? '<button class="btn-m gold" data-act="divaConfess" data-id="' + id + '">💗 告白</button>'
             : '<div class="card-d">好感到 10 心，才能把这句话说出口。现在还差 ' + (10 - r.hearts) + ' 心。</div>');
    } else if (World.w().divaPartner === id){
      html += '<div class="vow-box">💍 ' + esc(d.vow || '感谢你跨越次元壁来见我。') + '</div>' +
        '<div class="card-d">你们已经结婚了。她会时不时出现在你的农场、矿洞口和河边。</div>';
    } else {
      const can = Diva.canMarry(id);
      html += '<div class="card-sep"></div>' +
        '<div class="card-d">需要：10 心 + 已告白 + 一枚次元戒（加工坊：银锭 + 星砂 + 月光石）。</div>' +
        (can ? '<button class="btn-m gold" data-act="divaMarry" data-id="' + id + '">💍 向她求婚</button>'
             : '<button class="btn-m" disabled>💍 还差一枚次元戒</button>');
    }
    UI.openPicker('📖 ' + d.name, html);
  },

  /* ---------- 心事件 ---------- */
  openEvent(id){
    const d = DATA.divaById(id); if (!d) return;
    const e = Diva.pendingEvent(id);
    if (!e){ toast('现在没有新的剧情'); return; }
    let html = '<div class="ev-hero" style="color:' + d.color + '">' + d.glyph + '</div>' +
      '<div class="ev-title">' + esc(e.title) + '</div>' +
      '<div class="card-d" style="text-align:center;margin-bottom:6px">' + esc(d.name) + ' · ' + esc(e.place || '剧院') + '</div>';
    (e.lines || []).forEach(l => {
      const who = l.who === 'npc' ? d.name : l.who;
      html += '<div class="story-line"><span class="sl-em">' + (l.who === 'npc' ? d.glyph : '📜') + '</span>' +
        '<div><span class="sl-who">' + esc(who) + '</span><span class="sl-txt">' + esc(PlayerName.fill(l.text)) + '</span></div></div>';
    });
    html += '<div class="card-sep"></div>';
    (e.choices || []).forEach((c, i) => {
      html += '<button class="ev-choice" data-act="divaEventPick" data-id="' + id + '" data-id2="' + i + '">' + esc(c.t) + '</button>';
    });
    UI.openPicker('✨ ' + e.title, html);
  },

  eventPick(id, idx){
    const d = DATA.divaById(id); if (!d) return;
    const c = Diva.finishEvent(id, idx);
    if (!c){
      hideSheets();
      return;
    }
    let html = '<div class="story-line"><span class="sl-em">' + d.glyph + '</span>' +
      '<div><span class="sl-who">' + esc(d.name) + '</span><span class="sl-txt">' + esc(PlayerName.fill(c.reply)) + '</span></div></div>' +
      '<div class="story-goal">好感 ' + (c.delta > 0 ? '+' : '') + c.delta + '♥　·　现在 ' + Diva.hearts(id) + '/10</div>';
    const next = Diva.pendingEvent(id);
    if (next) html += '<div class="card-d">✨ 又有一段新的心事解锁了。</div>';
    html += '<div class="row-btns">' + btn('divaDetail', '看看她', id, undefined, 'gold') + btn('divaClose', '回剧院') + '</div>';
    UI.openPicker('✨ ' + d.name, html);
  },

  confess(id){
    const d = DATA.divaById(id); if (!d) return;
    const r = Diva.confess(id);
    if (!r){ return; }
    if (!r.ok){
      UI.openPicker('💗 还差一点', '<div class="card-d">' + esc(r.msg) + '</div>' +
        '<div class="row-btns">' + btn('divaDetail', '回去', id) + '</div>');
      return;
    }
    let html = '<div class="dv-hero big" style="--c:' + d.color + '">' + this.avatar(id, 88) +
      '<div class="dv-hero-main"><div class="dv-hero-name">' + esc(d.name) + '</div>' +
      '<div class="dv-hero-role">恋人</div></div></div>';
    (d.confess.lines || []).forEach(l => {
      html += '<div class="story-line"><span class="sl-em">' + (l.who === 'npc' ? d.glyph : '📜') + '</span>' +
        '<div><span class="sl-who">' + esc(l.who === 'npc' ? d.name : '旁白') + '</span>' +
        '<span class="sl-txt">' + esc(PlayerName.fill(l.text)) + '</span></div></div>';
    });
    html += '<div class="story-goal">😊 幸福 +10　·　现在 ' + Diva.hearts(id) + '/10</div>';
    html += '<div class="card-d">接下来，可以在资料页向她求婚。需要一枚次元戒。</div>';
    html += '<div class="row-btns">' + btn('divaDetail', '看看她', id, undefined, 'gold') + btn('divaClose', '回剧院') + '</div>';
    UI.openPicker('💗 ' + d.confess.title, html);
  },

  marry(id){
    const d = DATA.divaById(id); if (!d) return;
    const r = Diva.marry(id);
    if (!r){ return; }
    if (r.pending){
      UI.openPicker('💍 婚礼要由村长主持',
        '<div class="card-d">你和' + esc(d.name) + '的事，晟轩已经记在村务本上了。' +
        '红布和烛台都在村长家，去那儿把仪式办完。</div>' +
        '<div class="row-btns">' + btn('goVillageHome', '去村长家', undefined, undefined, 'gold') +
        btn('divaDetail', '再等等', id, undefined, 'gray') + '</div>');
      return;
    }
    if (!r.ok){
      UI.openPicker('💍 还差一点', '<div class="card-d">' + esc(r.msg) + '</div>' +
        '<div class="row-btns">' + btn('divaDetail', '回去', id) + '</div>');
      return;
    }
    let html = '<div class="wedding" style="--c:' + d.color + '">' +
      '<div class="wed-em">💍</div>' +
      '<div class="wed-names">' + esc(PlayerName.get()) + ' × ' + esc(d.name) + '</div>' +
      '<div class="wed-vow">「' + esc(r.vow) + '」</div>' +
      '<div class="wed-sub">舞台的灯全部亮起来，台下没有别人。这一场只唱给你。</div>' +
      '</div>';
    html += '<div class="card-d">从今往后，她会时不时出现在你的农场、矿洞口和河边。' +
      '村里的伴侣也会知道这件事——她会说点什么，但不会走。</div>';
    html += '<div class="row-btns">' + btn('divaClose', '回剧院', undefined, undefined, 'gold') + '</div>';
    UI.openPicker('💍 跨越次元', html);
  },

  part(id){
    const r = Diva.part(id);
    if (!r) return;
    if (!r.ok){ toast(r.msg); return; }
    UI.openPicker('💔 说清楚',
      '<div class="card-d">你把话说完了。' + esc(r.def.name) + '没有拦你，只是点了点头，说下一场照常开演。</div>' +
      '<div class="story-goal">好感 -2♥　·　幸福 -4</div>' +
      '<div class="row-btns">' + btn('divaClose', '回剧院', undefined, undefined, 'gold') + '</div>');
  },

  starNight(){
    const r = Diva.starNight();
    if (!r){ return; }
    if (!r.ok){ toast(r.msg); return; }
    let html = '<div class="starnight-big"><div class="sn-em">🌌</div>' +
      '<div class="sn-t">星海夜</div>' +
      '<div class="sn-d">八个人一起上台。台下站满了人，可她们唱到副歌时，都往你这边看了一眼。</div>' +
      '<div class="sn-gain">😊 幸福 +12　·　' + r.n + ' 位歌姬好感 +1</div></div>';
    html += '<div class="row-btns">' + btn('divaClose', '回剧院', undefined, undefined, 'gold') + '</div>';
    UI.openPicker('🌌 星海夜', html);
  },

  /* =========================================================
     四、伴侣陪伴挂件
     ========================================================= */
  buildPresence(){
    if (document.getElementById('partnerDock')) return;
    const el = document.createElement('div');
    el.id = 'partnerDock';
    el.className = 'pdock hidden';
    el.setAttribute('data-act', 'partnerOpen');
    const app = document.getElementById('app');
    if (app) app.appendChild(el);
  },

  updatePresence(){
    const el = document.getElementById('partnerDock');
    if (!el) return;
    const p = PartnerPresence.who();
    const app = document.getElementById('app');
    if (app) app.classList.toggle('has-partner', !!p);
    if (!p){ el.classList.add('hidden'); el.innerHTML = ''; this._presenceSig = ''; return; }
    el.classList.remove('hidden');
    const bubble = PartnerPresence.bubble();
    const sig = p.id + '|' + p.hearts + '|' + p.max + '|' + bubble + '|' + (p.kind);
    if (sig === this._presenceSig) return;
    this._presenceSig = sig;
    el.style.setProperty('--c', p.color);
    const av = p.kind === 'diva' ? this.avatar(p.id, 40)
      : '<span class="pd-em" style="--c:' + p.color + '">' + p.emoji + '</span>';
    el.innerHTML = (bubble ? '<div class="pd-bubble">' + esc(bubble) + '</div>' : '') +
      av +
      '<div class="pd-main"><b>' + esc(p.name) + '</b>' +
      '<span class="pd-h">' + this.hearts(p.hearts, p.max) + '</span></div>' +
      '<i class="pd-more">›</i>';
    if (bubble){
      clearTimeout(this._bubbleTimer);
      this._bubbleTimer = setTimeout(() => this.updatePresence(), 9200);
    }
  },

  updateHUD(){
    const el = document.getElementById('happy');
    if (!el) return;
    const h = Happiness.get();
    el.textContent = '😊 ' + h;
    el.className = 'hcoin h' + Happiness.lv();
    el.title = '幸福指数 ' + h + ' · ' + Happiness.title();
  },

  openPartner(){
    const p = PartnerPresence.who();
    if (!p){ toast('还没有伴侣'); return; }
    const s = PartnerPresence.ensure();
    let html = '<div class="dv-hero big" style="--c:' + p.color + '">' +
      (p.kind === 'diva' ? this.avatar(p.id, 80) : '<span class="pd-em big" style="--c:' + p.color + '">' + p.emoji + '</span>') +
      '<div class="dv-hero-main"><div class="dv-hero-name">' + esc(p.name) + '</div>' +
      '<div class="dv-hero-role">' + esc(p.kind === 'diva' ? '跨越次元 · ' + Diva.status(p.id) : '山谷里的伴侣') + '</div>' +
      '<div class="dv-hero-h">' + this.hearts(p.hearts, p.max) + ' <b>' + p.hearts + '/' + p.max + '</b></div></div></div>';
    if (PartnerPresence.both()){
      const other = PartnerPresence.who().kind === 'diva'
        ? (DATA.ROMANCE.find(r => r.id === World.w().partner) || {}).name
        : (DATA.divaById(World.w().divaPartner) || {}).name;
      html += '<div class="pd-switch">今天陪着你的是 ' + esc(p.name) +
        btn('partnerSwitch', '🔁 换成' + esc(other || '另一位'), undefined, undefined, 'gray') + '</div>';
    }
    html += '<div class="pd-stats"><span>一起 ' + (s.together || 0) + ' 天</span>' +
      '<span>心情 ' + (s.mood || 70) + '</span>' +
      '<span>幸福 ' + Happiness.get() + '</span></div>';
    html += '<div class="pd-say">' + esc(PartnerPresence.line('idle')) + '</div>';
    html += '<div class="row-btns">' +
      btn('partnerTalk', '💬 说说话', p.id, undefined, 'gold') +
      btn('partnerHug', '🤗 抱一下') +
      (p.kind === 'diva' ? btn('divaListen', '🎧 听她唱', p.id) : btn('rDate', '🌇 约会', p.id)) +
      '</div>';
    html += '<div class="row-btns">' +
      (p.kind === 'diva' ? btn('divaDetail', '📖 她的资料', p.id, undefined, 'gray')
                         : '<button class="btn-s gray" data-act="partnerPersona" data-id="' + p.id + '">📖 他/她这个人</button>') +
      (p.kind === 'diva' ? btn('divaClose', '回剧院', undefined, undefined, 'gray') : '') +
      '</div>';
    if (p.kind === 'npc'){
      html += '<div class="card-d">伴侣会每天替你打理农场、留一份小东西，' +
        '也会在你干活的时候冒出来说两句话。剧院那边的事，她心里有数。</div>';
    } else {
      html += '<div class="card-d">她说过：' + esc(p.def.vow || '感谢你跨越次元壁来见我。') + '</div>';
    }
    UI.openPicker('💞 ' + p.name, html);
  },

  partnerTalk(){
    const p = PartnerPresence.who();
    if (!p) return;
    const text = PartnerPresence.say('idle', true);
    const s = PartnerPresence.ensure();
    s.mood = Math.min(100, (s.mood || 70) + 6);
    let html = '<div class="dv-speak big"><span class="dvs-av">' +
      (p.kind === 'diva' ? this.avatar(p.id, 40) : '<span class="pd-em" style="--c:' + p.color + '">' + p.emoji + '</span>') +
      '</span><div class="dvs-bubble">' + esc(text) + '</div></div>';
    html += '<div class="card-d">' + esc(PartnerPresence.line('idle')) + '</div>';
    html += '<div class="row-btns">' + btn('partnerOpen', '继续说', undefined, undefined, 'gold') +
      btn('divaClose', '就这样') + '</div>';
    UI.openPicker('💬 ' + p.name, html);
  },

  openMoment(m){
    if (!m) return;
    const p = PartnerPresence.who();
    const data = m.moment;
    if (!data) return;
    let html = '<div class="ev-hero">' + data.emoji + '</div>' +
      '<div class="ev-title">' + esc(data.title) + '</div>' +
      '<div class="ev-text">' + esc(PlayerName.fill(data.text).replace('{p}', m.partner || (p ? p.name : ''))) + '</div>';
    data.choices.forEach((c, i) => {
      html += '<button class="ev-choice" data-act="partnerMomentPick" data-id="' + m.id + '" data-id2="' + i + '">' + esc(c.t) + '</button>';
    });
    showSheet('picker');
    document.getElementById('pickerTitle').textContent = '💞 ' + (m.partner || (p ? p.name : '伴侣'));
    document.getElementById('pickerBody').innerHTML = html;
  },

  momentPick(momentId, idx){
    const m = DATA.PARTNER_MOMENTS.find(x => x.id === momentId);
    if (!m) { hideSheets(); return; }
    const c = m.choices[idx];
    if (!c){ hideSheets(); return; }
    if (c.delta) PartnerPresence.addHearts(c.delta);
    Happiness.add(3, true);
    const p = PartnerPresence.who();
    let html = '<div class="story-line"><span class="sl-em">' + (p ? (p.kind === 'diva' ? p.def.glyph : p.emoji) : '💞') + '</span>' +
      '<div><span class="sl-who">' + esc(p ? p.name : '伴侣') + '</span>' +
      '<span class="sl-txt">' + esc(PlayerName.fill(c.reply)) + '</span></div></div>' +
      '<div class="story-goal">' + (c.delta > 0 ? '好感 +' + c.delta + '♥' : '好感没变') + '　·　幸福 +3</div>';
    html += '<div class="row-btns">' + btn('partnerOpen', '看看她', undefined, undefined, 'gold') + btn('divaClose', '继续忙') + '</div>';
    UI.openPicker('💞 ' + m.title, html);
    this.updatePresence();
  },

  flushMoment(){
    if (this._flushing) return;
    const m = PartnerPresence.peekMoment();
    if (!m) return;
    if (!document.getElementById('picker').classList.contains('hidden')) return;
    PartnerPresence.takeMoment();
    this._flushing = true;
    setTimeout(() => {
      this._flushing = false;
      if (document.getElementById('picker').classList.contains('hidden')) this.openMoment(m);
    }, 400);
  },

  flushDivaMoment(){
    const m = Diva.peekMoment();
    if (!m) return;
    if (!document.getElementById('picker').classList.contains('hidden')) return;
    Diva.takeMoment();
    let html = '<div class="rain-moment" style="--c:' + (m.color || '#66CCFF') + '">' +
      '<div class="rm-em">' + (m.emoji || '🌧️') + '</div>' +
      '<div class="rm-title">' + esc(m.title) + '</div>' +
      '<div class="rm-text">' + esc(m.text) + '</div>' +
      '<div class="rm-line">「' + esc(m.line) + '」</div>' +
      '<div class="rm-note">' + esc(m.note) + '</div></div>';
    html += '<div class="row-btns">' + btn('divaClose', '记住了', undefined, undefined, 'gold') + '</div>';
    UI.openPicker('🌧️ ' + m.title, html);
  },

  /* =========================================================
     五、把旧界面接进来
     ========================================================= */
  patchTalk(){
    /* 深聊里补一张人设卡 */
    if (typeof UI5 !== 'undefined' && UI5.openTalk){
      const base = UI5.openTalk.bind(UI5);
      UI5.openTalk = function(id){
        base(id);
        const body = document.getElementById('pickerBody');
        if (body) body.insertAdjacentHTML('beforeend', Talk7.personaCard(id));
      };
    }
    /* 唠两句：不限次数 */
    if (typeof UI5 !== 'undefined' && UI5.openTalkResult){
      const base = UI5.openTalkResult.bind(UI5);
      UI5.openTalkResult = function(id, topic){
        if (topic !== 'small') return base(id, topic);
        const def = DATA.npcById(id);
        const r = Talk7.small(id);
        if (!r) return;
        let html = '<div class="detail-hero"><div class="dh-em">' + def.emoji + '</div>' +
          '<div class="dh-t">' + esc(def.name) + '</div><div class="dh-d">随口聊聊 · 今天第 ' +
          Talk7.smallCount(id) + '/4 次</div></div>';
        html += '<div class="story-line"><span class="sl-em">' + def.emoji + '</span>' +
          '<div><span class="sl-who">' + esc(def.name) + '</span><span class="sl-txt">' + esc(r.line) + '</span></div></div>';
        if (r.gained) html += '<div class="story-goal">好感 +' + r.gained + '♥</div>';
        html += '<div class="row-btns">' +
          (r.capped ? '' : '<button class="btn-s gold" data-act="talkSmall" data-id="' + id + '">再说一句</button>') +
          btn('talkBack', '换个话题', id) + '</div>';
        UI.openPicker('💬 ' + def.name, html);
      };
    }
  },

  /* =========================================================
     六、动作与钩子
     ========================================================= */
  registerActions(){
    const A = UI.actions;
    A.divaListen    = (id) => this.openListen(id);
    A.divaSong      = (id, idx) => this.songResult(id, parseInt(idx, 10));
    A.divaChat      = (id) => this.openChat(id);
    A.divaTalk      = (id, topic) => this.chatResult(id, topic);
    A.divaGift      = (id) => this.openGift(id);
    A.divaGiftItem  = (id, item) => this.giftResult(id, item);
    A.divaDate      = (id) => this.openDate(id);
    A.divaDateGo    = (id) => this.dateResult(id);
    A.divaIsland    = (id) => {
      /* 第一次看海：确定触发，先落雨，再让她把那句话说在雨里 */
      const m = Diva.firstSea();
      if (!m){ toast('海已经看过了，下次带点别的来'); return; }
      hideSheets();
      UI5.goScene('island');
      UI.renderWorld(true);
      let html = '<div class="rain-moment" style="--c:' + m.color + '">' +
        '<div class="rm-em">' + m.emoji + '</div>' +
        '<div class="rm-title">' + esc(m.title) + '</div>' +
        '<div class="rm-text">' + esc(m.text) + '</div>' +
        '<div class="rm-line">「' + esc(m.line) + '」</div>' +
        '<div class="rm-note">' + esc(m.note) + '</div></div>' +
        '<div class="story-goal">幸福 +14　·　好感 +2♥　·　现在 ' + Diva.hearts('tianyi') + '/10</div>' +
        '<div class="row-btns">' + btn('divaClose', '记住了', undefined, undefined, 'gold') + '</div>';
      UI.openPicker('🌧️ ' + m.title, html);
    };
    A.divaDetail    = (id) => this.openDetail(id);
    A.divaEventOpen = (id) => this.openEvent(id);
    A.divaEventPick = (id, idx) => this.eventPick(id, parseInt(idx, 10));
    A.divaConfess   = (id) => this.confess(id);
    A.divaMarry     = (id) => this.marry(id);
    A.divaPart      = (id) => this.part(id);
    A.divaStarNight = () => this.starNight();
    A.divaClose     = () => { hideSheets(); UI._resetScroll = true; UI.renderWorld(true); };
    A.theatreBuy    = (id) => this.buy(id);
    A.partnerOpen   = () => this.openPartner();
    A.partnerTalk   = () => this.partnerTalk();
    A.partnerSwitch = () => { PartnerPresence.switchPick(); this.updatePresence(); this.openPartner(); };
    A.partnerPersona = (id) => {
      const def = DATA.npcById(id);
      UI.openPicker('📖 ' + (def ? def.name : '这个人'), Talk7.personaCard(id));
    };
    A.partnerMomentPick = (id, idx) => this.momentPick(id, parseInt(idx, 10));
    A.talkSmall     = (id) => UI5.openTalkResult(id, 'small');
  },

  buy(id){
    const row = DATA.THEATRE_SHOP.find(x => x.id === id);
    if (!row) return;
    if (state.coins < row.price){ toast('💰 金币不够'); Sound.play('error'); return; }
    state.coins -= row.price;
    World.add(id, 1);
    Sound.play('coin');
    toast('🛍️ 买了 ' + DATA.item(id).name + ' · -' + row.price + '🪙');
    World.refresh();
    this.refresh();
  },

  registerHooks(){
    UI.afterRender.push(() => {
      this.updatePresence();
      this.updateHUD();
      this.flushMoment();
      this.flushDivaMoment();
    });
    Hooks.on('loaded', () => setTimeout(() => { this.updateHUD(); this.updatePresence(); }, 350));
    Hooks.on('render', () => this.updatePresence());
    /* 每次 HUD 重绘后同步幸福数字：读档、跨天、结算都不会短暂不同步 */
    if (typeof renderHUD === 'function' && !this._hudPatched){
      this._hudPatched = true;
      const baseHUD = renderHUD;
      renderHUD = function(){ baseHUD(); UI6.updateHUD(); };
    }
    Hooks.on('hud', () => { this.updatePresence(); this.updateHUD(); });
    Hooks.on('newDay', () => {
      this.updatePresence();
      this.updateHUD();
      setTimeout(() => { this.flushDivaMoment(); this.flushMoment(); }, 900);
    });
    Hooks.on('sceneSwitch', () => setTimeout(() => this.flushDivaMoment(), 700));
  }
};

/* 启动：本脚本在 body 末尾，DOM 已就绪；必须早于 boot.js 注册钩子 */
UI6.init();
