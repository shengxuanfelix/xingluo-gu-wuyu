/* =========================================================
   data33.js —— FX3.4「盘口之外」数据层
   日K / 杠杆 / 久留美放贷，全部走 FX37_* 前缀的新表，
   不改既有的 FX29_STOCKS / FX33_CFG 一个字。
   加载顺序：data32.js 之后、core.js 之前。
   ========================================================= */
'use strict';

DATA.FX37_VERSION = '3.4.0';

DATA.FX37_CFG = {
  maxBars: 60,        /* 每人每支最多留多少根日K */
  chartDays: 40,      /* 图上画多少根 */
  posMax: 8,          /* 同时最多几张借条 */
  loanBase: 500,      /* 放贷额度底数 */
  loanPerLv: 150,     /* 每级加多少 */
  loanMax: 8000,      /* 她最多借你这么多，再多就摇头 */
  loanRate: 0.012,    /* 日息 1.2% */
  loanLate: 0.03,     /* 逾期每天再加 3% */
  loanTerm: 7,        /* 借条天数 */
  creditStart: 60,
  creditMin: 20,
  mmrFloor: 0.03,
  liqFee: 0.01
};

/* 倍率档：lv 是久留美松口的等级。
   mmr 是维持保证金率，越高的倍率她留的余地越小。 */
DATA.FX37_LEV = [
  { x:1,  name:'现钱', lv:1,  mmr:0.10, rate:0,
    line:'拿自己的钱买，跌了也还是你的。' },
  { x:2,  name:'两倍', lv:1,  mmr:0.08, rate:0.0012,
    line:'多出来的那半我出，利息按天记。' },
  { x:3,  name:'三倍', lv:6,  mmr:0.07, rate:0.0018,
    line:'三倍还行，跌两成你就要给我打电话了。' },
  { x:5,  name:'五倍', lv:10, mmr:0.06, rate:0.0026,
    line:'五倍。你确定你看得懂那根线？' },
  { x:10, name:'十倍', lv:15, mmr:0.05, rate:0.0040,
    line:'十倍是把刀。握的时候别睡着。' }
];

DATA.FX37_TEXTS = {
  chart_title:'走势',
  mode_line:'折线',
  mode_k:'日K',
  note_line:'一天一个收盘价，连起来看。',
  note_k:'一天一根，红涨绿跌。',
  range:'近 {n} 天',
  hi:'最高',
  lo:'最低',
  span:'区间',
  today:'今天',
  no_bars:'日子还不够，图还没攒出来。',

  desk_title:'久留美的借条',
  desk_sub:'她说赔了算她的，赚了要分她一点利息。',
  holds:'手上的仓',
  lev_note:'倍率越高，她留的余地越小。',
  lev:'倍率',
  lev_locked:'她摇头：这个倍率得等到 {lv} 级。',
  lev_best:'她最多肯给你 {x} 倍。',
  side_long:'做多',
  side_short:'做空',
  qty:'数量',
  margin:'保证金',
  liq_at:'强平',
  liq_none:'不会平',
  dist:'离强平',
  empty:'手上没有仓。',
  btn_open:'开这一单',
  btn_close:'平',
  close_all:'全平',
  no_money:'钱不够 · 还差 {n} 🪙',
  pos_full:'借条写满了，先平掉几张。',
  pos_none:'这张借条已经结过了。',
  notional:'仓位',
  opened:'{sym} {side} {n} 股 · {lev} 倍',
  closed:'平掉了 · {pnl}',
  liq_toast:'💥 爆了',
  liq_text:'{sym} 的{side}被平掉了，{m} 🪙 保证金没回来。',
  interest_day:'今天利息 {n} 🪙',

  loan_title:'借钱',
  loan_none:'不欠她的。',
  loan_owed:'欠着 {n} 🪙',
  loan_credit:'信用 {c}',
  loan_limit:'还能借 {n} 🪙',
  loan_rate:'日息 {r}%',
  loan_due:'{d} 天后到期',
  loan_late:'已经拖了 {d} 天',
  loan_borrow:'借 {n} 🪙',
  loan_repay:'还 {n} 🪙',
  loan_repay_all:'还清',
  loan_took:'借到 {n} 🪙，{d} 天内还 {t} 🪙。',
  loan_paid:'还了 {n} 🪙',
  loan_full:'她摆摆手：先把手上的还了。',
  loan_due_soon:'明天到期。',
  loan_late_toast:'⚠️ 借条逾期',
  loan_late_text:'拖了 {d} 天，利滚利，账本不等人。'
};

/* 台词池：按场景挑，同一存档同一天同一句话，不会刷成随机噪音 */
DATA.FX37_KURUMI = {
  open:['行，这单我记上了。','手别抖。抖也照收利息。','签这儿，别签背面。',
        '看好了再按，按下去就不退了。','我不劝你，我只记账。'],
  close:['收着吧，别全花在酒上。','这波你比我算得准。','利落。下次还这么干。',
         '钱是钱，运气是运气，别混着用。'],
  liq:['……下次留点余地。','账清了。人还在就行。','你看，我说过吧。',
       '别急着翻本，先坐会儿。','保证金没了，字据我留着。'],
  loan:['拿去用。别拿去赌。','七天。够不够？','利息按天算，我不催你。',
        '借条在这儿，你自己看着办。'],
  loanLate:['我不是催你，是账本不等人。','再拖下去，利滚利，你自己算。',
            '信用这东西，掉下来比涨上去快。']
};
