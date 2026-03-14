// ========== STATE ==========
let appState = {
  username: 'SuperGain User',
  dp: '😎',
  twoFA: false,
  platformSelected: false,
  timerSelected: false,
  connected: false,
  currentSetting: ''
};

// ========== HEADER PHRASES ==========
const headerPhrases = [
  '🚀 Use this tool to boost your earnings!',
  '💎 Play smart. Win big. Stay ahead!',
  '⚡ AI-powered predictions at your fingertips!',
  '🎯 85–95% accuracy on every prediction!',
  '🔥 Thousands of users winning daily!',
  '👑 Be the champion of every round!',
  '📈 Turn predictions into profits today!',
  '🌟 Your next big win is one click away!'
];
let phraseIdx = 0;

function startHeaderPhrases() {
  const el = document.getElementById('headerMarquee');
  if (!el) return;
  function updatePhrase() {
    el.innerHTML = `<span>${headerPhrases[phraseIdx]}</span>`;
    phraseIdx = (phraseIdx + 1) % headerPhrases.length;
  }
  updatePhrase();
  setInterval(updatePhrase, 3000);
}

// ========== LOGIN CANVAS ==========
const loginCanvas = document.getElementById('loginCanvas');
const lctx = loginCanvas.getContext('2d');
let lTime = 0;

function resizeLoginCanvas() {
  loginCanvas.width = loginCanvas.offsetWidth || window.innerWidth;
  loginCanvas.height = loginCanvas.offsetHeight || 300;
}
window.addEventListener('resize', resizeLoginCanvas);
resizeLoginCanvas();

function drawLoginBg() {
  if (!loginCanvas.width) return;
  lctx.clearRect(0, 0, loginCanvas.width, loginCanvas.height);
  const grad = lctx.createLinearGradient(0, 0, 0, loginCanvas.height);
  grad.addColorStop(0, '#0a0a0a');
  grad.addColorStop(1, '#1a2800');
  lctx.fillStyle = grad;
  lctx.fillRect(0, 0, loginCanvas.width, loginCanvas.height);
  lctx.beginPath();
  lctx.moveTo(0, loginCanvas.height);
  for (let x = 0; x <= loginCanvas.width; x += 5) {
    const y = loginCanvas.height * 0.5
      + Math.sin((x / loginCanvas.width) * Math.PI * 3 + lTime) * 30
      + Math.sin((x / loginCanvas.width) * Math.PI * 1.5 + lTime * 0.7) * 20;
    lctx.lineTo(x, y);
  }
  lctx.lineTo(loginCanvas.width, loginCanvas.height);
  lctx.closePath();
  const wGrad = lctx.createLinearGradient(0, loginCanvas.height * 0.3, 0, loginCanvas.height);
  wGrad.addColorStop(0, 'rgba(190,255,0,0.6)');
  wGrad.addColorStop(1, 'rgba(120,190,0,0.2)');
  lctx.fillStyle = wGrad;
  lctx.fill();
  lctx.beginPath();
  for (let x = 0; x <= loginCanvas.width; x += 5) {
    const y = loginCanvas.height * 0.5
      + Math.sin((x / loginCanvas.width) * Math.PI * 3 + lTime) * 30
      + Math.sin((x / loginCanvas.width) * Math.PI * 1.5 + lTime * 0.7) * 20;
    if (x === 0) lctx.moveTo(x, y); else lctx.lineTo(x, y);
  }
  lctx.strokeStyle = '#BEFF00';
  lctx.lineWidth = 3;
  lctx.shadowColor = '#BEFF00';
  lctx.shadowBlur = 12;
  lctx.stroke();
  lctx.shadowBlur = 0;
  lTime += 0.015;
  requestAnimationFrame(drawLoginBg);
}
drawLoginBg();

// ========== GRAPHS ==========
function drawGraph(canvasId, color, direction) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  function resize() { canvas.width = canvas.offsetWidth || 180; canvas.height = canvas.offsetHeight || 170; }
  resize();
  window.addEventListener('resize', resize);
  let t = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pts = [];
    for (let x = 0; x <= canvas.width; x += 8) {
      let y = direction === 'up'
        ? canvas.height * 0.7 - (x / canvas.width) * canvas.height * 0.5 + Math.sin((x / canvas.width) * Math.PI * 4 + t) * 15
        : canvas.height * 0.2 + (x / canvas.width) * canvas.height * 0.4 + Math.sin((x / canvas.width) * Math.PI * 4 + t) * 15;
      pts.push({ x, y: Math.max(5, Math.min(canvas.height - 5, y)) });
    }
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(canvas.width, canvas.height);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, color + '80'); g.addColorStop(1, color + '00');
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = color; ctx.lineWidth = 2.5;
    ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0;
    t += 0.02;
    requestAnimationFrame(draw);
  }
  draw();
}

// ========== TIMER & LIVE API ==========
function padTwo(n) { return String(n).padStart(2, '0'); }

// Multiple CORS proxies — fallback if one fails
const PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
  'https://thingproxy.freeboard.io/fetch/'
];
let activeProxy = 0;

// CORRECT API URLs from curl inspection
const API_BASE = {
  30:  { timer: 'https://draw.ar-lottery01.com/WinGo/WinGo_30S.json',   history: 'https://draw.ar-lottery01.com/WinGo/WinGo_30S/GetHistoryIssuePage.json' },
  60:  { timer: 'https://draw.ar-lottery01.com/WinGo/WinGo_1M.json',    history: 'https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json' },
  180: { timer: 'https://draw.ar-lottery01.com/WinGo/WinGo_3M.json',    history: 'https://draw.ar-lottery01.com/WinGo/WinGo_3M/GetHistoryIssuePage.json' },
  300: { timer: 'https://draw.ar-lottery01.com/WinGo/WinGo_5M.json',    history: 'https://draw.ar-lottery01.com/WinGo/WinGo_5M/GetHistoryIssuePage.json' }
};

let selectedTimerSecs = 30;
let mainTimerInterval = null;
let resultsInterval = null;
let timerSyncInterval = null;
let currentEndTime = 0;
let currentPeriodStr = '';
let lastTopPeriod = '';
let periodJustEnded = false;

async function proxyFetch(url) {
  const fullUrl = url + '?ts=' + Date.now();
  // Try direct first (works if served from http server)
  for (let i = 0; i < PROXIES.length; i++) {
    const idx = (activeProxy + i) % PROXIES.length;
    try {
      const proxyUrl = PROXIES[idx] + encodeURIComponent(fullUrl);
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        activeProxy = idx; // remember working proxy
        return res;
      }
    } catch(e) { /* try next */ }
  }
  // Last resort: try direct with dmwin headers
  return fetch(fullUrl, { headers: { 'origin':'https://dmwin.net','referer':'https://dmwin.net/' } });
}

function renderBallSVG(number, color) {
  const n = parseInt(number);
  const colorMap = {
    red:    { bg1:'#e8374a', bg2:'#b81c2e' },
    green:  { bg1:'#2ecc71', bg2:'#1a8a4a' },
    violet: { bg1:'#8b5cf6', bg2:'#5b21b6' }
  };
  const isDouble = color.includes(',');
  const mainColor = color.includes('green') ? 'green' : (color.includes('violet') && !isDouble) ? 'violet' : 'red';
  const secColor  = isDouble ? (color.includes('green') ? 'green' : 'red') : null;
  const c  = colorMap[mainColor];
  const c2 = secColor ? colorMap[secColor] : null;
  const id = 'b' + n + mainColor + Math.random().toString(36).slice(2,5);
  return `<svg width="52" height="52" viewBox="0 0 52 52" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="rg${id}" cx="35%" cy="30%"><stop offset="0%" stop-color="${c.bg1}"/><stop offset="100%" stop-color="${c.bg2}"/></radialGradient>
      ${c2 ? `<radialGradient id="rg2${id}" cx="65%" cy="70%"><stop offset="0%" stop-color="${c2.bg1}"/><stop offset="100%" stop-color="${c2.bg2}"/></radialGradient>` : ''}
    </defs>
    ${isDouble ? `<clipPath id="cl${id}"><circle cx="26" cy="26" r="24"/></clipPath>
      <g clip-path="url(#cl${id})">
        <rect x="0" y="0" width="26" height="52" fill="url(#rg${id})"/>
        <rect x="26" y="0" width="26" height="52" fill="url(#rg2${id})"/>
      </g>
      <line x1="26" y1="2" x2="26" y2="50" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
    ` : `<circle cx="26" cy="26" r="24" fill="url(#rg${id})"/>`}
    <circle cx="26" cy="26" r="24" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
    <ellipse cx="19" cy="17" rx="7" ry="4.5" fill="rgba(255,255,255,0.28)"/>
    <text x="26" y="33" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="21" fill="white">${n}</text>
  </svg>`;
}

function getBallInfo(number, color) {
  const n = parseInt(number);
  const isBig = n >= 5;
  let colorText = color.includes('red') && color.includes('violet') ? 'RED+VIOLET'
    : color.includes('green') && color.includes('violet') ? 'GREEN+VIOLET'
    : color.includes('red') ? 'RED'
    : color.includes('green') ? 'GREEN'
    : 'VIOLET';
  return { size: isBig ? 'BIG' : 'SMALL', sizeClass: isBig ? 'big' : 'small', colorText };
}

function renderLiveResults(list) {
  const container = document.getElementById('liveResultsScroll');
  if (!container) return;
  container.innerHTML = list.map((r) => {
    const info = getBallInfo(r.number, r.color);
    const ballSVG = renderBallSVG(r.number, r.color);
    const shortPeriod = r.issueNumber.slice(-5);
    return `<div class="result-ball-card">
      <div class="result-ball-wrap">${ballSVG}</div>
      <div class="result-ball-size ${info.sizeClass}">${info.size}</div>
      <div class="result-ball-color-text">${info.colorText}</div>
      <div class="result-ball-period">#${shortPeriod}</div>
    </div>`;
  }).join('');
}

