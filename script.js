window.onerror = function(msg,url,line,col,error){

  alert(
    msg +
    "\nline:" +
    line
  );

};

const SONGS = [

"夏陰、ピアノを弾く",
"カトレア",
"言って。",
"あの夏に咲け",
"飛行",
"靴の花火",
"雲と幽霊",
"前世",
"負け犬にアンコールはいらない",
"爆弾魔",
"ヒッチコック",
"落下",
"準透明少年",
"ただ君に晴れ",
"冬眠",
"夏、バス停、君を待つ",
"8/31",
"藍二乗",
"八月、某、月明かり",
"詩書きとコーヒー",
"7/13",
"踊ろうぜ",
"六月は雨上がりの街を書く",
"五月は花緑青の窓辺から",
"夜紛い",
"5/6",
"パレード",
"エルマ",
"4/10",
"だから僕は音楽を辞めた",
"車窓",
"憂一乗",
"夕凪、某、花惑い",
"雨とカプチーノ",
"湖の街",
"神様のダンス",
"雨晴るる",
"歩く",
"心に穴が空いた",
"森の教会",
"声",
"エイミー",
"海底、月明かり",
"ノーチラス",
"音楽泥棒の自白",
"昼鳶",
"春ひさぎ",
"爆弾魔(Re-Recording)",
"青年期、空き巣",
"レプリカント",
"花人局",
"朱夏期、音楽泥棒",
"盗作",
"思想犯",
"逃亡",
"幼年期、思い出の中",
"夜行",
"花に亡霊",
"強盗と花束",
"春泥棒",
"創作",
"風を食む",
"嘘月",
"夏の肖像",
"都落ち",
"ブレーメン",
"チノカテ",
"雪国",
"月に吠える",
"451",
"パドドゥ",
"又三郎",
"靴の花火(Re-Recording)",
"老人と海",
"さよならモルテン",
"いさな",
"左右盲",
"アルジャーノン",
"第一夜",
"第二夜",
"第三夜",
"第四夜",
"第五夜",
"第六夜",
"第七夜",
"第八夜",
"第九夜",
"第十夜",
"早朝、郵便受け",
"雲になる",
"花も騒めく",
"魔性",
"プレイシック",
"ポスト春",
"太陽",
"晴る",
"忘れてください",
"修羅",
"火星人",
"ルバート",
"火葬",
"アポリア",
"へび",
"うめき",
"啄木鳥",
"ヒッチコック(Re-Recording)",
"月光浴",
"千鳥",
"櫂",
"海へ",
"テレパス",
"斜陽",
"茜",
"あぶく",
"雲を抜け風下へ私だけ"

];

const DEBUG_MODE = !!window.DEBUG_MODE;

const STORAGE_KEY = DEBUG_MODE
  ? "yorushika_gacha_debug"
  : "yorushika_gacha";

const PLAYER_NAME_KEY =
"yorushika_player_name";

// クラウド同期の状態。
// saveData()から参照されるため、
// ファイル上部で宣言しておく
let cloudDb = null;

let cloudUid = null;

let cloudReady = false;

let cloudSaveTimer = null;

let data;

try{

  data = JSON.parse(
    localStorage.getItem(STORAGE_KEY)
  );

}catch{

  data = null;

}

if(!data){

  data = {
    owned:{},
    titles:[],
    lastDate:"",
    dailyCount:0
  };

}

if(typeof data.dailyCount === "undefined"){

data.dailyCount = 0;

saveData();

}

if(!data.titles){
  data.titles = [];
}

if(!data.completeDate){
  data.completeDate = null;
}

if(!data.completePulls){
  data.completePulls = null;
}

if(!Array.isArray(data.completions)){
  data.completions = [];
}

const fixedTitles = {};

data.titles.forEach(title=>{

  if(!title){
    return;
  }

  if(typeof title === "string"){
    title = {
      name:title,
      date:null
    };
  }

  if(!title.name){
    return;
  }

  title.name = title.name
    .replace(/\s*完成$/,"");

  title.name =
    normalizeTitleName(title.name);

  fixedTitles[title.name] = title;

});

data.titles = Object.values(fixedTitles);

saveData();

// 既存のコンプリート済みデータに
// 履歴がなければ作る
if(recordCompletionIfNeeded(data.completeDate)){

  saveData();

}

const gachaBtn =
document.getElementById("gachaBtn");

const animationArea =
document.getElementById("animationArea");

const collectionGrid =
document.getElementById("collectionGrid");

const progress =
document.getElementById("progress");

const remaining =
document.getElementById("remaining");

const modal =
document.getElementById("detailModal");

const closeModal =
document.getElementById("closeModal");

const detailTitle =
document.getElementById("detailTitle");

const detailBody =
document.getElementById("detailBody");

const playerNameInput =
document.getElementById(
"playerName"
);

const saveNameBtn =
document.getElementById(
"saveNameBtn"
);

const topSongs =
document.getElementById(
"topSongs"
);

function saveData(){

localStorage.setItem(
STORAGE_KEY,
JSON.stringify(data)
);

scheduleCloudSave();

}

