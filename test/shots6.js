/* 第六轮界面截图：家园 / 伙伴 / 矿石 / 暂停 / 全屏 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const OUT = __dirname;
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: true, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'shots6' }
  });
  await win.loadFile(path.join(ROOT, 'index.html'));
  await wait(1600);

  const shot = async (name) => {
    const img = await win.capturePage();
    fs.writeFileSync(path.join(OUT, '_' + name + '.png'), img.toPNG());
  };

  // 准备一个像样的存档状态
  await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    state.coins = 88888;
    World.w().petCoins = 500;
    World.w().petHouse = 9;
    ['wood','stone','bar_copper','bar_bronze','bar_iron','bar_silver','bar_platinum','prod_wool','flower_spring'].forEach(id => World.add(id, 300));
    World.add('ore_tin', 12); World.add('ore_silver', 6); World.add('ore_mythril', 3);
    Home.build('house'); Home.build('house'); Home.build('barn'); Home.build('greenhouse');
    Home.build('kitchen'); Home.build('workshop'); Home.build('petpark');
    Home.buyDecor('deco_lantern'); Home.buyDecor('deco_bench');
    if (!World.w().pets.cat_ginger) Pets.obtain('cat_ginger', true);
    if (!World.w().pets.deer) Pets.obtain('deer', true);
    if (!World.w().pets.hamster) Pets.obtain('hamster', true);
    World.w().follower = 'cat_ginger';
    const r = Companion.rec('cat_ginger'); r.bond = 68; r.mood = 82; r.hungry = 60;
    Companion.rec('deer').bond = 35;
    state.harvestTotal = 8;
    World.w().stats.mine = 12;
    World.w().scene = 'homestead';
    World.unlockScene('homestead');
    document.querySelector('.tab[data-tab="world"]').click();
    UI.renderWorld(true);
    hideSheets();
    return 1;
  })()`);
  await wait(700);
  await shot('home-new');

  // 宠物小屋
  await win.webContents.executeJavaScript(`World.w().scene='pethome'; World.unlockScene('pethome'); UI.renderWorld(true); hideSheets(); 1`);
  await wait(600);
  await shot('pets-new');

  // 铁匠铺矿石收购
  await win.webContents.executeJavaScript(`World.w().scene='forge'; World.unlockScene('forge'); UI.renderWorld(true); hideSheets(); 1`);
  await wait(600);
  await shot('forge-ore');

  // 暂停遮罩
  await win.webContents.executeJavaScript(`UI4.setPaused(true, true); 1`);
  await wait(500);
  await shot('pause');
  await win.webContents.executeJavaScript(`UI4.setPaused(false, true); 1`);

  // 设置
  await win.webContents.executeJavaScript(`showSheet('settings'); 1`);
  await wait(500);
  await shot('settings');
  await win.webContents.executeJavaScript(`hideSheets(); 1`);

  // 全屏：放大窗口后再套用全屏布局
  win.setBounds({ x: 0, y: 0, width: 1600, height: 1000 });
  await wait(800);
  await win.webContents.executeJavaScript(`UI4.applyFullUI(true); World.w().scene='homestead'; UI.renderWorld(true); hideSheets(); 1`);
  await wait(800);
  await shot('home-full');

  await win.webContents.executeJavaScript(`document.querySelector('.tab[data-tab="farm"]').click(); UI.renderWorld(); 1`);
  await wait(700);
  await shot('farm-full');

  await win.webContents.executeJavaScript(`UI4.applyFullUI(false); 1`);
  app.quit();
});
