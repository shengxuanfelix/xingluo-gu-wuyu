/* =========================================================
   ui8.js —— FX1.4 剧院扩展（第 10 轮）界面
   ---------------------------------------------------------
   1. 八位歌姬的分身头像（按官方外形标志绘制）
   2. 村长晟轩的新形象（猫耳 / 圆框眼镜 / 小恶魔翼 / 白尾巴）
   3. 剧院点播台：选人 → 选曲 → 播放（合成旋律 + 滚动歌词）
   ========================================================= */
'use strict';

const UI8 = {
  timer: null,

  /* =========================================================
     一、歌姬头像
     ========================================================= */
  LOOK:{
    tianyi:  { hair:'#C7D0DC', hair2:'#EFF4FA', eye:'#6FBF9A', cloth:'#F4F8FC', skin:'#FFE9DA' },
    miku:    { hair:'#3FC7BD', hair2:'#9BE8E2', eye:'#2FA9A0', cloth:'#2B2F3A', skin:'#FFE9DA' },
    teto:    { hair:'#A8453F', hair2:'#DE8A80', eye:'#C8232F', cloth:'#39404C', skin:'#FFE9DA' },
    ling:    { hair:'#B23A32', hair2:'#E07A6C', eye:'#E2453C', cloth:'#2E2A2E', skin:'#FFE9DA' },
    yanhe:   { hair:'#EEF3F1', hair2:'#FFFFFF', eye:'#4A90C4', cloth:'#DCE6E3', skin:'#FFE9DA' },
    qingxian:{ hair:'#7B5EA7', hair2:'#B79BE0', eye:'#8E6FC4', cloth:'#2E2A3A', skin:'#FFE9DA' },
    longya:  { hair:'#26262B', hair2:'#F2F2F4', eye:'#3E8E6A', cloth:'#2C2C33', skin:'#FFE7D6' },
    moke:    { hair:'#24406E', hair2:'#5B86C4', eye:'#3F8FD6', cloth:'#1F2A3C', skin:'#FFE9DA' }
  },

  face(look, opt){
    const o = opt || {};
    const eye = look.eye;
    const close = o.closed;
    const mouth = o.mouth || 'M29.4 40.4 Q32 42.4 34.6 40.4';
    return '<ellipse cx="32" cy="33" rx="11.6" ry="12.6" fill="' + look.skin + '"/>' +
      '<ellipse cx="32" cy="45.4" rx="4.6" ry="2.2" fill="#F3C9B4" opacity=".55"/>' +
      (close
        ? '<path d="M23.6 34.6 Q26.4 32 29 34.6" stroke="#3A2A22" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M35 34.6 Q37.6 32 40.4 34.6" stroke="#3A2A22" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
        : '<ellipse cx="26.4" cy="34" rx="2.5" ry="3" fill="#fff"/>' +
          '<ellipse cx="37.6" cy="34" rx="2.5" ry="3" fill="#fff"/>' +
          '<ellipse cx="26.4" cy="34.2" rx="2" ry="2.6" fill="' + eye + '"/>' +
          '<ellipse cx="37.6" cy="34.2" rx="2" ry="2.6" fill="' + eye + '"/>' +
          '<ellipse cx="26.4" cy="34.4" rx="1" ry="1.5" fill="#2A2020"/>' +
          '<ellipse cx="37.6" cy="34.4" rx="1" ry="1.5" fill="#2A2020"/>' +
          '<circle cx="27.2" cy="33" r=".8" fill="#fff"/><circle cx="38.4" cy="33" r=".8" fill="#fff"/>') +
      '<ellipse cx="22" cy="38.6" rx="2.8" ry="1.4" fill="#FF9AA2" opacity=".42"/>' +
      '<ellipse cx="42" cy="38.6" rx="2.8" ry="1.4" fill="#FF9AA2" opacity=".42"/>' +
      '<path d="' + mouth + '" stroke="#C4736B" stroke-width="1.2" fill="none" stroke-linecap="round"/>';
  },

  body(look, opt){
    const o = opt || {};
    return '<path d="M13 64 Q14.6 51.6 32 49.4 Q49.4 51.6 51 64Z" fill="' + (o.cloth || look.cloth) + '"/>' +
      (o.collar || '');
  },

  avatar(id, size){
    const d = DATA.divaById(id);
    if (!d) return '';
    const s = size || 54;
    const look = this.LOOK[id] || { hair:d.color, hair2:d.color2 || '#fff', eye:'#3A2A22', cloth:'#fff', skin:'#FFE9DA' };
    const c = d.color, c2 = d.color2 || '#ffffff';
    const gid = 'dv9_' + id;
    let svg = '';

    if (id === 'tianyi'){
      svg =
        /* 单翼 */
        '<path d="M46 44 Q58 40 60 49 Q54 48 52 53 Q50 48 46 50Z" fill="#FFFFFF" opacity=".92"/>' +
        '<path d="M47 45 Q56 43 58 48" stroke="' + c + '" stroke-width="1" fill="none" opacity=".8"/>' +
        /* 后发 */
        '<path d="M15 26 Q15 11 32 11 Q49 11 49 26 L50 60 Q45 55 42 59 L40 44 L24 44 L22 59 Q19 55 14 60Z" fill="' + look.hair + '"/>' +
        this.body(look) +
        /* 黄色领带 */
        '<path d="M31 49 L33 49 L34.4 56 L32 59 L29.6 56Z" fill="#F2C33C"/>' +
        /* 中国结 */
        '<path d="M32 58.6 l1.8 1.8 -1.8 1.8 -1.8 -1.8Z" fill="#D2453C"/>' +
        this.face(look) +
        /* 前发 + 刘海 */
        '<path d="M19 28 Q19 14 32 14 Q45 14 45 28 Q41 20 34 23 Q30 18 24 23 Q21 24 19 28Z" fill="' + look.hair + '"/>' +
        '<path d="M20 26 Q32 18 44 26" stroke="' + look.hair2 + '" stroke-width="1.6" fill="none" opacity=".7"/>' +
        /* 8 字环形辫 */
        '<ellipse cx="12.6" cy="38" rx="5.4" ry="6.4" fill="none" stroke="' + look.hair + '" stroke-width="3.8"/>' +
        '<ellipse cx="51.4" cy="38" rx="5.4" ry="6.4" fill="none" stroke="' + look.hair + '" stroke-width="3.8"/>' +
        '<path d="M10 44 Q9 52 12 57" stroke="' + look.hair + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
        '<path d="M54 44 Q55 52 52 57" stroke="' + look.hair + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
        /* 碧玉发饰 */
        '<ellipse cx="42.6" cy="20.4" rx="2.6" ry="1.9" fill="#6FD2B4" transform="rotate(-24 42.6 20.4)"/>' +
        '<circle cx="42.6" cy="20.4" r=".9" fill="#FFFFFF" opacity=".85"/>';
    } else if (id === 'miku'){
      svg =
        /* 超长双马尾 */
        '<path d="M18 22 Q6 30 5 46 Q4.4 57 10 62 Q9 48 16 36 Q18 30 19 26Z" fill="' + look.hair + '"/>' +
        '<path d="M46 22 Q58 30 59 46 Q59.6 57 54 62 Q55 48 48 36 Q46 30 45 26Z" fill="' + look.hair + '"/>' +
        '<path d="M13 34 Q9 46 8 58" stroke="' + look.hair2 + '" stroke-width="3.4" fill="none" opacity=".45" stroke-linecap="round"/>' +
        '<path d="M51 34 Q55 46 56 58" stroke="' + look.hair2 + '" stroke-width="3.4" fill="none" opacity=".45" stroke-linecap="round"/>' +
        /* 大葱 */
        '<path d="M55 51 Q61 50 62 55 Q58 56 56 54Z" fill="#8FD46A"/>' +
        '<path d="M55 51 L56 54" stroke="#5E9E42" stroke-width="1"/>' +
        '<path d="M16 27 Q16 13 32 13 Q48 13 48 27 L48 40 Q44 36 42 40 L42 30 L22 30 L22 40 Q20 36 16 40Z" fill="' + look.hair + '"/>' +
        this.body(look) +
        /* 红色 01 */
        '<rect x="35" y="49" width="11" height="6" rx="1.4" fill="#D63A3A"/>' +
        '<text x="40.5" y="53.6" font-size="4.4" font-weight="900" fill="#fff" text-anchor="middle" font-family="Arial">01</text>' +
        this.face(look) +
        '<path d="M19 27 Q20 15 32 15 Q44 15 45 27 Q41 19 34 22 Q29 18 22 24 Q20 25 19 27Z" fill="' + look.hair + '"/>' +
        '<path d="M17 24 Q13 22 12 18 Q16 18 18 21Z" fill="' + look.hair + '"/>' +
        '<path d="M47 24 Q51 22 52 18 Q48 18 46 21Z" fill="' + look.hair + '"/>' +
        /* 耳机 */
        '<path d="M20 26 Q32 15 44 26" stroke="#3F4550" stroke-width="1.8" fill="none"/>' +
        '<rect x="15.4" y="28" width="4" height="8" rx="2" fill="#3F4550"/>' +
        '<rect x="44.6" y="28" width="4" height="8" rx="2" fill="#3F4550"/>' +
        /* 领带 */
        '<path d="M31 49 L33 49 L33.6 56 L32 58 L30.4 56Z" fill="#2FA9A0"/>';
    } else if (id === 'teto'){
      svg =
        /* 钻头双马尾 */
        '<path d="M15 30 q-7 3 -3 7 q-7 3 -3 7 q-7 3 -2 7" stroke="' + look.hair + '" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<path d="M49 30 q7 3 3 7 q7 3 3 7 q7 3 2 7" stroke="' + look.hair + '" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<path d="M10 33 q-4 2 -2 5" stroke="' + look.hair2 + '" stroke-width="2" fill="none" opacity=".55" stroke-linecap="round"/>' +
        '<path d="M54 33 q4 2 2 5" stroke="' + look.hair2 + '" stroke-width="2" fill="none" opacity=".55" stroke-linecap="round"/>' +
        /* 军装领 */
        '<path d="M13 64 Q14.6 51.6 32 49.4 Q49.4 51.6 51 64Z" fill="#39404C"/>' +
        '<path d="M24 50 L32 57 L40 50" stroke="#C9CDD6" stroke-width="1.6" fill="none"/>' +
        '<text x="18" y="60" font-size="3.6" font-weight="900" fill="#D93A49" font-family="Arial">0401</text>' +
        '<path d="M15 27 Q15 12 32 12 Q49 12 49 27 L49 42 Q44 38 42 42 L42 30 L22 30 L22 42 Q20 38 15 42Z" fill="' + look.hair + '"/>' +
        this.face(look) +
        '<path d="M19 26 Q20 14 32 14 Q44 14 45 26 Q41 18 34 21 Q29 17 22 23 Q20 24 19 26Z" fill="' + look.hair + '"/>' +
        /* 呆毛 */
        '<path d="M30 12 Q32 5 36 9 Q33 9 33 12" stroke="' + look.hair + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        /* 领口 */
        '<path d="M28 50 L32 55 L36 50" stroke="#D93A49" stroke-width="1.6" fill="none"/>';
    } else if (id === 'ling'){
      svg =
        '<path d="M14 26 Q14 12 32 12 Q50 12 50 26 L51 58 Q45 52 42 56 L40 42 L24 42 L22 56 Q19 52 13 58Z" fill="' + look.hair + '"/>' +
        this.body(look, { cloth:'#2E2A2E' }) +
        /* 吉他背带 */
        '<path d="M22 50 L44 63" stroke="#6B4A36" stroke-width="3"/>' +
        '<path d="M31 49 L33 49 L33.6 56 L32 58 L30.4 56Z" fill="#EE0000"/>' +
        this.face(look) +
        '<path d="M18 27 Q19 14 32 14 Q45 14 46 27 Q42 18 34 21 Q29 17 22 23 Q19 24 18 27Z" fill="' + look.hair + '"/>' +
        /* 单根呆毛 */
        '<path d="M31 13 Q34 5 39 8 Q35 9 34 13" stroke="' + look.hair + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        /* 嘴角痣（观众视角左侧） */
        '<circle cx="28.4" cy="42.2" r="1" fill="#8A4B45"/>' +
        /* 发夹 */
        '<path d="M41 19 l4 -2" stroke="#EE0000" stroke-width="2" stroke-linecap="round"/>';
    } else if (id === 'yanhe'){
      svg =
        '<path d="M13 27 Q13 12 32 12 Q51 12 51 27 L51 46 Q46 42 43 46 L43 30 L21 30 L21 46 Q18 42 13 46Z" fill="' + look.hair + '"/>' +
        this.body(look, { cloth:'#DCE6E3' }) +
        '<path d="M31 49 L33 49 L33.6 55 L32 57 L30.4 55Z" fill="#00C9A7"/>' +
        this.face(look) +
        '<path d="M18 27 Q19 14 32 14 Q45 14 46 27 Q42 19 34 22 Q28 17 21 24 Q19 25 18 27Z" fill="' + look.hair + '"/>' +
        /* 发卡 */
        '<path d="M40 20 l4.4 1.6" stroke="#F2C33C" stroke-width="2.2" stroke-linecap="round"/>' +
        /* 罩耳式耳机 */
        '<path d="M18 26 Q32 12 46 26" stroke="#5B6B72" stroke-width="2" fill="none"/>' +
        '<rect x="13.6" y="27.6" width="6" height="10" rx="3" fill="#5B6B72"/>' +
        '<rect x="44.4" y="27.6" width="6" height="10" rx="3" fill="#5B6B72"/>' +
        '<rect x="15" y="30" width="2.6" height="5" rx="1.3" fill="#00FFCC"/>' +
        '<rect x="46.4" y="30" width="2.6" height="5" rx="1.3" fill="#00FFCC"/>' +
        /* 卷轴键盘 */
        '<path d="M6 56 q4 -3 8 0 q4 3 8 0" stroke="#9FE8DA" stroke-width="1.4" fill="none" opacity=".85"/>' +
        '<circle cx="8" cy="58" r="1.2" fill="#00FFCC" opacity=".8"/>';
    } else if (id === 'qingxian'){
      svg =
        '<path d="M14 26 Q14 11 32 11 Q50 11 50 26 Q53 38 49 50 Q55 58 48 62 Q44 54 42 60 L42 44 L22 44 L22 60 Q20 54 16 62 Q9 58 15 50 Q11 38 14 26Z" fill="' + look.hair + '"/>' +
        this.body(look, { cloth:'#2E2A3A' }) +
        /* 贝斯琴颈 */
        '<path d="M44 62 L56 40" stroke="#E8D9A0" stroke-width="2.2"/>' +
        '<path d="M45 61 L57 39" stroke="#FFFF00" stroke-width=".8" opacity=".9"/>' +
        this.face(look) +
        '<path d="M18 27 Q19 13 32 13 Q45 13 46 27 Q41 18 33 22 Q26 16 20 25Z" fill="' + look.hair + '"/>' +
        '<path d="M20 24 Q32 17 43 24" stroke="' + look.hair2 + '" stroke-width="1.6" fill="none" opacity=".6"/>' +
        /* 清弦黄点缀 */
        '<circle cx="43" cy="20" r="2" fill="#FFFF00" opacity=".9"/>' +
        '<circle cx="43" cy="20" r="3.6" fill="none" stroke="#FFFF00" stroke-width=".9" opacity=".55"/>';
    } else if (id === 'longya'){
      svg =
        /* 左黑右白的后发 */
        '<path d="M14 26 Q14 11 32 11 L32 60 L22 58 L22 44 L16 48Z" fill="#26262B"/>' +
        '<path d="M32 11 Q50 11 50 26 L48 48 L42 44 L42 58 L32 60Z" fill="#F2F2F4"/>' +
        this.body(look, { cloth:'#2C2C33' }) +
        /* 马甲与衬衫 */
        '<path d="M26 50 L32 56 L38 50 L38 64 L26 64Z" fill="#F5F5F7"/>' +
        '<path d="M24 50 L28 52 L28 64 L22 64Z" fill="#1F1F24"/>' +
        '<path d="M40 50 L36 52 L36 64 L42 64Z" fill="#1F1F24"/>' +
        '<circle cx="32" cy="55" r="1.2" fill="#006666"/>' +
        this.face(look) +
        /* 前发：左黑右白 */
        '<path d="M18 27 Q18 13 32 13 L32 23 Q25 18 20 25Z" fill="#26262B"/>' +
        '<path d="M32 13 Q46 13 46 27 Q42 19 34 22 L32 23Z" fill="#F2F2F4"/>' +
        /* 鱼骨辫 */
        '<path d="M47 34 q5 4 4 9 q-4 -2 -5 -5" stroke="#F2F2F4" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<circle cx="50" cy="44" r="1.6" fill="#006666"/>' +
        /* 眼角泪痣 */
        '<circle cx="24.2" cy="37.6" r=".85" fill="#3A2A22"/>' +
        '<circle cx="39.8" cy="37.6" r=".85" fill="#3A2A22"/>';
    } else if (id === 'moke'){
      svg =
        '<path d="M15 26 Q15 13 32 13 Q49 13 49 26 L49 40 Q44 36 42 40 L42 30 L22 30 L22 40 Q20 36 15 40Z" fill="' + look.hair + '"/>' +
        this.body(look, { cloth:'#1F2A3C' }) +
        /* 制服领 */
        '<path d="M25 50 L32 57 L39 50" stroke="#9CCBFF" stroke-width="1.4" fill="none"/>' +
        '<path d="M31 49 L33 49 L33.4 54 L32 56 L30.6 54Z" fill="#0080FF"/>' +
        this.face(look) +
        '<path d="M19 26 Q20 14 32 14 Q44 14 45 26 Q40 18 33 22 Q27 17 21 24Z" fill="' + look.hair + '"/>' +
        /* 鸭舌帽 */
        '<path d="M17 22 Q17 11 32 11 Q47 11 47 22 Z" fill="#1B3358"/>' +
        '<path d="M15 22 Q32 17 49 22 Q50 24 48 24 L16 24 Q14 24 15 22Z" fill="#12233F"/>' +
        '<path d="M22 14 Q32 10 42 14" stroke="#5B86C4" stroke-width="1.4" fill="none" opacity=".8"/>' +
        '<circle cx="32" cy="11.4" r="1.4" fill="#0080FF"/>' +
        /* 梵文符号 */
        '<text x="52" y="57" font-size="7" fill="#0080FF" font-family="serif" opacity=".95">च</text>';
    } else {
      svg = this.body(look) + this.face(look);
    }

    return '<span class="dva" style="--c:' + c + ';--c2:' + c2 + ';width:' + s + 'px;height:' + s + 'px">' +
      '<svg viewBox="0 0 64 64" class="dva-svg">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="26%" r="80%">' +
          '<stop offset="0%" stop-color="#ffffff"/><stop offset="68%" stop-color="' + c2 + '"/>' +
          '<stop offset="100%" stop-color="' + c + '"/></radialGradient></defs>' +
        '<circle cx="32" cy="32" r="31" fill="url(#' + gid + ')"/>' +
        svg +
        '<circle cx="32" cy="32" r="30" fill="none" stroke="' + c + '" stroke-width="1.4" opacity=".75"/>' +
      '</svg>' +
      '<i class="dva-badge">' + d.glyph + '</i></span>';
  },

  /* =========================================================
     二、晟轩：猫耳 + 圆框眼镜 + 小恶魔翼 + 白尾巴
     ========================================================= */
  sxAvatar(size){
    const s = size || 58;
    return '<span class="sx-av sx9" style="width:' + s + 'px;height:' + s + 'px">' +
      '<svg viewBox="0 0 64 64">' +
        '<defs><radialGradient id="sx9g" cx="50%" cy="26%" r="80%">' +
          '<stop offset="0%" stop-color="#FFFFFF"/><stop offset="70%" stop-color="#E7EDF4"/>' +
          '<stop offset="100%" stop-color="#B9C6D6"/></radialGradient></defs>' +
        '<circle cx="32" cy="32" r="31" fill="url(#sx9g)"/>' +
        /* 小恶魔翼 */
        '<path d="M13 46 Q4 44 4 36 Q9 39 10 44 Q12 40 16 41Z" fill="#23232A"/>' +
        '<path d="M51 46 Q60 44 60 36 Q55 39 54 44 Q52 40 48 41Z" fill="#23232A"/>' +
        '<path d="M12 44 Q7 42 6 38" stroke="#4A4A55" stroke-width=".9" fill="none"/>' +
        '<path d="M52 44 Q57 42 58 38" stroke="#4A4A55" stroke-width=".9" fill="none"/>' +
        /* 白尾巴 */
        '<path d="M44 58 Q54 56 55 48" stroke="#FFFFFF" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="55.4" cy="47" r="2.2" fill="#FFFFFF"/>' +
        /* 黑风衣 + 白衬衫 */
        '<path d="M13 64 Q14 51 32 49 Q50 51 51 64Z" fill="#1E1E24"/>' +
        '<path d="M27 49 L32 58 L37 49 L34 47 L30 47Z" fill="#F7F7FA"/>' +
        '<circle cx="32" cy="51.6" r="1" fill="#6FB6E8"/>' +
        '<circle cx="28.6" cy="55" r="1.5" fill="#E8B23C"/>' +
        '<circle cx="35.4" cy="55" r="1.5" fill="#E8B23C"/>' +
        /* 粉色精灵耳 */
        '<path d="M19 31 L11 22 L20 26Z" fill="#FFD3D8"/>' +
        '<path d="M45 31 L53 22 L44 26Z" fill="#FFD3D8"/>' +
        '<path d="M19 30 L14 24" stroke="#E8A7AE" stroke-width=".8"/>' +
        '<path d="M45 30 L50 24" stroke="#E8A7AE" stroke-width=".8"/>' +
        /* 脸 */
        '<ellipse cx="32" cy="32" rx="11.4" ry="12.2" fill="#FFE7D6"/>' +
        /* 猫耳 */
        '<path d="M19 20 L17 8 L27 15Z" fill="#23232A"/>' +
        '<path d="M45 20 L47 8 L37 15Z" fill="#23232A"/>' +
        '<path d="M20 18 L19 12 L24.6 15.6Z" fill="#8FD0EE"/>' +
        '<path d="M44 18 L45 12 L39.4 15.6Z" fill="#8FD0EE"/>' +
        /* 黑发 */
        '<path d="M20 27 Q20 15 32 15 Q44 15 44 27 Q40 20 32 22 Q25 19 20 27Z" fill="#23232A"/>' +
        '<path d="M20 24 Q32 17 44 24" stroke="#3E3E48" stroke-width="1.2" fill="none" opacity=".85"/>' +
        /* 闭眼 > < */
        '<path d="M23.4 33.4 L28.6 35.4 L23.4 37.4" stroke="#2A2A32" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M40.6 33.4 L35.4 35.4 L40.6 37.4" stroke="#2A2A32" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        /* 圆框眼镜 */
        '<circle cx="26" cy="35.4" r="5.2" fill="none" stroke="#1E1E24" stroke-width="1.3"/>' +
        '<circle cx="38" cy="35.4" r="5.2" fill="none" stroke="#1E1E24" stroke-width="1.3"/>' +
        '<path d="M31.2 35.4 L32.8 35.4" stroke="#1E1E24" stroke-width="1.2"/>' +
        '<path d="M20.8 34.2 L18.6 33.2" stroke="#1E1E24" stroke-width="1.2"/>' +
        '<path d="M43.2 34.2 L45.4 33.2" stroke="#1E1E24" stroke-width="1.2"/>' +
        /* 嘴角与小虎牙 */
        '<path d="M29.6 40.8 Q32 42.6 34.4 40.8" stroke="#C4736B" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
        '<path d="M34.2 41.2 L35.2 43 L33.4 42.2Z" fill="#FFFFFF"/>' +
        '<ellipse cx="22.4" cy="39.4" rx="2.4" ry="1.2" fill="#FFB4B4" opacity=".38"/>' +
        '<ellipse cx="41.6" cy="39.4" rx="2.4" ry="1.2" fill="#FFB4B4" opacity=".38"/>' +
        '<circle cx="32" cy="32" r="30" fill="none" stroke="#6E7A8A" stroke-width="1.2" opacity=".55"/>' +
      '</svg><i class="sx-badge">🎩</i></span>';
  },

  /* =========================================================
     三、点播台
     ========================================================= */
  stopPlay(){
    if (this.timer){ cancelAnimationFrame(this.timer); this.timer = null; }
    if (typeof Stage !== 'undefined') Stage.stop();
  },

  openJukebox(){
    this.stopPlay();
    const pick = Jukebox.todayPick();
    let html = '<div class="jb-hero"><span>🎼</span><div><b>星海点播台</b>' +
      '<span>' + DATA.DIVAS.length + ' 位歌姬 · ' + DATA.SONG_TOTAL + ' 首曲子 · 已听过 ' +
      Jukebox.heardTotal() + ' 首</span></div></div>';
    if (pick){
      html += '<button class="jb-today" data-act="jbSong" data-id="' + pick.diva.id + '" data-id2="' + pick.idx + '">' +
        '<span class="jb-today-em">📻</span>' +
        '<span class="jb-today-main"><b>今日推荐 ·《' + esc(pick.song.t) + '》</b>' +
        '<span>' + esc(pick.diva.name) + ' · ' + esc(pick.song.tag) + '</span></span>' +
        '<span class="jb-play">▶</span></button>';
    }
    html += '<div class="card-d">选一位歌姬，点她的一首曲子。会现场合成旋律，歌词跟着走。</div>';
    html += '<div class="jb-divas">';
    DATA.DIVAS.forEach(d => {
      const ok = Diva.unlocked(d.id);
      const r = Diva.rec(d.id);
      const n = (d.songs || []).length;
      html += '<button class="jb-diva' + (ok ? '' : ' locked') + '" style="--c:' + d.color + '"' +
        (ok ? ' data-act="jbDiva" data-id="' + d.id + '"' : ' disabled') + '>' +
        (ok ? this.avatar(d.id, 46) : '<span class="dva dva-lock" style="width:46px;height:46px">❔</span>') +
        '<span class="jb-diva-main"><b>' + (ok ? esc(d.name) : '？？？') + '</b>' +
        '<span>' + (ok ? n + ' 首 · ' + r.hearts + '♥' : esc(d.unlockText)) + '</span></span>' +
        '</button>';
    });
    html += '</div>';
    UI.openPicker('🎼 点播台', html);
  },

  openDivaSongs(id){
    const d = DATA.divaById(id);
    if (!d) return;
    if (!Diva.unlocked(id)){ toast('🔒 ' + Diva.unlockText(id)); return; }
    const r = Diva.rec(id);
    const rot = DATA.DIVA_DAILY_ROTATION;
    let html = '<div class="dv-hero" style="--c:' + d.color + '">' + this.avatar(id, 66) +
      '<div class="dv-hero-main"><div class="dv-hero-name">' + esc(d.name) +
      '<span class="dv-en">' + esc(d.en) + '</span></div>' +
      '<div class="dv-hero-role">' + esc(d.tag) + '</div>' +
      '<div class="dv-hero-h"><b>' + r.hearts + '/10 心</b><span class="sx-met">已点 ' + r.listenCount + ' 场</span></div></div></div>';
    html += '<div class="card-d">今天的演出奖励：' +
      (Jukebox.canReward(id) ? '还能拿一次' : '已领过（仍可自由点播）') + '</div>';
    (d.songs || []).forEach((s, i) => {
      const heard = Jukebox.heard(id + '|' + s.t);
      const eff = s.eff || {};
      html += '<button class="jb-song" data-act="jbSong" data-id="' + id + '" data-id2="' + i + '">' +
        '<span class="song-tag t-' + (s.type || 'heal') + '">' + esc(s.tag) + '</span>' +
        '<span class="jb-song-main"><b>《' + esc(s.t) + '》</b>' +
        '<span>' + esc(s.note || '') + '</span></span>' +
        '<span class="jb-song-meta">' + (heard ? '听过 ' + heard : '没听过') +
        '<i>😊+' + (eff.happy || 0) + '</i></span>' +
        '</button>';
    });
    html += '<div class="row-btns">' + btn('jbOpen', '← 换个人', undefined, undefined, 'gray') + '</div>';
    UI.openPicker('🎼 ' + d.name, html);
  },

  openPlayer(id, idx){
    const d = DATA.divaById(id);
    if (!d) return;
    const r = Jukebox.play(id, idx);
    if (!r) return;
    const s = r.song;
    const play = r.audio || {};
    const lines = play.lines || [];
    let html = '<div class="jb-stage" style="--c:' + d.color + '">' +
      '<div class="jb-disc-wrap"><div class="jb-disc">' + this.avatar(id, 88) + '</div>' +
      '<div class="jb-wave"><i></i><i></i><i></i><i></i><i></i></div></div>' +
      '<div class="jb-title">《' + esc(s.t) + '》</div>' +
      '<div class="jb-sub">' + esc(d.name) + ' · ' + esc(s.tag) + ' · ' + (play.bpm || 108) + ' BPM</div>' +
      '<div class="jb-lyrics">' +
        lines.map((l, i) => '<div class="jb-line" data-i="' + i + '">' + esc(l.text) + '</div>').join('') +
      '</div>' +
      '<div class="jb-progress"><div class="jb-bar" id="jbBar"></div></div>' +
      '<div class="jb-time"><span id="jbNow">0:00</span><span id="jbAll">' +
        Math.floor((play.dur || 0) / 60) + ':' + String(Math.floor((play.dur || 0) % 60)).padStart(2, '0') + '</span></div>' +
      '</div>';
    if (r.reward){
      html += '<div class="gain-row"><span>😊 幸福 +' + r.reward.happy + '</span><span>⚡ 体力 +' + r.reward.stamina +
        '</span><span>♥ +1</span></div>';
      if (r.reward.encore) html += '<div class="encore">✨ 安可！台下不肯走，她又唱了半首。</div>';
      html += '<div class="dv-speak"><span class="dvs-av">' + this.avatar(id, 32) + '</span>' +
        '<div class="dvs-bubble">' + esc(r.reward.line) + '</div></div>';
    } else {
      html += '<div class="card-d">今天这场不涨好感了，就当是来听歌的。她还是愿意唱。</div>';
    }
    html += '<div class="row-btns">' + btn('jbReplay', '↻ 再听一遍', id, String(idx)) +
      btn('jbDiva', '换一首', id) + btn('jbClose', '回剧院', undefined, undefined, 'gray') + '</div>';
    html += '<div class="jb-note">旋律为本作即时合成；歌词为山谷改编版。</div>';
    UI.openPicker('🎧 正在演出', html);
    this.startTicker(play.dur || 0, lines);
  },

  startTicker(dur, lines){
    this.stopTickerOnly();
    const bar = document.getElementById('jbBar');
    const now = document.getElementById('jbNow');
    const stage = document.querySelector('.jb-stage');
    const rows = stage ? Array.prototype.slice.call(stage.querySelectorAll('.jb-line')) : [];
    const started = performance.now();
    let last = -1;
    const loop = () => {
      if (!document.body.contains(stage) || !Stage.state.playing){
        this.timer = null;
        return;
      }
      const t = Math.min(dur, (performance.now() - started) / 1000);
      if (bar) bar.style.width = Math.min(100, (t / dur) * 100) + '%';
      if (now) now.textContent = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
      let idx = -1;
      for (let i = 0; i < lines.length; i++){ if (t >= lines[i].at) idx = i; }
      if (idx !== last){
        last = idx;
        rows.forEach((el, i) => el.classList.toggle('on', i === idx));
        rows.forEach((el, i) => el.classList.toggle('past', i < idx));
        if (rows[idx]) rows[idx].scrollIntoView({ block:'nearest', behavior:'smooth' });
      }
      if (t >= dur){
        Stage.state.playing = false;
        this.timer = null;
        if (stage) stage.classList.add('done');
        return;
      }
      this.timer = requestAnimationFrame(loop);
    };
    this.timer = requestAnimationFrame(loop);
  },

  stopTickerOnly(){
    if (this.timer){ cancelAnimationFrame(this.timer); this.timer = null; }
  },

  /* 点播记录页 */
  openBook(){
    const b = Jukebox.ensure();
    let html = '<div class="jb-hero"><span>📔</span><div><b>点播记录</b>' +
      '<span>累计 ' + b.plays + ' 场 · 听过 ' + Jukebox.heardTotal() + '/' + DATA.SONG_TOTAL + ' 首</span></div></div>';
    html += '<div class="guide-list">';
    DATA.SONG_LIST.forEach(it => {
      const n = Jukebox.heard(it.key);
      html += '<div class="guide-row' + (n ? '' : ' locked') + '">' +
        '<span class="tip-tag">' + esc(it.diva.name) + '</span>' +
        '<span class="gr-main"><b>' + (n ? '《' + esc(it.song.t) + '》' : '？？？') + '</b>' +
        '<span>' + (n ? esc(it.song.tag) + ' · 听过 ' + n + ' 次' : '还没点过') + '</span></span></div>';
    });
    html += '</div>';
    html += '<div class="row-btns">' + btn('jbOpen', '去点一首', undefined, undefined, 'gold') + '</div>';
    UI.openPicker('📔 点播记录', html);
  }
};

/* =========================================================
   四、接管旧头像
   ========================================================= */
if (typeof UI6 !== 'undefined'){
  UI6.avatar = function(id, size){ return UI8.avatar(id, size); };
}
if (typeof UI7 !== 'undefined'){
  UI7.avatar = function(size){ return UI8.sxAvatar(size); };
}

/* =========================================================
   五、动作注册
   ========================================================= */
(function reg(){
  const A = UI.actions;
  A.jbOpen     = () => UI8.openJukebox();
  A.jbDiva     = (id) => UI8.openDivaSongs(id);
  A.jbSong     = (id, idx) => UI8.openPlayer(id, parseInt(idx, 10));
  A.jbReplay   = (id, idx) => UI8.openPlayer(id, parseInt(idx, 10));
  A.jbClose    = () => { UI8.stopPlay(); hideSheets(); UI._resetScroll = true; UI.renderWorld(true); };
  A.jbBook     = () => UI8.openBook();
  A.jbStop     = () => { UI8.stopPlay(); };
})();