function todayString(){

const now =
new Date();

const year =
now.getFullYear();

const month =
String(
now.getMonth()+1
).padStart(2,"0");

const day =
String(
now.getDate()
).padStart(2,"0");

return `${year}-${month}-${day}`;

}

function updateStatus(){

const ownedCount =
Object.keys(data.owned).length;

progress.textContent =
`収集率 ${ownedCount} / ${SONGS.length}`;

const count =
(
data.lastDate === todayString()
)
?
(data.dailyCount || 0)
:
0;

if(DEBUG_MODE){

remaining.textContent =
"残り ∞ 回（デバッグ）";

gachaBtn.disabled = false;

}else if(count >= 20){

remaining.textContent =
"本日のガチャ終了";

gachaBtn.disabled = true;

}else{

remaining.textContent =
`残り ${20 - count} 回`;

gachaBtn.disabled = false;

}

}

function randomSong(){

return SONGS[
Math.floor(
Math.random()*SONGS.length
)
];

}

function playSongEffect(song){

  if([
    "靴の花火",
    "夕凪、某、花惑い",
    "花に亡霊",
    "靴の花火(Re-Recording)"
  ].includes(song)){
    fireworkEffect();
    return;
  }

  if([
    "春泥棒"
  ].includes(song)){
    sakuraEffect();
    return;
  }

  if([
    "八月、某、月明かり",
    "嘘月",
    "月光浴",
    "月に吠える"
  ].includes(song)){
    moonEffect();
    return;
  }

  if([
    "レプリカント"
  ].includes(song)){
    laserEffect();
    return;
  }

  if([
    "爆弾魔",
    "爆弾魔(Re-Recording)"
  ].includes(song)){
    fireworkEffect(0, 4, true);
    return;
  }

  if([
    "斜陽",
    "茜"
  ].includes(song)){
    sunsetEffect();
    return;
  }

  if([
    "アポリア"
  ].includes(song)){
    starryEffect();
    return;
  }

  if([
    "風を食む",
    "又三郎"
  ].includes(song)){
    windEffect();
    return;
  }
}

function fireworkEffect(fixedHue, burstCount, randomPositions){

  const bursts = burstCount || 1;

  for(let b=0;b<bursts;b++){

    setTimeout(()=>{

      launchFirework(fixedHue, randomPositions);

    }, b*280);

  }

}

function launchFirework(fixedHue, randomPosition){

  const centerX = randomPosition
    ? window.innerWidth * (0.15 + Math.random()*0.7)
    : window.innerWidth / 2;

  const centerY = randomPosition
    ? window.innerHeight * (0.15 + Math.random()*0.6)
    : window.innerHeight / 2;

  const scale = randomPosition
    ? 0.5 + Math.random()*1.1
    : 1;

  for(let i=0;i<100;i++){

    const dot =
    document.createElement("div");

    dot.className = "firework";

    dot.style.left = centerX + "px";
    dot.style.top = centerY + "px";

    const angle =
    Math.random()*Math.PI*2;

    const distance =
    (100 + Math.random()*250) * scale;

    dot.style.setProperty(
      "--dx",
      Math.cos(angle)*distance+"px"
    );

    dot.style.setProperty(
      "--dy",
      Math.sin(angle)*distance+"px"
    );

    if(typeof fixedHue === "number"){

      // 色指定あり（例：爆弾魔は赤）
      const hue =
        (fixedHue + Math.random()*24 - 12 + 360)
        % 360;

      dot.style.background =
`hsl(${hue},100%,60%)`;

    }else{

      dot.style.background =
`hsl(${Math.random()*360},100%,70%)`;

    }
    document.body.appendChild(dot);

    setTimeout(()=>dot.remove(),1500);

  }

}

function sakuraEffect(){

  for(let i=0;i<20;i++){

    const petal =
    document.createElement("div");

    petal.className =
    "sakura";

    petal.style.left =
    Math.random()*100 + "vw";

    // 大きさバラバラ
    const size =
    10 + Math.random()*8;

    petal.style.width =
    size + "px";

    petal.style.height =
    size + "px";

    // 揺れ幅バラバラ
    petal.style.setProperty(
      "--sway",
      (30 + Math.random()*70) + "px"
    );

    const duration =
    3.5 + Math.random()*3;

    petal.style.animationDuration =
    duration + "s";

    petal.style.animationDelay =
    (Math.random()*0.8) + "s";

    petal.style.opacity =
    0.7 + Math.random()*0.3;

    document.body.appendChild(
      petal
    );

    setTimeout(
      ()=>petal.remove(),
      (duration + 1.2) * 1000
    );

  }

}

function moonEffect(){

  document.body.classList.add("moon-mode");

  const moon = document.createElement("div");
  moon.className = "moon";

  document.body.appendChild(moon);

  setTimeout(()=>{
    moon.remove();
    document.body.classList.remove("moon-mode");
  }, 2000);
}

function laserEffect(){

  for(let i=0;i<30;i++){

    const beam =
    document.createElement("div");

    beam.className =
    "laser-beam";

    beam.style.setProperty(
  "--rotate",
  `${i*12}deg`
);

    document.body.appendChild(beam);

    setTimeout(
      ()=>beam.remove(),
      700
    );

  }

}

