/* =========================================================
   portrait14.js —— FX1.4 程序化 SVG 半身立绘
   ---------------------------------------------------------
   零外部资源 / 零积分 / 风格统一。
   设计轨道：品牌轨（一眼看完的游戏界面）
     · 唯一变量 = 应援色（重复原则：所有角色共用同一套骨架）
     · 无衬线、无渐变滥用、无描边堆砌（克制）
     · 发色/发型/配饰 = 识别锚点（对比）
   结构：back → halo → body → hairBack → face → hairFront → acc
   ========================================================= */
'use strict';

const Portrait14 = {
  /* 角色配置：col=应援色, hair=发色, hair2=挑染, style=发型, acc=配饰 */
  cfg: {
    tianyi:   { name:'洛天依',   col:'#66CCFF', hair:'#B9BFC9', hair2:'#8E96A3', style:'loop',   acc:'hairpin', eye:'#3A6E9E' },
    miku:     { name:'初音未来', col:'#39C5BB', hair:'#5FC8B0', hair2:'#3AA88F', style:'twin',   acc:'headset', eye:'#2E8C86' },
    teto:     { name:'重音 Teto',col:'#D93A49', hair:'#C4555C', hair2:'#9E3A44', style:'drill',  acc:'bow',     eye:'#8C3640' },
    ling:     { name:'乐正绫',   col:'#EE0000', hair:'#8C3A3A', hair2:'#6B2828', style:'ahoge',  acc:'ribbon', eye:'#8A3A2E' },
    yanhe:    { name:'言和',     col:'#00FFCC', hair:'#E8EDF0', hair2:'#C9D3DA', style:'short',  acc:'headset', eye:'#3E7A78' },
    qingxian: { name:'墨清弦',   col:'#FFFF00', hair:'#6E5A8C', hair2:'#4E3C6A', style:'long',   acc:'flower',  eye:'#6B4E86' },
    longya:   { name:'乐正龙牙', col:'#006666', hair:'#2C3038', hair2:'#E8EDF0', style:'split',  acc:'none',    eye:'#2E5A5A' },
    moke:     { name:'徵羽摩柯', col:'#0080FF', hair:'#2C3E6B', hair2:'#4A5E96', style:'cap',    acc:'cap',     eye:'#3A5A96' },
    shengxuan:{ name:'晟轩',     col:'#C88A3C', hair:'#4A3A32', hair2:'#6B5344', style:'short',  acc:'catear',  eye:'#6B4A28' },
    caibao:   { name:'菜包',     col:'#8FBF63', hair:'#7FA85A', hair2:'#A8C97C', style:'bob',    acc:'leaf',    eye:'#4E7A38' },
    juzi:     { name:'橘子小黑', col:'#F2A65A', hair:'#3A3038', hair2:'#5A4A50', style:'long',   acc:'clip',    eye:'#8A5A3A' },
    yiluo:    { name:'伊洛',     col:'#7FB8D8', hair:'#8A6A5A', hair2:'#B08A72', style:'twin',   acc:'fishclip',eye:'#4A7A9E' },
    fengge:   { name:'枫哥',     col:'#C4593A', hair:'#3A2E28', hair2:'#5A4438', style:'short',  acc:'leaf',    eye:'#5A3A2E', tall:true },
    ju:       { name:'鞠婧祎',   col:'#F5A9B8', hair:'#2E2622', hair2:'#4A3A32', style:'long',   acc:'flower',  eye:'#6B4A44' },
    caibao_god:{name:'菜包之神', col:'#C7E39A', hair:'#D8E8BC', hair2:'#F0F7DC', style:'long',  acc:'halo',    eye:'#7A9A58' }
  },

  /* 表情：随好感 / 心情切换 */
  mood(aff){
    if (aff >= 70) return 'joy';
    if (aff >= 40) return 'smile';
    if (aff >= 15) return 'soft';
    return 'calm';
  },

  svg(id, opts){
    opts = opts || {};
    const c = this.cfg[id] || { name:id, col:'#C8A878', hair:'#5A4A3A', hair2:'#7A6048', style:'short', acc:'none', eye:'#4A3A28' };
    const m = opts.mood || 'calm';
    const W = 200, H = 260;
    const col = c.col, hair = c.hair, hair2 = c.hair2;
    const eyeY = 108;
    const eye = (m === 'joy')
      ? '<path d="M74 ' + eyeY + ' q7 -8 14 0" stroke="' + c.eye + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M112 ' + eyeY + ' q7 -8 14 0" stroke="' + c.eye + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
      : '<ellipse cx="81" cy="' + eyeY + '" rx="4.6" ry="' + (m === 'calm' ? 5.4 : 6) + '" fill="' + c.eye + '"/>' +
        '<ellipse cx="119" cy="' + eyeY + '" rx="4.6" ry="' + (m === 'calm' ? 5.4 : 6) + '" fill="' + c.eye + '"/>' +
        '<circle cx="82.6" cy="' + (eyeY - 2) + '" r="1.7" fill="#fff" opacity=".9"/>' +
        '<circle cx="120.6" cy="' + (eyeY - 2) + '" r="1.7" fill="#fff" opacity=".9"/>';
    const mouth = (m === 'joy')
      ? '<path d="M92 130 q8 9 16 0" stroke="#A8605A" stroke-width="2" fill="none" stroke-linecap="round"/>'
      : (m === 'smile' ? '<path d="M94 130 q6 5 12 0" stroke="#A8605A" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
                       : '<path d="M96 131 h8" stroke="#A8605A" stroke-width="1.6" stroke-linecap="round"/>');
    const blush = (m === 'joy' || m === 'smile')
      ? '<ellipse cx="70" cy="122" rx="7" ry="3.6" fill="#F0A0A0" opacity=".38"/>' +
        '<ellipse cx="130" cy="122" rx="7" ry="3.6" fill="#F0A0A0" opacity=".38"/>' : '';

    /* 发型（分层：背后 + 前额） */
    let back = '', front = '';
    const HB = '<path d="M52 96 q0 -62 48 -62 q48 0 48 62 v58 q-10 -14 -18 -30 H70 q-8 16 -18 30 Z" fill="' + hair + '"/>';
    switch(c.style){
      case 'twin':
        back = '<path d="M46 92 q0 -58 54 -58 q54 0 54 58 l-6 96 q-12 6 -18 -8 l-4 -58 h-52 l-4 58 q-6 14 -18 8 Z" fill="' + hair + '"/>' +
               '<path d="M40 96 q-14 30 -8 92 q4 26 18 22 q10 -4 8 -26 l-6 -78 Z" fill="' + hair2 + '"/>' +
               '<path d="M160 96 q14 30 8 92 q-4 26 -18 22 q-10 -4 -8 -26 l6 -78 Z" fill="' + hair2 + '"/>' +
               '<rect x="34" y="106" width="20" height="11" rx="4" fill="' + col + '"/>' +
               '<rect x="146" y="106" width="20" height="11" rx="4" fill="' + col + '"/>';
        front = '<path d="M58 82 q10 -44 42 -44 q32 0 42 44 q-16 -20 -42 -20 q-26 0 -42 20 Z" fill="' + hair + '"/>';
        break;
      case 'loop': /* 天依 8 字辫 */
        back = HB + '<path d="M56 118 q-24 26 -16 58 q4 20 18 16 q12 -4 8 -20 l-2 -44 Z" fill="' + hair2 + '"/>' +
               '<path d="M144 118 q24 26 16 58 q-4 20 -18 16 q-12 -4 -8 -20 l2 -44 Z" fill="' + hair2 + '"/>' +
               '<ellipse cx="52" cy="182" rx="12" ry="9" fill="' + hair + '"/>' +
               '<ellipse cx="148" cy="182" rx="12" ry="9" fill="' + hair + '"/>';
        front = '<path d="M58 80 q12 -42 42 -42 q30 0 42 42 q-14 -18 -42 -18 q-28 0 -42 18 Z" fill="' + hair + '"/>';
        break;
      case 'drill':
        back = HB + '<path d="M38 92 q-16 28 -10 74 l16 -6 q-6 -38 4 -62 Z" fill="' + hair + '"/>' +
               '<path d="M162 92 q16 28 10 74 l-16 -6 q6 -38 -4 -62 Z" fill="' + hair + '"/>';
        front = '<path d="M58 82 q12 -44 42 -44 q30 0 42 44 q-16 -22 -42 -22 q-26 0 -42 22 Z" fill="' + hair + '"/>';
        break;
      case 'ahoge':
        back = HB;
        front = '<path d="M58 82 q12 -44 42 -44 q30 0 42 44 q-16 -22 -42 -22 q-26 0 -42 22 Z" fill="' + hair + '"/>' +
                '<path d="M100 38 q6 -26 22 -22 q-8 8 -10 22 Z" fill="' + hair + '"/>';
        break;
      case 'split':
        back = HB;
        front = '<path d="M56 80 q12 -44 44 -44 q32 0 44 44 q-14 -20 -30 -22 q-8 14 -16 0 q-18 2 -42 22 Z" fill="' + hair + '"/>' +
                '<path d="M56 80 q6 -30 22 -38 q-12 20 -12 40 Z" fill="' + hair2 + '"/>';
        break;
      case 'cap':
        back = HB;
        front = '<path d="M52 74 q4 -42 48 -42 q44 0 48 42 q-48 -14 -96 0 Z" fill="' + hair2 + '"/>' +
                '<path d="M46 72 q54 -16 108 0 q6 8 0 12 q-54 -12 -108 0 q-6 -4 0 -12 Z" fill="' + col + '"/>';
        break;
      case 'long':
        back = '<path d="M44 92 q0 -60 56 -60 q56 0 56 60 l4 132 q-14 4 -20 -12 l-6 -90 H66 l-6 90 q-6 16 -20 12 Z" fill="' + hair + '"/>';
        front = '<path d="M56 82 q10 -44 44 -44 q34 0 44 44 q-16 -20 -44 -20 q-28 0 -44 20 Z" fill="' + hair + '"/>';
        break;
      case 'bob':
        back = '<path d="M50 92 q0 -58 50 -58 q50 0 50 58 v52 q-12 10 -20 -4 H70 q-8 14 -20 4 Z" fill="' + hair + '"/>';
        front = '<path d="M56 80 q12 -42 44 -42 q32 0 44 42 q-16 -20 -44 -20 q-28 0 -44 20 Z" fill="' + hair + '"/>';
        break;
      default: /* short */
        back = HB;
        front = '<path d="M58 82 q12 -44 42 -44 q30 0 42 44 q-14 -20 -42 -20 q-28 0 -42 18 Z" fill="' + hair + '"/>';
    }

    /* 配饰 */
    let acc = '';
    switch(c.acc){
      case 'hairpin': acc = '<circle cx="142" cy="72" r="6" fill="' + col + '"/><circle cx="142" cy="72" r="2.6" fill="#fff"/>'; break;
      case 'headset': acc = '<path d="M52 100 q48 -30 96 0" stroke="' + col + '" stroke-width="5" fill="none"/>' +
                            '<rect x="46" y="96" width="12" height="22" rx="5" fill="' + col + '"/>' +
                            '<rect x="142" y="96" width="12" height="22" rx="5" fill="' + col + '"/>'; break;
      case 'bow':     acc = '<path d="M132 62 l14 -8 v16 Z M132 62 l-14 -8 v16 Z" fill="' + col + '"/><circle cx="132" cy="62" r="4" fill="#fff"/>'; break;
      case 'ribbon':  acc = '<path d="M140 58 l16 -10 v20 Z" fill="' + col + '"/>'; break;
      case 'flower':  acc = '<g fill="' + col + '"><circle cx="142" cy="70" r="5"/><circle cx="150" cy="70" r="5"/>' +
                            '<circle cx="146" cy="62" r="5"/><circle cx="146" cy="78" r="5"/></g><circle cx="146" cy="70" r="3.4" fill="#fff"/>'; break;
      case 'catear':  acc = '<path d="M66 52 l-4 -22 l20 12 Z M134 52 l4 -22 l-20 12 Z" fill="#4A3A32"/>' +
                            '<path d="M70 46 l-2 -10 l9 6 Z M130 46 l2 -10 l-9 6 Z" fill="#E0A0B0"/>' +
                            '<circle cx="80" cy="110" r="14" stroke="#4A3A32" stroke-width="2.4" fill="none"/>' +
                            '<circle cx="120" cy="110" r="14" stroke="#4A3A32" stroke-width="2.4" fill="none"/>' +
                            '<path d="M94 110 h12" stroke="#4A3A32" stroke-width="2.4"/>'; break;
      case 'leaf':    acc = '<path d="M136 58 q18 -12 22 -26 q-18 2 -22 26 Z" fill="' + col + '"/>'; break;
      case 'clip':    acc = '<rect x="136" y="70" width="14" height="5" rx="2.5" fill="' + col + '"/>'; break;
      case 'fishclip':acc = '<path d="M136 70 q8 -6 14 0 q-8 6 -14 0 Z M150 70 l6 -4 v8 Z" fill="' + col + '"/>'; break;
      case 'halo':    acc = '<ellipse cx="100" cy="26" rx="34" ry="8" stroke="' + col + '" stroke-width="3" fill="none" opacity=".9"/>'; break;
      case 'cap':     break;
    }

    /* 身体：应援色作为唯一变量（领口 / 肩线） */
    const tall = c.tall ? 1.14 : 1;
    const body = '<g transform="translate(0,' + (c.tall ? -8 : 0) + ') scale(1,' + tall + ')">' +
      '<path d="M56 200 q44 -26 88 0 l16 60 H40 Z" fill="#FBF6EA"/>' +
      '<path d="M84 194 q16 14 32 0 l-6 20 q-10 8 -20 0 Z" fill="' + col + '"/>' +
      '<path d="M56 200 q10 20 28 26 M144 200 q-10 20 -28 26" stroke="' + col + '" stroke-width="3" fill="none" opacity=".8"/>' +
      '</g>';

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" ' +
      'class="fx-portrait" data-char="' + this.esc(id) + '" role="img" aria-label="' + this.esc(c.name) + ' 立绘">' +
      '<defs><radialGradient id="ph_' + id + '" cx="50%" cy="38%" r="62%">' +
        '<stop offset="0%" stop-color="' + col + '" stop-opacity=".30"/>' +
        '<stop offset="100%" stop-color="' + col + '" stop-opacity="0"/>' +
      '</radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#ph_' + id + ')"/>' +
      '<ellipse cx="100" cy="132" rx="66" ry="86" fill="#fff" opacity=".34"/>' +
      back + body +
      /* 脸 */
      '<ellipse cx="100" cy="106" rx="39" ry="46" fill="#FCE9D6"/>' +
      '<path d="M61 106 q-6 -4 -6 6 q0 10 8 10 M139 106 q6 -4 6 6 q0 10 -8 10" fill="#FCE9D6"/>' +
      '<path d="M72 90 q8 -5 18 -1 M110 89 q10 -4 18 1" stroke="' + hair2 + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      eye + blush + mouth + front + acc +
      '<path d="M40 258 q60 -12 120 0" stroke="' + col + '" stroke-width="2" fill="none" opacity=".5"/>' +
      '</svg>';
  },

  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); },

  /* 带框立绘卡：用于事件弹层 / NPC 详情 / 相册 */
  frame(id, opts){
    opts = opts || {};
    const c = this.cfg[id] || { name:id, col:'#C8A878' };
    const aff = opts.aff;
    const mood = aff !== undefined ? this.mood(aff) : (opts.mood || 'calm');
    return '<div class="fx-pt-frame" style="--pt:' + c.col + '">' +
      this.svg(id, { mood:mood }) +
      (opts.label !== false ? '<div class="fx-pt-name">' + this.esc(c.name) +
        (aff !== undefined ? '<span>好感 ' + aff + '</span>' : '') + '</div>' : '') +
      '</div>';
  },

  /* 像素风物品图标（统一 16×16 网格语言，替换纯 emoji 的「素」感） */
  icon(id, size){
    const it = DATA.item(id) || { emoji:'❔', name:id };
    const s = size || 34;
    const seed = String(id).split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const hue = seed % 360;
    const c1 = 'hsl(' + hue + ',52%,62%)', c2 = 'hsl(' + hue + ',48%,42%)';
    /* 用 4×4 对称像素块 + emoji 主体，风格统一且保留辨识度 */
    let px = '';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++){
      const on = ((x * 7 + y * 11 + seed) % 5) < 2;
      if (on) px += '<rect x="' + (x * 4) + '" y="' + (y * 4) + '" width="4" height="4" fill="' +
        (((x + y) % 2) ? c1 : c2) + '" opacity=".5"/>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="' + s + '" height="' + s + '" ' +
      'class="fx-pixel-icon" role="img" aria-label="' + this.esc(it.name) + '">' +
      '<rect width="16" height="16" rx="3" fill="#FBF3E2"/>' + px +
      '<rect x="1" y="1" width="14" height="14" rx="2.5" fill="none" stroke="#8A6A42" stroke-width="1"/>' +
      '<text x="8" y="12" font-size="10" text-anchor="middle">' + it.emoji + '</text></svg>';
  },

  ids(){ return Object.keys(this.cfg); }
};
