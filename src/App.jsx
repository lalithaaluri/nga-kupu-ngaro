import React, { useEffect, useMemo, useRef, useState } from "react";

/* ================== CONFIG ================== */
const GRID_SIZE = 8;
const MAX_TRIES = 1000;
const ALLOW_DIAGONALS = false; // only horizontal/vertical

/* Background theme styles (images in /public/bg/) */
const THEME_STYLES = {
  taiao: {
    bgImage: "/bg/taiao.jpg",
    gradient:
      "linear-gradient(180deg, rgba(236,252,203,0.6) 0%, rgba(217,249,157,0.6) 100%)",
  },
  whanau: {
    bgImage: "/bg/whanau.jpg",
    gradient:
      "linear-gradient(180deg, rgba(255,228,230,0.6) 0%, rgba(254,205,211,0.6) 100%)",
  },
  atua: {
    bgImage: "/bg/atua.jpg",
    gradient:
      "linear-gradient(180deg, rgba(224,231,255,0.6) 0%, rgba(199,210,254,0.6) 100%)",
  },
};

/* ================== WORD SETS ================== */
const THEMES = {
  taiao: {
    title: "TAIAO (Nature)",
    words: [
      { maori: "Rā", english: "Sun", proverb: "Kia pua te RĀ, kia pua te ora.", audio: "/audio/ra.mp4" },
      { maori: "Rangi", english: "Sky", proverb: "Ko te RANGI te tuanui o te ao.", audio: "/audio/rangi.mp4" },
      { maori: "Moana", english: "Ocean", proverb: "He MOANA pukepuke e ekengia e te waka.", audio: "/audio/moana.mp4" },
      { maori: "Awa", english: "River", proverb: "He AWA kōrero, he awa ora.", audio: "/audio/awa.mp4" },
      { maori: "Ngahere", english: "Forest", proverb: "Ka ora te tangata i te NGAHERE.", audio: "/audio/ngahere.mp4" },
      { maori: "Ua", english: "Rain", proverb: "Mā te UA ka tupu te whenua.", audio: "/audio/ua.mp4" },
      { maori: "Whenua", english: "Land", proverb: "Ko te WHENUA te ūkaipō o te tangata.", audio: "/audio/whenua.mp4" },
      { maori: "Kaitiaki", english: "Guardian", proverb: "He KAITIAKI tātou mō te taiao.", audio: "/audio/kaitiaki.mp4" },
    ],
  },
  whanau: {
    title: "WHĀNAU (Family)",
    words: [
      { maori: "Whānau", english: "Family", proverb: "E kore e ngaro, he kākano i ruia mai i Rangiātea—ko te WHĀNAU te pū.", audio: "/audio/whanau.mp4" },
      { maori: "Tamariki", english: "Children", proverb: "Tōku TAMARIKI, tōku ohorere.", audio: "/audio/tamariki.mp4" },
      { maori: "Mātua", english: "Parents", proverb: "Ko te aroha o ngā MĀTUA, he puna wai inu.", audio: "/audio/matua.mp4" },
      { maori: "Tuakana", english: "Older sibling", proverb: "Ko te TUAKANA te pou tautoko.", audio: "/audio/tuakana.mp4" },
      { maori: "Taina", english: "Younger sibling", proverb: "Ko te TAINA te rau kōhatu e mahea ai te huarahi.", audio: "/audio/taina.mp4" },
      { maori: "Koro", english: "Grandfather", proverb: "Ko te KORO he puna mātauranga.", audio: "/audio/koro.mp4" },
      { maori: "Aroha", english: "Love", proverb: "Ko te AROHA te taura here tangata.", audio: "/audio/aroha.mp4" },
      { maori: "Mana", english: "Authority/Prestige", proverb: "Tiakina tō MANA, kia mau, kia ū.", audio: "/audio/mana.mp4" },
    ],
  },
  atua: {
    title: "ATUA (Spirituality)",
    words: [
      { maori: "Wairua", english: "Spirit", proverb: "Whāngaia te WAIRUA, ka tau te mauri.", audio: "/audio/wairua.mp4" },
      { maori: "Tino Rangatiratanga", english: "Self-determination", proverb: "Kia ū ki te TINO RANGATIRATANGA o te iwi.", audio: "/audio/tino_rangatiratanga.mp4" },
      { maori: "Tapu", english: "Sacred", proverb: "Me tiaki te TAPU, kei motumotu te here.", audio: "/audio/tapu.mp4" },
      { maori: "Mauri", english: "Life force", proverb: "Kia tau te MAURI, ka tau te ora.", audio: "/audio/mauri.mp4" },
      { maori: "Ihi", english: "Vital force", proverb: "Whakakīia te IHI, kia koi te mata.", audio: "/audio/ihi.mp4" },
    ],
  },
};