function bombEffect(){

  // 爆弾本体
  const bomb = document.createElement("div");
  bomb.className = "bomb-core";
  document.body.appendChild(bomb);

  // 少し待って爆発
  setTimeout(()=>{

    bomb.classList.add("explode");

    // 破片生成
    for(let i=0;i<25;i++){
      const shard = document.createElement("div");
      shard.className = "bomb-shard";

      shard.style.left = "50vw";
      shard.style.top = "50vh";

      const angle = Math.random() * Math.PI * 2;
      const distance = 100 + Math.random()*200;

      shard.style.setProperty("--dx", Math.cos(angle) * distance + "px");
      shard.style.setProperty("--dy", Math.sin(angle) * distance + "px");

      document.body.appendChild(shard);

      setTimeout(()=>shard.remove(), 800);
    }

    setTimeout(()=>bomb.remove(), 600);

  }, 200);
}

function sunsetEffect(){

  const overlay =
  document.createElement("div");

  overlay.className =
  "sunset-overlay";

  const sun =
  document.createElement("div");

  sun.className =
  "sun-disc";

  overlay.appendChild(sun);

  document.body.appendChild(
    overlay
  );

  setTimeout(
    ()=>overlay.remove(),
    3800
  );

}

function starryEffect(){

  const overlay =
  document.createElement("div");

  overlay.className =
  "starfield";

  for(let i=0;i<80;i++){

    const star =
    document.createElement("div");

    star.className = "star";

    const size =
    Math.random() < 0.85 ? 2 : 3;

    star.style.width =
    size + "px";

    star.style.height =
    size + "px";

    star.style.left =
    Math.random()*100 + "vw";

    star.style.top =
    Math.random()*100 + "vh";

    star.style.animationDuration =
    (0.8 + Math.random()*1.6) + "s";

    star.style.animationDelay =
    (Math.random()*1.2) + "s";

    overlay.appendChild(star);

  }

  document.body.appendChild(
    overlay
  );

  setTimeout(
    ()=>overlay.remove(),
    4000
  );

}

function windEffect(){

  for(let i=0;i<14;i++){

    const streak =
    document.createElement("div");

    streak.className =
    "wind-streak";

    streak.style.top =
    (5 + Math.random()*90) + "vh";

    streak.style.width =
    (60 + Math.random()*120) + "px";

    const duration =
    0.7 + Math.random()*0.8;

    streak.style.animationDuration =
    duration + "s";

    streak.style.animationDelay =
    (Math.random()*0.5) + "s";

    document.body.appendChild(
      streak
    );

    setTimeout(
      ()=>streak.remove(),
      (duration + 0.7) * 1000
    );

  }

}

function sleep(ms){

return new Promise(
resolve =>
setTimeout(resolve,ms)
);

}

function loadPlayerName(){

const savedName =
localStorage.getItem(
PLAYER_NAME_KEY
);

if(savedName){

const playerInfo =
document.getElementById(
"playerInfo"
);

playerInfo.textContent =
`プレイヤー：${savedName}`;

playerNameInput.style.display =
"none";

saveNameBtn.style.display =
"none";

}

}

function savePlayerName(){

const name =
playerNameInput.value.trim();

if(name===""){

alert(
"プレイヤー名を入力してください"
);

return;

}

localStorage.setItem(
  PLAYER_NAME_KEY,
  name
);

loadPlayerName();
scheduleCloudSave();
alert("保存しました");

}

const TITLE_SETS = {

  "夏草が邪魔をする":[
    "夏陰、ピアノを弾く",
    "カトレア",
    "言って。",
    "あの夏に咲け",
    "飛行",
    "靴の花火",
    "雲と幽霊"
  ],

  "負け犬にアンコールはいらない":[
    "前世",
    "負け犬にアンコールはいらない",
    "爆弾魔",
    "ヒッチコック",
    "落下",
    "準透明少年",
    "ただ君に晴れ",
    "冬眠",
    "夏、バス停、君を待つ"
  ],

  "だから僕は音楽を辞めた":[
    "8/31",
    "藍二乗",
    "八月、某、月明かり",
    "詩書きとコーヒー",
    "7/13",
    "踊ろうぜ",
    "六月は雨上がりの街を書く",
    "五月は花緑青の窓辺から",
    "夜紛い",
    "5/6",
    "パレード",
    "エルマ",
    "4/10",
    "だから僕は音楽を辞めた"
  ],

  "エルマ":[
    "車窓",
    "憂一乗",
    "夕凪、某、花惑い",
    "雨とカプチーノ",
    "湖の街",
    "神様のダンス",
    "雨晴るる",
    "歩く",
    "心に穴が空いた",
    "森の教会",
    "声",
    "エイミー",
    "海底、月明かり",
    "ノーチラス"
  ],

  "盗作":[
    "音楽泥棒の自白",
    "昼鳶",
    "春ひさぎ",
    "爆弾魔(Re-Recording)",
    "青年期、空き巣",
    "レプリカント",
    "花人局",
    "朱夏期、音楽泥棒",
    "盗作",
    "思想犯",
    "逃亡",
    "幼年期、思い出の中",
    "夜行",
    "花に亡霊"
  ],

  "創作":[
    "強盗と花束",
    "春泥棒",
    "創作",
    "風を食む",
    "嘘月"
  ],

  "二人称":[
    "早朝、郵便受け",
    "雲になる",
    "花も騒めく",
    "魔性",
    "プレイシック",
    "ポスト春",
    "太陽",
    "晴る",
    "忘れてください",
    "修羅",
    "火星人",
    "ルバート",
    "火葬",
    "アポリア",
    "へび",
    "うめき",
    "啄木鳥",
    "ヒッチコック(Re-Recording)",
    "月光浴",
    "千鳥",
    "櫂",
    "海へ"
  ]

};

