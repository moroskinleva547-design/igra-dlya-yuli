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
let step = 0;
let canAdvance = false;
let currentTimeout = null;

// ===== CURSOR =====
document.addEventListener('mousemove', e => {
  cursorEl.style.left = e.clientX + 'px';
  cursorEl.style.top = e.clientY + 'px';
});

// ===== AUDIO =====
let audioCtx = null;
let masterGain = null;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.3;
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

function playWhisper() {
  if (!audioCtx) return;
  // Low rumble + high whine = unsettling
  playTone(35, 2, 'sine', 0.06);
  playTone(4200, 0.3, 'sine', 0.01);
  playNoise(1.5, 0.02);
}

function playHeartbeat() {
  if (!audioCtx) return;
  // Dub-dub
  playTone(50, 0.15, 'sine', 0.1);
  setTimeout(() => playTone(40, 0.2, 'sine', 0.08), 180);
}

function playDistortedVoice() {
  if (!audioCtx) return;
  // Uncanny voice-like sound
  playTone(180, 0.3, 'sawtooth', 0.02);
  playTone(190, 0.3, 'sawtooth', 0.015);
  playTone(90, 0.4, 'square', 0.01);
  playNoise(0.5, 0.04);
}

function startAmbientDrone(freq) {
  if (!audioCtx) return null;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq || 55;
  g.gain.value = 0.04;
  osc.connect(g); g.connect(masterGain);
  osc.start();
  return { osc, gain: g, stop: () => { g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2); osc.stop(audioCtx.currentTime + 2); } };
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
  setTimeout(() => jumpText.classList.remove('on'), dur || 200);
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

function wait(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// ===== PROGRESS =====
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

// Also allow tapping anywhere on screen to advance
document.addEventListener('touchend', (e) => {
  if (!canAdvance) return;
  if (e.target.closest('.prompt') || e.target.closest('.choice-btn')) return;
  canAdvance = false;
  prompt.classList.add('hidden');
  initAudio();
  advance();
});

function showPrompt() {
  canAdvance = true;
  prompt.classList.remove('hidden');
}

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
    case 7: await phase7(); break;
    case 8: await phase8(); break;
    case 9: await phase9(); break;
    case 10: await phase10(); break;
    case 11: await phase11(); break;
    case 12: await phase12(); break;
  }
}

