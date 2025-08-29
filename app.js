
// Minimal state
const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>Array.from(root.querySelectorAll(s));
const state = {
  players: [],
  avatars: {},
  mode: 'Soft',
  game: null,
  idx: 0,
  timerSec: 90,
  timerId: null,
  deckPurple: [],
  lastCard: null,
  refuseBase: {Soft:[2,3,4], Hot:[3,4,5], Spicy:[4,5,6], Ultra:[5,6,7]}
};

const EMOJIS = ["😎","🤪","🤠","🤡","🥳","😈","👻","🦄","🐸","🐼","🐯","🦊","🐵","🐙","🐲"];

// --- Splash ---
const splash = $("#splash");
const enterBtn = $("#enterBtn");
let splashTimeout;
function hideSplash() {
  splash.classList.add("hide");
  setTimeout(()=>{
    splash.style.display="none";
    $("#topbar").classList.remove("hidden");
    showPage("page-players");
  }, 400);
}
enterBtn.addEventListener("click", hideSplash);
splashTimeout = setTimeout(hideSplash, 1600);

// --- Pages ---
const pages = ["page-players","page-mode","page-games","page-play"];
let pageStack = ["page-players"];
function showPage(id){
  pages.forEach(p => $("#"+p).classList.remove("active"));
  $("#"+id).classList.add("active");
  $("#title").textContent = {
    "page-players":"Joueurs",
    "page-mode":"Ambiance",
    "page-games":"Jeux",
    "page-play":"À toi de jouer"
  }[id] || "";
  if (id==="page-players") $("#backBtn").style.visibility="hidden"; else $("#backBtn").style.visibility="visible";
  if (pageStack[pageStack.length-1]!==id) pageStack.push(id);
}

$("#backBtn").addEventListener("click", ()=>{
  if (pageStack.length>1){
    pageStack.pop();
    const prev = pageStack[pageStack.length-1];
    showPage(prev);
  }
});

// --- Music ---
const bgm = $("#bgm");
const sfxWin = $("#sfxWin");
$("#musicBtn").addEventListener("click", ()=>{
  if (bgm.paused){ bgm.volume=0.3; bgm.play(); toast("Musique ▶︎"); }
  else { bgm.pause(); toast("Musique ⏸"); }
});

// Theme
const themes = ["theme-neon","theme-tropical","theme-gold"];
let tIdx = 0;
$("#themeBtn").addEventListener("click", ()=>{
  document.body.classList.remove(...themes);
  tIdx = (tIdx+1)%themes.length;
  document.body.classList.add(themes[tIdx]);
  toast(["Néon","Tropical","Gold"][tIdx]);
});

// --- Players ---
$("#addPlayer").addEventListener("click", ()=>{
  const inp = $("#playerName");
  const name = inp.value.trim();
  if(!name) return toast("Prénom ?");
  if(state.players.length>=12) return toast("Max 12 joueurs");
  state.players.push(name);
  state.avatars[name] = EMOJIS[Math.floor(Math.random()*EMOJIS.length)];
  inp.value="";
  renderPlayers();
});
$("#playerName").addEventListener("keydown",(e)=>{ if(e.key==="Enter") $("#addPlayer").click(); });

function renderPlayers(){
  const wrap = $("#playersList"); wrap.innerHTML="";
  state.players.forEach(p=>{
    const chip = document.createElement("div");
    chip.className="chip";
    const av = document.createElement("span");
    av.className="avatar";
    av.textContent = state.avatars[p] || "🙂";
    av.addEventListener("click",()=>{
      state.avatars[p] = EMOJIS[Math.floor(Math.random()*EMOJIS.length)];
      renderPlayers();
    });
    const label = document.createElement("span");
    label.textContent = p;
    const del = document.createElement("button");
    del.className="icon-btn"; del.textContent="✕";
    del.onclick = ()=>{ state.players = state.players.filter(x=>x!==p); renderPlayers(); };
    chip.append(av,label,del);
    wrap.appendChild(chip);
  });
}