// 幻燈の章。
// アルバムコンプリートとは別枠の
// 「章コンプリート」として扱い、
// 両章が揃うとアルバム「幻燈」が完成する
const CHAPTER_SETS = {

  "第1章：夏の肖像":[
    "夏の肖像",
    "都落ち",
    "ブレーメン",
    "チノカテ",
    "雪国",
    "月に吠える",
    "451",
    "パドドゥ",
    "又三郎",
    "靴の花火(Re-Recording)",
    "老人と海",
    "さよならモルテン",
    "いさな",
    "左右盲",
    "アルジャーノン"
  ],

  "第2章：踊る動物":[
    "第一夜",
    "第二夜",
    "第三夜",
    "第四夜",
    "第五夜",
    "第六夜",
    "第七夜",
    "第八夜",
    "第九夜",
    "第十夜"
  ]

};

function isChapterTitle(name){

  return Object.prototype.hasOwnProperty.call(
    CHAPTER_SETS,
    name
  );

}

// 旧称号名（夏の肖像／踊る動物）を
// 章コンプリート名へ移行する
function normalizeTitleName(name){

  if(name === "夏の肖像"){
    return "第1章：夏の肖像";
  }

  if(name === "踊る動物"){
    return "第2章：踊る動物";
  }

  return name;

}

function isAllComplete(){

  return SONGS.every(
    song => data.owned[song]
  );

}

function checkTitles(){

  const unlocked = [];

  for(const [title,songs] of Object.entries(TITLE_SETS)){

    const complete =
      songs.every(song => data.owned[song]);

    if(complete){
      unlocked.push(title);
    }
  }

  for(const [title,songs] of Object.entries(CHAPTER_SETS)){

    const complete =
      songs.every(song => data.owned[song]);

    if(complete){
      unlocked.push(title);
    }
  }

  // 両章が揃ったらアルバム「幻燈」完成
  if(
    unlocked.includes("第1章：夏の肖像") &&
    unlocked.includes("第2章：踊る動物")
  ){
    unlocked.push("幻燈");
  }

  return unlocked;
}



function renderTopSongs(){

if(!topSongs){

return;

}

topSongs.innerHTML = "";

const ranking =
Object.entries(
data.owned
)
.sort(
(a,b)=>
b[1].count-a[1].count
)
.slice(0,10);

if(ranking.length===0){

topSongs.innerHTML =
"<div class='top-song'>まだデータがありません</div>";

return;

}

ranking.forEach(
([song,info],index)=>{

const div =
document.createElement(
"div"
);

div.className =
"top-song";

div.innerHTML =

`<strong>#${index+1}</strong>
 ${song}
 (${info.count}回)`;

topSongs.appendChild(
div
);

});

}

let completeTapCount = 0;

async function showCompletePopup(){

  const popup =
  document.getElementById(
    "completePopup"
  );

  const info =
  document.getElementById(
    "completeInfo"
  );

  info.innerHTML = `

    獲得種類数<br>
    ${SONGS.length}/${SONGS.length}

    <br><br>

    全種類獲得日<br>
    ${data.completeDate}

    <br><br>

    ガチャ回数<br>
    ${data.completePulls}回

  `;

  popup.classList.remove(
    "hidden"
  );

  completeTapCount = 0;

}

function formatDotDate(iso){

  if(!iso){
    return "";
  }

  const p = String(iso).split("-");

  if(p.length !== 3){
    return iso;
  }

  return Number(p[0]) + "." +
         Number(p[1]) + "." +
         Number(p[2]);

}

// 全曲コンプリートの履歴に、
// 現在の全曲数での達成がなければ追加する
function recordCompletionIfNeeded(dateForEntry){

  if(!isAllComplete()){
    return false;
  }

  if(!Array.isArray(data.completions)){
    data.completions = [];
  }

  const exists = data.completions.some(
    c => c.songCount === SONGS.length
  );

  if(exists){
    return false;
  }

  data.completions.push({
    date:
      dateForEntry ||
      data.completeDate ||
      todayString(),
    songCount: SONGS.length,
    pulls:
      Object.values(data.owned)
        .reduce(
          (sum,s)=> sum + s.count,
          0
        )
  });

  data.completions.sort((a,b)=>{
    return a.date < b.date ? -1 : 1;
  });

  return true;

}

