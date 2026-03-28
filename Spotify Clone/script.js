/* ==========
   Mini Spotify Clone with Generated Dummy Audio (WAV)
   ========== */

// ---------- Data
const PLAYLISTS = [
  {
    id: "p1",
    title: "Lo-Fi Focus",
    desc: "Chilled beats to help you study and stay focused.",
    cover: coverGradient("#9b5de5","#00f5d4"),
    tracks: [
      t("Midnight Notes","DJ Ayan", 142, 440),
      t("Coffee & Code","LoLoop", 168, 330),
      t("Pixel Dreams","Nappo", 152, 392),
      t("Soft Sunset","Eunoia", 176, 262)
    ]
  },
  {
    id: "p2",
    title: "Feel-Good Hits",
    desc: "Upbeat vibes to brighten your day.",
    cover: coverGradient("#f15bb5","#fee440"),
    tracks: [
      t("Shine On","NovaWave", 150, 523),
      t("Bubble Run","Aurora", 165, 587),
      t("Candy Roads","PopLab", 141, 659),
      t("Sunny Walk","Yumiko", 172, 494)
    ]
  },
  {
    id: "p3",
    title: "Deep Chill",
    desc: "Ambient textures and slow motion soundscapes.",
    cover: coverGradient("#2ec4b6","#cbf3f0"),
    tracks: [
      t("Blue Mist","Calma", 190, 220),
      t("Drift","Echo", 210, 277),
      t("Haze","Nimbus", 205, 247),
      t("Dawn Glass","Serein", 198, 233)
    ]
  }
];
// helper to create track
function t(title, artist, dur, freq){ return { id: crypto.randomUUID(), title, artist, duration: dur, frequency: freq, url: null }; }

// ---------- DOM refs
const views = {
  home: document.getElementById("view-home"),
  search: document.getElementById("view-search"),
  library: document.getElementById("view-library"),
  playlist: document.getElementById("view-playlist"),
};
const featuredGrid = document.getElementById("featuredGrid");
const mixRow = document.getElementById("mixRow");
const libraryGrid = document.getElementById("libraryGrid");
const miniPlaylists = document.getElementById("miniPlaylists");
const searchBar = document.getElementById("searchBar");
const searchInput = document.getElementById("searchInput");
const searchInputAlt = document.getElementById("searchInputAlt");
const searchResults = document.getElementById("searchResults");

// playlist view
const playlistCover = document.getElementById("playlistCover");
const playlistTitle = document.getElementById("playlistTitle");
const playlistDesc = document.getElementById("playlistDesc");
const trackList = document.getElementById("trackList");
const playlistPlay = document.getElementById("playlistPlay");