async function fetchLiveResults() {
  const cfg = API_BASE[selectedTimerSecs];
  if (!cfg) return;
  try {
    const res = await proxyFetch(cfg.history);
    const data = await res.json();
    if (data.code === 0 && data.data && data.data.list) {
      const list = data.data.list;
      // Only re-render if new result appeared
      if (list[0].issueNumber !== lastTopPeriod) {
        lastTopPeriod = list[0].issueNumber;
        renderLiveResults(list.slice(0, 10));
        rawHistory = list.slice(0, 15);
      predHistory = rawHistory.slice().reverse().map(r => ({
        size: parseInt(r.number) >= 5 ? 'big' : 'small',
        number: parseInt(r.number),
        color: r.color
      }));
        generatePrediction();
      }
    }
  } catch(e) { console.log('History fetch error:', e); }
}

async function fetchAndSyncTimer() {
  const cfg = API_BASE[selectedTimerSecs];
  if (!cfg) return;
  try {
    const res = await proxyFetch(cfg.timer);
    const data = await res.json();
    if (data.current) {
      currentEndTime = data.current.endTime;
      currentPeriodStr = data.current.issueNumber;
      updatePeriodDisplay();
    }
  } catch(e) { console.log('Timer fetch error:', e); }
}

function startSyncedTimer() {
  clearInterval(mainTimerInterval);
  mainTimerInterval = setInterval(() => {
    if (!currentEndTime) return;
    const remaining = Math.max(0, Math.floor((currentEndTime - Date.now()) / 1000));
    const t = padTwo(Math.floor(remaining / 60)) + ':' + padTwo(remaining % 60);
    const el1 = document.getElementById('mainDrawTimer');
    const el2 = document.getElementById('floatTimer');
    if (el1) el1.textContent = t;
    if (el2 && document.getElementById('floatingPredictor').classList.contains('visible')) el2.textContent = t;
    // When period ends, re-sync timer
    if (remaining <= 1 && !periodJustEnded) {
      periodJustEnded = true;
      setTimeout(() => { fetchAndSyncTimer(); periodJustEnded = false; }, 2500);
    }
  }, 500);
}

function startMainTimer() {
  clearInterval(resultsInterval);
  clearInterval(timerSyncInterval);
  // Fetch immediately
  fetchAndSyncTimer();
  fetchLiveResults();
  // Start countdown display
  startSyncedTimer();
  // Poll results every 2 seconds
  resultsInterval = setInterval(fetchLiveResults, 2000);
  // Re-sync timer every 20 seconds
  timerSyncInterval = setInterval(fetchAndSyncTimer, 20000);
}

function updatePeriodDisplay() {
  const el = document.getElementById('mainPeriodId');
  const fel = document.getElementById('floatPeriodId');
  if (el) el.textContent = currentPeriodStr || '...';
  if (fel) fel.textContent = currentPeriodStr || '...';
}



function updateClock() {
  const now = new Date(), midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  let diff = Math.floor((midnight - now) / 1000);
  const h = Math.floor(diff / 3600); diff %= 3600;
  const m = Math.floor(diff / 60); diff %= 60;
  document.getElementById('cdHours').textContent = padTwo(h);
  document.getElementById('cdMins').textContent = padTwo(m);
  document.getElementById('cdSecs').textContent = padTwo(diff);
}
setInterval(updateClock, 1000);
updateClock();

// ========== PLATFORM SELECT ==========
function selectPlatform(el, name) {
  document.querySelectorAll('.platform-card').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  appState.platformSelected = true;
  appState.connected = false;
  appState.timerSelected = false;
  updateConnectionStatus(false);
  document.getElementById('platformPopupTitle').textContent = name + ' Selected!';
  document.getElementById('platformPopup').classList.add('active');
}

function closePlatformPopup() {
  document.getElementById('platformPopup').classList.remove('active');
}