/* ================== helpers ================== */
const DIRECTIONS_ALL = [
  { dr: 0, dc: 1 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: -1, dc: 0 },
  { dr: 1, dc: 1 }, { dr: -1, dc: 1 }, { dr: -1, dc: -1 }, { dr: 1, dc: -1 },
];
const DIRECTIONS = ALLOW_DIAGONALS
  ? DIRECTIONS_ALL
  : DIRECTIONS_ALL.filter(d => (d.dr === 0) !== (d.dc === 0));

const LETTERS = "AĀBCDEĒFGHIĪJKLMNŌOPQRSTŪVWXYZ";

function randInt(max){ return Math.floor(Math.random()*max); }
function pickRandom(arr){ return arr[randInt(arr.length)]; }
function sign(x){ return x===0?0:x>0?1:-1; }
function samePath(a,b){ return a.length===b.length && a.every((p,i)=>p.r===b[i].r && p.c===b[i].c); }
function reversedPath(path){ return [...path].reverse(); }
function emptyGrid(n){ return Array.from({length:n},()=>Array.from({length:n},()=>null)); }
function fitsInGrid(n,r,c){ return r>=0 && c>=0 && r<n && c<n; }

function placeWords(n, words) {
  const grid = emptyGrid(n);
  const placed = [];

  for (const entry of words) {
    const raw = entry.maori.replace(/[^A-Za-zĀĒĪŌŪāēīōū]/g, "");
    const word = raw.toUpperCase();
    let placedOne = false;

    for (let tries = 0; tries < MAX_TRIES && !placedOne; tries++) {
      const dir = pickRandom(DIRECTIONS);
      const start = { r: randInt(n), c: randInt(n) };
      const end = { r: start.r + dir.dr * (word.length - 1), c: start.c + dir.dc * (word.length - 1) };
      if (!fitsInGrid(n, end.r, end.c)) continue;

      let ok = true;
      const path = [];
      for (let i = 0; i < word.length; i++) {
        const rr = start.r + dir.dr * i;
        const cc = start.c + dir.dc * i;
        const cell = grid[rr][cc];
        if (cell && cell !== word[i]) { ok = false; break; }
        path.push({ r: rr, c: cc });
      }
      if (!ok) continue;

      for (let i = 0; i < word.length; i++) {
        const p = path[i];
        grid[p.r][p.c] = word[i];
      }
      placed.push({ ...entry, wordUpper: word, path, found: false });
      placedOne = true;
    }
  }

  // fill remaining with random letters
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!grid[r][c]) grid[r][c] = pickRandom(LETTERS);
    }
  }
  return { grid, placed };
}

/* Guarantee min words for ATUA (>=4), others (>=5) */
function makeFreshPuzzle(themeKey) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const pool = [...THEMES[themeKey].words];

    // Prefer shorter kupu first for ATUA to improve fit
    if (themeKey === "atua") {
      pool.sort((a, b) => a.maori.length - b.maori.length);
    }

    const selected = [];
    const minWords = themeKey === "atua" ? 4 : 5; // ensure 4+ for ATUA
    const maxWords = Math.min(6, pool.length);

    while (selected.length < maxWords) {
      selected.push(pool.splice(randInt(pool.length), 1)[0]);
    }

    const fresh = placeWords(GRID_SIZE, selected);
    if (fresh.placed.length >= minWords) return fresh;
  }

  // Fallback (should rarely happen)
  const pool = [...THEMES[themeKey].words];
  const selected = [];
  while (selected.length < Math.min(6, pool.length)) {
    selected.push(pool.splice(randInt(pool.length), 1)[0]);
  }
  return placeWords(GRID_SIZE, selected);
}