$("#continueToMode").addEventListener("click", ()=>{
  if(state.players.length<2) return toast("Ajoute au moins 2 joueurs");
  showPage("page-mode");
});

// --- Mode ---
$$(".card-mode").forEach(btn=>{
  btn.addEventListener("click",()=>{
    $$(".card-mode").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    state.mode = btn.dataset.mode;
  });
});
$("#shotTimer").addEventListener("input",(e)=>{ state.timerSec=+e.target.value; $("#shotVal").textContent=e.target.value; });
$("#continueToGames").addEventListener("click", ()=> showPage("page-games"));

// --- Game select ---
$$(".game-card").forEach(card=>{
  card.addEventListener("click",()=>{
    state.game = card.dataset.game;
    startGame();
  });
});

// --- Game Data (packs) ---
const TRUTH = [
  "As-tu déjà fantasmé sur quelqu'un ici ?",
  "Quel est ton plus gros secret en soirée ?",
  "Raconte ta plus grosse honte…",
  "Qui ici t'attire le plus ?",
  "Quelle est ta limite absolue en jeu ?",
  "As-tu déjà menti pour embrasser quelqu'un ?",
  "Avoue un DM que tu regrettes d'avoir envoyé.",
  "Ton plus gros craquage Amazon à minuit ?",
  "La chose la plus spicy que tu aies faite cet été ?",
  "Qui est ton partenaire de crime idéal ici ?"
];
const DARE = [
  "Fais un compliment irrésistible à {p}.",
  "Regarde {p} dans les yeux et ne cligne pas pendant 10s.",
  "Danse 7 secondes comme si c'était la finale.",
  "Envoie un emoji 🔥 à la dernière personne DM.",
  "Fais une imitation de {p}.",
  "Fais 10 squats en gardant le contact visuel avec {p}.",
  "Donne un surnom à {p} et garde-le 1 tour.",
  "Chuchote un secret (inoffensif) à {p}.",
  "Écris un compliment à {p} sur ton téléphone et montre-le.",
  "Tape un toast de 5 mots avec {p}."
];
const NEVER = [
  "Je n'ai jamais embrassé quelqu'un en soirée.",
  "Je n'ai jamais stalké un ex.",
  "Je n'ai jamais menti sur mon âge.",
  "Je n'ai jamais envoyé un message après minuit que je regrette.",
  "Je n'ai jamais eu un crush au travail/école.",
  "Je n'ai jamais dormi chez quelqu'un rencontré le jour-même.",
  "Je n'ai jamais trompé à un jeu de société.",
  "Je n'ai jamais chanté au karaoké.",
  "Je n'ai jamais fait semblant d'oublier un prénom.",
  "Je n'ai jamais eu un date catastrophique."
];