function renderCompleteRecord(){

  const el =
  document.getElementById(
    "completeRecord"
  );

  if(!el) return;

  const history =
    Array.isArray(data.completions)
      ? data.completions
      : [];

  if(history.length){

    el.innerHTML = history
      .map(c =>
        `<div class="complete-history-row">` +
        `${formatDotDate(c.date)}` +
        `　${c.songCount}/${c.songCount}` +
        ` コンプリート👑` +
        `</div>`
      )
      .join("");

    return;

  }

  if(data.completeDate){

    el.innerHTML = `

      👑 ${SONGS.length}曲コンプリート👑

      <br><br>

      日付：
      ${data.completeDate}

      <br><br>

      ガチャ回数：
      ${data.completePulls}回

    `;

  }else{

    el.innerHTML =
    "未達成";

  }

}

function renderTitles(){

  const titleList =
  document.getElementById("titleList");

if(!titleList) return;

saveData();

  titleList.innerHTML = "";

  const addCard = (title)=>{

    const div =
    document.createElement("div");

    div.className =
    "title-card complete-card";

    if(title.name === "幻燈"){
  div.classList.add("gento-card");
}

    if(isChapterTitle(title.name)){
  div.classList.add("chapter-card");
}

    if(title.name === "幻燈"){

  div.innerHTML = `
    <div class="gento-title">
      幻燈
    </div>

    <div class="gento-sub">
      第1章：夏の肖像
    </div>

    <div class="gento-sub">
      第2章：踊る動物
    </div>
  `;

}else{

  div.textContent =
  title.name;

}

    div.addEventListener(
      "click",
      ()=>showTitleDetail(title)
    );

    titleList.appendChild(div);

  };

  // 表示順は固定
  const TITLE_ORDER = [
    "夏草が邪魔をする",
    "負け犬にアンコールはいらない",
    "だから僕は音楽を辞めた",
    "エルマ",
    "盗作",
    "創作",
    "幻燈",
    "第1章：夏の肖像",
    "第2章：踊る動物",
    "二人称"
  ];

  const ownedMap = {};

  data.titles.forEach(t=>{
    ownedMap[t.name] = t;
  });

  // 全称号を順番に並べ、
  // 未開放は「???」で表示する。
  // 両章が揃って幻燈が完成したら、
  // 章カードは幻燈に統合され消える
  const gentoOwned = !!ownedMap["幻燈"];

  TITLE_ORDER.forEach(name=>{

    if(isChapterTitle(name) && gentoOwned){
      return;
    }

    if(ownedMap[name]){

      addCard(ownedMap[name]);

    }else{

      const div =
      document.createElement("div");

      div.className =
      "title-card locked-card";

      div.textContent = "???";

      titleList.appendChild(div);

    }

  });

  // 順序リストにない称号は末尾に
  // （幻燈完成後の章コンプリートは除く）
  data.titles.forEach(t=>{

    if(
      !TITLE_ORDER.includes(t.name) &&
      !(isChapterTitle(t.name) && gentoOwned)
    ){
      addCard(t);
    }

  });

}

const completePopup =
document.getElementById("completePopup");

if(completePopup){

  completePopup.addEventListener(
    "click",
    ()=>{

      completeTapCount++;

      if(completeTapCount >= 2){

        completePopup.classList.add(
          "hidden"
        );

      }

    }
  );

}

function getAlbumCompleteDate(
  songs
){

  let latest = "";

  songs.forEach(song=>{

    const owned =
    data.owned[song];

    if(!owned) return;

    if(
      !latest ||
      owned.firstDate > latest
    ){
      latest =
      owned.firstDate;
    }

  });

  return latest;

}

function showTitleDetail(title){

  detailTitle.textContent =
  title.name;

  let completeDate =
  title.date;

  if(!completeDate){

  if(title.name==="幻燈"){

    completeDate =
    getGentoDate();

  }else{

    const songs =
    TITLE_SETS[title.name] ||
    CHAPTER_SETS[title.name];

    if(songs){

      completeDate =
      getAlbumCompleteDate(
        songs
      );

    }

  }

}

  const kindLabel =
    isChapterTitle(title.name)
      ? "章コンプリート"
      : "アルバム完成";

  detailBody.innerHTML = `
    ${kindLabel}<br><br>

    完成日時：
    ${completeDate || "不明"}
  `;

  modal.classList.remove(
    "hidden"
  );

}


function getGentoDate(){

  const natsu =
  getAlbumCompleteDate(
    CHAPTER_SETS["第1章：夏の肖像"]
  );

  const odoru =
  getAlbumCompleteDate(
    CHAPTER_SETS["第2章：踊る動物"]
  );

  if(!natsu) return odoru;
  if(!odoru) return natsu;

  return natsu > odoru
    ? natsu
    : odoru;

}

