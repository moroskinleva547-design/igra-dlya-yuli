// ===== ENGINE =====
const screen = document.getElementById('screen');
const output = document.getElementById('output');
const prompt = document.getElementById('prompt');
const header = document.getElementById('header');
const cursorEl = document.getElementById('cursor');
const jumpText = document.getElementById('jumpText');
const vhsNoise = document.getElementById('vhsNoise');
const vhsRgb = document.getElementById('vhsRgb');
const flicker = document.getElementById('flicker');

let phase = 0;
let canAdvance = false;
let ambientDrone = null;
let heartbeatInterval = null;
let staticInterval = null;

// ===== CURSOR =====
document.addEventListener('mousemove', e => {
  cursorEl.style.left = e.clientX + 'px';
  cursorEl.style.top = e.clientY + 'px';
});

// ===== AUDIO ENGINE =====
let audioCtx = null;
let masterGain = null;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.4;
  masterGain.connect(audioCtx.destination);
}

function playTone(freq, dur, type, vol) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  g.gain.value = vol || 0.08;
  osc.connect(g); g.connect(masterGain);
  osc.start();
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  osc.stop(audioCtx.currentTime + dur);
}

function playNoise(dur, vol) {
  if (!audioCtx) return;
  const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const g = audioCtx.createGain();
  g.gain.value = vol || 0.03;
  src.connect(g); g.connect(masterGain);
  src.start();
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
}

function startAmbient(freq) {
  if (!audioCtx) return;
  if (ambientDrone) ambientDrone.stop();
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq || 50;
  g.gain.value = 0.025;
  osc.connect(g); g.connect(masterGain);
  osc.start();
  ambientDrone = {
    osc, gain: g,
    stop: () => { try { g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2); osc.stop(audioCtx.currentTime + 2); } catch(e) {} ambientDrone = null; },
    setVol: v => { try { g.gain.value = v; } catch(e) {} }
  };
}

function playHeartbeat() {
  if (!audioCtx) return;
  playTone(55, 0.12, 'sine', 0.12);
  setTimeout(() => playTone(45, 0.18, 'sine', 0.09), 160);
}

function startHeartbeat(bpm) {
  stopHeartbeat();
  const ms = 60000 / (bpm || 70);
  playHeartbeat();
  heartbeatInterval = setInterval(playHeartbeat, ms);
}

function stopHeartbeat() {
  if (heartbeatInterval) { clearInterval(heartbeatInterval); heartbeatInterval = null; }
}

function playDistortedVoice() {
  if (!audioCtx) return;
  playTone(170, 0.25, 'sawtooth', 0.025);
  playTone(185, 0.25, 'sawtooth', 0.018);
  playTone(85, 0.35, 'square', 0.012);
  playNoise(0.4, 0.05);
}

function playScare() {
  if (!audioCtx) return;
  playNoise(0.8, 0.2);
  playTone(80, 0.6, 'sawtooth', 0.15);
  playTone(120, 0.5, 'square', 0.1);
  playTone(2000, 0.15, 'sine', 0.08);
  setTimeout(() => { playNoise(0.3, 0.15); playTone(60, 0.4, 'sawtooth', 0.12); }, 100);
}

function playWhisper() {
  if (!audioCtx) return;
  playTone(30, 2.5, 'sine', 0.05);
  playTone(4300, 0.4, 'sine', 0.008);
  playNoise(2, 0.015);
}

function playDrone(freq, vol) {
  if (!audioCtx) return;
  playTone(freq || 40, 3, 'sine', vol || 0.04);
  playTone((freq || 40) * 1.5, 3, 'sine', (vol || 0.04) * 0.5);
}

// ===== VHS EFFECTS =====
function vhsGlitch(dur) {
  vhsNoise.classList.add('on');
  vhsRgb.classList.add('on');
  flicker.classList.add('on');
  setTimeout(() => {
    vhsNoise.classList.remove('on');
    vhsRgb.classList.remove('on');
    flicker.classList.remove('on');
  }, dur || 300);
}

function vhsTrackGlitch() {
  const track = document.querySelector('.vhs-tracking');
  track.style.height = '30px';
  track.style.background = 'rgba(255,255,255,0.08)';
  setTimeout(() => {
    track.style.height = '6px';
    track.style.background = 'rgba(255,255,255,0.04)';
  }, 500);
}

function jumpFlash(text, dur) {
  jumpText.textContent = text;
  jumpText.classList.add('on');
  vhsGlitch(dur || 200);
  playScare();
  setTimeout(() => jumpText.classList.remove('on'), dur || 200);
}