/* ===== Sound: simple beep + audio/TTS fallbacks ===== */
function useBeep(){
  const ctxRef=useRef(null);
  return ()=>{
    try {
      const Ctx=window.AudioContext||window.webkitAudioContext;
      const ctx=ctxRef.current||new Ctx(); ctxRef.current=ctx;
      const o=ctx.createOscillator(), g=ctx.createGain();
      o.type="sine"; o.frequency.value=660; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime+0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+0.25);
      o.start(); o.stop(ctx.currentTime+0.26);
    } catch {}
  };
}
function playSourcesSequentially(urls) {
  if (!urls?.length) return Promise.reject("no sources");
  const tryOne = (i) => {
    if (i >= urls.length) return Promise.reject("all failed");
    const a = new Audio(urls[i]); a.currentTime = 0;
    return a.play().catch(() => tryOne(i + 1));
  };
  return tryOne(0);
}
function speakMaori(text){
  if (!("speechSynthesis" in window)) return Promise.reject("no tts");
  const utter = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const mi = voices.find(v=>/mi|Māori|Maori/i.test(v.lang+v.name));
  if (mi) utter.voice = mi;
  utter.lang = mi?.lang || "mi-NZ";
  utter.rate = 0.9;
  return new Promise((resolve,reject)=>{
    utter.onend = resolve;
    utter.onerror = reject;
    window.speechSynthesis.speak(utter);
  });
}

/* =============== UI components =============== */
function Cell({ r,c,ch,isHovered,isSelected,isFound,onDown,onEnter,onUp,onClick, fontPx }){
  const style = {
    background: isFound ? "#dcfce7" : isSelected ? "#dbeafe" : isHovered ? "#f0f9ff" : "white",
    border: isFound ? "3px solid #16a34a" : isSelected ? "3px solid #2563eb" : isHovered ? "3px solid #06b6d4" : "3px solid #475569",
    width: "100%",
    aspectRatio: "1 / 1",   // square tiles (fit on screen)
    fontSize: fontPx,
    lineHeight: 1,
  };
  return (
    <button
      aria-label={`Row ${r+1} Column ${c+1} letter ${ch}`}
      className="flex items-center justify-center rounded-3xl font-black tracking-wide focus:outline-none focus:ring-4 focus:ring-cyan-300 shadow select-none"
      style={style}
      onMouseDown={()=>onDown(r,c)}
      onMouseEnter={()=>onEnter(r,c)}
      onMouseUp={()=>onUp(r,c)}
      onClick={()=>onClick(r,c)}
    >
      {ch}
    </button>
  );
}