// player
const npCover = document.getElementById("npCover");
const npTitle = document.getElementById("npTitle");
const npArtist = document.getElementById("npArtist");
const playBtn = document.getElementById("playBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const shuffleBtn = document.getElementById("shuffleBtn");
const repeatBtn = document.getElementById("repeatBtn");
const volBar = document.getElementById("volBar");
const seekBar = document.getElementById("seekBar");
const curTime = document.getElementById("curTime");
const durTime = document.getElementById("durTime");

// nav
const navBtns = document.querySelectorAll(".nav-btn");
const backBtn = document.getElementById("backBtn");
const fwdBtn = document.getElementById("fwdBtn");

// ---------- State
let historyStack = ["home"];
let historyIndex = 0;

let currentPlaylist = null;
let queue = [];
let indexInQueue = -1;
let isPlaying = false;
let isShuffle = false;
let repeatMode = "off"; // off | one | all

// audio element fed by generated WAV blob URLs
const audio = new Audio();
audio.crossOrigin = "anonymous";

// volume
audio.volume = parseFloat(volBar.value);

// ---------- UI builders
function renderAll(){
  // home & library cards
  [featuredGrid, libraryGrid].forEach(container=>{
    container.innerHTML = "";
    PLAYLISTS.forEach(pl=>{
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <img src="${pl.cover}" alt="${pl.title}">
        <div class="title">${pl.title}</div>
        <div class="subtitle">${pl.desc}</div>`;
      card.addEventListener("click", ()=>openPlaylist(pl.id));
      container.appendChild(card);
    });
  });

  // mixes row (fake)
  mixRow.innerHTML = "";
  ["Daily Mix 1", "Daily Mix 2", "Chill Mix", "Coding Mix"].forEach((name,i)=>{
    const el = document.createElement("div");
    el.className = "mix";
    el.innerHTML = `<div class="tag">Personalized</div><div class="title">${name}</div><div class="subtitle muted">A blend of your favorites</div>`;
    mixRow.appendChild(el);
  });

  // mini playlist buttons
  miniPlaylists.innerHTML = "";
  PLAYLISTS.forEach(pl=>{
    const b = document.createElement("button");
    b.textContent = pl.title;
    b.addEventListener("click",()=>openPlaylist(pl.id));
    miniPlaylists.appendChild(b);
  });

  // search list base
  fillSearchResults("");
}
renderAll();

// ---------- Navigation
function switchView(id){
  Object.values(views).forEach(v=>v.classList.remove("active"));
  const key = `view-${id}`;
  const el = document.getElementById(key);
  if(el){ el.classList.add("active"); }

  navBtns.forEach(b=>b.classList.toggle("active", b.dataset.view === id));
  // show search bar only on search view
  searchBar.hidden = (id !== "search");
}

navBtns.forEach(b=>{
  b.addEventListener("click", ()=>{
    const view = b.dataset.view;
    if(historyStack[historyIndex] !== view){
      historyStack = historyStack.slice(0, historyIndex+1);
      historyStack.push(view);
      historyIndex++;
    }
    switchView(view);
  });
});
backBtn.addEventListener("click", ()=>{
  if(historyIndex>0){ historyIndex--; switchView(historyStack[historyIndex]); }
});
fwdBtn.addEventListener("click", ()=>{
  if(historyIndex<historyStack.length-1){ historyIndex++; switchView(historyStack[historyIndex]); }
});

// ---------- Playlist open
function openPlaylist(id){
  const pl = PLAYLISTS.find(p=>p.id===id);
  if(!pl) return;
  currentPlaylist = pl;
  playlistCover.src = pl.cover;
  playlistTitle.textContent = pl.title;
  playlistDesc.textContent = pl.desc;
  trackList.innerHTML = "";

  pl.tracks.forEach((tr, i)=>{
    const li = document.createElement("li");
    li.className = "track";
    li.innerHTML = `
      <button class="play">${i===indexInQueue && isPlaying ? "⏸" : "▶"}</button>
      <div class="meta"><div class="title">${tr.title}</div><div class="artist">${tr.artist}</div></div>
      <div class="dur">${fmtTime(tr.duration)}</div>
    `;
    li.querySelector(".play").addEventListener("click", ()=>{
      startQueue(pl, i);
    });
    trackList.appendChild(li);
  });

  pushHistory("playlist");
  switchView("playlist");
}
playlistPlay.addEventListener("click", ()=>{
  if(currentPlaylist){ startQueue(currentPlaylist, 0); }
});

function pushHistory(view){
  if(historyStack[historyIndex] !== view){
    historyStack = historyStack.slice(0, historyIndex+1);
    historyStack.push(view);
    historyIndex++;
  }
}

// ---------- Search
function fillSearchResults(query){
  const q = query.toLowerCase();
  const all = PLAYLISTS.flatMap(p=>p.tracks.map(t=>({...t, pl:p})));
  const filtered = all.filter(x => x.title.toLowerCase().includes(q) || x.artist.toLowerCase().includes(q) || x.pl.title.toLowerCase().includes(q));
  searchResults.innerHTML = "";
  filtered.forEach((x)=>{
    const li = document.createElement("li");
    li.className = "track";
    li.innerHTML=`
      <button class="play">▶</button>
      <div class="meta"><div class="title">${x.title}</div><div class="artist">${x.artist} • ${x.pl.title}</div></div>
      <div class="dur">${fmtTime(x.duration)}</div>
    `;
    li.addEventListener("click", ()=>{ startQueue(x.pl, x.pl.tracks.findIndex(t=>t.id===x.id)); });
    searchResults.appendChild(li);
  });
}
searchInput?.addEventListener("input", e=> fillSearchResults(e.target.value));
searchInputAlt?.addEventListener("input", e=> fillSearchResults(e.target.value));

// ---------- Player logic
playBtn.addEventListener("click", ()=>{ if(indexInQueue<0){ // nothing yet
    const firstPL = PLAYLISTS[0]; startQueue(firstPL,0);
  } else {
    togglePlay();
  }
});
prevBtn.addEventListener("click", playPrev);
nextBtn.addEventListener("click", playNext);
shuffleBtn.addEventListener("click", ()=>{ isShuffle = !isShuffle; flash(shuffleBtn, isShuffle); });
repeatBtn.addEventListener("click", ()=>{
  repeatMode = repeatMode==="off" ? "all" : repeatMode==="all" ? "one" : "off";
  repeatBtn.textContent = repeatMode==="one" ? "🔂" : "🔁";
  flash(repeatBtn, repeatMode!=="off");
});
volBar.addEventListener("input", e=> audio.volume = parseFloat(e.target.value));
seekBar.addEventListener("input", e=>{
  if(!audio.duration) return;
  const pct = parseFloat(e.target.value)/100;
  audio.currentTime = audio.duration * pct;
});

audio.addEventListener("timeupdate", ()=>{
  if(!audio.duration) return;
  seekBar.value = ((audio.currentTime / audio.duration) * 100) || 0;
  curTime.textContent = fmtTime(Math.floor(audio.currentTime));
});
audio.addEventListener("loadedmetadata", ()=>{
  durTime.textContent = fmtTime(Math.floor(audio.duration || curTrack()?.duration || 0));
});
audio.addEventListener("ended", ()=>{
  if(repeatMode==="one"){ playCurrent(); return; }
  playNext();
});

function startQueue(playlist, startIndex){
  currentPlaylist = playlist;
  queue = [...playlist.tracks];
  indexInQueue = clamp(startIndex, 0, queue.length-1);
  playCurrent();
  // update playlist button icons if currently open
  if(views.playlist.classList.contains("active")) openPlaylist(playlist.id);
}
function playCurrent(){
  const tr = curTrack(); if(!tr) return;
  ensureTrackUrl(tr).then(()=>{
    audio.src = tr.url;
    audio.play().then(()=> {
      isPlaying = true; playBtn.textContent = "⏸";
      updateNowPlaying();
    }).catch(()=>{ /* ignore */ });
  });
}
function playNext(){
  if(queue.length===0) return;
  indexInQueue = isShuffle ? randInt(0, queue.length-1) : indexInQueue+1;
  if(indexInQueue >= queue.length){
    if(repeatMode==="all") indexInQueue = 0; else { isPlaying=false; playBtn.textContent="▶"; return; }
  }
  playCurrent();
}
function playPrev(){
  if(queue.length===0) return;
  if(audio.currentTime>2){ audio.currentTime = 0; return; }
  indexInQueue = isShuffle ? randInt(0, queue.length-1) : indexInQueue-1;
  if(indexInQueue < 0){
    if(repeatMode==="all") indexInQueue = queue.length-1; else { indexInQueue = 0; }
  }
  playCurrent();
}
function togglePlay(){
  if(isPlaying){ audio.pause(); isPlaying=false; playBtn.textContent="▶"; }
  else{ audio.play(); isPlaying=true; playBtn.textContent="⏸"; }
}
function curTrack(){ return queue[indexInQueue]; }
function updateNowPlaying(){
  const tr = curTrack(); if(!tr) { npTitle.textContent="Nothing playing"; npArtist.textContent="—"; return; }
  npTitle.textContent = tr.title;
  npArtist.textContent = tr.artist;
  // cover from playlist
  const cover = currentPlaylist?.cover || coverGradient("#444","#222");
  npCover.src = cover;
  durTime.textContent = fmtTime(Math.floor(audio.duration || tr.duration || 0));
}

// ---------- Utilities
function fmtTime(sec){
  const m = Math.floor(sec/60);
  const s = Math.floor(sec%60);
  return `${m}:${s.toString().padStart(2,"0")}`;
}
function clamp(n,min,max){ return Math.max(min, Math.min(max,n)); }
function randInt(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }
function flash(el, on){ el.style.outline = on ? "2px solid var(--brand)" : "none"; setTimeout(()=> el.style.outline="none", 400); }

// simple gradient cover as data URL
function coverGradient(a,b){
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><defs><linearGradient id='g' x1='0' x2='1'><stop stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='100%' height='100%' fill='url(#g)'/><circle cx='480' cy='140' r='90' fill='rgba(255,255,255,.12)'/><circle cx='160' cy='460' r='120' fill='rgba(0,0,0,.15)'/></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

// Generate a simple mono WAV data URL for a sine tone
function generateWavDataURL({frequency=440, durationSec=2, sampleRate=44100, volume=0.22}={}){
  const samples = Math.floor(durationSec * sampleRate);
  const bytesPerSample = 2; // 16-bit PCM
  const blockAlign = bytesPerSample * 1;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  let offset = 0;
  const writeStr = s => { for(let i=0;i<s.length;i++) view.setUint8(offset++, s.charCodeAt(i)); };
  const write32 = v => { view.setUint32(offset, v, true); offset+=4; };
  const write16 = v => { view.setUint16(offset, v, true); offset+=2; };

  // RIFF header
  writeStr("RIFF");
  write32(36 + dataSize);
  writeStr("WAVE");
  // fmt chunk
  writeStr("fmt ");
  write32(16);          // PCM
  write16(1);           // audio format 1 = PCM
  write16(1);           // channels
  write32(sampleRate);
  write32(byteRate);
  write16(blockAlign);
  write16(16);          // bits per sample
  // data chunk
  writeStr("data");
  write32(dataSize);

  // samples
  let t = 0;
  const dt = 1 / sampleRate;
  for(let i=0;i<samples;i++){
    const env = Math.min(1, i/ (sampleRate*0.01)) * Math.min(1, (samples - i)/ (sampleRate*0.02)); // soft fade in/out
    const sample = Math.sin(2*Math.PI*frequency*t) * volume * env;
    view.setInt16(offset, sample * 0x7fff, true);
    offset += 2;
    t += dt;
  }

  const blob = new Blob([buffer], {type:"audio/wav"});
  return URL.createObjectURL(blob);
}

// ensure a track has a blob URL
async function ensureTrackUrl(track){
  if(track.url) return track.url;
  // use different durations (track.duration) but cap to 30s for demo
  const dur = Math.min(track.duration, 30);
  track.url = generateWavDataURL({frequency: track.frequency, durationSec: dur});
  return track.url;
}

// initial view
switchView("home");
