/* =========================================================
   ui9.js —— 头像重制版
   ---------------------------------------------------------
   修掉第一版的两个问题：
   · 长马尾/环形辫被身体盖住 —— 现在按「翼 → 后发 → 身体 → 脸 → 前发 → 配件」分层
   · 背景渐变太饱和，同色系头发糊在底上 —— 背景改成近乎白，边框才用应援色
   ========================================================= */
'use strict';

const UI9 = {
  LOOK:{
    tianyi:  { hair:'#BFC9D6', hair2:'#E9EFF7', eye:'#57B08C', cloth:'#F2F7FC', collar:'#DCE9F6', skin:'#FFE9DA' },
    miku:    { hair:'#2FB3A8', hair2:'#7FDDD6', eye:'#1E9F96', cloth:'#2B2F3A', collar:'#3FC7BD', skin:'#FFE9DA' },
    teto:    { hair:'#A33B36', hair2:'#D06A62', eye:'#C8232F', cloth:'#39404C', collar:'#D93A49', skin:'#FFE9DA' },
    ling:    { hair:'#B03A30', hair2:'#D9705F', eye:'#E2453C', cloth:'#2E2A2E', collar:'#EE0000', skin:'#FFE9DA' },
    yanhe:   { hair:'#F4F8F6', hair2:'#FFFFFF', eye:'#3F86BC', cloth:'#D7E3E0', collar:'#00E0B4', skin:'#FFE9DA' },
    qingxian:{ hair:'#6F4FA0', hair2:'#A98BD6', eye:'#7E5FBF', cloth:'#2E2A3A', collar:'#FFFF00', skin:'#FFE9DA' },
    longya:  { hair:'#1E1E24', hair2:'#F0F0F2', eye:'#2F7F5F', cloth:'#2C2C33', collar:'#006666', skin:'#FFE7D6' },
    moke:    { hair:'#1F3A66', hair2:'#4E77B8', eye:'#2F7FD0', cloth:'#1B2536', collar:'#0080FF', skin:'#FFE9DA' }
  },

  wrap(d, s, inner, gid){
    const c = d.color, c2 = d.color2 || '#ffffff';
    return '<span class="dva" style="--c:' + c + ';--c2:' + c2 + ';width:' + s + 'px;height:' + s + 'px">' +
      '<svg viewBox="0 0 64 64" class="dva-svg">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="24%" r="82%">' +
          '<stop offset="0%" stop-color="#FFFFFF"/>' +
          '<stop offset="70%" stop-color="' + c2 + '"/>' +
          '<stop offset="100%" stop-color="' + c + '" stop-opacity=".55"/>' +
        '</radialGradient></defs>' +
        '<circle cx="32" cy="32" r="31" fill="url(#' + gid + ')"/>' +
        inner +
        '<circle cx="32" cy="32" r="30.2" fill="none" stroke="' + c + '" stroke-width="1.5" opacity=".85"/>' +
      '</svg>' +
      '<i class="dva-badge">' + d.glyph + '</i></span>';
  },

  face(L, opt){
    const o = opt || {};
    const eye = o.eye || L.eye;
    return '<ellipse cx="32" cy="31.4" rx="11.8" ry="12.6" fill="' + L.skin + '"/>' +
      '<path d="M20.4 30 Q22 42 32 43.6 Q42 42 43.6 30" fill="#FFFFFF" opacity=".12"/>' +
      (o.closed
        ? '<path d="M23.6 33.4 L28.7 35.3 L23.6 37.2" stroke="#2A2A32" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M40.4 33.4 L35.3 35.3 L40.4 37.2" stroke="#2A2A32" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<ellipse cx="26.6" cy="33.6" rx="2.5" ry="3.1" fill="#FFFFFF"/>' +
          '<ellipse cx="37.4" cy="33.6" rx="2.5" ry="3.1" fill="#FFFFFF"/>' +
          '<ellipse cx="26.6" cy="33.8" rx="2.1" ry="2.8" fill="' + eye + '"/>' +
          '<ellipse cx="37.4" cy="33.8" rx="2.1" ry="2.8" fill="' + eye + '"/>' +
          '<ellipse cx="26.6" cy="34.2" rx="1" ry="1.6" fill="#2A2020"/>' +
          '<ellipse cx="37.4" cy="34.2" rx="1" ry="1.6" fill="#2A2020"/>' +
          '<circle cx="27.4" cy="32.6" r=".85" fill="#FFFFFF"/>' +
          '<circle cx="38.2" cy="32.6" r=".85" fill="#FFFFFF"/>') +
      '<path d="M23.2 30.6 Q26.6 28.8 30 30.4" stroke="#6A5A50" stroke-width="1" fill="none" opacity=".55" stroke-linecap="round"/>' +
      '<path d="M34 30.4 Q37.4 28.8 40.8 30.6" stroke="#6A5A50" stroke-width="1" fill="none" opacity=".55" stroke-linecap="round"/>' +
      '<ellipse cx="22.4" cy="38.2" rx="2.7" ry="1.35" fill="#FF9AA2" opacity=".45"/>' +
      '<ellipse cx="41.6" cy="38.2" rx="2.7" ry="1.35" fill="#FF9AA2" opacity=".45"/>' +
      '<path d="' + (o.mouth || 'M29.6 39.8 Q32 41.6 34.4 39.8') + '" stroke="#C4736B" stroke-width="1.2" fill="none" stroke-linecap="round"/>';
  },

  torso(L, opt){
    const o = opt || {};
    return '<path d="M12.5 64 Q14.4 51 32 48.6 Q49.6 51 51.5 64Z" fill="' + (o.cloth || L.cloth) + '"/>' +
      '<path d="M24 48.6 Q32 52.6 40 48.6" stroke="' + (o.collar || L.collar) + '" stroke-width="1.6" fill="none" opacity=".9"/>' +
      (o.extra || '');
  },

  /* ---------------- 八位歌姬 ---------------- */
  avatar(id, size){
    const d = DATA.divaById(id);
    if (!d) return '';
    const L = this.LOOK[id] || { hair:'#999', hair2:'#ccc', eye:'#333', cloth:'#888', collar:'#aaa', skin:'#FFE9DA' };
    const s = size || 54;
    const c = d.color;
    let back = '', mid = '', front = '', acc = '', faceOpt = {}, torsoOpt = {};

    if (id === 'tianyi'){
      back =
        '<path d="M12.6 30 Q12.6 8.6 32 8.6 Q51.4 8.6 51.4 30 L53 62 Q47 56.4 43.4 60 L41.6 44 L22.4 44 L20.6 60 Q17 56.4 11 62Z" fill="' + L.hair + '"/>' +
        '<path d="M16 26 Q16 14 32 14 Q48 14 48 26" stroke="' + L.hair2 + '" stroke-width="2" fill="none" opacity=".85"/>' +
        /* 8 字环形辫 */
        '<circle cx="8.6" cy="40.4" r="6.2" fill="none" stroke="' + L.hair + '" stroke-width="4.4"/>' +
        '<circle cx="55.4" cy="40.4" r="6.2" fill="none" stroke="' + L.hair + '" stroke-width="4.4"/>' +
        '<circle cx="8.6" cy="40.4" r="3" fill="' + L.hair2 + '" opacity=".55"/>' +
        '<circle cx="55.4" cy="40.4" r="3" fill="' + L.hair2 + '" opacity=".55"/>' +
        '<path d="M6.6 46.6 Q4.4 53 7 58" stroke="' + L.hair + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M57.4 46.6 Q59.6 53 57 58" stroke="' + L.hair + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>';
      mid =
        '<path d="M6 30 Q2.4 44 5.4 61 Q9.4 55 13 57 Q11 43 12 30Z" fill="' + L.hair + '"/>' +
        '<path d="M58 30 Q61.6 44 58.6 61 Q54.6 55 51 57 Q53 43 52 30Z" fill="' + L.hair + '"/>' +
        '<path d="M8 38 Q6.6 48 8 56" stroke="' + L.hair2 + '" stroke-width="1.6" fill="none" opacity=".6"/>' +
        '<path d="M56 38 Q57.4 48 56 56" stroke="' + L.hair2 + '" stroke-width="1.6" fill="none" opacity=".6"/>';
      torsoOpt.extra =
        '<path d="M30.8 48.4 L33.2 48.4 L34.4 56.4 L32 59.4 L29.6 56.4Z" fill="#F2C33C"/>' +
        '<path d="M32 59.8 l2 2 -2 2 -2 -2Z" fill="#D2453C"/>';
      front =
        '<path d="M18.6 29 Q18.6 12 32 12 Q45.4 12 45.4 29 Q42.6 20.6 36 23.6 Q32.4 18.6 27.6 22.6 Q21.4 20.4 18.6 29Z" fill="' + L.hair + '"/>' +
        '<path d="M20 25.4 Q32 17.6 44 25.4" stroke="' + L.hair2 + '" stroke-width="1.8" fill="none" opacity=".8"/>';
      acc =
        '<ellipse cx="43.6" cy="19.6" rx="2.8" ry="2" fill="#63CFB0" transform="rotate(-22 43.6 19.6)"/>' +
        '<circle cx="43.6" cy="19.6" r=".9" fill="#FFFFFF" opacity=".9"/>' +
        /* 右手侧单翼 */
        '<path d="M10 43 Q2 39 2 31 Q7.4 35 8.6 41 Q10.6 36.6 15 38.2 Q12 40 10 43Z" fill="#FFFFFF"/>' +
        '<path d="M5 36 Q3.4 33 3.6 31" stroke="' + c + '" stroke-width="1" fill="none" opacity=".8"/>';
    } else if (id === 'miku'){
      back =
        /* 超长双马尾 */
        '<path d="M19.6 17.6 Q3 23 2.6 41 Q2.4 54 9.4 62 Q6.6 45 16.4 31 Q19 25 19.6 17.6Z" fill="' + L.hair + '"/>' +
        '<path d="M44.4 17.6 Q61 23 61.4 41 Q61.6 54 54.6 62 Q57.4 45 47.6 31 Q45 25 44.4 17.6Z" fill="' + L.hair + '"/>' +
        '<path d="M8 38 Q6 48 9 56" stroke="' + L.hair2 + '" stroke-width="2.6" fill="none" opacity=".5" stroke-linecap="round"/>' +
        '<path d="M56 38 Q58 48 55 56" stroke="' + L.hair2 + '" stroke-width="2.6" fill="none" opacity=".5" stroke-linecap="round"/>' +
        '<ellipse cx="32" cy="27.2" rx="13.6" ry="13.4" fill="' + L.hair + '"/>';
      mid =
        '<path d="M13.6 28 Q4 34 2.6 46 Q2.4 57 8.6 63 Q6 47 15.4 35Z" fill="' + L.hair + '"/>' +
        '<path d="M50.4 28 Q60 34 61.4 46 Q61.6 57 55.4 63 Q58 47 48.6 35Z" fill="' + L.hair + '"/>' +
        '<circle cx="14.6" cy="29.6" r="2.4" fill="' + c + '"/>' +
        '<circle cx="49.4" cy="29.6" r="2.4" fill="' + c + '"/>' +
        '<path d="M9 40 Q6.6 49 9.4 57" stroke="' + L.hair2 + '" stroke-width="2.6" fill="none" opacity=".5" stroke-linecap="round"/>' +
        '<path d="M55 40 Q57.4 49 54.6 57" stroke="' + L.hair2 + '" stroke-width="2.6" fill="none" opacity=".5" stroke-linecap="round"/>';
      torsoOpt.extra =
        '<rect x="35.4" y="50.4" width="11" height="6.2" rx="1.4" fill="#D63A3A"/>' +
        '<text x="40.9" y="55.2" font-size="4.6" font-weight="900" fill="#FFFFFF" text-anchor="middle" font-family="Arial">01</text>' +
        '<path d="M30.8 48.4 L33.2 48.4 L33.8 55.6 L32 58 L30.2 55.6Z" fill="' + L.collar + '"/>';
      front =
        '<path d="M18 28.4 Q18 11.4 32 11.4 Q46 11.4 46 28.4 Q43 19.6 36.4 22.4 Q32.4 17.6 27 21.6 Q20.6 20.4 18 28.4Z" fill="' + L.hair + '"/>' +
        '<path d="M17.6 23 Q13 21 11.6 16.6 Q16.4 17.4 19 21Z" fill="' + L.hair + '"/>' +
        '<path d="M46.4 23 Q51 21 52.4 16.6 Q47.6 17.4 45 21Z" fill="' + L.hair + '"/>';
      acc =
        /* 葱 */
        '<path d="M55.6 46 Q61.6 44.6 62.4 50.6 Q58.4 51.6 56.4 48.6Z" fill="#8FD46A"/>' +
        '<path d="M56.4 48.6 L62 50.4" stroke="#5E9E42" stroke-width=".9"/>' +
        /* 耳机 */
        '<path d="M20.4 25.4 Q32 14.6 43.6 25.4" stroke="#3B424C" stroke-width="1.8" fill="none"/>' +
        '<rect x="14.8" y="27.6" width="4.6" height="9" rx="2.3" fill="#3B424C"/>' +
        '<rect x="44.6" y="27.6" width="4.6" height="9" rx="2.3" fill="#3B424C"/>' +
        '<rect x="16" y="30" width="2.2" height="4.2" rx="1.1" fill="' + c + '"/>' +
        '<rect x="45.8" y="30" width="2.2" height="4.2" rx="1.1" fill="' + c + '"/>';
    } else if (id === 'teto'){
      const drill = (side) => {
        const dir = side === 'l' ? -1 : 1;
        const x0 = side === 'l' ? 15 : 49;
        const y0 = 33;
        let out = '';
        [7, 6.2, 5.4, 4.6, 3.8, 3].forEach((r, i) => {
          out += '<circle cx="' + (x0 + dir * (i * 1.5)) + '" cy="' + (y0 + i * 6.2) + '" r="' + r + '" fill="' + L.hair + '"/>';
        });
        out += '<path d="M' + (x0 + dir * 4) + ' ' + (y0 + 2) + ' q' + (dir * 4) + ' 12 0 24" stroke="' + L.hair2 + '" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/>';
        out += '<path d="M' + (x0 + dir * 1) + ' ' + (y0 + 6) + ' q' + (dir * -3) + ' 12 0 22" stroke="#7A2A26" stroke-width="1.2" fill="none" opacity=".45" stroke-linecap="round"/>';
        return out;
      };
      back =
        '<ellipse cx="32" cy="27.6" rx="15" ry="14.2" fill="' + L.hair + '"/>' +
        drill('l') + drill('r');
      torsoOpt.cloth = '#39404C';
      torsoOpt.extra =
        '<path d="M24.6 48.8 L32 55.6 L39.4 48.8" stroke="#C9CDD6" stroke-width="1.5" fill="none"/>' +
        '<path d="M26.4 49.4 L29.4 51.6 L29.4 63 L24.4 63Z" fill="#4A525E"/>' +
        '<path d="M37.6 49.4 L34.6 51.6 L34.6 63 L39.6 63Z" fill="#4A525E"/>' +
        '<text x="16.4" y="61.4" font-size="3.6" font-weight="900" fill="#F0A0A6" font-family="Arial">0401</text>';
      front =
        '<path d="M18 28.4 Q18 11.6 32 11.6 Q46 11.6 46 28.4 Q43 19.4 36.4 22.6 Q32.4 17.4 27 21.4 Q20.6 20.2 18 28.4Z" fill="' + L.hair + '"/>' +
        '<path d="M30.4 11.6 Q32.4 4.4 36.6 7.6 Q33.4 8.4 33 12.2" stroke="' + L.hair + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '<path d="M20 25 Q32 17.4 44 25" stroke="' + L.hair2 + '" stroke-width="1.6" fill="none" opacity=".6"/>';
      acc = '<path d="M28 49.4 L32 54.4 L36 49.4" stroke="' + c + '" stroke-width="1.6" fill="none"/>';
    } else if (id === 'ling'){
      back =
        '<path d="M14 28.4 Q14 9.6 32 9.6 Q50 9.6 50 28.4 L51.4 52.6 Q46 47.4 43 52.6 L41 39.6 L23 39.6 L21 52.6 Q18 47.4 12.6 52.6Z" fill="' + L.hair + '"/>' +
        '<path d="M16.4 24 Q16.4 13 32 13 Q47.6 13 47.6 24" stroke="' + L.hair2 + '" stroke-width="2.2" fill="none" opacity=".6"/>';
      torsoOpt.extra =
        '<path d="M22.4 48.6 L44.6 63.4" stroke="#6B4A36" stroke-width="3.2"/>' +
        '<path d="M28.8 48.8 L31.2 48.8 L32 55.4 L30 58 L28 55.4Z" fill="' + c + '"/>';
      front =
        '<path d="M18 28.4 Q18 11.4 32 11.4 Q46 11.4 46 28.4 Q42.6 19 35.4 22.6 Q31.4 17 26.4 21.6 Q20.4 20.6 18 28.4Z" fill="' + L.hair + '"/>' +
        '<path d="M22 24 Q32 17 42 22.6" stroke="' + L.hair2 + '" stroke-width="1.6" fill="none" opacity=".55"/>';
      acc =
        /* 单根呆毛 */
        '<path d="M31.6 11.8 Q34.4 5.4 38.6 7.8 Q35.2 9.2 34 12.6" stroke="' + L.hair + '" stroke-width="1.7" fill="none" stroke-linecap="round"/>' +
        /* 嘴角痣（观众视角左侧） */
        '<circle cx="28.6" cy="41.4" r="1" fill="#7A3B34"/>' +
        /* 发夹 */
        '<path d="M40.6 18.6 l4.4 -1.8" stroke="' + c + '" stroke-width="2" stroke-linecap="round"/>';
      mid =
        '<path d="M7.4 32 Q4 46 6.6 60 Q10.4 54 13.6 56 Q11.4 44 12.4 32Z" fill="' + L.hair + '"/>' +
        '<path d="M56.6 32 Q60 46 57.4 60 Q53.6 54 50.4 56 Q52.6 44 51.6 32Z" fill="' + L.hair + '"/>';
      faceOpt = { mouth:'M29.4 39.6 Q32 42.4 34.8 39.4' };
    } else if (id === 'yanhe'){
      back =
        '<path d="M12.6 28.4 Q12.6 9.4 32 9.4 Q51.4 9.4 51.4 28.4 L51.6 46.4 Q46 42 43.4 46.4 L43.4 30 L20.6 30 L20.6 46.4 Q18 42 12.4 46.4Z" fill="' + L.hair + '"/>' +
        '<path d="M18 34 Q14 40 15.4 47" stroke="#CFE0DC" stroke-width="2" fill="none" opacity=".8"/>' +
        '<path d="M46 34 Q50 40 48.6 47" stroke="#CFE0DC" stroke-width="2" fill="none" opacity=".8"/>';
      torsoOpt.extra =
        '<path d="M30.8 48.6 L33.2 48.6 L33.8 55.4 L32 57.8 L30.2 55.4Z" fill="' + c + '"/>';
      front =
        '<path d="M18 28.4 Q18 11.4 32 11.4 Q46 11.4 46 28.4 Q43 19.4 36.6 22.4 Q32.4 17.2 26.6 21.4 Q20.4 20.4 18 28.4Z" fill="' + L.hair + '"/>' +
        '<path d="M21 25 Q32 18 43 24.6" stroke="#D9E6E2" stroke-width="1.4" fill="none" opacity=".9"/>';
      acc =
        /* 发卡 */
        '<path d="M39.4 19.4 l4.8 1.6" stroke="#F2C33C" stroke-width="2.2" stroke-linecap="round"/>' +
        /* 罩耳式耳机 */
        '<path d="M17.6 25.4 Q32 11.6 46.4 25.4" stroke="#5B6B72" stroke-width="2.2" fill="none"/>' +
        '<rect x="12.2" y="26.4" width="6.6" height="11" rx="3.3" fill="#5B6B72"/>' +
        '<rect x="45.2" y="26.4" width="6.6" height="11" rx="3.3" fill="#5B6B72"/>' +
        '<rect x="13.6" y="29.4" width="3" height="5" rx="1.5" fill="' + c + '"/>' +
        '<rect x="47.4" y="29.4" width="3" height="5" rx="1.5" fill="' + c + '"/>' +
        /* 浮空卷轴键盘 */
        '<path d="M5 56.4 q4 -3.4 8 0 q4 3.4 8 0" stroke="#8FE8D4" stroke-width="1.4" fill="none" opacity=".9"/>' +
        '<path d="M7 60 q3 -2.4 6 0" stroke="#8FE8D4" stroke-width="1.2" fill="none" opacity=".7"/>' +
        '<circle cx="6" cy="53.6" r="1.2" fill="' + c + '" opacity=".9"/>';
    } else if (id === 'qingxian'){
      back =
        '<path d="M13.4 28 Q13.4 9 32 9 Q50.6 9 50.6 28 Q55 38 50 47 Q56 55 47.6 62 Q43 53 41.6 60 L41.6 43 L22.4 43 L22.4 60 Q20.6 53 16.4 62 Q8 55 14 47 Q9 38 13.4 28Z" fill="' + L.hair + '"/>' +
        '<path d="M14 44 Q11 51 14.6 57" stroke="' + L.hair2 + '" stroke-width="2.4" fill="none" opacity=".55" stroke-linecap="round"/>' +
        '<path d="M50 44 Q53 51 49.4 57" stroke="' + L.hair2 + '" stroke-width="2.4" fill="none" opacity=".55" stroke-linecap="round"/>';
      torsoOpt.extra =
        '<path d="M24.4 49 L32 54.6 L39.6 49" stroke="' + c + '" stroke-width="1.2" fill="none" opacity=".9"/>' +
        '<path d="M5.4 32 Q1.6 46 5 61 Q9 54 12.6 56.4 Q10 43 11.4 32Z" fill="' + L.hair + '"/>' +
        '<path d="M58.6 32 Q62.4 46 59 61 Q55 54 51.4 56.4 Q54 43 52.6 32Z" fill="' + L.hair + '"/>' +
        /* 低音贝斯：琴颈与琴弦 */
        '<path d="M50 63.4 L60.4 43.6" stroke="#4A3A28" stroke-width="3.4"/>' +
        '<path d="M50.8 62.6 L60.8 43.4" stroke="' + c + '" stroke-width=".9"/>' +
        '<path d="M51.8 61.6 L61.6 42.6" stroke="' + c + '" stroke-width=".7" opacity=".7"/>' +
        '<circle cx="60.6" cy="42.6" r="2.4" fill="#4A3A28"/>';
      front =
        '<path d="M18 28.4 Q18 11 32 11 Q46 11 46 28.4 Q42.4 18.4 35 23 Q31.6 16.8 26 22 Q20 20.6 18 28.4Z" fill="' + L.hair + '"/>' +
        '<path d="M19.6 25.4 Q32 16.6 44.4 25.4" stroke="' + L.hair2 + '" stroke-width="1.8" fill="none" opacity=".65"/>';
      acc =
        '<circle cx="44.6" cy="18.8" r="2.1" fill="' + c + '"/>' +
        '<circle cx="44.6" cy="18.8" r="3.8" fill="none" stroke="' + c + '" stroke-width=".9" opacity=".55"/>';
    } else if (id === 'longya'){
      back =
        '<path d="M13.6 28 Q13.6 9 32 9 L32 58 L22 52 L22.4 39.6 L14 44Z" fill="' + L.hair + '"/>' +
        '<path d="M32 9 Q50.4 9 50.4 28 L48 46 L42 40 L41.6 52 L32 58Z" fill="' + L.hair2 + '"/>' +
        '<path d="M32 9 L32 58" stroke="#9A9AA4" stroke-width=".8" opacity=".5"/>';
      torsoOpt.extra =
        '<path d="M26.6 48.4 L32 54.6 L37.4 48.4 L37.4 64 L26.6 64Z" fill="#F5F5F7"/>' +
        '<path d="M25 48.6 L28.4 50.4 L28.4 64 L22.6 64Z" fill="#1B1B20"/>' +
        '<path d="M39 48.6 L35.6 50.4 L35.6 64 L41.4 64Z" fill="#1B1B20"/>' +
        '<path d="M31 50.4 L33 50.4 L33.6 56.4 L32 58.4 L30.4 56.4Z" fill="' + c + '"/>' +
        '<circle cx="32" cy="60" r="1.4" fill="#E8B23C"/>';
      front =
        '<path d="M18 28.4 Q18 11 32 11 L32 22.4 Q26 17.6 21.4 24 Q19.4 26 18 28.4Z" fill="' + L.hair + '"/>' +
        '<path d="M32 11 Q45 11 45 26 Q43 21.4 39.6 20.8 L32 22.4Z" fill="' + L.hair2 + '"/>';
      acc =
        /* 鱼骨辫 */
        '<path d="M47 33 Q52 38 50.6 45 Q47 41.4 46.4 37.6" stroke="' + L.hair2 + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<circle cx="50.6" cy="46.4" r="1.7" fill="' + c + '"/>' +
        /* 眼角泪痣 */
        '<circle cx="24.6" cy="37.4" r=".9" fill="#2A2020"/>' +
        '<circle cx="39.4" cy="37.4" r=".9" fill="#2A2020"/>';
      faceOpt = { mouth:'M30 39.8 Q32 41.2 34 39.8' };
    } else if (id === 'moke'){
      back =
        '<path d="M15 27 Q15 12.6 32 12.6 Q49 12.6 49 27 L49 40 Q44.6 36.6 42.4 40 L42.4 30 L21.6 30 L21.6 40 Q19.4 36.6 15 40Z" fill="' + L.hair + '"/>';
      torsoOpt.extra =
        '<path d="M26.4 49 L32 55.2 L37.6 49" stroke="#9CCBFF" stroke-width="1.4" fill="none"/>' +
        '<path d="M30.8 48.6 L33.2 48.6 L33.8 54.6 L32 56.8 L30.2 54.6Z" fill="' + c + '"/>' +
        '<rect x="43.4" y="52.2" width="9.6" height="6.6" rx="1.2" fill="#0F1A2A" stroke="#4E77B8" stroke-width=".8"/>' +
        '<path d="M45 57.6 L51.4 57.6" stroke="#0080FF" stroke-width=".9"/>';
      front =
        '<path d="M19.4 25.6 Q20.4 13 32 13 Q43.6 13 44.6 25.6 Q40 18.4 33.4 21.6 Q28 16.8 22.4 22.4Z" fill="' + L.hair + '"/>' +
        /* 鸭舌帽 */
        '<path d="M17.6 18 Q17.6 7 32 7 Q46.4 7 46.4 18 Z" fill="#1B3358"/>' +
        '<path d="M15.4 18 Q32 13.4 48.6 18 Q49.4 20 47.2 20 L16.8 20 Q14.6 20 15.4 18Z" fill="#12233F"/>' +
        '<path d="M22 12.6 Q32 8.6 42 12.6" stroke="#5B86C4" stroke-width="1.3" fill="none" opacity=".85"/>' +
        '<circle cx="32" cy="9.8" r="1.5" fill="' + c + '"/>';
      acc =
        '<text x="52" y="16.6" font-size="8.4" fill="' + c + '" font-family="serif" opacity=".95">च</text>' +
        '<circle cx="52.4" cy="15.4" r="6.4" fill="none" stroke="' + c + '" stroke-width=".8" opacity=".4"/>';
    }

    const inner = back + this.torso(L, torsoOpt) + mid + this.face(L, faceOpt) + front + acc;
    return this.wrap(d, s, inner, 'dv9_' + id);
  },

  /* ---------------- 村长晟轩 ---------------- */
  sxAvatar(size){
    const s = size || 58;
    const inner =
      /* 小恶魔翼 */
      '<path d="M14.6 48 Q5.4 47 5.6 37.4 Q9.8 41 10.4 44.6 Q12.4 40.6 17 42 Q15.2 44 14.6 48Z" fill="#23232A"/>' +
      '<path d="M49.4 48 Q58.6 47 58.4 37.4 Q54.2 41 53.6 44.6 Q51.6 40.6 47 42 Q48.8 44 49.4 48Z" fill="#23232A"/>' +
      '<path d="M6.4 40 Q4.6 36.6 4.8 34.4" stroke="#4A4A55" stroke-width=".9" fill="none"/>' +
      '<path d="M57.6 40 Q59.4 36.6 59.2 34.4" stroke="#4A4A55" stroke-width=".9" fill="none"/>' +
      /* 白尾巴（从身体右侧绕出去） */
      '<path d="M46 62 Q56.6 61 58.4 52" stroke="#FFFFFF" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
      '<circle cx="58.6" cy="50.4" r="2.6" fill="#FFFFFF"/>' +
      '<circle cx="58" cy="49.8" r="1" fill="#DCE4EE"/>' +
      /* 黑风衣白衬衫 */
      '<path d="M12.4 64 Q14.4 50.6 32 48.2 Q49.6 50.6 51.6 64Z" fill="#1E1E24"/>' +
      '<path d="M26.6 48.6 L32 57 L37.4 48.6 L34 47 L30 47Z" fill="#F7F7FA"/>' +
      '<circle cx="32" cy="51" r="1.1" fill="#6FB6E8"/>' +
      '<circle cx="28.4" cy="54.6" r="1.5" fill="#E8B23C"/>' +
      '<circle cx="35.6" cy="54.6" r="1.5" fill="#E8B23C"/>' +
      /* 粉色精灵耳 */
      '<path d="M19.4 30.6 L10.4 21.4 L19.8 25.4Z" fill="#FFD3D8"/>' +
      '<path d="M44.6 30.6 L53.6 21.4 L44.2 25.4Z" fill="#FFD3D8"/>' +
      '<path d="M18.6 29 L14 24.4" stroke="#E8A7AE" stroke-width=".9"/>' +
      '<path d="M45.4 29 L50 24.4" stroke="#E8A7AE" stroke-width=".9"/>' +
      /* 脸 */
      '<ellipse cx="32" cy="31.4" rx="11.6" ry="12.4" fill="#FFE7D6"/>' +
      /* 猫耳 */
      '<path d="M18.6 20 L16.4 7.4 L27 14.6Z" fill="#23232A"/>' +
      '<path d="M45.4 20 L47.6 7.4 L37 14.6Z" fill="#23232A"/>' +
      '<path d="M19.6 18 L18.4 11.4 L24 15Z" fill="#8FD0EE"/>' +
      '<path d="M44.4 18 L45.6 11.4 L40 15Z" fill="#8FD0EE"/>' +
      /* 黑发 */
      '<path d="M19.6 27.6 Q19.6 14.4 32 14.4 Q44.4 14.4 44.4 27.6 Q40.4 19.6 32 22 Q24.6 18.6 19.6 27.6Z" fill="#23232A"/>' +
      '<path d="M20.4 23.6 Q32 16.6 43.6 23.6" stroke="#3E3E48" stroke-width="1.2" fill="none" opacity=".9"/>' +
      /* 闭眼 > < */
      '<path d="M23.2 33.2 L28.4 35.2 L23.2 37.2" stroke="#2A2A32" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M40.8 33.2 L35.6 35.2 L40.8 37.2" stroke="#2A2A32" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      /* 圆框眼镜 */
      '<circle cx="25.6" cy="35.2" r="5.4" fill="#FFFFFF" fill-opacity=".18" stroke="#1E1E24" stroke-width="1.3"/>' +
      '<circle cx="38.4" cy="35.2" r="5.4" fill="#FFFFFF" fill-opacity=".18" stroke="#1E1E24" stroke-width="1.3"/>' +
      '<path d="M31 35.2 L33 35.2" stroke="#1E1E24" stroke-width="1.2"/>' +
      '<path d="M20.2 34 L17.8 33" stroke="#1E1E24" stroke-width="1.2"/>' +
      '<path d="M43.8 34 L46.2 33" stroke="#1E1E24" stroke-width="1.2"/>' +
      /* 嘴与小虎牙 */
      '<path d="M29.4 40.6 Q32 42.6 34.6 40.6" stroke="#C4736B" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M34.6 41 L35.8 42.8 L33.8 42.2Z" fill="#FFFFFF"/>' +
      '<ellipse cx="21.8" cy="38.8" rx="2.4" ry="1.2" fill="#FFB4B4" opacity=".35"/>' +
      '<ellipse cx="42.2" cy="38.8" rx="2.4" ry="1.2" fill="#FFB4B4" opacity=".35"/>' +
      '<circle cx="32" cy="32" r="30.2" fill="none" stroke="#6E7A8A" stroke-width="1.3" opacity=".6"/>';
    return '<span class="sx-av sx9" style="width:' + s + 'px;height:' + s + 'px">' +
      '<svg viewBox="0 0 64 64">' +
        '<defs><radialGradient id="sx9gB" cx="50%" cy="24%" r="82%">' +
          '<stop offset="0%" stop-color="#FFFFFF"/><stop offset="72%" stop-color="#E9EFF6"/>' +
          '<stop offset="100%" stop-color="#B9C6D6" stop-opacity=".7"/></radialGradient></defs>' +
        '<circle cx="32" cy="32" r="31" fill="url(#sx9gB)"/>' +
        inner +
      '</svg><i class="sx-badge">🎩</i></span>';
  }
};

/* 接管 */
if (typeof UI6 !== 'undefined') UI6.avatar = function(id, size){ return UI9.avatar(id, size); };
if (typeof UI7 !== 'undefined') UI7.avatar = function(size){ return UI9.sxAvatar(size); };
UI8.avatar = function(id, size){ return UI9.avatar(id, size); };
UI8.sxAvatar = function(size){ return UI9.sxAvatar(size); };
