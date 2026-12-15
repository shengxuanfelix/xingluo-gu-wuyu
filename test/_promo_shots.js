'use strict';
/* 宣传选片截图：构造富存档，CDP 实时帧，遍历关键界面/场景 */
const {app,BrowserWindow}=require('electron');
const path=require('path'),fs=require('fs'),os=require('os');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const OUT=path.join(__dirname,'promo_raw');
if(!fs.existsSync(OUT))fs.mkdirSync(OUT);
app.setPath('userData',path.join(os.tmpdir(),'promo-'+Date.now()));
app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:480,height:720,show:false,
    webPreferences:{contextIsolation:false,nodeIntegration:false}});
  const dbg=win.webContents.debugger; dbg.attach('1.3');
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2400);
  // 构造富存档：解锁全部场景、资源、宠物、进度、收藏
  await win.webContents.executeJavaScript(`(function(){
    window.save=function(){};window.saveSoon=function(){};
    var s=JSON.parse(buildSaveText());
    var w=s.data.world;
    w.unlockedScenes=['town','mine','forge','cellar','museum'];
    s.data.coins=8888; s.data.stamina=s.data.maxStamina;
    w.petCoins=520; w.petHouse=6; w.farmLevel=8;
    w.pets={cat_ginger:{name:'橘座',lv:6,exp:120,bond:70,mood:88,hungry:80,
      skills:{gather:3,luck:2,speed:1,fetch:2},produceAt:Date.now()+60000,job:null,lastFeedDay:'',lastPlayDay:'',lastTrainDay:''},
      dog_shiba:{name:'柴豆',lv:5,exp:80,bond:85,mood:90,hungry:75,
      skills:{gather:1,luck:3,speed:4,fetch:3},produceAt:Date.now()+90000,job:null,lastFeedDay:'',lastPlayDay:'',lastTrainDay:''}};
    w.inv={crop_parsnip:24,crop_tomato:18,ore_iron:12,gem_ruby:3,drink_parsnip:5};
    w.story.chapter=8; w.story.seen=['town','mine','forge'];
    w.skills={farming:8,mining:6,brewing:5,forging:4,fishing:3,processing:4,gambling:2};
    w.achievements={a_pet5:true,a_farm1:true};
    w.collection.found={relic_doll:true,relic_scroll:true,fish_carp:true};
    w.fish={fish_carp:5,fish_salmon:3};
    w.diner.lv=4; w.diner.rep=120; w.diner.served=36;
    w.casino.chips=180; w.casino.plays=12;
    w.season.today='2026-12-15'; w.season.tomorrow='sun';
    applyImport(JSON.stringify(s));
    try{if(typeof hideSheets==='function')hideSheets();}catch(e){}
    return true;})()`);
  await wait(800);
  const shot=async(name)=>{
    const {data}=await dbg.sendCommand('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    fs.writeFileSync(path.join(OUT,name),Buffer.from(data,'base64'));
    console.log('shot',name);
  };
  // 切 tab 的通用函数（真实 click + 等渲染）
  const goTab=async(id)=>{
    await win.webContents.executeJavaScript(`(()=>{
      try{if(typeof hideSheets==='function')hideSheets();}catch(e){}
      var t=Array.prototype.find.call(document.querySelectorAll('.tab'),function(x){return x.dataset.tab==='${id}';});
      if(t)t.click(); return true;})()`);
    await wait(700);
  };
  // 1 农场页
  await goTab('farm'); await shot('01-farm.png');
  // 2-6 世界页各场景
  await goTab('world');
  for(const [sid,label] of [['town','town'],['mine','mine'],['forge','forge'],['cellar','cellar'],['museum','museum']]){
    await win.webContents.executeJavaScript(`(()=>{try{UI.actions.switchScene('${sid}');}catch(e){};return true;})()`);
    await wait(700); await shot('02-world-'+label+'.png');
  }
  // 7 专注页
  await goTab('focus'); await shot('03-focus.png');
  // 8 记录页
  await goTab('notes'); await shot('04-notes.png');
  dbg.detach(); app.exit(0);
}).catch(e=>{console.error('FATAL',e);app.exit(1);});