async function showTitleUnlock(title){

  const popup =
  document.getElementById(
    "titleUnlock"
  );

  const titleName =
  document.getElementById(
    "titleUnlockName"
  );

  const titleLabel =
  document.getElementById(
    "titleUnlockLabel"
  );

  if(titleLabel){
    titleLabel.textContent =
      isChapterTitle(title)
        ? "COMPLETE"
        : "ALBUM COMPLETE";
  }

  titleName.textContent =
    isChapterTitle(title)
      ? `${title} コンプリート！`
      : `${title} 完成！`;

  popup.classList.remove(
    "hidden"
  );

  if(title === "幻燈"){

    document.body.classList.add(
      "moon-mode"
    );

  }

  await sleep(3000);

  popup.classList.add(
    "hidden"
  );

  document.body.classList.remove(
    "moon-mode"
  );

  await sleep(500);

}

async function showSongAnimation(song){

const card =
document.createElement("div");

card.className =
"paper-card";

const grid =
document.createElement("div");

grid.className =
"paper-grid";

for(let i=0;i<30;i++){

const cell =
document.createElement("div");

cell.className =
"paper-cell";

grid.appendChild(cell);

}

card.appendChild(grid);

const result =
document.createElement("div");

result.className =
"song-result";

card.appendChild(result);

animationArea.appendChild(card);

playSongEffect(song);

const cells =
grid.querySelectorAll(".paper-cell");

for(let i=0;i<song.length;i++){

if(i >= cells.length) break;

cells[i].textContent =
song[i];

await sleep(80);

}

let isNew = false;

if(!data.owned[song]){

data.owned[song] = {

count:1,
firstDate:todayString()

};

isNew = true;

}else{

data.owned[song].count++;

}

if(isNew){

result.innerHTML =
`${song}<br><span class="new-song">初獲得</span>`;

}else{

result.innerHTML =
`${song}<br><span class="owned-song">所持済み</span>`;

}

}

async function runGacha(){

  if(data.lastDate !== todayString()){
    data.lastDate = todayString();
    data.dailyCount = 0;
  }

  // 1日20回制限（デバッグモードでは無制限）
  if(!DEBUG_MODE && data.dailyCount >= 20){
    updateStatus();
    return;
  }

  data.dailyCount++;
  saveData();
  updateStatus();

  animationArea.innerHTML = "";

  const song = randomSong();

await showSongAnimation(song);

renderCompleteRecord();
  
  const oldTitles =
data.titles.map(
t => t.name
);

const titles =
checkTitles();

const newTitles =
titles.filter(
title =>
!oldTitles.includes(title)
);

newTitles.sort((a,b)=>{

  if(a === "幻燈") return 1;

  if(b === "幻燈") return -1;

  return 0;

});

for(const title of newTitles){

  data.titles.push({
    name:title.replace(" 完成",""),
    date:todayString()
  });

}

if(
  isAllComplete()
  &&
  !data.completeDate
){

  data.completeDate =
  todayString();

  data.completePulls =
  Object.values(data.owned)
  .reduce(
    (sum,song)=>
    sum + song.count,
    0
  );

  saveData();

  await showCompletePopup();

}

recordCompletionIfNeeded(todayString());

saveData();

for(const title of newTitles){

  await showTitleUnlock(title);

}

renderCollection();

renderTitles();
  
}

function renderCollection(mode="all"){

collectionGrid.innerHTML = "";

SONGS.forEach(song=>{

const owned =
data.owned[song];
  
if(
mode==="owned"
&&
!owned
){

return;

}

if(
mode==="missing"
&&
owned
){

return;

}

const card =
document.createElement("div");

card.className =
"song-card";

if(!owned){

card.classList.add(
"missing"
);

}

if(owned){

card.innerHTML =

`<div class="song-name">
${song}

</div>

<div class="song-count">
所持回数:
${owned.count}
</div>`;

}else{

card.innerHTML =

`<div class="song-name">
未取得

</div>

<div class="song-count">
？？？
</div>`;

}

card.addEventListener(
"click",
()=>showDetail(song)
);

collectionGrid.appendChild(
card
);

});

updateStatus();
renderTopSongs();

}

function showDetail(song){

detailTitle.textContent =
song;

const owned =
data.owned[song];

if(!owned){

detailBody.innerHTML =

`未取得です`;

}else{

detailBody.innerHTML =

`
初獲得日:
${owned.firstDate} <br><br>

所持回数:
${owned.count}
回
`;

}

modal.classList.remove(
"hidden"
);

}

closeModal.addEventListener(
"click",
()=>{

modal.classList.add(
"hidden"
);

}
);

modal.addEventListener(
"click",
(e)=>{

if(e.target===modal){

modal.classList.add(
"hidden"
);

}

}
);

const collectionBody =
document.getElementById(
"collectionBody"
);

const toggleCollectionBtn =
document.getElementById(
"toggleCollectionBtn"
);

toggleCollectionBtn.addEventListener(
"click",
()=>{

  const closed =
  collectionBody.classList.toggle(
    "closed"
  );

  toggleCollectionBtn.textContent =
  closed
    ? "図鑑を開く ▼"
    : "図鑑を閉じる ▲";

}
);

document
.getElementById(
"showAllBtn"
)
.addEventListener(
"click",
()=>renderCollection("all")
);

document
.getElementById(
"showOwnedBtn"
)
.addEventListener(
"click",
()=>renderCollection("owned")
);