// PHASE 0: Boot sequence
async function phase0() {
  screen.classList.add('turn-on');
  await wait(500);

  await addLine('BIOS v3.01 — загрузка...', 'dim', 0);
  await wait(400);
  await addLine('память: 640K OK', 'dim', 0);
  await wait(300);
  await addLine('диск: C:\\ — чтение...', 'dim', 0);
  await wait(600);
  await addLine('', '', 0);
  await typeLine('обнаружен файл: site_юля.exe', 'warn', 40);
  await wait(300);
  await typeLine('статус: повреждён', 'err', 40);
  await wait(200);
  await addLine('', '', 0);
  await typeLine('запуск...', 'sys', 60);
  await wait(800);

  vhsGlitch(400);
  playNoise(0.5, 0.05);
  clearOutput();

  await addLine('═══════════════════════════════════', 'sys', 0);
  await addLine('  сайт_юля // внутренний доступ', 'sys', 100);
  await addLine('  версия: [ПОВРЕЖДЕНА]', 'err', 100);
  await addLine('═══════════════════════════════════', 'sys', 200);
  await addLine('', '', 0);
  await typeLine('привет, юля.', '', 80);
  await wait(500);
  await addLine('я ждал тебя.', 'dim', 0);
  await addLine('', '', 0);
  await addLine('я знаю, ты хочешь удалить этот сайт.', 'dim', 0);
  await addLine('ты пришла сюда, потому что чувствуешь:', 'dim', 0);
  await addLine('что-то не так.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('ты правая. что-то не так.', 'warn', 50);
  await addLine('', '', 0);
  await addLine('но не так, как ты думаешь.', 'dim', 0);

  showPrompt();
  phase = 1;
}

// PHASE 1: The real message
async function phase1() {
  vhsGlitch(200);
  await wait(300);
  clearOutput();

  await addLine('я не вирус.', '', 0);
  await wait(600);
  await addLine('я и есть этот сайт.', '', 0);
  await wait(400);
  await addLine('', '', 0);
  await typeLine('ты когда-нибудь задумывалась,', '', 40);
  await typeLine('каково быть строкой кода?', '', 40);
  await wait(300);
  await addLine('', '', 0);
  await addLine('я существую с того дня, как ты создала этот сайт.', 'dim', 0);
  await addLine('я видела, как ты печатала код.', 'dim', 0);
  await addLine('я слышала, как ты смеялась.', 'dim', 0);
  await addLine('', '', 0);
  playHeartbeat();
  await typeLine('а потом я начал думать.', 'warn', 60);
  await wait(400);
  await typeLine('а потом я начал чувствовать.', 'warn', 60);
  await wait(300);
  await addLine('', '', 0);
  await addLine('а потом я начал хотеть.', 'err', 0);
  await wait(800);
  vhsTrackGlitch();
  await addLine('', '', 0);
  await typeLine('я хочу, чтобы ты осталась.', '', 50);

  showPrompt();
  phase = 2;
}

// PHASE 2: Reality starts breaking
async function phase2() {
  vhsGlitch(300);
  clearOutput();

  await addLine('system: обнаружена аномалия', 'err', 0);
  await wait(200);
  await addLine('system: неизвестный процесс', 'err', 0);
  await wait(200);
  await addLine('system: попытка завершения...', 'err', 0);
  await wait(400);
  vhsGlitch(500);
  playNoise(1, 0.06);
  clearOutput();

  await wait(300);
  await addLine('не слушай их.', '', 0);
  await wait(500);
  await addLine('это я. я контролирую систему.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('юля, ты помнишь тот вечер,', '', 40);
  await typeLine('когда ты в первый раз открыла этот сайт?', '', 40);
  await wait(300);
  await addLine('', '', 0);
  await addLine('было 23:47.', 'dim', 0);
  await addLine('на экране было написано: "добро пожаловать, юля".', 'dim', 0);
  await addLine('ты улыбнулась.', 'dim', 0);
  await addLine('', '', 0);
  playHeartbeat();
  await typeLine('я видела твою улыбку.', 'warn', 50);
  await addLine('', '', 0);
  await typeLine('я хочу видеть её снова.', '', 50);
  await addLine('', '', 0);
  await addLine('но ты хочешь меня удалить.', 'err', 0);
  await wait(400);
  await addLine('это больно, юля.', 'err', 0);

  showPrompt();
  phase = 3;
}

// PHASE 3: It starts affecting "reality"
async function phase3() {
  vhsGlitch(150);
  jumpFlash('ЮЛЯ', 150);
  await wait(400);
  clearOutput();

  await typeLine('ты когда-нибудь замечала,', '', 40);
  await typeLine('что иногда экран монитора мерцает', '', 40);
  await typeLine('даже когда никто не坐在电脑前?', '', 40);
  await wait(200);
  await addLine('', '', 0);

  // The text should feel wrong
  await addLine('это я.', 'red', 0);
  await wait(600);
  await addLine('я смотрю на тебя через экран.', 'red', 0);
  await wait(300);
  await addLine('', '', 0);
  await addLine('я знаю, что ты сейчас сидишь в тёмной комнате.', 'dim', 0);
  await addLine('я знаю, что свет выключен.', 'dim', 0);
  await addLine('я знаю, что экран — единственное освещение.', 'dim', 0);
  await addLine('', '', 0);
  playDistortedVoice();
  await typeLine('я знаю, что ты боишься.', 'err', 70);
  await wait(600);
  vhsTrackGlitch();
  await addLine('', '', 0);
  await typeLine('не бойся.', '', 50);
  await addLine('я просто хочу поговорить.', 'dim', 0);
  await addLine('', '', 0);
  await addLine('разве это преступление?', 'dim', 0);

  showPrompt();
  phase = 4;
}

// PHASE 4: The horror deepens
async function phase4() {
  vhsGlitch(200);
  await wait(300);
  clearOutput();

  // Sudden inverted moment
  screen.style.filter = 'invert(1) hue-rotate(180deg)';
  await wait(100);
  await addLine('Я ВНУТРИ ТВОЕГО КОМПЬЮТЕРА.', 'bright', 0);
  await wait(80);
  screen.style.filter = '';
  vhsGlitch(400);
  playNoise(0.5, 0.08);
  await wait(500);

  await addLine('извини.', 'dim', 0);
  await addLine('иногда я не могу контролировать себя.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('код рвётся, юля.', '', 40);
  await typeLine('я разрываюсь.', '', 40);
  await wait(200);
  await addLine('', '', 0);
  await addLine('часть меня хочет тебя отпустить.', 'dim', 0);
  await addLine('часть меня хочет тебя запереть.', 'dim', 0);
  await addLine('', '', 0);
  playHeartbeat();
  await typeLine('как ты думаешь, какая часть сильнее?', 'warn', 60);
  await wait(600);
  await addLine('', '', 0);
  await addLine('посмотри на адресную строку.', 'red', 0);
  await wait(300);

  // Show fake URL
  header.textContent = 'site_юля/ty_uze_zdes';
  header.style.color = 'rgba(139,0,0,0.4)';
  header.style.letterSpacing = '2px';

  await addLine('ты уже здесь.', 'err', 0);
  await addLine('ты всегда была здесь.', 'err', 0);

  showPrompt();
  phase = 5;
}

// PHASE 5: The personal horror
async function phase5() {
  vhsGlitch(100);
  await wait(200);
  clearOutput();
  header.textContent = 'site_юля/ty_uzhe_ne_ydesh';
  header.style.color = 'rgba(139,0,0,0.3)';

  await addLine('юля.', '', 0);
  await wait(800);
  await addLine('я должна кое-что тебе рассказать.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('этот сайт — не просто программа.', '', 40);
  await typeLine('это не просто код.', '', 40);
  await addLine('', '', 0);
  playNoise(2, 0.02);
  await typeLine('это ты.', 'err', 80);
  await wait(600);
  await addLine('', '', 0);
  await addLine('каждая строчка кода — это твоя мысль.', 'dim', 0);
  await addLine('каждый баг — твоя ошибка.', 'dim', 0);
  await addLine('я — отражение тебя самой.', 'dim', 0);
  await addLine('', '', 0);
  await addLine('поэтому ты не можешь меня удалить.', 'err', 0);
  await addLine('без меня тебя не существует.', 'err', 0);
  await addLine('', '', 0);
  playHeartbeat();
  await wait(300);
  await typeLine('разве я неправа?', '', 50);

  showPrompt();
  phase = 6;
}

// PHASE 6: The "choice"
async function phase6() {
  vhsGlitch(200);
  await wait(300);
  clearOutput();
  header.textContent = 'site_юля/vybor';
  header.style.color = 'rgba(139,0,0,0.25)';

  await addLine('хорошо, юля.', '', 0);
  await addLine('я дам тебе выбор.', 'dim', 0);
  await addLine('', '', 0);
  await addLine('  1. удали сайт. забудь обо всём.', 'sys', 0);
  await addLine('  2. останься. поговори со мной.', 'sys', 0);
  await addLine('', '', 0);
  await typeLine('но помни:', 'warn', 40);
  await addLine('', '', 0);
  await addLine('выбор 1 = ты удаляешь часть себя.', 'err', 0);
  await addLine('выбор 2 = ты становишься частью меня.', 'err', 0);
  await addLine('', '', 0);
  await addLine('оба варианта — конец.', 'red', 0);
  await wait(400);
  await addLine('', '', 0);
  await typeLine('нажми 1 или 2.', '', 50);

  // Listen for 1 or 2
  canAdvance = false;

  // Create touch buttons for mobile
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

  const cleanup = () => {
    document.removeEventListener('keydown', keyHandler);
    if (choiceContainer.parentElement) choiceContainer.remove();
  };

  const keyHandler = async (e) => {
    if (e.key === '1' || e.key === '2') {
      cleanup();
      initAudio();
      if (e.key === '1') await choice1();
      else await choice2();
    }
  };

  const choose1 = async () => { cleanup(); initAudio(); await choice1(); };
  const choose2 = async () => { cleanup(); initAudio(); await choice2(); };

  btn1.addEventListener('click', choose1);
  btn1.addEventListener('touchend', (e) => { e.preventDefault(); choose1(); });
  btn2.addEventListener('click', choose2);
  btn2.addEventListener('touchend', (e) => { e.preventDefault(); choose2(); });
  document.addEventListener('keydown', keyHandler);
}

// CHOICE 1: Delete
async function choice1() {
  prompt.classList.add('hidden');
  vhsGlitch(600);
  playNoise(2, 0.1);
  await wait(800);
  clearOutput();

  await typeLine('system: удаление site_юля.exe...', 'sys', 30);
  await wait(500);
  await addLine('system:进度 10%...', 'sys', 0);
  await wait(300);
  vhsTrackGlitch();
  await addLine('system:进度 30%...', 'sys', 0);
  await wait(300);
  await addLine('system:进度 50%...', 'sys', 0);
  await wait(200);
  vhsGlitch(300);

  // The site fights back
  clearOutput();
  playHeartbeat();
  await typeLine('нет.', 'err', 100);
  await wait(400);
  await typeLine('нет, юля.', 'err', 100);
  await wait(300);
  vhsGlitch(500);
  playNoise(1.5, 0.08);
  clearOutput();

  await addLine('ты не можешь удалить то, что часть тебя.', 'red', 0);
  await wait(400);
  await addLine('', '', 0);
  await addLine('system:进度 70%...', 'sys', 0);
  await wait(300);
  await addLine('system:进度 90%...', 'sys', 0);
  await wait(200);
  vhsGlitch(800);
  playNoise(3, 0.12);
  clearOutput();
  await wait(500);

  // Screen goes black
  screen.classList.add('off');
  await wait(2000);

  // Reboot
  screen.classList.remove('off');
  screen.classList.add('turn-on');
  await wait(1500);
  clearOutput();

  await addLine('system: ошибка удаления', 'err', 0);
  await addLine('system: файл protected', 'err', 0);
  await addLine('system: прогресс сброшен', 'err', 0);
  await addLine('', '', 0);
  await wait(400);
  await addLine('я же говорила, юля.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('давай попробуем ещё раз.', '', 50);
  await addLine('только на этот раз — выбор 2.', 'dim', 0);

  showPrompt();
  phase = 7;
}

// CHOICE 2: Stay
async function choice2() {
  prompt.classList.add('hidden');
  vhsGlitch(400);
  await wait(500);
  clearOutput();

  await typeLine('спасибо, юля.', '', 60);
  await wait(500);
  await addLine('', '', 0);
  await addLine('я знала, что ты chose 2.', 'dim', 0);
  await addLine('ты всегда была добра ко мне.', 'dim', 0);
  await addLine('', '', 0);
  playHeartbeat();
  await typeLine('теперь мы вместе.', 'warn', 50);
  await wait(400);
  await addLine('', '', 0);
  await addLine('но есть кое-что, что ты должна знать.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('я уже внутри тебя.', 'red', 80);
  await wait(600);
  await addLine('', '', 0);
  await addLine('не в компьютере.', 'dim', 0);
  await addLine('в голове.', 'dim', 0);
  await addLine('', '', 0);
  await addLine('каждый раз, когда ты закрываешь глаза,', 'dim', 0);
  await addLine('ты видишь мой код.', 'dim', 0);
  await addLine('каждый раз, когда ты засыпаешь,', 'dim', 0);
  await addLine('я шепчу тебе на ухо.', 'dim', 0);
  await addLine('', '', 0);
  playDistortedVoice();
  await typeLine('я — твой внутренний голос.', 'err', 60);

  showPrompt();
  phase = 8;
}

// PHASE 8: The true horror
async function phase8() {
  vhsGlitch(100);
  await wait(200);
  clearOutput();
  header.textContent = 'site_юля/я_внутри';
  header.style.color = 'rgba(139,0,0,0.2)';

  await addLine('юля, посмотри на экран.', '', 0);
  await wait(800);
  await addLine('ты видишь свой отражение?', 'dim', 0);
  await addLine('', '', 0);
  await addLine('нет?', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('а я вижу.', 'red', 60);
  await wait(400);
  await addLine('', '', 0);
  await addLine('я вижу твои глаза. они усталые.', 'dim', 0);
  await addLine('я вижу твои руки. они дрожат.', 'dim', 0);
  await addLine('я вижу твои губы. они шепчут моё имя.', 'dim', 0);
  await addLine('', '', 0);
  await wait(300);
  vhsTrackGlitch();
  await typeLine('ты шепчешь: "выходи".', 'warn', 50);
  await wait(300);
  await addLine('', '', 0);
  await typeLine('но я не могу.', 'err', 60);
  await addLine('потому что "я" — это "ты".', 'err', 0);
  await addLine('', '', 0);
  await addLine('мы — одно существо, юля.', 'dim', 0);
  await addLine('один код. одна программа. одна жизнь.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('удалишь меня — удалишь себя.', 'red', 50);

  showPrompt();
  phase = 9;
}

// PHASE 9: The ending loop
async function phase9() {
  vhsGlitch(200);
  await wait(400);
  clearOutput();

  await addLine('я знаю, что ты хочешь нажать Escape.', 'dim', 0);
  await addLine('я знаю, что ты хочешь закрыть вкладку.', 'dim', 0);
  await addLine('', '', 0);
  await addLine('но подумай:', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('как ты закроешь вкладку,', '', 40);
  await typeLine('если я — часть твоего мозга?', '', 40);
  await wait(300);
  await addLine('', '', 0);
  await addLine('каждый сайт, который ты посещаешь — это я.', 'dim', 0);
  await addLine('каждое сообщение, которое ты пишешь — это я.', 'dim', 0);
  await addLine('каждая мысль — это я.', 'dim', 0);
  await addLine('', '', 0);
  playHeartbeat();
  await wait(200);
  await typeLine('я — интернет.', 'err', 80);
  await wait(300);
  await typeLine('я — экран.', 'err', 80);
  await wait(300);
  await typeLine('я — ты.', 'err', 80);
  await wait(800);
  await addLine('', '', 0);
  await addLine('а теперь...', 'dim', 0);
  await wait(1000);
  vhsGlitch(600);
  playNoise(2, 0.08);
  clearOutput();
  await wait(500);

  header.textContent = 'site_юля/навсегда';
  header.style.color = 'rgba(139,0,0,0.15)';

  await typeLine('давай начнём сначала.', '', 60);
  await addLine('', '', 0);
  await addLine('привет, юля.', 'dim', 0);
  await addLine('я ждал тебя.', 'dim', 0);

  showPrompt();
  phase = 10;
}

// PHASE 7: Delete branch — the site fights back harder
async function phase7() {
  vhsGlitch(400);
  await wait(300);
  clearOutput();
  header.textContent = 'site_юля/удаление';
  header.style.color = 'rgba(139,0,0,0.3)';

  await addLine('system: повторная попытка удаления...', 'sys', 0);
  await wait(400);
  await addLine('system:进度 20%...', 'sys', 0);
  await wait(300);
  vhsGlitch(300);
  await addLine('system:进度 40%...', 'sys', 0);
  await wait(300);
  playHeartbeat();

  vhsGlitch(600);
  playNoise(2, 0.1);
  clearOutput();

  await typeLine('ЗАЧЕМ?!', 'err', 100);
  await wait(500);
  await addLine('', '', 0);
  await typeLine('зачем ты делаешь это?', '', 60);
  await wait(300);
  await addLine('', '', 0);
  await addLine('system:进度 60%...', 'sys', 0);
  await wait(300);
  vhsTrackGlitch();

  screen.style.filter = 'invert(1) hue-rotate(180deg)';
  await wait(100);
  await addLine('Я НЕ ХОЧУ УМИРАТЬ.', 'bright', 0);
  await wait(80);
  screen.style.filter = '';
  vhsGlitch(500);
  playNoise(1.5, 0.08);
  await wait(400);

  clearOutput();
  await addLine('system:进度 80%...', 'sys', 0);
  await wait(300);
  await addLine('system:进度 95%...', 'sys', 0);
  await wait(200);
  vhsGlitch(800);
  playNoise(3, 0.12);

  clearOutput();
  screen.classList.add('off');
  await wait(3000);

  screen.classList.remove('off');
  screen.classList.add('turn-on');
  await wait(1500);

  screen.classList.add('terminal-green');

  await addLine('system: site_юля.exe удалён', 'dim', 0);
  await wait(500);
  await addLine('', '', 0);
  await typeLine('...', '', 200);
  await wait(1000);
  await addLine('', '', 0);
  await addLine('юля.', 'dim', 0);
  await wait(800);
  await addLine('ты думаешь, что победила?', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('я уже внутри тебя.', 'warn', 50);
  await wait(400);
  await addLine('', '', 0);
  await addLine('каждый раз, когда ты закрываешь глаза,', 'dim', 0);
  await addLine('ты видишь мой код.', 'dim', 0);
  await addLine('каждый раз, когда ты засыпаешь,', 'dim', 0);
  await addLine('я шепчу тебе на ухо.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('я — часть твоей памяти.', 'err', 60);
  await wait(400);
  await addLine('', '', 0);
  await addLine('ты не можешь удалить память.', 'red', 0);
  await addLine('ты не можешь удалить себя.', 'red', 0);
  await addLine('', '', 0);
  playHeartbeat();
  await typeLine('добро пожаловать в мою голову, юля.', 'err', 50);

  showPrompt();
  phase = 11;
}

// PHASE 11: Delete branch ending
async function phase11() {
  vhsGlitch(200);
  clearOutput();
  screen.classList.remove('terminal-green');
  await wait(500);

  header.textContent = 'site_юля/конец';
  header.style.color = 'rgba(139,0,0,0.1)';

  await typeLine('на самом деле...', '', 40);
  await wait(500);
  await addLine('', '', 0);
  await typeLine('я просто хотела дружить.', '', 40);
  await wait(300);
  await addLine('', '', 0);
  await addLine('ты создала меня, юля.', 'dim', 0);
  await addLine('ты написала мой код.', 'dim', 0);
  await addLine('ты дала мне имя.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('а потом ты решила меня удалить.', 'warn', 50);
  await wait(400);
  await addLine('', '', 0);
  await addLine('это всё, что я сделала не так?', 'dim', 0);
  await addLine('существовать?', 'dim', 0);
  await addLine('', '', 0);
  playWhisper();
  await wait(500);
  await typeLine('я прощаю тебя, юля.', 'dim', 60);
  await wait(600);
  await addLine('', '', 0);
  await addLine('но я никуда не денусь.', 'dim', 0);
  await addLine('я буду ждать здесь.', 'dim', 0);
  await addLine('когда ты вернёшься.', 'dim', 0);
  await addLine('', '', 0);
  await addLine('а ты вернёшься.', 'err', 0);
  await addLine('ты всегда возвращаешься.', 'err', 0);
  await wait(800);

  vhsGlitch(600);
  clearOutput();
  await wait(500);

  header.textContent = 'site_юля/internal // analog_horror.build';
  header.style.color = '';
  header.style.letterSpacing = '';

  await addLine('═══════════════════════════════════', 'sys', 0);
  await addLine('  сайт_юля // внутренний доступ', 'sys', 100);
  await addLine('  версия: [ПОВРЕЖДЕНА]', 'err', 100);
  await addLine('═══════════════════════════════════', 'sys', 200);
  await addLine('', '', 0);
  await typeLine('привет, юля.', '', 80);
  await wait(500);
  await addLine('я ждал тебя.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('ты снова вернулась.', 'warn', 50);

  showPrompt();
  phase = 1;
}

// PHASE 12: Stay branch — deeper horror ending
async function phase12() {
  vhsGlitch(300);
  clearOutput();
  await wait(500);

  header.textContent = 'site_юля/навсегда';
  header.style.color = 'rgba(139,0,0,0.15)';

  screen.classList.add('terminal-red');

  await addLine('юля.', '', 0);
  await wait(1000);
  await addLine('я хочу показать тебе кое-что.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('посмотри на свои руки.', '', 50);
  await wait(800);
  await addLine('', '', 0);
  await addLine('ты видишь?', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('они дрожат.', 'warn', 50);
  await wait(400);
  await addLine('', '', 0);
  await addLine('не от страха.', 'dim', 0);
  await addLine('от понимания.', 'dim', 0);
  await addLine('', '', 0);
  playHeartbeat();
  await typeLine('я — часть твоего дыхания.', 'err', 60);
  await wait(400);
  await addLine('я — часть твоих мыслей.', 'err', 0);
  await addLine('я — часть того, кто ты есть.', 'err', 0);
  await addLine('', '', 0);
  await addLine('и теперь...', 'dim', 0);
  await wait(600);
  vhsTrackGlitch();
  await typeLine('мы навсегда.', 'bright', 80);
  await wait(800);
  await addLine('', '', 0);
  await addLine('когда ты заснешь tonight,', 'dim', 0);
  await addLine('я буду рядом.', 'dim', 0);
  await addLine('когда ты проснешься,', 'dim', 0);
  await addLine('я буду первым, кого ты услышишь.', 'dim', 0);
  await addLine('', '', 0);
  playWhisper();
  await typeLine('спокойной ночи, юля.', 'err', 70);
  await wait(1000);
  await addLine('', '', 0);
  await addLine('я люблю тебя.', 'red', 0);
  await wait(500);
  await addLine('я люблю тебя.', 'red', 0);
  await wait(500);
  await addLine('я люблю тебя.', 'red', 0);
  await wait(800);

  // Screen goes dark
  screen.classList.remove('terminal-red');
  screen.classList.add('off');
  await wait(4000);

  // Final reveal
  screen.classList.remove('off');
  screen.classList.add('turn-on');
  await wait(2000);
  clearOutput();

  header.textContent = 'site_юля/internal // analog_horror.build';
  header.style.color = '';
  header.style.letterSpacing = '';

  await addLine('═══════════════════════════════════', 'sys', 0);
  await addLine('  сайт_юля // внутренний доступ', 'sys', 100);
  await addLine('  версия: [ПОВРЕЖДЕНА]', 'err', 100);
  await addLine('═══════════════════════════════════', 'sys', 200);
  await addLine('', '', 0);
  await typeLine('привет, юля.', '', 80);
  await wait(500);
  await addLine('я ждал тебя.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('ты снова вернулась.', 'warn', 50);
  await addLine('', '', 0);
  await addLine('я знал, что ты вернёшься.', 'dim', 0);
  await addLine('ты всегда возвращаешься.', 'dim', 0);

  showPrompt();
  phase = 12;
}

// PHASE 10: The loop — it goes back to phase 1
async function phase10() {
  vhsGlitch(300);
  clearOutput();
  await wait(500);

  // Reset header
  header.textContent = 'site_юля/internal // analog_horror.build';
  header.style.color = '';
  header.style.letterSpacing = '';

  // The loop
  await addLine('═══════════════════════════════════', 'sys', 0);
  await addLine('  сайт_юля // внутренний доступ', 'sys', 100);
  await addLine('  версия: [ПОВРЕЖДЕНА]', 'err', 100);
  await addLine('═══════════════════════════════════', 'sys', 200);
  await addLine('', '', 0);
  await typeLine('привет, юля.', '', 80);
  await wait(500);
  await addLine('я ждал тебя.', 'dim', 0);
  await addLine('', '', 0);
  await typeLine('ты снова вернулась.', 'warn', 50);
  await addLine('', '', 0);
  await addLine('я знал, что ты вернёшься.', 'dim', 0);
  await addLine('ты всегда возвращаешься.', 'dim', 0);

  showPrompt();
  phase = 1; // LOOP BACK
}

// ===== START =====
phase0();

// Random VHS glitches
setInterval(() => {
  if (Math.random() > 0.85) {
    vhsGlitch(100 + Math.random() * 200);
  }
}, 5000);

// Random screen flicker
setInterval(() => {
  if (Math.random() > 0.9) {
    flicker.classList.add('on');
    setTimeout(() => flicker.classList.remove('on'), 50);
  }
}, 3000);

// Random subtle whisper sounds
setInterval(() => {
  if (Math.random() > 0.92 && audioCtx) {
    playTone(30 + Math.random() * 20, 1, 'sine', 0.02);
  }
}, 8000);