/* =============== Full Game (single file) =============== */
export default function App() {
  const [themeKey,setThemeKey]=useState("atua"); // start on ATUA to test
  const [kaumatuaMode, setKaumatuaMode] = useState(true);

  // Larger letters for Kaumātua, still fits screen
  const fontPx = kaumatuaMode ? "clamp(36px, 4.8vw, 42px)" : "clamp(28px, 3.6vw, 34px)";
  const gapPx  = 6;

  const initial = useMemo(() => makeFreshPuzzle(themeKey), [themeKey]);
  const [gridState,setGridState]=useState(initial.grid);
  const [words,setWords]=useState(initial.placed);

  const [dragStart,setDragStart]=useState(null);
  const [hoverPath,setHoverPath]=useState([]);
  const [pendingClick,setPendingClick]=useState(null);
  const [lastFound,setLastFound]=useState(null);

  const playBeep=useBeep();
  const allFound=words.every(w=>w.found);

  useEffect(()=> {
    const fresh = makeFreshPuzzle(themeKey);
    setGridState(fresh.grid);
    setWords(fresh.placed);
    setDragStart(null);
    setHoverPath([]);
    setPendingClick(null);
    setLastFound(null);
  }, [themeKey]);

  function coordsLine(r0,c0,r1,c1){
    const dr=sign(r1-r0), dc=sign(c1-c0);
    const orth=(dr===0&&dc!==0)||(dc===0&&dr!==0);
    const diag=Math.abs(dr)===Math.abs(dc)&&dr!==0&&dc!==0;
    if(ALLOW_DIAGONALS?!(orth||diag):!orth) return [];
    const steps=Math.max(Math.abs(r1-r0),Math.abs(c1-c0))+1;
    return Array.from({length:steps},(_,i)=>({r:r0+dr*i,c:c0+dc*i}));
  }

  function tryFind(path){
    if(!path.length) return false;
    for (let i=0;i<words.length;i++){
      const w=words[i]; if (w.found) continue;
      if (samePath(path,w.path) || samePath(path,reversedPath(w.path))){
        const next=words.map((x,idx)=> idx===i ? {...x,found:true} : x);
        setWords(next);
        setLastFound(w);

        const base=(w.audio||"").replace(/\.(mp3|m4a|mp4|wav)$/i,"");
        const candidates=[ w.audio, `${base}.mp3`, `${base}.m4a`, `${base}.mp4`, `${base}.wav` ].filter(Boolean);
        playSourcesSequentially(candidates)
          .catch(()=> speakMaori(w.maori).catch(()=>playBeep()));
        return true;
      }
    }
    return false;
  }

  const handleDown=(r,c)=>{ setDragStart({r,c}); setHoverPath([{r,c}]); };
  const handleEnter=(r,c)=>{ if(dragStart) setHoverPath(coordsLine(dragStart.r,dragStart.c,r,c)); };
  const handleUp=(r,c)=>{ if(dragStart){ tryFind(coordsLine(dragStart.r,dragStart.c,r,c)); setDragStart(null); setHoverPath([]); } };
  const handleClick=(r,c)=>{ if(!pendingClick){ setPendingClick({r,c}); setHoverPath([{r,c}]); return; }
    tryFind(coordsLine(pendingClick.r,pendingClick.c,r,c)); setPendingClick(null); setHoverPath([]); };

  const isOnHover=(r,c)=>hoverPath.some(p=>p.r===r&&p.c===c);
  const isOnStart=(r,c)=>dragStart?.r===r && dragStart?.c===c;
  const isFoundCell=(r,c)=>words.some(w=> w.found && w.path.some(p=>p.r===r&&p.c===c));

  const regenerate = () => {
    const fresh = makeFreshPuzzle(themeKey);
    setGridState(fresh.grid);
    setWords(fresh.placed);
    setDragStart(null);
    setHoverPath([]);
    setPendingClick(null);
    setLastFound(null);
  };

  // Page background (image + gradient) with readability veil
  const styleDef = THEME_STYLES[themeKey];
  const pageBg = {
    backgroundImage: styleDef?.bgImage
      ? `url(${styleDef.bgImage}), ${styleDef.gradient}`
      : styleDef?.gradient,
    backgroundSize: "cover, cover",
    backgroundAttachment: "fixed, fixed",
    backgroundPosition: "center, center",
  };

  return (
    <div className="min-h-screen w-full text-slate-900" style={pageBg}>
      <div className="backdrop-blur-sm bg-black/40">
        <div className="max-w-6xl mx-auto p-4 md:p-6">
          <header className="flex flex-col gap-3 mb-4">
            <div>
              <h1 className={`${kaumatuaMode ? "text-5xl md:text-6xl" : "text-4xl md:text-5xl"} font-black text-white`}>
                Ngā Kupu Ngaro
              </h1>
              <p className={`${kaumatuaMode ? "text-2xl" : "text-lg"} text-slate-100`}>
                Word search with kōrero & pronunciation 🎧
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className={`flex items-center gap-2 ${kaumatuaMode ? "text-2xl" : "text-lg"} text-white`}>
                <input
                  type="checkbox"
                  checked={kaumatuaMode}
                  onChange={(e)=>setKaumatuaMode(e.target.checked)}
                  className="w-6 h-6"
                />
                Kaumātua Mode
              </label>
              <select
                value={themeKey}
                onChange={(e)=>setThemeKey(e.target.value)}
                className={`border rounded-2xl bg-white ${kaumatuaMode ? "text-2xl px-6 py-3" : "text-lg px-5 py-2"}`}
                aria-label="Choose a theme"
              >
                {Object.entries(THEMES).map(([key,t]) => <option key={key} value={key}>{t.title}</option>)}
              </select>
              <button
                onClick={regenerate}
                className={`bg-slate-900 text-white rounded-2xl font-semibold ${kaumatuaMode ? "text-2xl px-6 py-3" : "text-lg px-5 py-2"}`}
              >
                New puzzle
              </button>
            </div>
          </header>

          <main className="grid grid-cols-1 gap-8 items-start">
            {/* Grid container: fixed square so it fits on one screen */}
            <section>
              <div
                className="mx-auto"
                style={{ width: "min(94vw, 78vh)", height: "min(94vw, 78vh)" }}
              >
                <div
                  className="grid select-none"
                  style={{
                    gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                    gap: `${gapPx}px`,
                    touchAction: "none",
                    userSelect: "none",
                  }}
                >
                  {gridState.map((row,r)=>row.map((ch,c)=>(
                    <Cell key={`${r}-${c}`} r={r} c={c} ch={ch}
                      isHovered={isOnHover(r,c)}
                      isSelected={isOnStart(r,c)}
                      isFound={isFoundCell(r,c)}
                      onDown={handleDown} onEnter={handleEnter} onUp={handleUp} onClick={handleClick}
                      fontPx={fontPx}
                    />
                  )))}
                </div>
              </div>
              {allFound && (
                <div className={`mt-5 p-6 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl ${kaumatuaMode ? "text-3xl" : "text-xl"} font-semibold shadow`}>
                  Ka rawe! All words found.
                </div>
              )}
            </section>

            {/* Word list + Info panel */}
            <aside className="space-y-5">
              <div className="p-6 bg-white shadow-lg border rounded-2xl">
                <h2 className={`${kaumatuaMode ? "text-3xl" : "text-2xl"} font-extrabold mb-3`}>Find these KUPU</h2>
                <ul className={`space-y-3 ${kaumatuaMode ? "text-2xl" : "text-xl"}`}>
                  {words.map((w,i)=>(
                    <li key={i} className="flex items-center gap-4">
                      <span className={`inline-block w-6 h-6 rounded-full border-2 ${w.found ? "bg-green-500 border-green-600" : "bg-white border-slate-400"}`} />
                      <span className="font-bold tracking-wide" style={w.found?{textDecoration:"line-through",color:"#64748b"}:undefined}>
                        {(w.maori || "").toUpperCase()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 bg-white shadow-lg border rounded-2xl min-h-[12rem]">
                <h2 className={`${kaumatuaMode ? "text-3xl" : "text-2xl"} font-extrabold mb-2`}>Info</h2>
                {lastFound ? (
                  <div className={`${kaumatuaMode ? "text-2xl" : "text-xl"} leading-relaxed`}>
                    <div className={`${kaumatuaMode ? "text-4xl" : "text-3xl"} font-black tracking-wide`}>
                      {(lastFound.maori || "").toUpperCase()}
                    </div>
                    <div className="text-slate-900 mt-1">
                      <span className="font-medium">Meaning:</span> <span className="font-semibold">{lastFound.english}</span>
                    </div>
                    <div className="italic text-slate-900 mt-3">“{lastFound.proverb}”</div>
                    <div className="flex flex-wrap gap-3 mt-4">
                      <button
                        onClick={()=>{
                          const base=(lastFound.audio||"").replace(/\.(mp3|m4a|mp4|wav)$/i,"");
                          const candidates=[ lastFound.audio, `${base}.mp3`, `${base}.m4a`, `${base}.mp4`, `${base}.wav` ].filter(Boolean);
                          playSourcesSequentially(candidates).catch(()=>speakMaori(lastFound.maori).catch(()=>playBeep()));
                        }}
                        className={`bg-slate-900 text-white rounded-xl font-semibold ${kaumatuaMode ? "px-6 py-3 text-2xl" : "px-5 py-2 text-lg"}`}
                      >
                        🔊 Hear pronunciation
                      </button>
                      <button
                        onClick={()=>speakMaori(`${lastFound.maori}. ${lastFound.english}. ${lastFound.proverb}`)}
                        className={`bg-cyan-700 text-white rounded-xl font-semibold ${kaumatuaMode ? "px-6 py-3 text-2xl" : "px-5 py-2 text-lg"}`}
                        title="Speak kupu + meaning"
                      >
                        🗣️ Speak kupu + meaning
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className={`${kaumatuaMode ? "text-2xl" : "text-xl"} text-slate-900`}>Find a word to see meaning & whakataukī.</p>
                )}
              </div>
            </aside>
          </main>
        </div>
      </div>
    </div>
  );
}