document
.getElementById(
"showMissingBtn"
)
.addEventListener(
"click",
()=>renderCollection("missing")
);

gachaBtn.addEventListener(
"click",
runGacha
);

loadPlayerName();

saveNameBtn.addEventListener(
"click",
savePlayerName
);

updateStatus();

renderCollection();

renderTopSongs();

renderTitles();

renderCompleteRecord();

/* ==============================
   サーバー保存（Firebase）
   - データ本体はFirestoreに自動保存
   - 引き継ぎIDで別環境から復元できる
   - Firebaseに繋がらない場合はローカルのみで動作
   ============================== */

const firebaseConfig = {
  apiKey: "AIzaSyD8OALkj7uiV0-Q0Lp0jB_ma1Jf5W9q0C8",
  authDomain: "yorushika-gacha.firebaseapp.com",
  projectId: "yorushika-gacha",
  storageBucket: "yorushika-gacha.firebasestorage.app",
  messagingSenderId: "562343730196",
  appId: "1:562343730196:web:33d0cf099abf3d8ff21b01"
};

function scheduleCloudSave(){

  if(!cloudReady){
    return;
  }

  if(cloudSaveTimer){
    clearTimeout(cloudSaveTimer);
  }

  cloudSaveTimer = setTimeout(
    cloudSave,
    800
  );

}

function cloudSave(){

  if(!cloudReady || !cloudDb || !cloudUid){
    return;
  }

  const payload = {
    dataJson: JSON.stringify(data),
    playerName:
      localStorage.getItem(PLAYER_NAME_KEY) || "",
    updatedAt:
      firebase.firestore.FieldValue.serverTimestamp()
  };

  cloudDb
    .collection("players")
    .doc(cloudUid)
    .set(payload)
    .then(()=>{
      maybeRegisterCompletion();
    })
    .catch(()=>{});

}

let completionRegisteredKey = "";

function maybeRegisterCompletion(){

  if(!cloudReady || !cloudDb || !cloudUid){
    return;
  }

  if(!isAllComplete()){
    return;
  }

  const entry = (data.completions || []).find(
    c => c.songCount === SONGS.length
  );

  if(!entry){
    return;
  }

  const key =
    entry.date + "/" +
    entry.pulls + "/" +
    SONGS.length + "/" +
    (localStorage.getItem(PLAYER_NAME_KEY) || "");

  if(completionRegisteredKey === key){
    return;
  }

  completionRegisteredKey = key;

  cloudDb
    .collection("completions")
    .doc(cloudUid)
    .set({
      playerName:
        localStorage.getItem(PLAYER_NAME_KEY) || "",
      completeDate: entry.date,
      completePulls: entry.pulls,
      songCount: SONGS.length,
      updatedAt:
        firebase.firestore.FieldValue.serverTimestamp()
    })
    .then(()=>{
      loadRanking();
    })
    .catch(()=>{});

}

function loadRanking(){

  const el =
    document.getElementById("rankingList");

  if(!el){
    return;
  }

  if(!cloudReady || !cloudDb){
    el.innerHTML =
      "<div class='ranking-row'>サーバー接続後に表示されます</div>";
    return;
  }

  cloudDb
    .collection("completions")
    .get()
    .then(snapshot=>{

      const rows = [];

      snapshot.forEach(doc=>{

        const d = doc.data();

        // 現在の全曲数で達成した記録だけが対象。
        // 新曲が追加されると自動的にリセットされる
        if(d.songCount === SONGS.length){
          rows.push(d);
        }

      });

      rows.sort((a,b)=>{

        if(a.completeDate !== b.completeDate){
          return a.completeDate < b.completeDate
            ? -1
            : 1;
        }

        return (a.completePulls || 0) -
               (b.completePulls || 0);

      });

      if(rows.length === 0){
        el.innerHTML =
          "<div class='ranking-row'>まだ達成者はいません</div>";
        return;
      }

      el.innerHTML = "";

      rows.slice(0,50).forEach((d,i)=>{

        const div =
          document.createElement("div");

        div.className = "ranking-row";

        div.innerHTML =
          `<strong>#${i+1}</strong> ` +
          `${d.playerName || "名無し"}` +
          `<br>達成日：${d.completeDate}` +
          `／ガチャ回数：${d.completePulls}回`;

        el.appendChild(div);

      });

    })
    .catch(()=>{
      el.innerHTML =
        "<div class='ranking-row'>読み込みに失敗しました</div>";
    });

}