// --- Purple (52 cards) ---
const SUITS = ["S","H","D","C"];
const RANKS = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
function genDeck(){
  const deck=[];
  for (const s of SUITS){
    for (const r of RANKS){
      deck.push({r,s,color:(s==="H"||s==="D")?"red":"black", file:`card_${r}_${s}.svg`});
    }
  }
  // Shuffle
  for (let i=deck.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}

// --- Start game ---
function startGame(){
  showPage("page-play");
  state.idx = 0;
  $("#turnLabel").textContent = `Tour: ${state.players[0]}`;
  $("#timerLabel").textContent = `Shot dans ${state.timerSec}s`;
  startShotTimer();
  renderPlay();
}

function startShotTimer(){
  if (state.timerId) clearInterval(state.timerId);
  let left = state.timerSec;
  $("#timerLabel").textContent = `Shot dans ${left}s`;
  state.timerId = setInterval(()=>{
    left--;
    $("#timerLabel").textContent = `Shot dans ${left}s`;
    if(left<=0){
      toast("Shot Time ! 🥃");
      left = state.timerSec;
    }
  },1000);
}

function currentPlayer(){ return state.players[state.idx % state.players.length]; }
function nextTurn(){ state.idx = (state.idx+1)%state.players.length; $("#turnLabel").textContent=`Tour: ${currentPlayer()}`; }

function renderPlay(){
  const t = $("#table");
  t.innerHTML = "";
  if(state.game==="truthdare"){
    const wrap = document.createElement("div");
    wrap.className="prompt";
    const pickTruth = document.createElement("button"); pickTruth.className="btn"; pickTruth.textContent="Vérité";
    const pickDare = document.createElement("button"); pickDare.className="btn danger"; pickDare.textContent="Action";
    const text = document.createElement("div"); text.style.marginTop="12px";
    const randP = ()=> state.players[Math.floor(Math.random()*state.players.length)];
    pickTruth.onclick = ()=>{
      const q = TRUTH[Math.floor(Math.random()*TRUTH.length)];
      text.textContent = `${currentPlayer()}, ${q}`;
    };
    pickDare.onclick = ()=>{
      const q = DARE[Math.floor(Math.random()*DARE.length)].replace("{p}", randP());
      text.textContent = `${currentPlayer()}, ${q}`;
    };
    wrap.append(pickTruth,pickDare,text);
    t.appendChild(wrap);
  } else if (state.game==="haveiever"){
    const wrap = document.createElement("div"); wrap.className="prompt";
    const btn = document.createElement("button"); btn.className="btn primary"; btn.textContent="Nouvelle carte";
    const text = document.createElement("div"); text.style.marginTop="12px";
    btn.onclick = ()=>{
      const q = NEVER[Math.floor(Math.random()*NEVER.length)];
      text.textContent = q + " → ceux qui l'ont fait boivent";
    };
    wrap.append(btn,text); t.appendChild(wrap);
  } else if (state.game==="purple"){
    // ensure deck
    state.deckPurple = genDeck();
    const zone = document.createElement("div");
    const card = document.createElement("div");
    card.className="card3d";
    const front = document.createElement("div"); front.className="card-face front";
    const back = document.createElement("div"); back.className="card-face back";
    back.style.backgroundImage = "url('card_back.svg')";
    back.style.backgroundSize = "cover";
    front.innerHTML = "<img id='cardImg' src='' alt='' style='width:100%;height:100%;border-radius:14px'/>";
    card.append(front, back);
    zone.append(card);

    const btnDraw = document.createElement("button"); btnDraw.className="btn primary"; btnDraw.textContent="Tirer";
    btnDraw.style.marginTop="14px";

    const info = document.createElement("div"); info.style.marginTop="8px"; info.className="prompt";

    let locked=false;
    btnDraw.onclick = ()=>{
      if(locked) return;
      locked=true;
      card.classList.remove("flip");
      setTimeout(()=>{
        const c = state.deckPurple.pop();
        if(!c){ toast("Plus de cartes, mélange…"); state.deckPurple = genDeck(); }
        const cc = c || state.deckPurple.pop();
        $("#cardImg").src = cc.file;
        state.lastCard = cc;
        setTimeout(()=>{
          card.classList.add("flip");
          info.textContent = (cc.color==="red" ? "Rouge → tout le monde boit 1" : "Noir → distribue 1");
          sfxWin.currentTime=0; sfxWin.play().catch(()=>{});
          locked=false;
        },120);
      },60);
    };

    zone.append(btnDraw, info);
    t.appendChild(zone);
  }

  // controls
  $("#btnPrev").onclick = ()=>{
    // back to game select
    showPage("page-games");
  };
  $("#btnNext").onclick = ()=>{
    nextTurn();
    toast(`À ${currentPlayer()} !`);
  };
  $("#btnRefuse").onclick = ()=>{
    const mult = [2,3,4]; // minimal range
    const val = mult[Math.floor(Math.random()*mult.length)];
    toast(`${currentPlayer()} refuse → ${val} gorgées`);
    nextTurn();
  };
}

// --- Toast ---
let toastTimer=null;
function toast(msg){
  const t=$("#toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove("show"),1800);
}

// Register SW
if ('serviceWorker' in navigator){
  navigator.serviceWorker.register('sw.js');
}

// Back button (hardware iOS not available; we keep in-app stack)
