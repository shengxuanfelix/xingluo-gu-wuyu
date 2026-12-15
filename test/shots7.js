/* 第七轮界面截图：地图 / 农庄 / 账房 / 深聊 / 事件 / 全屏修复 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const OUT = __dirname;
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: true, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'shots7' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security/i.test(msg)) errors.push(msg.slice(0, 220));
  });
  await win.loadFile(path.join(ROOT, 'index.html'));
  await wait(1600);

  const shot = async (name) => {
    const img = await win.capturePage();
    fs.writeFileSync(path.join(OUT, '_' + name + '.png'), img.toPNG());
  };

  await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    state.level = 15; state.exp = 8500; state.coins = 188888;
    state.stamina = state.maxStamina;
    PlayerName.set('小满');
    World.w().petCoins = 800; World.w().petHouse = 9;
    ['wood','stone','bark','bamboo','resin','hardwood','maple_syrup','hay','bird_feed','prod_milk','prod_wool','prod_fiber','prod_goatmilk','compost','compost_rich','bait_dough','bait_corn','fish_brook_minnow','fish_river_perch','crop_wheat','crop_corn','crop_parsnip','crop_fern','crop_mushroom','crop_rice','crop_tea','crop_cotton','crop_sugarcane','crop_date','crop_saffron','fish_fry'].forEach(id => World.add(id, 40));
    if (!World.w().pets.cat_ginger) Pets.obtain('cat_ginger', true);
    World.w().follower = 'cat_ginger';
    const pr = Companion.rec('cat_ginger'); pr.bond = 72; pr.mood = 86; pr.hungry = 70;
    // 地图田
    state.seeds.fern = 30; state.seeds.lingzhi = 10; state.seeds.mushroom = 20;
    MapFarm.ensure('forest');
    MapFarm.select('forest','fern');
    for (let i=0;i<8;i++){ MapFarm.click('forest', i); }
    MapFarm.ensure('forest').plots[0].growth = 5;
    MapFarm.ensure('forest').plots[1].growth = 99;
    MapFarm.ensure('forest').plots[2].fert = 3;
    // 农庄
    Ranch.ensure(); state.coins = 188888;
    Ranch.buy('cow'); Ranch.buy('sheep'); Ranch.buy('alpaca');
    Ranch.list().forEach(a => { a.readyDay = state.day; a.bond = 62; a.mood = 78; });
    Forestry.ensure();
    Forestry.plant(0,'fir'); Forestry.plant(1,'maple'); Forestry.plant(2,'bamboo');
    Forestry.list()[0].day = state.day - 20;
    Aviary.ensure();
    Aviary.buy('pigeon'); Aviary.buy('kingfisher'); Aviary.buy('peacock');
    Aviary.list().forEach(b => { b.readyDay = state.day; b.bond = 55; b.mood = 82; });
    Aviary.setFollow(Aviary.list()[1].uid);
    Pond.ensure(); Pond.stock(0,'fish_brook_minnow');
    Pond.list()[0].n = 5; Pond.list()[0].size = 13; Pond.list()[0].feed = 2;
    Pond.stock(1,'fish_river_perch'); Pond.list()[1].n = 4; Pond.list()[1].size = 28;
    // NPC 好感
    ['qiyan','atang','laoji','weiniang','bateer','wenning','nanzhou','xi','baishu','xuejian','shazhou','niqing'].forEach((id,i)=>{ World.npc(id).hearts = 2 + (i%3); });
    World.w().partner = 'kui';
    Romance.rec('kui').hearts = 10; Romance.rec('kui').bond = 62;
    // 账目造一点数据
    World.sellItem('crop_parsnip', 6);
    World.sellItem('crop_fern', 3);
    Craft6.craft('c_bait_dough');
    MapStats.ensure('forest').harvest = 9;
    World.w().scene = 'forest';
    document.querySelector('.tab[data-tab="world"]').click();
    UI._resetScroll = true; UI.renderWorld(true); hideSheets();
    return 1;
  })()`);
  await wait(800);
  await shot('map-forest');

  await win.webContents.executeJavaScript(`World.w().scene='grange'; UI5.hsub='ranch'; UI._resetScroll=true; UI.renderWorld(true); hideSheets(); 1`);
  await wait(700);
  await shot('grange-ranch');

  await win.webContents.executeJavaScript(`UI5.hsub='aviary'; UI.renderWorld(true); hideSheets(); 1`);
  await wait(600);
  await shot('grange-aviary');

  await win.webContents.executeJavaScript(`UI5.hsub='forestry'; UI.renderWorld(true); hideSheets(); 1`);
  await wait(600);
  await shot('grange-forestry');

  await win.webContents.executeJavaScript(`UI5.hsub='pond'; UI.renderWorld(true); hideSheets(); 1`);
  await wait(600);
  await shot('grange-pond');

  await win.webContents.executeJavaScript(`UI5.hsub='craft'; UI.renderWorld(true); hideSheets(); 1`);
  await wait(600);
  await shot('grange-craft');

  await win.webContents.executeJavaScript(`World.w().scene='ledger'; UI._resetScroll=true; UI.renderWorld(true); hideSheets(); 1`);
  await wait(700);
  await shot('ledger');

  await win.webContents.executeJavaScript(`World.w().scene='fishing'; UI._resetScroll=true; UI.renderWorld(true); hideSheets(); document.getElementById('sceneBody').scrollTop = 9999; 1`);
  await wait(600);
  await shot('fishdex');

  await win.webContents.executeJavaScript(`UI5.openTalk('qiyan'); 1`);
  await wait(600);
  await shot('talk');
  await win.webContents.executeJavaScript(`hideSheets(); RandomEvent.roll(true); 1`);
  await wait(700);
  await shot('random-event');
  await win.webContents.executeJavaScript(`hideSheets(); UI5.openName(); 1`);
  await wait(500);
  await shot('name');

  // 全屏：地图 + 账房 + 睡一觉后仍然是全屏
  win.setBounds({ x: 0, y: 0, width: 1600, height: 1000 });
  await wait(800);
  await win.webContents.executeJavaScript(`hideSheets(); UI4.applyFullUI(true); World.w().scene='forest'; UI._resetScroll=true; UI.renderWorld(true); 1`);
  await wait(800);
  await shot('map-forest-full');
  await win.webContents.executeJavaScript(`World.w().scene='ledger'; UI.renderWorld(true); 1`);
  await wait(700);
  await shot('ledger-full');
  await win.webContents.executeJavaScript(`advanceDay(true); hideSheets(); 1`);
  await wait(900);
  await shot('full-after-sleep');
  const fullOk = await win.webContents.executeJavaScript(`document.getElementById('app').classList.contains('is-full') && document.body.classList.contains('is-full')`);
  console.log('FULL_AFTER_SLEEP=' + fullOk);
  console.log('CONSOLE_ERRORS=' + errors.length + (errors.length ? ' :: ' + errors.join(' | ') : ''));
  await win.webContents.executeJavaScript(`UI4.applyFullUI(false); 1`);
  app.quit();
});