function mergeData(local, remote){

  if(!remote){
    return local;
  }

  if(!local){
    return remote;
  }

  const merged = {
    owned: {},
    titles: [],
    lastDate: local.lastDate || "",
    dailyCount: local.dailyCount || 0,
    completeDate: null,
    completePulls: null,
    completions: []
  };

  const songNames = new Set([
    ...Object.keys(local.owned || {}),
    ...Object.keys(remote.owned || {})
  ]);

  songNames.forEach(song=>{

    const l = (local.owned || {})[song];
    const r = (remote.owned || {})[song];

    if(l && r){
      merged.owned[song] = {
        count: Math.max(l.count, r.count),
        firstDate:
          (l.firstDate < r.firstDate)
            ? l.firstDate
            : r.firstDate
      };
    }else{
      merged.owned[song] = l || r;
    }

  });

  const titleMap = {};

  [...(local.titles || []), ...(remote.titles || [])]
    .forEach(t=>{
      if(t && t.name){
        if(
          !titleMap[t.name] ||
          (t.date && titleMap[t.name].date &&
           t.date < titleMap[t.name].date)
        ){
          titleMap[t.name] = t;
        }
      }
    });

  merged.titles = Object.values(titleMap);

  if(
    remote.lastDate &&
    remote.lastDate > merged.lastDate
  ){
    merged.lastDate = remote.lastDate;
    merged.dailyCount = remote.dailyCount || 0;
  }

  const dates = [
    local.completeDate,
    remote.completeDate
  ].filter(Boolean).sort();

  if(dates.length){
    merged.completeDate = dates[0];
    merged.completePulls =
      Object.values(merged.owned)
        .reduce((sum, s)=> sum + s.count, 0);
  }

  const compMap = {};

  [...(local.completions || []),
   ...(remote.completions || [])]
    .forEach(c=>{
      if(c && c.songCount){
        if(
          !compMap[c.songCount] ||
          c.date < compMap[c.songCount].date
        ){
          compMap[c.songCount] = c;
        }
      }
    });

  merged.completions =
    Object.values(compMap)
      .sort((a,b)=> a.date < b.date ? -1 : 1);

  return merged;

}

function applyData(newData){

  data = newData;

  if(Array.isArray(data.titles)){

    const titleMap = {};

    data.titles.forEach(t=>{

      if(t && t.name){

        t.name =
          normalizeTitleName(t.name);

        if(!titleMap[t.name]){
          titleMap[t.name] = t;
        }

      }

    });

    data.titles =
      Object.values(titleMap);

  }

  if(!Array.isArray(data.completions)){
    data.completions = [];
  }

  recordCompletionIfNeeded(data.completeDate);

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(data)
  );

  updateStatus();
  renderCollection();
  renderTopSongs();
  renderTitles();
  renderCompleteRecord();

}

function startCloudSync(){

  // デバッグモードでは本番データに
  // 一切触れない
  if(DEBUG_MODE){
    return;
  }

  if(typeof firebase === "undefined"){
    return;
  }

  try{

    firebase.initializeApp(firebaseConfig);

    cloudDb = firebase.firestore();

    firebase.auth().onAuthStateChanged(user=>{

      if(!user){

        firebase.auth()
          .signInAnonymously()
          .catch(()=>{});

        return;

      }

      cloudUid = user.uid;
      cloudReady = true;

      const transferIdEl =
        document.getElementById("transferId");

      if(transferIdEl){
        transferIdEl.textContent =
          `引き継ぎID：${cloudUid}`;
      }

      cloudDb
        .collection("players")
        .doc(cloudUid)
        .get()
        .then(doc=>{

          if(doc.exists){

            const remote = JSON.parse(
              doc.data().dataJson || "null"
            );

            const remoteName =
              doc.data().playerName || "";

            if(
              remoteName &&
              !localStorage.getItem(PLAYER_NAME_KEY)
            ){
              localStorage.setItem(
                PLAYER_NAME_KEY,
                remoteName
              );
              loadPlayerName();
            }

            const localOwned =
              Object.keys(data.owned || {}).length;

            const remoteOwned =
              remote
                ? Object.keys(remote.owned || {}).length
                : 0;

            if(remoteOwned > 0 && localOwned === 0){
              applyData(remote);
            }else if(
              remoteOwned > 0 &&
              JSON.stringify(remote) !== JSON.stringify(data)
            ){
              applyData(mergeData(data, remote));
            }

          }

          cloudSave();

          loadRanking();

        })
        .catch(()=>{});

    });

  }catch(e){
    // Firebaseが使えない環境ではローカルのみで続行
  }

}

const transferBtn =
document.getElementById("transferBtn");

if(transferBtn){

  transferBtn.addEventListener(
    "click",
    ()=>{

      const input =
        document.getElementById("transferInput");

      const targetId =
        (input.value || "").trim();

      if(!targetId){
        alert("引き継ぎIDを入力してください");
        return;
      }

      if(!cloudReady || !cloudDb){
        alert("サーバーに接続できていません。通信環境を確認してください");
        return;
      }

      if(targetId === cloudUid){
        alert("このIDは現在のデータと同じです");
        return;
      }

      cloudDb
        .collection("players")
        .doc(targetId)
        .get()
        .then(doc=>{

          if(!doc.exists){
            alert("その引き継ぎIDのデータが見つかりませんでした");
            return;
          }

          const remote = JSON.parse(
            doc.data().dataJson || "null"
          );

          if(!remote){
            alert("データの読み込みに失敗しました");
            return;
          }

          applyData(mergeData(data, remote));

          cloudSave();

          alert("引き継ぎが完了しました");

        })
        .catch(()=>{
          alert("引き継ぎに失敗しました。通信環境を確認してください");
        });

    }
  );

}

startCloudSync();
