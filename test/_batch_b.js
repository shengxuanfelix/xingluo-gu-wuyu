'use strict';
/* 批量审计探针 B：歌姬 / 社交 / 剧情状态机边界（30 检查点） */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.setPath('userData', path.join(os.tmpdir(), 'batchB-' + Date.now()));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:760, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false } });
  const errs=[]; win.webContents.on('console-message',(e,l,m)=>{if(l===2||l===3)errs.push(String(m));});
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2200);
  const out = await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var C=[], w=World.w();
    function chk(id,fn,observe){var b,a,t=false,msg='';try{b=observe();}catch(e){b='OBS:'+String(e).slice(0,40);}try{fn();}catch(e){t=true;msg=String(e).slice(0,80);}try{a=observe();}catch(e){a='OBS:'+String(e).slice(0,40);}C.push({id,before:b,after:a,threw:t,msg:msg});}
    var did=(DATA.DIVAS&&DATA.DIVAS[0])?DATA.DIVAS[0].id:'tianyi';
    var npc=(DATA.ROMANCE&&DATA.ROMANCE[0])?DATA.ROMANCE[0].id:'kui';

    // 歌姬：好感边界
    chk('B01.hart_neg',()=>Diva.addHearts(did,-999,true),()=>Diva.hearts(did));
    chk('B02.hart_big',()=>Diva.addHearts(did,1e9,true),()=>Diva.hearts(did));
    chk('B03.hart_nan',()=>Diva.addHearts(did,NaN,true),()=>Diva.hearts(did));
    // 歌姬：听歌重复
    chk('B04.listen_again',()=>{Diva.listen(did,0);Diva.listen(did,0);},()=>Diva.rec(did).listenCount);
    // 歌姬：聊天重复
    chk('B05.chat_again',()=>{Diva.chat(did,0);Diva.chat(did,0);},()=>Diva.rec(did).chatCount);
    // 歌姬：送礼非法
    chk('B06.gift_bad',()=>Diva.gift(did,'__nope__'),()=>Diva.hearts(did));
    // 歌姬：约会非法 id
    chk('B07.date_bad',()=>Diva.date('__nope__'),()=>World.w().stats.date);
    // 歌姬：告白条件（未达标）
    chk('B08.confess_locked',()=>Diva.confess(did),()=>Diva.rec(did).confessed);
    // 歌姬：结婚无戒指
    chk('B09.marry_noring',()=>Diva.marry(did),()=>World.w().divaPartner);
    // 歌姬：星海夜同日重复
    chk('B10.star_twice',()=>{var a=Diva.starNight();var b=Diva.starNight();return [a.ok,b.ok];},()=>w.starNightDay||'');
    // 社交：好感边界
    chk('B11.love_neg',()=>Romance.addHearts(npc,-999),()=>Romance.rec(npc).hearts);
    chk('B12.love_big',()=>Romance.addHearts(npc,1e9),()=>Romance.rec(npc).hearts);
    // 社交：送礼非法
    chk('B13.petgift_bad',()=>Romance.gift(npc,'__nope__'),()=>Romance.rec(npc).hearts);
    // 社交：告白（未达标）
    chk('B14.propose_locked',()=>Romance.propose(npc),()=>Romance.rec(npc).proposed||false);
    // 社交：事件重复选择
    chk('B15.event_badchoice',()=>Romance.chooseEvent(npc,999,999),()=>Romance.rec(npc).events.length);
    // 剧情：场景导航重复
    chk('B16.visit_same',()=>{World.visit('forest');World.visit('forest');},()=>w.scene);
    chk('B17.visit_bad2',()=>World.visit('__ghost__'),()=>w.scene);
    // 剧情：章节设置非法
    chk('B18.chapter_neg',()=>{w.story.chapter=-5;},()=>w.story.chapter);
    // 委托：数值边界
    chk('B19.quest_target0',()=>{w.daily.quests[0].target=0;Quests.check();},()=>w.daily.done.length);
    // 成就：重复 check
    chk('B20.ach_recheck',()=>{Achievements.check();Achievements.check();},()=>Achievements.count());
    // 幸福：set 边界
    chk('B21.happyset_neg',()=>Happiness.set(-50),()=>Happiness.get());
    chk('B22.happyset_big',()=>Happiness.set(9999),()=>Happiness.get());
    // 支线包：重复献祭
    chk('B23.sidebad',()=>SideBundles.donate('__nope__','__nope__'),()=>Object.keys(w.sideBundles||{}).length);
    // 宠物：喂食/玩耍同日重复
    if(DATA.PETS&&DATA.PETS.length){var pid=DATA.PETS[0].id;
      chk('B24.feed_twice',()=>{Pets.rec(pid);Pets.feed&&Pets.feed(pid);Pets.feed&&Pets.feed(pid);},()=>Pets.rec(pid).hungry);
      chk('B25.play_twice',()=>{Pets.play&&Pets.play(pid);Pets.play&&Pets.play(pid);},()=>Pets.rec(pid).mood);
    } else { chk('B24.feed_skip',()=>{},()=>0); chk('B25.play_skip',()=>{},()=>0); }
    // 宠物：放生未拥有
    chk('B26.release_none',()=>Pets.release('__none__'),()=>Object.keys(w.pets||{}).length);
    // 图鉴：发现非法 id
    chk('B27.discover_bad',()=>World.discover&&World.discover('__nope__'),()=>Object.keys(w.collection.found||{}).length);
    // 季节：非法节气
    chk('B28.term_bad',()=>Season.termOn({m:99,d:99}),()=>Season.termOn({m:99,d:99}).id);
    // 天气：非法天气加成
    chk('B29.bonus_bad',()=>{state.weather='__nope__';Season.growBonus();},()=>Season.growBonus());
    // 收藏总数一致性
    chk('B30.collectTotal',()=>{},()=>({total:DATA.collectTotal,found:Object.keys(w.collection.found||{}).length}));
    C.forEach(x=>{x.illegal=x.threw;});
    return C;
  })()`);
  const illegal=out.filter(x=>x.illegal);
  console.log(JSON.stringify({total:out.length,illegal:illegal.length,illegalList:illegal,all:out},null,2));
  console.log('CONSOLE_ERRORS='+errs.length);
  app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