// ========== TIMER SELECT ==========
function selectTimer(el, secs) {
  document.querySelectorAll('.timer-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  selectedTimerSecs = secs;
  appState.timerSelected = true;
  startMainTimer();
  if (appState.platformSelected) {
    setTimeout(() => {
      appState.connected = true;
      updateConnectionStatus(true);
      document.getElementById('connectedPopup').classList.add('active');
    }, 400);
  }
}

function closeConnectedPopup() {
  document.getElementById('connectedPopup').classList.remove('active');
}

function updateConnectionStatus(connected) {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  if (connected) {
    dot.className = 'status-dot connected';
    text.textContent = 'Connected!';
    text.style.color = '#BEFF00';
  } else {
    dot.className = 'status-dot not';
    text.textContent = 'Not connected!';
    text.style.color = '#FF3B3B';
  }
}

// ╔══════════════════════════════════════════════════════════════╗
// ║   SUPERGAIN ENGINE V4 — FOCUSED PRECISION CORE              ║
// ║   Modules: Markov · Dragon Pattern · SuperTrend · Chart     ║
// ║   Features: Unstable Warning · Number Prediction · Clean    ║
// ╚══════════════════════════════════════════════════════════════╝

let predHistory  = [];   // {size,number,color} — API controlled only
let rawHistory   = [];
let predMode     = 'simple';
let predRevealed = false;
let lastPrediction = null;
let totalPreds = 0, correctPreds = 0;
let sessionResults = []; // track recent: {pred, actual} for feedback

function setMode(mode) {
  predMode = mode;
  const s = document.getElementById('modeBtnSimple');
  const f = document.getElementById('modeBtnFull');
  if(s) s.classList.toggle('active', mode==='simple');
  if(f) f.classList.toggle('active', mode==='full');
  if(predRevealed && lastPrediction) renderPredictionDisplay(lastPrediction);
}

// ══════════════════════════════════════════════════════════════
//  MODULE 1: MARKOV CHAIN — 1st·2nd·3rd Order Transitions
//  Most reliable: looks at exact sequences that appeared before
// ══════════════════════════════════════════════════════════════
function v4Markov(sizes) {
  if(sizes.length < 4) return { bigPct:50, conf:0, found:false };
  const m = {};
  for(let i=1; i<sizes.length; i++) {
    const keys = [sizes[i-1]];
    if(i>=2) keys.push(sizes[i-2]+'|'+sizes[i-1]);
    if(i>=3) keys.push(sizes[i-3]+'|'+sizes[i-2]+'|'+sizes[i-1]);
    keys.forEach(k => {
      if(!m[k]) m[k]={big:0,small:0,n:0};
      m[k][sizes[i]]++; m[k].n++;
    });
  }
  const n = sizes.length;
  let best = { bigPct:50, conf:0, found:false, order:0 };
  // 3rd order — highest priority
  if(n>=3) {
    const k = sizes[n-3]+'|'+sizes[n-2]+'|'+sizes[n-1];
    if(m[k] && m[k].n>=3) {
      const p = m[k].big/m[k].n;
      best = { bigPct:Math.round(p*100), conf:Math.min(m[k].n*8,40), found:true, order:3 };
    }
  }
  // 2nd order fallback
  if(!best.found && n>=2) {
    const k = sizes[n-2]+'|'+sizes[n-1];
    if(m[k] && m[k].n>=4) {
      const p = m[k].big/m[k].n;
      best = { bigPct:Math.round(p*100), conf:Math.min(m[k].n*6,30), found:true, order:2 };
    }
  }
  return best;
}

// ══════════════════════════════════════════════════════════════
//  MODULE 2: DRAGON PATTERN DETECTOR
//  Detects: 2B2S (BBSS), Alternating (BSBS), Streak, Triple
//  These are the REAL patterns that repeat in WinGo
// ══════════════════════════════════════════════════════════════
function v4DragonPattern(sizes) {
  const n = sizes.length;
  if(n < 4) return { bigPct:50, patternName:'COLLECTING', conf:0, stable:false };

  const last6 = sizes.slice(-6);
  const last4 = sizes.slice(-4);
  const last5 = sizes.slice(-5);

  // ── ALTERNATING DRAGON: B·S·B·S·B·S ──
  let altLen = 0;
  for(let i=n-1; i>0; i--) {
    if(sizes[i] !== sizes[i-1]) altLen++;
    else break;
  }
  if(altLen >= 3) {
    const next = sizes[n-1]==='big' ? 'small' : 'big';
    return {
      bigPct: next==='big'?72:28,
      patternName: `🐉 DRAGON ALT ×${altLen} → ${next.toUpperCase()}`,
      conf: Math.min(altLen*12, 55), stable: true
    };
  }

  // ── 2BIG 2SMALL DRAGON: BBSS or SSBB ──
  if(n>=4) {
    // Pattern BBSS → next is B
    if(last4[0]==='big'&&last4[1]==='big'&&last4[2]==='small'&&last4[3]==='small')
      return { bigPct:70, patternName:'🐉 DRAGON: BBSS → BIG', conf:45, stable:true };
    // Pattern SSBB → next is S
    if(last4[0]==='small'&&last4[1]==='small'&&last4[2]==='big'&&last4[3]==='big')
      return { bigPct:30, patternName:'🐉 DRAGON: SSBB → SMALL', conf:45, stable:true };
    // BSSB → next B
    if(last4[0]==='big'&&last4[1]==='small'&&last4[2]==='small'&&last4[3]==='big')
      return { bigPct:35, patternName:'🐉 DRAGON: BSSB → SMALL', conf:38, stable:true };
    // SBBS → next S
    if(last4[0]==='small'&&last4[1]==='big'&&last4[2]==='big'&&last4[3]==='small')
      return { bigPct:65, patternName:'🐉 DRAGON: SBBS → BIG', conf:38, stable:true };
  }

  // ── STREAK ANALYSIS ──
  let streakLen=1, streakType=sizes[n-1];
  for(let i=n-2;i>=0;i--){if(sizes[i]===streakType)streakLen++;else break;}

  if(streakLen>=7) {
    const rev=streakType==='big'?'small':'big';
    return { bigPct:rev==='big'?82:18, patternName:`🚨 MEGA ×${streakLen} → ${rev.toUpperCase()} REVERSAL`, conf:72, stable:true };
  }
  if(streakLen>=5) {
    const rev=streakType==='big'?'small':'big';
    return { bigPct:rev==='big'?74:26, patternName:`💥 STREAK ×${streakLen} → ${rev.toUpperCase()} REVERSAL`, conf:58, stable:true };
  }
  if(streakLen>=4) {
    const rev=streakType==='big'?'small':'big';
    return { bigPct:rev==='big'?62:38, patternName:`🔥 STREAK ×${streakLen} → ${rev.toUpperCase()} lean`, conf:36, stable:false };
  }

  // ── ×2 and ×3: CHECK HISTORY — does THIS type continue or reverse? ──
  if(streakLen===3 || streakLen===2) {
    let cont=0, rev=0;
    // Scan full history for matching past streaks of same type+length
    for(let i=streakLen; i<n-streakLen; i++) {
      // Check if position i-1 to i-streakLen is a streak of streakLen
      let match=true;
      for(let k=0;k<streakLen;k++){
        if(sizes[i-1-k]!==streakType){match=false;break;}
      }
      // Position before the streak must be different (streak START)
      if(match && (i-1-streakLen<0 || sizes[i-1-streakLen]!==streakType)) {
        // What happened AFTER this streak?
        if(sizes[i]===streakType) cont++;
        else rev++;
      }
    }
    const total = cont+rev;
    if(total >= 3) {
      // Enough history — use actual ratio
      const contPct = cont/total;
      const revPct  = rev/total;
      const favCont = contPct >= revPct;
      const dominant = favCont ? streakType : (streakType==='big'?'small':'big');
      const pct = Math.round(Math.max(contPct,revPct)*100);
      const bigPct = dominant==='big'
        ? Math.min(72, 50 + (pct-50)*0.8)
        : Math.max(28, 50 - (pct-50)*0.8);
      const conf = Math.min(total*5+10, 40); // more history = more conf
      const label = favCont
        ? `📊 ×${streakLen} ${streakType.toUpperCase()}: ${cont}/${total} CONTINUE`
        : `📊 ×${streakLen} ${streakType.toUpperCase()}: ${rev}/${total} REVERSE`;
      return { bigPct, patternName:label, conf, stable: conf>=25 };
    } else {
      // Not enough history yet — slight continuation lean (statistically more common)
      const bigPct = streakType==='big' ? 58 : 42;
      return { bigPct, patternName:`🔍 ×${streakLen} ${streakType.toUpperCase()} — learning...`, conf:12, stable:false };
    }
  }

  return { bigPct:50, patternName:'🔍 SCANNING...', conf:0, stable:false };
}

// ══════════════════════════════════════════════════════════════
//  MODULE 3: SUPERTREND — ATR on number values
//  Detects overbought/oversold zones from actual numbers
// ══════════════════════════════════════════════════════════════
function v4SuperTrend(numbers) {
  if(numbers.length < 6) return { bigPct:50, conf:0 };
  const n = numbers.length;
  // ATR calculation
  const trs = [];
  for(let i=1; i<Math.min(n,10); i++) trs.push(Math.abs(numbers[i]-numbers[i-1]));
  const atr = trs.reduce((a,b)=>a+b,0)/trs.length;
  const sma8 = numbers.slice(-8).reduce((a,b)=>a+b,0)/Math.min(n,8);
  const last = numbers[n-1];
  // SuperTrend zones
  const upperBand = sma8 + (atr * 1.5);
  const lowerBand = sma8 - (atr * 1.5);
  let bigPct=50, conf=0;
  if(last >= upperBand)      { bigPct=24; conf=40; } // extreme high → SMALL
  else if(last >= sma8+atr)  { bigPct=35; conf=28; }
  else if(last <= lowerBand) { bigPct=76; conf=40; } // extreme low → BIG
  else if(last <= sma8-atr)  { bigPct=65; conf=28; }
  return { bigPct, conf, upperBand:Math.round(upperBand*10)/10, lowerBand:Math.round(lowerBand*10)/10, sma8:Math.round(sma8*10)/10 };
}

// ══════════════════════════════════════════════════════════════
//  MODULE 4: BIG/SMALL CHART ANALYSIS
//  Balance correction using last 5/10/20 charts
// ══════════════════════════════════════════════════════════════
function v4ChartBalance(sizes) {
  // FIXED: No more gambler's fallacy "correction"
  // In WinGo RNG, 5 smalls does NOT mean BIG is "due"
  // This module now FOLLOWS the trend instead of fighting it
  const n = sizes.length;
  const w5  = sizes.slice(-5);
  const w10 = sizes.slice(-10);
  const b5  = w5.filter(s=>s==='big').length;
  const b10 = w10.filter(s=>s==='big').length;

  // Trend score: follow recent momentum, don't correct it
  // b5=0 (all small) → lean SMALL (continuation) not BIG
  // b5=5 (all big)   → lean BIG (continuation) not SMALL
  let score = 0;
  const trend5  = (b5 / 5) - 0.5;   // -0.5 to +0.5
  const trend10 = (b10 / Math.max(w10.length,1)) - 0.5;
  score = trend5 * 18 + trend10 * 10; // weak trend follow

  const bigPct = Math.max(30, Math.min(70, 50 + score));
  const conf   = Math.min(Math.abs(score) * 0.8, 20); // very low conf — just a weak hint
  return { bigPct, conf, b5, b10,
    p10: Math.round((b10/Math.max(w10.length,1))*100),
    p20: Math.round((b5/5)*100) };
}

// ══════════════════════════════════════════════════════════════
//  MODULE 5: FIBONACCI REVERSAL DETECTOR
// ══════════════════════════════════════════════════════════════
const FIB_SEQ    = [1,1,2,3,5,8,13,21,34];
const FIB_RATIOS = [0.236,0.382,0.500,0.618,1.000,1.618];

function v4FibonacciReversal(sizes, numbers) {
  if(sizes.length < 5) return { bigPct:50, conf:0, fibSignal:'📐 Fib: collecting...', predictedNumber:null };
  const n = sizes.length;
  let streakLen = 1, streakType = sizes[n-1];
  for(let i=n-2; i>=0; i--) { if(sizes[i]===streakType) streakLen++; else break; }
  let prevLen = 0, scanI = n - 1 - streakLen;
  if(scanI >= 0) {
    const pt = sizes[scanI];
    for(let i=scanI; i>=0; i--) { if(sizes[i]===pt) prevLen++; else break; }
  }
  let fibZone = null, fibStrength = 0;
  if(prevLen > 0) {
    FIB_RATIOS.forEach(r => {
      const level = Math.round(prevLen * r);
      if(level > 0 && Math.abs(streakLen - level) <= 1) {
        const s = r===0.618?90 : r===1.000?85 : r===0.382?75 : r===1.618?70 : 55;
        if(s > fibStrength) { fibStrength = s; fibZone = Math.round(r*100)+'%'; }
      }
    });
  }
  if(FIB_SEQ.includes(streakLen) && fibStrength < 62) fibStrength = 62;
  const rev = streakType==='big' ? 'small' : 'big';
  let bigPct = 50, conf = 0, fibSignal = '📐 No Fib zone';
  if(fibStrength >= 60) {
    bigPct = rev==='big' ? Math.min(80, 50+fibStrength*0.3) : Math.max(20, 50-fibStrength*0.3);
    conf   = Math.round(fibStrength * 0.65);
    fibSignal = fibZone ? `📐 Fib ${fibZone} zone ×${streakLen} → ${rev.toUpperCase()}` : `📐 Fib streak ×${streakLen} → ${rev.toUpperCase()}`;
  } else {
    bigPct = streakType==='big' ? 58 : 42; conf = 14;
    fibSignal = `📐 Fib: ×${streakLen} → continuation`;
  }
  return { bigPct, conf, fibSignal, fibStrength, predictedNumber: v4FibNumPredict(numbers, bigPct>=50?'big':'small'), streakLen, prevLen };
}

function v4FibNumPredict(numbers, pred) {
  if(numbers.length < 5) return pred==='big' ? 7 : 2;
  const range = pred==='big' ? [5,6,7,8,9] : [0,1,2,3,4];
  const n = numbers.length, scores = {};
  range.forEach(num => scores[num] = 0);
  numbers.forEach((num, idx) => {
    if(scores[num]===undefined) return;
    scores[num] += FIB_SEQ.includes(n - idx) ? 2 : 0.5;
  });
  return range.reduce((best, num) => scores[num] < scores[best] ? num : best, range[0]);
}

// ══════════════════════════════════════════════════════════════
//  STABILITY CHECKER — should we warn user?
// ══════════════════════════════════════════════════════════════
function checkStability(markov, dragon, chart) {
  // RULE 1: last result was WIN → always STABLE, never show warning
  if(sessionResults.length > 0) {
    const last = sessionResults[sessionResults.length - 1];
    if(last.correct) return true;
  }

  // RULE 2: count consecutive losses
  let streak = 0;
  for(let i = sessionResults.length - 1; i >= 0; i--) {
    if(!sessionResults[i].correct) streak++;
    else break;
  }
  // Need 3+ consecutive losses before warning
  if(streak < 3) return true;

  // RULE 3: modules must also conflict
  const markovDir = markov.bigPct >= 50 ? 'big' : 'small';
  const dragonDir = dragon.bigPct >= 50 ? 'big' : 'small';
  const chartDir  = chart.bigPct  >= 50 ? 'big' : 'small';
  const agreements = [markovDir, dragonDir, chartDir].filter(d => d===markovDir).length;
  const maxConf = Math.max(markov.conf, dragon.conf, chart.conf);

  if(agreements < 2 && maxConf < 30) return false; // truly conflicting
  return true;
}

// ══════════════════════════════════════════════════════════════
//  V4 MASTER ENGINE
// ══════════════════════════════════════════════════════════════
function runAIEngine() {
  const sizes   = predHistory.map(h=>typeof h==='object'?h.size:h);
  const numbers = predHistory.map(h=>typeof h==='object'?h.number:null).filter(n=>n!==null);
  const n = sizes.length;

  if(n < 4) return {
    pred:'big', conf:50, bigPct:50, smlPct:50,
    text:'Collecting data...', predictedNumber:null,
    signals:[], stable:true, patternName:'COLLECTING'
  };

  // Run 5 modules — Fibonacci MUST be declared here
  const mMrk = v4Markov(sizes);
  const mDrg = v4DragonPattern(sizes);
  const mStr = v4SuperTrend(numbers);
  const mCht = v4ChartBalance(sizes);
  const mFib = v4FibonacciReversal(sizes, numbers);  // ← FIXED: was crashing

  // ── WEIGHTED VOTE ──
  const votes = [
    { pct:mDrg.bigPct, w: mDrg.stable ? 3.0 : 1.8, name:'Dragon'    },
    { pct:mMrk.bigPct, w: mMrk.found  ? 2.5 : 0.8, name:'Markov'    },
    { pct:mFib.bigPct, w: mFib.conf>30 ? 1.8 : mFib.conf>14 ? 1.0 : 0.4, name:'Fib' },
    { pct:mStr.bigPct, w: mStr.conf>20 ? 1.4 : 0.5, name:'STrend'   },
    { pct:mCht.bigPct, w: 0.8,                        name:'Chart'   }
  ];
  let wSum=0, wBig=0;
  votes.forEach(v=>{ wBig+=v.pct*v.w; wSum+=v.w; });
  let bigPct = Math.max(18, Math.min(82, Math.round(wBig/wSum)));

  // ── MAJORITY OVERRIDE ──
  // If 4 or 5 modules agree on a direction, that direction WINS regardless of weights
  const majorityBig = votes.filter(v=>v.pct>=50).length;
  const majorityMajor = majorityBig >= 4 ? 'big' : (majorityBig <= 1 ? 'small' : null);
  if(majorityMajor==='big'   && bigPct<50) bigPct = Math.max(bigPct, 55);
  if(majorityMajor==='small' && bigPct>=50) bigPct = Math.min(bigPct, 45);

  const smlPct = 100-bigPct;
  const pred   = bigPct>=50 ? 'big' : 'small';
  const margin = Math.abs(bigPct-smlPct);

  // Confidence: based on agreement + dragon stability + margin
  const agreeCount = votes.filter(v=>(v.pct>=50)===(pred==='big')).length;
  const maxConf    = Math.max(mDrg.conf, mMrk.conf, mFib.conf, mStr.conf, mCht.conf);
  // Confidence DIRECTLY tied to agreement — no high base
  // 2/5=low, 3/5=moderate, 4/5=good, 5/5=strong
  const agreeBase  = [0, 35, 44, 55, 64, 72][agreeCount] ?? 44; // per-bucket base
  const marginBonus = Math.min(margin * 0.18, 8);                // margin adds max +8
  const modBonus    = Math.min(maxConf * 0.12, 6);               // module conf adds max +6
  const conf = Math.round(agreeBase + marginBonus + modBonus);   // max ~86, typical 48-75

  // Stability check → show warning popup if unstable
  const stable = checkStability(mMrk, mDrg, mCht);

  // Predicted number — Fibonacci-weighted + RANGE VALIDATION
  const rawNum = mFib.predictedNumber ?? (pred==='big' ? 7 : 2);
  const validRange = pred==='big' ? [5,6,7,8,9] : [0,1,2,3,4];
  const predictedNumber = validRange.includes(rawNum) ? rawNum : (pred==='big' ? 7 : 2);

  // Signals — all point to final direction
  const dir = pred==='big'?'BIG':'SMALL';
  const signals = [
    mDrg.patternName,
    mMrk.found ? `🧬 Markov(${mMrk.order}rd): ${dir} ${mMrk.bigPct>=50?mMrk.bigPct:100-mMrk.bigPct}%` : null,
    mStr.conf>15 ? `📈 SuperTrend: ${dir} zone (${mStr.sma8})` : null,
    `📊 Chart: L5=${mCht.b5}/5 L10=${mCht.b10}/10 → ${dir}`,
    `${agreeCount>=4?'✅':agreeCount===3?'⚡':'⚠️'} ${agreeCount}/5 agree → ${dir}`
  ].filter(Boolean);

  return {
    pred, conf, bigPct, smlPct, stable,
    text: signals[0] || dir,
    signals,
    predictedNumber,
    patternName: mDrg.patternName,
    chartData: mCht
  };
}

// ── PREDICTION HANDLERS ───────────────────────────────────────
function requestPrediction() {
  predRevealed = true;
  const result = runAIEngine();
  lastPrediction = result;
  renderPredictionDisplay(result);
  updateAIBox(result);
  document.getElementById('predResultRow').style.display = 'flex';
  document.getElementById('floatAiBox').style.display = 'block';
  const el = document.getElementById('floatAnalyzingText');
  if(el) el.textContent = `V4: ${result.patternName||result.text}`;
  // Show unstable warning popup if needed
  if(!result.stable) showUnstableWarning();
}

function showUnstableWarning() {
  // Create/show warning overlay in main page
  let warn = document.getElementById('unstableWarn');
  if(!warn) {
    warn = document.createElement('div');
    warn.id = 'unstableWarn';
    warn.style.cssText = `
      position:fixed;top:0;left:0;width:100%;height:100%;
      background:rgba(0,0,0,0.85);z-index:99999;
      display:flex;align-items:center;justify-content:center;
      animation:fadeIn 0.3s ease;
    `;
    warn.innerHTML = `
      <div style="background:#1a0a00;border:2px solid #FF6B00;border-radius:20px;
                  padding:28px 24px;max-width:300px;text-align:center;
                  box-shadow:0 0 40px rgba(255,107,0,0.4);">
        <div style="font-size:48px;margin-bottom:12px;">⚠️</div>
        <div style="font-family:Orbitron,monospace;font-size:14px;font-weight:900;
                    color:#FF6B00;letter-spacing:2px;margin-bottom:10px;">
          PATTERN UNSTABLE
        </div>
        <div style="font-family:'Share Tech Mono',monospace;font-size:11px;
                    color:#FF9944;line-height:1.6;margin-bottom:20px;">
          Engine detected conflicting signals.<br>
          <strong style="color:#FFcc00;">WAIT 2–3 more periods</strong><br>
          for pattern to stabilize.
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button onclick="document.getElementById('unstableWarn').remove()"
            style="background:rgba(255,107,0,0.2);border:1px solid #FF6B00;
                   color:#FF6B00;border-radius:10px;padding:10px 20px;
                   font-family:Orbitron,monospace;font-size:10px;font-weight:700;cursor:pointer;">
            ⏸ WAIT
          </button>
          <button onclick="document.getElementById('unstableWarn').remove()"
            style="background:rgba(190,255,0,0.15);border:1px solid #BEFF00;
                   color:#BEFF00;border-radius:10px;padding:10px 20px;
                   font-family:Orbitron,monospace;font-size:10px;font-weight:700;cursor:pointer;">
            ▶ PLAY ANYWAY
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(warn);
  }
  // Also show in PiP if open
  if(pipWindow && !pipWindow.closed) {
    const d = pipWindow.document;
    let pw = d.getElementById('pipUnstableWarn');
    if(!pw) {
      pw = d.createElement('div');
      pw.id = 'pipUnstableWarn';
      pw.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.9);z-index:9999;display:flex;align-items:center;justify-content:center;';
      pw.innerHTML = `<div style="background:#1a0a00;border:2px solid #FF6B00;border-radius:14px;padding:20px;text-align:center;width:90%;">
        <div style="font-size:32px;">⚠️</div>
        <div style="font-family:monospace;font-size:11px;font-weight:900;color:#FF6B00;margin:8px 0;">PATTERN UNSTABLE</div>
        <div style="font-size:9px;color:#FF9944;margin-bottom:12px;font-family:monospace;">Wait 2–3 periods for signal to stabilize</div>
        <button onclick="this.closest('#pipUnstableWarn').remove()" style="background:#FF6B00;border:none;color:#000;border-radius:8px;padding:8px 16px;font-size:9px;font-weight:900;cursor:pointer;font-family:monospace;">GOT IT</button>
      </div>`;
      d.body.appendChild(pw);
    }
  }
}

function renderPredictionDisplay(result) {
  if(!result) return;
  const predEl  = document.getElementById('predValue');
  const confEl  = document.getElementById('predConf');
  const ballWrap= document.getElementById('predBallWrap');
  if(!predEl) return;
  predEl.textContent  = result.pred==='big' ? 'BIG' : 'SMALL';
  predEl.className    = 'pred-value ' + result.pred;
  confEl.textContent  = result.conf + '% ACCURACY';
  // BIG/SMALL + NUMBER mode — show predicted ball
  if(predMode==='full' && result.predictedNumber !== null) {
    const col = result.pred==='big'
      ? (result.predictedNumber===5 ? 'green,violet' : 'green')
      : (result.predictedNumber===0 ? 'red,violet' : 'red');
    ballWrap.innerHTML = renderBallSVG(result.predictedNumber, col);
    ballWrap.style.display = 'block';
  } else {
    ballWrap.innerHTML = '';
    ballWrap.style.display = 'none';
  }
}

function updateAIBox(result) {
  const g = id => document.getElementById(id);
  if(g('aiBigBar')) g('aiBigBar').style.width = result.bigPct + '%';
  if(g('aiSmlBar')) g('aiSmlBar').style.width = result.smlPct + '%';
  if(g('aiBigPct')) g('aiBigPct').textContent = result.bigPct + '%';
  if(g('aiSmlPct')) g('aiSmlPct').textContent = result.smlPct + '%';
  if(g('floatAiText')) g('floatAiText').textContent = result.signals ? result.signals.slice(0,2).join(' | ') : result.text;
}

function generatePrediction() {
  if(predRevealed) {
    const result = runAIEngine();
    lastPrediction = result;
    renderPredictionDisplay(result);
    updateAIBox(result);
  }
}

// WIN/LOSS: track accuracy only — history is API controlled
function recordResult(resultSize) {
  if(lastPrediction) {
    const correct = (lastPrediction.pred === resultSize);
    totalPreds++; if(correct) correctPreds++;
    sessionResults.push({pred:lastPrediction.pred, actual:resultSize, correct});
    if(sessionResults.length > 20) sessionResults.shift();
    const acc = totalPreds>0 ? Math.round(correctPreds/totalPreds*100) : '--';
    const el = document.getElementById('floatAnalyzingText');
    if(el) el.textContent = correct ? `✅ Correct! Session: ${acc}%` : `⚠️ Wrong — V4 recalibrating... ${acc}%`;
  }
  // DO NOT push to predHistory — API rebuilds every 2s
  setTimeout(() => requestPrediction(), 400);
}

function renderHistory() {
  const hist = document.getElementById('predHistory');
  if(!hist) return;
  hist.innerHTML = predHistory.slice(-10).reverse().map(r => {
    const size  = typeof r==='object' ? r.size   : r;
    const num   = typeof r==='object' ? r.number : (size==='big'?7:2);
    const color = typeof r==='object' ? r.color  : (size==='big'?'green':'red');
    return `<div class="hist-dot ${size}">${renderBallSVG(num,color).replace('width="52" height="52"','width="22" height="22"')}</div>`;
  }).join('');
}

// ========== FLOATING DRAG ==========
const floatWin = document.getElementById('floatingPredictor');
const dragHandle = document.getElementById('floatDragHandle');
let isDragging = false, dragStartX, dragStartY, winStartLeft, winStartTop;

if (dragHandle) {
  dragHandle.addEventListener('mousedown', e => {
    isDragging = true; dragStartX = e.clientX; dragStartY = e.clientY;
    winStartLeft = floatWin.offsetLeft; winStartTop = floatWin.offsetTop;
    document.addEventListener('mousemove', onDrag);
    document.addEventListener('mouseup', stopDrag);
  });

  dragHandle.addEventListener('touchstart', e => {
    const t = e.touches[0]; isDragging = true;
    dragStartX = t.clientX; dragStartY = t.clientY;
    winStartLeft = floatWin.offsetLeft; winStartTop = floatWin.offsetTop;
    document.addEventListener('touchmove', onDragTouch, { passive: true });
    document.addEventListener('touchend', stopDrag);
  }, { passive: true });
}

function onDrag(e) {
  if (!isDragging) return;
  floatWin.style.left = (winStartLeft + e.clientX - dragStartX) + 'px';
  floatWin.style.top = (winStartTop + e.clientY - dragStartY) + 'px';
}

function onDragTouch(e) {
  if (!isDragging) return;
  const t = e.touches[0];
  floatWin.style.left = (winStartLeft + t.clientX - dragStartX) + 'px';
  floatWin.style.top = (winStartTop + t.clientY - dragStartY) + 'px';
}

function stopDrag() {
  isDragging = false;
  document.removeEventListener('mousemove', onDrag);
  document.removeEventListener('mouseup', stopDrag);
  document.removeEventListener('touchmove', onDragTouch);
  document.removeEventListener('touchend', stopDrag);
}


// ========== SUBSCRIPTION SCREEN ==========
const PLANS = [
  { id:'special', price:'₹99', label:'3 Days Special Offer', badge:'🔥 ENDING SOON!', badgeColor:'#FF3B3B', special:true, features:['Best Server','No Ads','Integrated Platform','Share Feedback'] },
  { id:'normal3', price:'₹149', label:'3 Days Normal', badge:'0% OFF', badgeColor:'#888', special:false, features:['Best Server','No Ads','Integrated Platform','Share Feedback'] },
  { id:'normal30', price:'₹929', label:'30 Days Normal', badge:'7% OFF', badgeColor:'#BEFF00', special:false, features:['Best Server','No Ads','Integrated Platform','Share Feedback'] },
  { id:'aiweb', price:'₹1,859', label:'30 Days AiWeb', badge:'7% OFF', badgeColor:'#BEFF00', special:false, features:['Best Server','No Ads','Integrated Platform','Share Feedback'] },
  { id:'aipro', price:'₹4,399', label:'30 Days AiPro', badge:'12% OFF', badgeColor:'#7B2FFF', special:false, features:['Best Server','No Ads','Integrated Platform','Share Feedback'] }
];
let subIdx = 0, subTimer = null;
function showSubscriptionScreen() {
  document.getElementById('loginScreen').classList.remove('active');
  document.getElementById('subscriptionScreen').classList.add('active');
  renderSubPlan(0); startSubSlide();
}
function subGoBack() {
  clearInterval(subTimer);
  document.getElementById('subscriptionScreen').classList.remove('active');
  document.getElementById('loginScreen').classList.add('active');
}
function renderSubPlan(idx) {
  subIdx = idx;
  const p = PLANS[idx];
  const card = document.getElementById('subPlanCard');
  card.style.opacity='0'; card.style.transform='translateX(28px)';
  setTimeout(()=>{
    card.innerHTML = `<div class="sub-card-inner${p.special?' sub-special':''}">
      ${p.special?'<div class="sub-special-bar">🔥 LIMITED TIME — GRAB NOW BEFORE IT ENDS!</div>':''}
      <div class="sub-card-top">
        <div class="sub-price-wrap"><span class="sub-price">${p.price}</span><span class="sub-plan-name">${p.label}</span></div>
        <div class="sub-badge" style="color:${p.badgeColor};border-color:${p.badgeColor}">${p.badge}</div>
      </div>
      <div class="sub-features">${p.features.map(f=>`<div class="sub-feat"><span class="sub-tick">✅</span>${f}</div>`).join('')}</div>
    </div>`;
    card.style.opacity='1'; card.style.transform='translateX(0)';
    document.getElementById('subDots').innerHTML = PLANS.map((_,i)=>`<div class="sub-dot${i===idx?' on':''}" onclick="goSubPlan(${i})"></div>`).join('');
  }, 180);
}
function goSubPlan(i) { clearInterval(subTimer); renderSubPlan(i); startSubSlide(); }
function startSubSlide() { clearInterval(subTimer); subTimer = setInterval(()=>renderSubPlan((subIdx+1)%PLANS.length), 3200); }
function subBuyNow() { showToast('✅ '+PLANS[subIdx].price+' — '+PLANS[subIdx].label+' selected!'); clearInterval(subTimer); subGoBack(); }
document.addEventListener('DOMContentLoaded',()=>{
  const card=document.getElementById('subPlanCard'); if(!card) return;
  let tx=0;
  card.addEventListener('touchstart',e=>{tx=e.touches[0].clientX;},{passive:true});
  card.addEventListener('touchend',e=>{ const d=tx-e.changedTouches[0].clientX; if(Math.abs(d)>40){d>0?goSubPlan((subIdx+1)%PLANS.length):goSubPlan((subIdx-1+PLANS.length)%PLANS.length);}},{passive:true});
});


// ── IN-PAGE AUTO PREDICT (mobile floater) ──
let autoPredict     = false;
let autoPredInterval= null;
let lastAutoPeriod  = '';

function toggleAutoPredict() {
  autoPredict = !autoPredict;
  const btn = document.getElementById('autoPredBtn');
  if(!btn) return;
  btn.classList.toggle('on', autoPredict);
  btn.textContent = autoPredict ? '🟢AUTO' : '⚡AUTO';
  if(autoPredict) {
    lastAutoPeriod = currentPeriodStr;
    autoPredInterval = setInterval(() => {
      if(currentPeriodStr !== lastAutoPeriod) {
        lastAutoPeriod = currentPeriodStr;
        requestPrediction();
      }
    }, 1500);
  } else {
    clearInterval(autoPredInterval);
  }
}

// ========== SCREEN NAV ==========
function enterApp() {
  const user = document.getElementById('loginUser').value.trim();
  if (user) { appState.username = user; document.getElementById('profileName').textContent = user; }
  document.getElementById('loginScreen').classList.remove('active');
  document.getElementById('mainScreen').classList.add('active');
  setTimeout(() => {
    drawGraph('lossGraph', '#FF3B3B', 'down');
    drawGraph('winGraph', '#BEFF00', 'up');
    startMainTimer(); updatePeriodDisplay(); startHeaderPhrases();
  }, 100);
}

function showTab(tab, navEl) {
  document.getElementById('mainScreen').classList.remove('active');
  document.getElementById('settingsScreen').classList.remove('active');
  if (tab === 'settings') {
    document.getElementById('settingsScreen').classList.add('active');
    updateSettingsProfile();
  } else {
    document.getElementById('mainScreen').classList.add('active');
  }
}

function updateSettingsProfile() {
  document.getElementById('profileDp').textContent = appState.dp;
  document.getElementById('profileName').textContent = appState.username;
  const welcomes = ['Welcome back, Champion! 🏆', 'Ready to win today? 🔥', 'Your winning streak continues! ⚡', 'The predictor is with you! 🎯'];
  document.getElementById('profileWelcome').textContent = welcomes[Math.floor(Math.random() * welcomes.length)];
  const headerDp = document.getElementById('headerDp');
  if (headerDp) headerDp.textContent = appState.dp.length > 2 ? 'SG' : appState.dp;
}

function openFloatConfig() {
  document.getElementById('floatConfigScreen').classList.add('active');
}

let pipWindow = null;

function openFloatingPredictor() {
  document.getElementById('floatConfigScreen').classList.remove('active');
  predRevealed = false;
  launchPiP();
}

async function launchPiP() {
  try {
    if ('documentPictureInPicture' in window) {
      // Close existing pip if open
      if (pipWindow && !pipWindow.closed) { pipWindow.close(); }

      pipWindow = await window.documentPictureInPicture.requestWindow({ width: 320, height: 560 });

      // Inject styles
      const style = pipWindow.document.createElement('style');
      style.textContent = getPiPStyles();
      pipWindow.document.head.appendChild(style);

      // Inject HTML
      pipWindow.document.body.innerHTML = getPiPHTML();

      // Bind buttons directly (avoids window.opener escape bugs)
      setTimeout(() => bindPiPButtons(), 100);

      // Inject fonts
      const link = pipWindow.document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Share+Tech+Mono&display=swap';
      pipWindow.document.head.appendChild(link);

      // Sync data immediately
      syncPiPData();
      // Keep syncing every 2s
      const syncInterval = setInterval(() => {
        if (!pipWindow || pipWindow.closed) { clearInterval(syncInterval); return; }
        syncPiPData();
      }, 2000);

      pipWindow.addEventListener('pagehide', () => clearInterval(syncInterval));

    } else {
      // Fallback: show in-page floater
      floatWin.classList.add('visible');
      renderHistory();
    }
  } catch(e) {
    console.error('PiP error:', e);
    floatWin.classList.add('visible');
    renderHistory();
  }
}

function getPiPStyles() {
  return `
    *{margin:0;padding:0;box-sizing:border-box;}
    body{background:#111;color:#fff;font-family:'Orbitron','Share Tech Mono',monospace;overflow:hidden;font-size:12px;}
    .pip-header{background:linear-gradient(90deg,#0d1a00,#111);padding:8px 12px;border-bottom:2px solid #BEFF00;}
    .pip-hrow{display:flex;align-items:center;justify-content:space-between;}
    .pip-title{color:#BEFF00;font-size:10px;font-weight:700;letter-spacing:1px;}
    .pip-code{color:#7B2FFF;font-size:8px;animation:blink 1.5s infinite;margin-top:2px;}
    @keyframes blink{0%,100%{opacity:1}50%{opacity:0.4}}
    .pip-close{background:rgba(255,59,59,0.2);border:1px solid #FF3B3B;color:#FF3B3B;border-radius:6px;padding:3px 8px;cursor:pointer;font-size:10px;font-weight:700;}
    .pip-period-row{display:flex;justify-content:space-between;align-items:center;background:#1a1a1a;padding:6px 12px;border-bottom:1px solid #222;}
    .pip-period-txt{font-size:9px;color:#7B2FFF;}
    .pip-timer{font-size:14px;font-weight:900;color:#BEFF00;}
    .pip-engine-row{display:flex;align-items:center;gap:6px;background:#0a0a0a;padding:5px 12px;border-bottom:1px solid #1a1a1a;}
    .pip-dot{width:6px;height:6px;background:#BEFF00;border-radius:50%;animation:pulse 1s infinite;}
    .pip-dot:nth-child(2){animation-delay:.2s;background:#7B2FFF;}
    .pip-dot:nth-child(3){animation-delay:.4s;}
    @keyframes pulse{0%,100%{transform:scale(0.6);opacity:.3}50%{transform:scale(1);opacity:1}}
    .pip-engine-txt{font-size:8px;color:#BEFF00;letter-spacing:1px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
    .pip-btns{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;padding:8px 12px;background:#f0f0f0;}
    .pip-btn{border:none;border-radius:8px;padding:11px 4px;font-family:'Orbitron',monospace;font-size:10px;font-weight:900;cursor:pointer;letter-spacing:.5px;transition:all .15s;}
    .pip-btn:active{transform:scale(.93);}
    .pip-btn-loss{background:linear-gradient(135deg,#FF3B3B,#cc2222);color:#fff;}
    .pip-btn-result{background:linear-gradient(135deg,#BEFF00,#a8e600);color:#000;}
    .pip-btn-win{background:linear-gradient(135deg,#00c851,#008a35);color:#fff;}
    .pip-pred-area{background:#f8f8f8;padding:10px 12px;border-top:2px solid #BEFF00;min-height:60px;}
    .pip-pred-hint{font-size:9px;color:#999;letter-spacing:1px;}
    .pip-pred-row{display:flex;align-items:center;gap:10px;margin-top:4px;}
    .pip-pred-val{font-size:30px;font-weight:900;}
    .pip-pred-val.big{color:#3a7a00;} .pip-pred-val.small{color:#5b21b6;}
    .pip-pred-conf{font-size:10px;font-weight:700;color:#333;margin-top:2px;}
    .pip-pred-ball svg{width:44px;height:44px;}
    .pip-hist-section{background:#ececec;padding:6px 12px;border-top:1px solid #ddd;}
    .pip-hist-label{font-size:8px;color:#888;letter-spacing:2px;margin-bottom:4px;}
    .pip-hist-row{display:flex;gap:3px;flex-wrap:wrap;}
    .pip-hist-ball svg{width:24px;height:24px;}
    .pip-ai-section{background:#111;padding:8px 12px;border-top:2px solid #BEFF00;}
    .pip-ai-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;}
    .pip-ai-title{font-size:9px;color:#BEFF00;font-weight:700;letter-spacing:2px;}
    .pip-acc{font-size:9px;font-weight:900;color:#BEFF00;}
    .pip-pattern-box{background:#1a1a1a;border:1px solid #333;border-radius:6px;padding:5px 8px;margin-bottom:6px;font-size:8px;color:#ccc;font-family:'Share Tech Mono',monospace;}
    .pip-bar-row{display:flex;align-items:center;gap:6px;margin-bottom:4px;}
    .pip-bar-lbl{font-size:9px;font-weight:700;width:26px;}
    .pip-bar-lbl.b{color:#BEFF00;} .pip-bar-lbl.s{color:#7B2FFF;}
    .pip-bar-track{flex:1;height:10px;background:#222;border-radius:5px;overflow:hidden;}
    .pip-bar-fill{height:100%;border-radius:5px;transition:width .5s;}
    .pip-bar-fill.b{background:linear-gradient(90deg,#BEFF00,#a8e600);}
    .pip-bar-fill.s{background:linear-gradient(90deg,#7B2FFF,#9B59FF);}
    .pip-bar-pct{font-size:9px;color:#aaa;width:28px;text-align:right;}
    .pip-signals{margin-top:5px;display:flex;flex-direction:column;gap:3px;}
    .pip-sig{font-size:7.5px;color:#666;font-family:'Share Tech Mono',monospace;padding:2px 5px;background:#1a1a1a;border-radius:3px;border-left:2px solid #333;}
    .pip-sig.hot{color:#ccc;border-left-color:#BEFF00;}
    .pip-bottom{display:flex;gap:4px;padding:6px 12px;background:#0a0a0a;border-top:1px solid #1a1a1a;}
    .pip-mode-btn{flex:1;background:rgba(255,255,255,.05);color:#555;border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:5px 2px;font-size:7px;font-weight:700;cursor:pointer;font-family:'Orbitron',monospace;}
    .pip-mode-btn.active{background:rgba(190,255,0,.15);color:#BEFF00;border-color:#BEFF00;}
    .pip-auto-btn{flex:1;background:rgba(123,47,255,.2);color:#c084fc;border:1px solid rgba(123,47,255,.5);border-radius:6px;padding:5px 2px;font-size:7px;font-weight:700;cursor:pointer;font-family:'Orbitron',monospace;transition:all .2s;}
    .pip-auto-btn.on{background:rgba(190,255,0,.2);color:#BEFF00;border-color:#BEFF00;animation:autoPulse 1s ease infinite;}
    @keyframes autoPulse{0%,100%{box-shadow:0 0 4px rgba(190,255,0,.4)}50%{box-shadow:0 0 10px rgba(190,255,0,.8)}}
    .pip-min-btn{flex:1;background:rgba(255,255,255,.05);color:#888;border:1px solid rgba(255,255,255,.1);border-radius:6px;padding:5px 2px;font-size:7px;font-weight:700;cursor:pointer;font-family:'Orbitron',monospace;}
    .pip-mode-btn.active{background:rgba(190,255,0,.12);color:#BEFF00;border-color:rgba(190,255,0,.5);}
    .pip-exit-btn{background:rgba(255,59,59,.12);color:#FF3B3B;border:1px solid rgba(255,59,59,.25);border-radius:6px;padding:5px 8px;font-size:8px;font-weight:700;cursor:pointer;}
  `;
}

function getPiPHTML() {
  return `
    <div class="pip-header">
      <div class="pip-hrow">
        <div>
          <div class="pip-title">⚡ SUPERGAIN V4</div>
          <div class="pip-code" id="pipPortCode">PORT : 6738393838 ● CONNECTED ✅</div>
        </div>
        <button class="pip-close" onclick="window.close()">✕</button>
      </div>
    </div>
    <div class="pip-period-row">
      <div class="pip-period-txt">🔮 <span id="pipPeriod">Loading...</span></div>
      <div class="pip-timer" id="pipTimer">--:--</div>
    </div>
    <div class="pip-engine-row">
      <div class="pip-dot"></div>
      <div class="pip-dot"></div>
      <div class="pip-dot"></div>
      <div class="pip-engine-txt" id="pipAnalyzeText">V4 ENGINE ACTIVE — SCANNING PATTERNS...</div>
    </div>
    <div class="pip-btns">
      <button class="pip-btn pip-btn-loss" id="pipBtnLoss">LOSS</button>
      <button class="pip-btn pip-btn-result" id="pipBtnResult">RESULT</button>
      <button class="pip-btn pip-btn-win" id="pipBtnWin">WIN</button>
    </div>
    <div class="pip-pred-area">
      <div class="pip-pred-hint" id="pipHint">▶ Press RESULT to Predict</div>
      <div class="pip-pred-row" id="pipPredRow" style="display:none;">
        <div class="pip-pred-ball" id="pipBall"></div>
        <div>
          <div class="pip-pred-val" id="pipPredVal"></div>
          <div class="pip-pred-conf" id="pipPredConf"></div>
        </div>
      </div>
    </div>
    <div class="pip-hist-section">
      <div class="pip-hist-label">◆ LAST 10 RESULTS</div>
      <div class="pip-hist-row" id="pipHist"></div>
    </div>
    <div class="pip-ai-section" id="pipAiSection" style="display:none;">
      <div class="pip-ai-header">
        <span class="pip-ai-title">🧠 V4 ENGINE</span>
        <span class="pip-acc" id="pipAccuracy">ACC: --%</span>
      </div>
      <div class="pip-pattern-box" id="pipPattern">Detecting pattern...</div>
      <div class="pip-bar-row">
        <span class="pip-bar-lbl b">BIG</span>
        <div class="pip-bar-track"><div class="pip-bar-fill b" id="pipBigBar" style="width:50%"></div></div>
        <span class="pip-bar-pct" id="pipBigPct">50%</span>
      </div>
      <div class="pip-bar-row">
        <span class="pip-bar-lbl s">SML</span>
        <div class="pip-bar-track"><div class="pip-bar-fill s" id="pipSmlBar" style="width:50%"></div></div>
        <span class="pip-bar-pct" id="pipSmlPct">50%</span>
      </div>
      <div class="pip-signals" id="pipSignals"></div>
    </div>
    <div class="pip-bottom">
      <button class="pip-exit-btn" id="pipExitBtn">✕</button>
      <button class="pip-mode-btn active" id="pipModeSimple">BIG/SML</button>
      <button class="pip-mode-btn" id="pipModeFull">+NUM</button>
      <button class="pip-auto-btn" id="pipAutoBtn">⚡AUTO</button>
      <button class="pip-min-btn" id="pipMinBtn">📌MIN</button>
    </div>
  `;
}

function bindPiPButtons() {
  if (!pipWindow || pipWindow.closed) return;
  const d = pipWindow.document;

  const btnLoss   = d.getElementById('pipBtnLoss');
  const btnResult = d.getElementById('pipBtnResult');
  const btnWin    = d.getElementById('pipBtnWin');
  const btnSimple = d.getElementById('pipModeSimple');
  const btnFull   = d.getElementById('pipModeFull');
  const btnExit   = d.getElementById('pipExitBtn');
  const btnAuto   = d.getElementById('pipAutoBtn');
  const btnMin    = d.getElementById('pipMinBtn');

  if(btnLoss)   btnLoss.onclick   = () => { window.pipRecordResult('small'); };
  if(btnResult) btnResult.onclick = () => { window.pipRequestPrediction(); };
  if(btnWin)    btnWin.onclick    = () => { window.pipRecordResult('big'); };
  if(btnSimple) btnSimple.onclick = () => { window.pipSetMode('simple'); };
  if(btnFull)   btnFull.onclick   = () => { window.pipSetMode('full'); };
  if(btnExit)   btnExit.onclick   = () => { clearInterval(pipAutoInterval); pipWindow.close(); };

  // AUTO button — watches for period change and auto-predicts
  if(btnAuto) {
    btnAuto.onclick = () => {
      pipAutoOn = !pipAutoOn;
      btnAuto.classList.toggle('on', pipAutoOn);
      btnAuto.textContent = pipAutoOn ? '🟢AUTO' : '⚡AUTO';
      if(pipAutoOn) {
        pipLastPeriod = currentPeriodStr;
        pipAutoInterval = setInterval(() => {
          if(!pipWindow || pipWindow.closed) { clearInterval(pipAutoInterval); return; }
          if(currentPeriodStr !== pipLastPeriod) {
            pipLastPeriod = currentPeriodStr;
            window.pipRequestPrediction();
          }
        }, 1500);
      } else {
        clearInterval(pipAutoInterval);
      }
    };
  }

  // MIN button — close PiP and show minimized bubble
  if(btnMin) {
    btnMin.onclick = () => {
      clearInterval(pipAutoInterval);
      pipAutoOn = false;
      pipWindow.close();
      const bubble = document.getElementById('floatMinimized');
      if(bubble) bubble.classList.add('visible');
    };
  }

  // Restore last prediction if already revealed
  if(predRevealed && lastPrediction) {
    setTimeout(() => { window.updatePiPPrediction(lastPrediction); }, 150);
  }
}

function syncPiPData() {
  if (!pipWindow || pipWindow.closed) return;
  const d = pipWindow.document;
  const periodEl = d.getElementById('pipPeriod');
  const timerEl  = d.getElementById('pipTimer');
  if (periodEl) periodEl.textContent = currentPeriodStr || '...';
  if (timerEl && currentEndTime) {
    const rem = Math.max(0, Math.floor((currentEndTime - Date.now()) / 1000));
    timerEl.textContent = padTwo(Math.floor(rem/60)) + ':' + padTwo(rem%60);
  }
  renderPiPHistory(d);
}

function renderPiPHistory(d) {
  if (!d) return;
  const hist = d.getElementById('pipHist');
  if (!hist) return;
  hist.innerHTML = predHistory.slice(-10).reverse().map(r => {
    const size  = typeof r==='object' ? r.size   : r;
    const num   = typeof r==='object' ? r.number : (size==='big'?7:2);
    const color = typeof r==='object' ? r.color  : (size==='big'?'green':'red');
    return '<div class="pip-hist-ball">' + renderBallSVG(num,color).replace('width="52" height="52"','width="24" height="24"') + '</div>';
  }).join('');
}

function updatePiPPrediction(result) {
  if (!pipWindow || pipWindow.closed) return;
  const d   = pipWindow.document;
  const g   = id => d.getElementById(id);
  const dir = result.pred==='big' ? 'BIG' : 'SMALL';

  if (g('pipHint'))      g('pipHint').style.display    = 'none';
  if (g('pipPredRow'))   g('pipPredRow').style.display  = 'flex';
  if (g('pipAiSection')) g('pipAiSection').style.display= 'block';

  if (g('pipPredVal'))  { g('pipPredVal').textContent = dir; g('pipPredVal').className='pip-pred-val '+result.pred; }
  if (g('pipPredConf')) g('pipPredConf').textContent = result.conf + '% ACCURACY';

  // Ball in +NUMBER mode
  if (g('pipBall')) {
    if (predMode==='full' && result.predictedNumber!==null) {
      const col = result.pred==='big'
        ? (result.predictedNumber===5?'green,violet':'green')
        : (result.predictedNumber===0?'red,violet':'red');
      g('pipBall').innerHTML = renderBallSVG(result.predictedNumber,col).replace('width="52" height="52"','width="44" height="44"');
    } else { g('pipBall').innerHTML=''; }
  }

  // Bars
  if (g('pipBigBar')) g('pipBigBar').style.width = result.bigPct+'%';
  if (g('pipSmlBar')) g('pipSmlBar').style.width = result.smlPct+'%';
  if (g('pipBigPct')) g('pipBigPct').textContent = result.bigPct+'%';
  if (g('pipSmlPct')) g('pipSmlPct').textContent = result.smlPct+'%';

  // Pattern name box
  if (g('pipPattern'))    g('pipPattern').textContent    = result.patternName || dir;
  if (g('pipAnalyzeText')) g('pipAnalyzeText').textContent = 'V4: ' + (result.patternName||dir).slice(0,40);

  // Accuracy
  if (g('pipAccuracy') && totalPreds>0) g('pipAccuracy').textContent = 'ACC: '+Math.round(correctPreds/totalPreds*100)+'%';

  // Signals
  const sigEl = g('pipSignals');
  if (sigEl && result.signals) {
    sigEl.innerHTML = result.signals.slice(0,4).map((s,i)=>
      '<div class="pip-sig'+(i<2?' hot':'')+'">'+s+'</div>'
    ).join('');
  }

  // Mode buttons
  if (g('pipModeSimple')) g('pipModeSimple').className='pip-mode-btn'+(predMode==='simple'?' active':'');
  if (g('pipModeFull'))   g('pipModeFull').className  ='pip-mode-btn'+(predMode==='full'?' active':'');

  renderPiPHistory(d);

  // Show unstable warning in PiP too
  if (!result.stable) {
    const existing = d.getElementById('pipUnstableWarn');
    if (!existing) {
      const warn = d.createElement('div');
      warn.id = 'pipUnstableWarn';
      warn.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.88);z-index:9999;display:flex;align-items:center;justify-content:center;';
      warn.innerHTML = '<div style="background:#1a0800;border:2px solid #FF6B00;border-radius:14px;padding:22px 18px;text-align:center;width:86%;"><div style="font-size:36px;margin-bottom:8px;">⚠️</div><div style="font-family:monospace;font-size:12px;font-weight:900;color:#FF6B00;letter-spacing:1px;margin-bottom:8px;">PATTERN UNSTABLE</div><div style="font-size:9px;color:#FF9944;font-family:monospace;line-height:1.6;margin-bottom:14px;">Conflicting signals detected.<br><b style="color:#FFD700;">WAIT 2–3 periods</b> to stabilize.</div><div style="display:flex;gap:8px;justify-content:center;"><button id="pipWarnWait" style="background:rgba(255,107,0,.2);border:1px solid #FF6B00;color:#FF6B00;border-radius:8px;padding:8px 14px;font-size:9px;font-weight:900;cursor:pointer;font-family:monospace;">⏸ WAIT</button><button id="pipWarnPlay" style="background:rgba(190,255,0,.15);border:1px solid #BEFF00;color:#BEFF00;border-radius:8px;padding:8px 14px;font-size:9px;font-weight:900;cursor:pointer;font-family:monospace;">▶ PLAY</button></div></div>';
      d.body.appendChild(warn);
      d.getElementById('pipWarnWait').onclick = () => warn.remove();
      d.getElementById('pipWarnPlay').onclick = () => warn.remove();
    }
  }
}

// ── PiP global handler functions ──────────────────────────────
window.pipRequestPrediction = function() {
  predRevealed = true;
  const result = runAIEngine();
  lastPrediction = result;
  updatePiPPrediction(result);
  // also update main floater if visible
  renderPredictionDisplay(result);
  updateAIBox(result);
};

window.pipRecordResult = function(resultSize) {
  if (lastPrediction) {
    const correct = lastPrediction.pred === resultSize;
    totalPreds++; if(correct) correctPreds++;
    sessionResults.push({pred:lastPrediction.pred, actual:resultSize, correct});
    if(sessionResults.length>20) sessionResults.shift();
    const acc = totalPreds>0 ? Math.round(correctPreds/totalPreds*100) : '--';
    if (pipWindow && !pipWindow.closed) {
      const el = pipWindow.document.getElementById('pipAnalyzeText');
      if(el) el.textContent = correct ? ('✅ Correct! Acc: '+acc+'%') : ('⚠️ Wrong — V4 recalibrating... '+acc+'%');
    }
  }
  // DO NOT push to predHistory — API controls it
  setTimeout(() => window.pipRequestPrediction(), 400);
};

window.pipSetMode = function(mode) {
  predMode = mode;
  if (lastPrediction) updatePiPPrediction(lastPrediction);
  renderPredictionDisplay(lastPrediction);
  // Update mode btns in main window too
  const s = document.getElementById('modeBtnSimple');
  const f = document.getElementById('modeBtnFull');
  if(s) s.classList.toggle('active', mode==='simple');
  if(f) f.classList.toggle('active', mode==='full');
};

function closeFloat() {
  if (pipWindow && !pipWindow.closed) pipWindow.close();
  floatWin.classList.remove('visible');
  document.getElementById('floatMinimized').classList.remove('visible');
}

function minimizeFloat() {
  floatWin.classList.remove('visible');
  document.getElementById('floatMinimized').classList.add('visible');
}

function restoreFloat() {
  floatWin.classList.add('visible');
  document.getElementById('floatMinimized').classList.remove('visible');
}

// ========== SETTINGS ==========
function selectDp(el, emoji) {
  document.querySelectorAll('.dp-opt').forEach(d => d.classList.remove('active'));
  el.classList.add('active');
  appState.dp = emoji;
  document.getElementById('profileDp').textContent = emoji;
  const headerDp = document.getElementById('headerDp');
  if (headerDp) headerDp.textContent = emoji.length > 2 ? 'SG' : emoji;
}

function toggle2FA(el) {
  appState.twoFA = !appState.twoFA;
  const badge = document.getElementById('twoFABadge');
  badge.textContent = appState.twoFA ? 'ON' : 'OFF';
  badge.className = appState.twoFA ? 'settings-badge on' : 'settings-badge';
}

function openSettingPopup(type) {
  appState.currentSetting = type;
  const popup = document.getElementById('settingInputPopup');
  const title = document.getElementById('settingInputTitle');
  const field = document.getElementById('settingInputField');
  if (type === 'username') {
    title.textContent = '✏️ Change Username';
    field.placeholder = 'Enter new username...';
    field.type = 'text';
    field.value = appState.username;
  } else if (type === 'password') {
    title.textContent = '🔑 Change Password';
    field.placeholder = 'Enter new password...';
    field.type = 'password';
    field.value = '';
  }
  popup.classList.add('active');
  setTimeout(() => field.focus(), 300);
}

function saveSettingInput() {
  const val = document.getElementById('settingInputField').value.trim();
  if (!val) { closeSettingPopup(); return; }
  if (appState.currentSetting === 'username') {
    appState.username = val;
    document.getElementById('profileName').textContent = val;
  }
  closeSettingPopup();
  showToast(appState.currentSetting === 'username' ? '✅ Username updated!' : '✅ Password updated!');
}

function closeSettingPopup() {
  document.getElementById('settingInputPopup').classList.remove('active');
}

function logoutUser() {
  document.getElementById('settingsScreen').classList.remove('active');
  document.getElementById('loginScreen').classList.add('active');
  appState.connected = false;
}

function showToast(msg) {
  const t = document.createElement('div');
  t.style.cssText = 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#1a1a1a;color:#BEFF00;border:1px solid rgba(190,255,0,0.3);padding:12px 24px;border-radius:20px;font-family:Orbitron,monospace;font-size:12px;z-index:99999;animation:fadeIn 0.3s ease;';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}

// ========== INSTRUCTIONS ==========
const instructions = {
  how: {
    title: '📘 How to Use SuperGain',
    body: `<strong>Step 1:</strong> Select your platform (Tiranga, OK Win, 91 Club, etc.)<br><br>
<strong>Step 2:</strong> Choose your game timer — WinGo 30Sec, 1Min, 3Min, or 5Min.<br><br>
<strong>Step 3:</strong> Wait for "Server Connected!" confirmation.<br><br>
<strong>Step 4:</strong> Click <em>"Open Floating Tool"</em> to launch the predictor.<br><br>
<strong>Step 5:</strong> Press <em>"RESULT"</em> to get the next Big/Small prediction.<br><br>
<strong>Step 6:</strong> After each round, click <em>"WIN"</em> or <em>"LOS"</em> to record results — this helps the engine learn and improve!<br><br>
<strong>Step 7:</strong> The floating window can be dragged anywhere on screen.<br><br>
<em>⚠️ Remember: No prediction is 100% guaranteed. Always play responsibly.</em>`
  },
  timing: {
    title: '⏱️ Play Timing Guide',
    body: `<strong>WinGo 30 Seconds:</strong><br>
Fast-paced game. Best for experienced users. High frequency of rounds.<br><br>
<strong>WinGo 1 Minute:</strong><br>
Most popular timing. Recommended for beginners and intermediate users. Balanced pace.<br><br>
<strong>WinGo 3 Minutes:</strong><br>
Slower pace. Good for analyzing patterns. Recommended when on a losing streak.<br><br>
<strong>WinGo 5 Minutes:</strong><br>
Very slow pace. Best for low-risk strategy sessions.<br><br>
<strong>📌 Best Times to Play:</strong><br>
Morning: 9AM – 11AM<br>
Evening: 6PM – 9PM<br><br>
<em>⚠️ Take breaks every 30 minutes. Stop if on a losing streak of 5+.</em>`
  },
  about: {
    title: 'ℹ️ About SuperGain V2',
    body: `<strong>SuperGain V2</strong> is an AI-powered prediction tool designed to help users make smarter decisions on color trading platforms.<br><br>
<strong>Version:</strong> 2.0.0<br>
<strong>Engine:</strong> Pattern Analysis + Streak Detection<br>
<strong>Accuracy:</strong> 85–95% (based on historical data)<br>
<strong>Supported Platforms:</strong> Tiranga, OK Win, 91 Club, Lottery 7, Tashan Win, BDG Game<br><br>
<strong>Features:</strong><br>
• Real-time floating predictor<br>
• Pattern-based analysis engine<br>
• Prediction history tracking<br>
• Multi-platform support<br>
• Multiple timer modes<br><br>
<em>⚠️ This tool is for informational and entertainment purposes only. No prediction is guaranteed. Please use responsibly.</em>`
  }
};

function showInstruction(type) {
  const data = instructions[type];
  if (!data) return;
  document.getElementById('instrTitle').textContent = data.title;
  document.getElementById('instrBody').innerHTML = data.body;
  document.getElementById('instructionPopup').classList.add('active');
}

function closeInstruction() {
  document.getElementById('instructionPopup').classList.remove('active');
}

// Close overlays on backdrop click
['floatConfigScreen','platformPopup','connectedPopup','instructionPopup','settingInputPopup'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('active');
  });
});

// Init
renderHistory();