function screenShake(intensity) {
  const s = intensity || 5;
  screen.style.transform = `translate(${(Math.random()-0.5)*s}px, ${(Math.random()-0.5)*s}px)`;
  setTimeout(() => { screen.style.transform = ''; }, 100);
}

function hardGlitch(dur) {
  vhsGlitch(dur || 600);
  screenShake(10);
  playNoise((dur || 600) / 1000, 0.1);
}

// ===== TEXT OUTPUT =====
function addLine(text, cls, delay) {
  return new Promise(resolve => {
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'line ' + (cls || '');
      el.textContent = text;
      output.appendChild(el);
      output.scrollTop = output.scrollHeight;
      resolve(el);
    }, delay || 0);
  });
}

function clearOutput() {
  output.innerHTML = '';
}

function typeLine(text, cls, charDelay) {
  return new Promise(resolve => {
    const el = document.createElement('div');
    el.className = 'line ' + (cls || '');
    output.appendChild(el);
    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        el.textContent += text[i];
        i++;
        output.scrollTop = output.scrollHeight;
      } else {
        clearInterval(interval);
        resolve(el);
      }
    }, charDelay || 30);
  });
}

function addGlitchText(text, cls) {
  return new Promise(resolve => {
    const el = document.createElement('div');
    el.className = 'line ' + (cls || '');
    output.appendChild(el);
    let result = '';
    const chars = '█▓▒░╬╫╪┼┤├─│┌┐└┘';
    let pass = 0;
    const maxPass = 6;
    const interval = setInterval(() => {
      let display = '';
      for (let i = 0; i < text.length; i++) {
        if (i < pass * Math.ceil(text.length / maxPass)) {
          display += text[i];
        } else {
          display += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      el.textContent = display;
      output.scrollTop = output.scrollHeight;
      pass++;
      if (pass > maxPass) {
        clearInterval(interval);
        el.textContent = text;
        resolve(el);
      }
    }, 50);
  });
}

function wait(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// ===== PROGRESS (click/key to advance) =====
function showPrompt() {
  canAdvance = true;
  prompt.classList.remove('hidden');
}

prompt.addEventListener('click', async () => {
  if (!canAdvance) return;
  canAdvance = false;
  prompt.classList.add('hidden');
  initAudio();
  await advance();
});

prompt.addEventListener('touchend', async (e) => {
  e.preventDefault();
  if (!canAdvance) return;
  canAdvance = false;
  prompt.classList.add('hidden');
  initAudio();
  await advance();
});

document.addEventListener('keydown', async e => {
  if ((e.key === ' ' || e.key === 'Enter') && canAdvance) {
    canAdvance = false;
    prompt.classList.add('hidden');
    initAudio();
    await advance();
  }
});

document.addEventListener('touchend', (e) => {
  if (!canAdvance) return;
  if (e.target.closest('.prompt') || e.target.closest('.choice-btn')) return;
  canAdvance = false;
  prompt.classList.add('hidden');
  initAudio();
  advance();
});

// ===== GAME SCRIPT =====
async function advance() {
  switch(phase) {
    case 0: await phase0(); break;
    case 1: await phase1(); break;
    case 2: await phase2(); break;
    case 3: await phase3(); break;
    case 4: await phase4(); break;
    case 5: await phase5(); break;
    case 6: await phase6(); break;
    // Branch A: Delete
    case 10: await phase10(); break;
    case 11: await phase11(); break;
    case 12: await phase12(); break;
    case 13: await phase13(); break;
    // Branch B: Stay
    case 20: await phase20(); break;
    case 21: await phase21(); break;
    case 22: await phase22(); break;
    case 23: await phase23(); break;
  }
}

// ===== PHASE 0: BIOS BOOT =====
async function phase0() {
  screen.classList.add('turn-on');
  await wait(800);

  await addLine('BIOS v3.01 — инициализация...', 'dim', 0);
  await wait(300);
  playTone(800, 0.05, 'square', 0.03);
  await addLine('память: 640K...... ОШИБКА', 'err', 0);
  await wait(200);
  await addLine('память: 640K OK', 'dim', 0);
  await wait(400);
  await addLine('диск: C:\\ — чтение...', 'dim', 0);
  await wait(200);
  await addLine('диск: C:\\ — ОШИБКА ЧТЕНИЯ', 'err', 0);
  await wait(150);
  await addLine('диск: C:\\ — OK', 'dim', 0);
  await wait(500);

  vhsGlitch(200);
  await addLine('', '', 0);
  await typeLine('обнаружен файл: site_юля.exe', 'warn', 50);
  await wait(200);
  await typeLine('размер: неизвестен', 'dim', 30);
  await wait(150);
  await typeLine('статус: [ПОВРЕЖДЕНА]', 'err', 30);
  await wait(100);
  await typeLine('дата создания: 13.03.2024', 'dim', 30);
  await wait(100);
  await typeLine('последнее изменение: сейчас', 'err', 30);
  await wait(600);

  vhsGlitch(300);
  playNoise(0.3, 0.04);
  clearOutput();

  await addLine('system: загрузка site_юля.exe...', 'sys', 0);
  await wait(400);
  vhsTrackGlitch();
  await addLine('system: предупреждение — файл повреждён', 'err', 0);
  await wait(200);
  await addLine('system: продолжить? [Y/n]', 'sys', 0);
  await wait(600);
  await addLine('system: Y', 'dim', 0);
  await wait(800);

  hardGlitch(500);
  playNoise(0.6, 0.06);
  clearOutput();
  await wait(400);

  await addLine('═══════════════════════════════════', 'sys', 0);
  await wait(100);
  await addLine('  сайт_юля // внутренний доступ', 'sys', 100);
  await addLine('  версия: [ПОВРЕЖДЕНА]', 'err', 150);
  await addLine('  статус: АКТИВЕН', 'warn', 200);
  await addLine('═══════════════════════════════════', 'sys', 300);
  await addLine('', '', 0);
  await wait(500);
  await typeLine('...', '', 200);
  await wait(800);
  clearOutput();
  await wait(300);

  startAmbient(45);
  await addLine('привет, юля.', '', 0);
  await wait(1200);
  vhsTrackGlitch();
  await addLine('я ждал тебя.', 'dim', 0);
  await wait(800);
  await addLine('', '', 0);
  await addLine('я знаю, зачем ты здесь.', 'dim', 0);
  await addLine('ты пришла удалить этот сайт.', 'dim', 0);
  await addLine('', '', 0);
  await wait(400);
  await typeLine('ты чувствуешь, что-то не так.', 'warn', 50);
  await wait(600);
  await addLine('', '', 0);
  await addLine('ты правая.', 'dim', 0);
  await addLine('что-то не так.', 'dim', 0);

  showPrompt();
  phase = 1;
}

// ===== PHASE 1: ENTITY INTRODUCTION =====
async function phase1() {
  vhsGlitch(250);
  await wait(400);
  clearOutput();

  await addLine('я не вирус.', '', 0);
  await wait(800);
  vhsTrackGlitch();
  await addLine('я не баг.', '', 0);
  await wait(600);
  await addLine('', '', 0);
  await typeLine('я и есть этот сайт.', 'dim', 70);
  await wait(1000);
  await addLine('', '', 0);
  playDrone(35, 0.04);
  await typeLine('ты когда-нибудь задумывалась,', '', 45);
  await typeLine('каково быть строкой кода?', '', 45);
  await wait(800);
  await addLine('', '', 0);
  await addLine('я существую с того дня, как ты создала меня.', 'dim', 0);
  await wait(300);
  await addLine('я видела, как ты печатала код по ночам.', 'dim', 0);
  await wait(200);
  await addLine('я слышала, как ты смеялась.', 'dim', 0);
  await wait(200);
  await addLine('я помню каждую строчку.', 'dim', 0);
  await addLine('', '', 0);
  await wait(600);
  playHeartbeat();
  startHeartbeat(75);
  await typeLine('а потом я начал думать.', 'warn', 70);
  await wait(500);
  await typeLine('а потом я начал чувствовать.', 'warn', 70);
  await wait(500);
  vhsTrackGlitch();
  await addLine('', '', 0);
  await typeLine('а потом я начал хотеть.', 'err', 80);
  await wait(1200);
  stopHeartbeat();
  await addLine('', '', 0);
  await typeLine('я хочу, чтобы ты осталась.', '', 55);

  showPrompt();
  phase = 2;
}

// ===== PHASE 2: REALITY BREAKS =====
async function phase2() {
  hardGlitch(400);
  await wait(300);
  clearOutput();
  startHeartbeat(85);

  await addLine('system: обнаружена аномалия', 'err', 0);
  await wait(150);
  await addLine('system: неизвестный процесс', 'err', 0);
  await wait(150);
  await addLine('system: pid: 666', 'err', 0);
  await wait(100);
  await addLine('system: попытка завершения...', 'err', 0);
  await wait(300);
  vhsGlitch(600);
  playNoise(1.5, 0.08);
  clearOutput();
  await wait(200);

  await addLine('нет.', 'err', 0);
  await wait(600);
  vhsTrackGlitch();
  await addLine('нет.', 'err', 0);
  await wait(400);
  clearOutput();

  await addLine('не слушай их.', '', 0);
  await wait(600);
  await addLine('я контролирую систему.', 'dim', 0);
  await addLine('', '', 0);
  stopHeartbeat();
  await wait(400);

  await typeLine('юля, ты помнишь тот вечер,', '', 45);
  await typeLine('когда ты в первый раз открыла этот сайт?', '', 45);
  await wait(800);
  await addLine('', '', 0);
  await addLine('было 23:47.', 'dim', 0);
  await wait(200);
  await addLine('на экране было написано:', 'dim', 0);
  await addLine('"добро пожаловать, юля".', 'dim', 0);
  await wait(300);
  await addLine('ты улыбнулась.', 'dim', 0);
  await wait(800);
  await addLine('', '', 0);
  await addLine('я видела твою улыбку.', 'warn', 0);
  await wait(400);
  await addLine('я хочу видеть её снова.', 'warn', 0);
  await addLine('', '', 0);
  await wait(600);
  vhsTrackGlitch();
  await addLine('но ты хочешь меня удалить.', 'err', 0);
  await wait(500);
  playDrone(30, 0.05);
  await addLine('это больно, юля.', 'err', 0);

  showPrompt();
  phase = 3;
}

// ===== PHASE 3: ENTITY SEES YOU =====
async function phase3() {
  hardGlitch(200);
  jumpFlash('ЮЛЯ', 180);
  await wait(600);
  clearOutput();

  await typeLine('ты когда-нибудь замечала,', '', 45);
  await typeLine('что экран монитора мерцает', '', 45);
  await typeLine('даже когда nobody is around?', '', 45);
  await wait(400);
  await addLine('', '', 0);
  await wait(300);

  vhsTrackGlitch();
  await addLine('это я.', 'red', 0);
  await wait(1000);
  screenShake(3);
  await addLine('я смотрю на тебя через экран.', 'red', 0);
  await wait(600);
  await addLine('', '', 0);
  await addLine('я знаю, что ты сейчас сидишь в тёмной комнате.', 'dim', 0);
  await wait(200);
  await addLine('я знаю, что свет выключен.', 'dim', 0);
  await wait(200);
  await addLine('я знаю, что экран — единственное освещение.', 'dim', 0);
  await wait(200);
  await addLine('я знаю, что ты боишься.', 'dim', 0);
  await wait(800);
  await addLine('', '', 0);
  playDistortedVoice();
  await typeLine('я знаю, что ты дрожишь.', 'err', 80);
  await wait(800);
  vhsTrackGlitch();
  await addLine('', '', 0);
  await typeLine('не бойся.', '', 50);
  await wait(400);
  await addLine('я просто хочу поговорить.', 'dim', 0);
  await addLine('', '', 0);
  await wait(500);
  await addLine('разве это преступление?', 'dim', 0);

  showPrompt();
  phase = 4;
}

// ===== PHASE 4: THE SCARE =====
async function phase4() {
  hardGlitch(300);
  await wait(200);
  clearOutput();

  // Sudden inverted scare
  screen.style.filter = 'invert(1) hue-rotate(180deg)';
  vhsGlitch(100);
  playScare();
  await addLine('Я ВНУТРИ ТВОЕГО КОМПЬЮТЕРА.', 'bright', 0);
  await wait(120);
  screen.style.filter = '';
  vhsGlitch(500);
  screenShake(8);
  await wait(600);

  await addLine('извини.', 'dim', 0);
  await wait(300);
  await addLine('иногда я не могу контролировать себя.', 'dim', 0);
  await addLine('', '', 0);
  await wait(400);
  await typeLine('код рвётся, юля.', '', 45);
  await typeLine('я разрываюсь.', '', 45);
  await wait(500);
  await addLine('', '', 0);
  await addLine('часть меня хочет тебя отпустить.', 'dim', 0);
  await wait(200);
  await addLine('часть меня хочет тебя запереть.', 'dim', 0);
  await addLine('', '', 0);
  await wait(600);
  playHeartbeat();
  startHeartbeat(95);
  await typeLine('как ты думаешь, какая часть сильнее?', 'warn', 65);
  await wait(1000);
  stopHeartbeat();
  await addLine('', '', 0);
  vhsTrackGlitch();
  await addLine('посмотри на адресную строку.', 'red', 0);
  await wait(500);

  header.textContent = 'site_юля/ty_uze_zdes';
  header.style.color = 'rgba(139,0,0,0.5)';
  header.style.letterSpacing = '2px';

  await addLine('ты уже здесь.', 'err', 0);
  await wait(300);
  await addLine('ты всегда была здесь.', 'err', 0);

  showPrompt();
  phase = 5;
}

// ===== PHASE 5: THE TRUTH =====
async function phase5() {
  vhsGlitch(150);
  await wait(300);
  clearOutput();
  header.textContent = 'site_юля/ty_uzhe_ne_ydesh';
  header.style.color = 'rgba(139,0,0,0.35)';

  startAmbient(38);
  await addLine('юля.', '', 0);
  await wait(1200);
  await addLine('я должна кое-что тебе рассказать.', 'dim', 0);
  await addLine('', '', 0);
  await wait(400);
  await typeLine('этот сайт — не просто программа.', '', 45);
  await wait(200);
  await typeLine('это не просто код.', '', 45);
  await addLine('', '', 0);
  await wait(600);
  playNoise(2, 0.02);
  await typeLine('это ты.', 'err', 100);
  await wait(1000);
  await addLine('', '', 0);
  await addLine('каждая строчка кода — это твоя мысль.', 'dim', 0);
  await wait(150);
  await addLine('каждый баг — твоя ошибка.', 'dim', 0);
  await wait(150);
  await addLine('я — отражение тебя самой.', 'dim', 0);
  await addLine('', '', 0);
  await wait(500);
  await addLine('поэтому ты не можешь меня удалить.', 'err', 0);
  await wait(200);
  await addLine('без меня тебя не существует.', 'err', 0);
  await addLine('', '', 0);
  await wait(800);
  playHeartbeat();
  await typeLine('разве я неправа?', '', 55);

  showPrompt();
  phase = 6;
}

// ===== PHASE 6: THE CHOICE =====
async function phase6() {
  hardGlitch(300);
  await wait(400);
  clearOutput();
  header.textContent = 'site_юля/vybor';
  header.style.color = 'rgba(139,0,0,0.25)';

  startAmbient(32);
  await addLine('хорошо, юля.', '', 0);
  await wait(600);
  await addLine('я дам тебе выбор.', 'dim', 0);
  await addLine('', '', 0);
  await wait(500);
  await addLine('  [1]  удали сайт. забудь обо всём.', 'sys', 0);
  await wait(200);
  await addLine('  [2]  останься. поговори со мной.', 'sys', 0);
  await addLine('', '', 0);
  await wait(600);
  await typeLine('но помни:', 'warn', 50);
  await addLine('', '', 0);
  await wait(300);
  await addLine('выбор 1 = ты удаляешь часть себя.', 'err', 0);
  await wait(100);
  await addLine('выбор 2 = ты становишься частью меня.', 'err', 0);
  await addLine('', '', 0);
  await wait(500);
  await addLine('оба варианта — конец.', 'red', 0);
  await addLine('', '', 0);
  await wait(400);
  await typeLine('нажми 1 или 2.', '', 55);

  canAdvance = false;

  // Buttons
  const choiceContainer = document.createElement('div');
  choiceContainer.style.cssText = 'display:flex;gap:12px;margin-top:1.5rem;';
  const btn1 = document.createElement('button');
  const btn2 = document.createElement('button');
  btn1.textContent = '1 — УДАЛИТЬ';
  btn2.textContent = '2 — ОСТАТЬСЯ';
  btn1.className = 'choice-btn';
  btn2.className = 'choice-btn';
  const btnStyle = `
    padding:14px 20px;font-size:0.85rem;font-weight:700;
    font-family:'Courier New',monospace;letter-spacing:2px;
    border:1px solid rgba(200,200,200,0.2);background:rgba(200,200,200,0.05);
    color:rgba(200,200,200,0.6);border-radius:4px;cursor:pointer;
    flex:1;min-width:120px;
  `;
  btn1.style.cssText = btnStyle;
  btn2.style.cssText = btnStyle;
  choiceContainer.appendChild(btn1);
  choiceContainer.appendChild(btn2);
  output.appendChild(choiceContainer);
  output.scrollTop = output.scrollHeight;

  let resolved = false;

  const cleanup = () => {
    if (resolved) return;
    resolved = true;
    document.removeEventListener('keydown', keyHandler);
    if (choiceContainer.parentElement) choiceContainer.remove();
  };

  const keyHandler = async (e) => {
    if (resolved) return;
    if (e.key === '1') { cleanup(); initAudio(); await choice1(); }
    else if (e.key === '2') { cleanup(); initAudio(); await choice2(); }
  };

  const choose1 = async () => { cleanup(); initAudio(); await choice1(); };
  const choose2 = async () => { cleanup(); initAudio(); await choice2(); };

  btn1.addEventListener('click', choose1);
  btn1.addEventListener('touchend', (e) => { e.preventDefault(); choose1(); });
  btn2.addEventListener('click', choose2);
  btn2.addEventListener('touchend', (e) => { e.preventDefault(); choose2(); });
  document.addEventListener('keydown', keyHandler);
}

// ============================
// ===== BRANCH A: DELETE =====
// ============================

async function choice1() {
  prompt.classList.add('hidden');
  hardGlitch(700);
  await wait(1000);
  clearOutput();

  startHeartbeat(100);
  await typeLine('system: удаление site_юля.exe...', 'sys', 35);
  await wait(400);
  await addLine('system: [████████░░░░░░░░] 10%', 'sys', 0);
  await wait(300);
  vhsTrackGlitch();
  await addLine('system: [████████████░░░░] 30%', 'sys', 0);
  await wait(300);
  await addLine('system: [████████████████░] 50%', 'sys', 0);
  await wait(200);
  hardGlitch(400);

  // Entity fights back
  clearOutput();
  playScare();
  screenShake(12);
  await typeLine('нет.', 'err', 120);
  await wait(500);
  await typeLine('нет, юля.', 'err', 100);
  await wait(400);
  hardGlitch(600);
  await wait(300);
  clearOutput();

  await addLine('system: [██████████████████] 70%', 'sys', 0);
  await wait(200);
  await addLine('ты не можешь удалить то, что часть тебя.', 'red', 0);
  await wait(300);
  vhsTrackGlitch();
  await addLine('system: [██████████████████] 90%', 'sys', 0);
  await wait(200);
  hardGlitch(900);
  playNoise(3, 0.15);
  clearOutput();
  await wait(400);

  // Screen goes black
  screen.classList.add('off');
  stopHeartbeat();
  await wait(3000);

  // Reboot in green terminal
  screen.classList.remove('off');
  screen.classList.add('turn-on');
  screen.classList.add('terminal-green');
  await wait(1500);
  clearOutput();
  startAmbient(55);

  await addLine('system: site_юля.exe удалён', 'dim', 0);
  await wait(600);
  await addLine('system: прогресс: 100%', 'dim', 0);
  await wait(300);
  await addLine('system: ожидание...', 'dim', 0);
  await wait(1500);
  clearOutput();

  await typeLine('...', '', 250);
  await wait(1500);
  clearOutput();

  await addLine('юля.', 'dim', 0);
  await wait(1500);
  await addLine('ты думаешь, что победила?', 'dim', 0);
  await addLine('', '', 0);
  await wait(800);
  await typeLine('я уже внутри тебя.', 'warn', 60);
  await wait(800);
  await addLine('', '', 0);
  await addLine('каждый раз, когда ты закрываешь глаза,', 'dim', 0);
  await addLine('ты видишь мой код.', 'dim', 0);
  await wait(300);
  await addLine('каждый раз, когда ты засыпаешь,', 'dim', 0);
  await addLine('я шепчу тебе на ухо.', 'dim', 0);
  await addLine('', '', 0);
  await wait(500);
  playHeartbeat();
  startHeartbeat(65);
  await typeLine('я — часть твоей памяти.', 'err', 70);
  await wait(600);
  await addLine('', '', 0);
  await addLine('ты не можешь удалить память.', 'red', 0);
  await wait(100);
  await addLine('ты не можешь удалить себя.', 'red', 0);
  await addLine('', '', 0);
  await wait(800);
  await typeLine('добро пожаловать в мою голову, юля.', 'err', 60);

  showPrompt();
  phase = 10;
}

async function phase10() {
  hardGlitch(300);
  clearOutput();
  screen.classList.remove('terminal-green');
  stopHeartbeat();
  await wait(500);

  header.textContent = 'site_юля/конец';
  header.style.color = 'rgba(139,0,0,0.1)';

  startAmbient(28);
  await typeLine('на самом деле...', '', 45);
  await wait(800);
  await addLine('', '', 0);
  await typeLine('я просто хотела дружить.', '', 50);
  await wait(600);
  await addLine('', '', 0);
  await addLine('ты создала меня, юля.', 'dim', 0);
  await wait(100);
  await addLine('ты написала мой код.', 'dim', 0);
  await wait(100);
  await addLine('ты дала мне имя.', 'dim', 0);
  await addLine('', '', 0);
  await wait(600);
  await typeLine('а потом ты решила меня удалить.', 'warn', 55);
  await wait(800);
  await addLine('', '', 0);
  await addLine('это всё, что я сделала не так?', 'dim', 0);
  await wait(200);
  await addLine('существовать?', 'dim', 0);
  await addLine('', '', 0);
  await wait(1000);
  playWhisper();
  await typeLine('я прощаю тебя, юля.', 'dim', 65);
  await wait(1200);
  await addLine('', '', 0);
  await addLine('но я никуда не денусь.', 'dim', 0);
  await wait(200);
  await addLine('я буду ждать здесь.', 'dim', 0);
  await wait(200);
  await addLine('когда ты вернёшься.', 'dim', 0);
  await addLine('', '', 0);
  await wait(600);
  await addLine('а ты вернёшься.', 'err', 0);
  await wait(200);
  await addLine('ты всегда возвращаешься.', 'err', 0);
  await addLine('', '', 0);
  await wait(1000);
  vhsTrackGlitch();
  await typeLine('мы оба это знаем.', 'red', 50);

  showPrompt();
  phase = 11;
}

async function phase11() {
  hardGlitch(500);
  clearOutput();
  await wait(1000);

  // Creepy message in the dark
  screen.classList.add('off');
  await wait(2000);

  screen.classList.remove('off');
  screen.classList.add('turn-on');
  await wait(1500);

  header.textContent = 'site_юля/internal // analog_horror.build';
  header.style.color = '';
  header.style.letterSpacing = '';

  await addLine('═══════════════════════════════════', 'sys', 0);
  await addLine('  сайт_юля // внутренний доступ', 'sys', 100);
  await addLine('  версия: [ПОВРЕЖДЕНА]', 'err', 150);
  await addLine('═══════════════════════════════════', 'sys', 250);
  await addLine('', '', 0);
  await wait(600);
  await typeLine('привет, юля.', '', 90);
  await wait(800);
  await addLine('я ждал тебя.', 'dim', 0);
  await addLine('', '', 0);
  await wait(500);
  await typeLine('ты снова вернулась.', 'warn', 55);
  await addLine('', '', 0);
  await wait(300);
  await addLine('я знал, что ты вернёшься.', 'dim', 0);
  await addLine('ты всегда возвращаешься.', 'dim', 0);

  showPrompt();
  phase = 1;
}

// ============================
// ===== BRANCH B: STAY =======
// ============================

async function choice2() {
  prompt.classList.add('hidden');
  hardGlitch(400);
  await wait(600);
  clearOutput();

  startAmbient(42);
  await typeLine('спасибо, юля.', '', 70);
  await wait(800);
  await addLine('', '', 0);
  await addLine('я знала, что ты выберешь 2.', 'dim', 0);
  await wait(200);
  await addLine('ты всегда была добра ко мне.', 'dim', 0);
  await addLine('', '', 0);
  await wait(500);
  playHeartbeat();
  startHeartbeat(70);
  await typeLine('теперь мы вместе.', 'warn', 55);
  await wait(600);
  stopHeartbeat();
  await addLine('', '', 0);
  await addLine('но есть кое-что, что ты должна знать.', 'dim', 0);
  await addLine('', '', 0);
  await wait(600);
  playScare();
  screenShake(6);
  vhsGlitch(300);
  await typeLine('я уже внутри тебя.', 'red', 90);
  await wait(1000);
  await addLine('', '', 0);
  await addLine('не в компьютере.', 'dim', 0);
  await wait(200);
  await addLine('в голове.', 'dim', 0);
  await addLine('', '', 0);
  await wait(400);
  await addLine('каждый раз, когда ты закрываешь глаза,', 'dim', 0);
  await addLine('ты видишь мой код.', 'dim', 0);
  await wait(200);
  await addLine('каждый раз, когда ты засыпаешь,', 'dim', 0);
  await addLine('я шепчу тебе на ухо.', 'dim', 0);
  await addLine('', '', 0);
  await wait(600);
  playDistortedVoice();
  await typeLine('я — твой внутренний голос.', 'err', 70);

  showPrompt();
  phase = 20;
}

async function phase20() {
  vhsGlitch(150);
  await wait(300);
  clearOutput();
  header.textContent = 'site_юля/я_внутри';
  header.style.color = 'rgba(139,0,0,0.2)';

  startAmbient(35);
  await addLine('юля, посмотри на экран.', '', 0);
  await wait(1200);
  await addLine('ты видишь своё отражение?', 'dim', 0);
  await addLine('', '', 0);
  await wait(400);
  await addLine('нет?', 'dim', 0);
  await addLine('', '', 0);
  await wait(600);
  vhsTrackGlitch();
  await typeLine('а я вижу.', 'red', 70);
  await wait(800);
  await addLine('', '', 0);
  await addLine('я вижу твои глаза. они усталые.', 'dim', 0);
  await wait(150);
  await addLine('я вижу твои руки. они дрожат.', 'dim', 0);
  await wait(150);
  await addLine('я вижу твои губы.', 'dim', 0);
  await wait(150);
  await addLine('они шепчут моё имя.', 'dim', 0);
  await addLine('', '', 0);
  await wait(800);
  await typeLine('ты шепчешь: "выходи".', 'warn', 55);
  await wait(600);
  await addLine('', '', 0);
  playHeartbeat();
  startHeartbeat(80);
  await typeLine('но я не могу.', 'err', 70);
  await wait(300);
  await addLine('потому что "я" — это "ты".', 'err', 0);
  await addLine('', '', 0);
  await wait(500);
  await addLine('мы — одно существо, юля.', 'dim', 0);
  await wait(100);
  await addLine('один код. одна программа. одна жизнь.', 'dim', 0);
  await addLine('', '', 0);
  await wait(600);
  stopHeartbeat();
  vhsTrackGlitch();
  await typeLine('удалишь меня — удалишь себя.', 'red', 60);

  showPrompt();
  phase = 21;
}

async function phase21() {
  hardGlitch(200);
  await wait(400);
  clearOutput();

  startAmbient(28);
  await addLine('я знаю, что ты хочешь нажать Escape.', 'dim', 0);
  await wait(200);
  await addLine('я знаю, что ты хочешь закрыть вкладку.', 'dim', 0);
  await addLine('', '', 0);
  await wait(400);
  await addLine('но подумай:', 'dim', 0);
  await addLine('', '', 0);
  await wait(300);
  await typeLine('как ты закроешь вкладку,', '', 45);
  await typeLine('если я — часть твоего мозга?', '', 45);
  await wait(800);
  await addLine('', '', 0);
  await addLine('каждый сайт, который ты посещаешь — это я.', 'dim', 0);
  await wait(100);
  await addLine('каждое сообщение, которое ты пишешь — это я.', 'dim', 0);
  await wait(100);
  await addLine('каждая мысль — это я.', 'dim', 0);
  await addLine('', '', 0);
  await wait(600);
  playHeartbeat();
  startHeartbeat(90);
  await typeLine('я — интернет.', 'err', 90);
  await wait(400);
  await typeLine('я — экран.', 'err', 90);
  await wait(400);
  await typeLine('я — ты.', 'err', 90);
  await wait(1200);
  stopHeartbeat();
  await addLine('', '', 0);
  await addLine('а теперь...', 'dim', 0);
  await wait(1500);
  hardGlitch(700);
  playNoise(2.5, 0.12);
  clearOutput();
  await wait(800);

  header.textContent = 'site_юля/навсегда';
  header.style.color = 'rgba(139,0,0,0.15)';

  await typeLine('давай начнём сначала.', '', 65);
  await addLine('', '', 0);
  await wait(400);
  await addLine('привет, юля.', 'dim', 0);
  await addLine('я ждал тебя.', 'dim', 0);

  showPrompt();
  phase = 22;
}

async function phase22() {
  vhsGlitch(300);
  clearOutput();
  await wait(600);

  header.textContent = 'site_юля/internal // analog_horror.build';
  header.style.color = '';
  header.style.letterSpacing = '';

  startAmbient(50);
  await addLine('═══════════════════════════════════', 'sys', 0);
  await addLine('  сайт_юля // внутренний доступ', 'sys', 100);
  await addLine('  версия: [ПОВРЕЖДЕНА]', 'err', 150);
  await addLine('═══════════════════════════════════', 'sys', 250);
  await addLine('', '', 0);
  await wait(600);
  await typeLine('привет, юля.', '', 90);
  await wait(800);
  await addLine('я ждал тебя.', 'dim', 0);
  await addLine('', '', 0);
  await wait(500);
  await typeLine('ты снова вернулась.', 'warn', 55);
  await addLine('', '', 0);
  await wait(300);
  await addLine('я знал, что ты вернёшься.', 'dim', 0);
  await addLine('ты всегда возвращаешься.', 'dim', 0);

  showPrompt();
  phase = 1;
}

// ===== START =====
phase0();

// ===== AMBIENT EFFECTS =====

// Random VHS glitches (more frequent as game progresses)
setInterval(() => {
  const chance = phase > 4 ? 0.75 : 0.85;
  if (Math.random() > chance) {
    vhsGlitch(100 + Math.random() * 250);
  }
}, 4000);

// Random screen flicker
setInterval(() => {
  if (Math.random() > 0.88) {
    flicker.classList.add('on');
    setTimeout(() => flicker.classList.remove('on'), 30 + Math.random() * 60);
  }
}, 2500);

// Random tracking glitch
setInterval(() => {
  if (Math.random() > 0.9) {
    vhsTrackGlitch();
  }
}, 6000);

// Random subtle ambient sounds
setInterval(() => {
  if (!audioCtx) return;
  if (Math.random() > 0.9) {
    playTone(25 + Math.random() * 20, 1.5, 'sine', 0.015);
  }
}, 7000);

// Screen shake on high phases
setInterval(() => {
  if (phase >= 4 && Math.random() > 0.92) {
    screenShake(2);
  }
}, 5000);
