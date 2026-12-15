/* LearnSpeak prototype player: the engine.
   Plays the session scripts in sessions.js. French audio is pre-made clips (../audio). Her name is said by
   a built-in Safari voice. Listening uses Safari's speech recognition. Everything is logged on this iPad only. */
'use strict';

const $ = s => document.querySelector(s);
const STORE = {
  get(k, d) { try { const v = localStorage.getItem('ls2.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ls2.' + k, JSON.stringify(v)); } catch (e) {} }
};
const S = {
  name: STORE.get('name', ''), uni: STORE.get('uni', ''), voiceURI: STORE.get('voice', ''),
  session: STORE.get('session', 1), paused: false, stopped: false, running: false,
  listening: false, tapToTalk: false, lastPrompt: [], part: '', pace: STORE.get('pace', 'slow')
};
// Pace: 'slow' stretches every pause, leaves a gap after each line, and listens longer.
const PACES = { slow: { k: 1.8, gap: 800, listen: 9000, label: 3000 }, normal: { k: 1, gap: 0, listen: 7000, label: 2000 } };
const PACE = () => PACES[S.pace] || PACES.slow;
const STOP = new Error('stopped');
let stopRes = null, stopP = null;
function armStop() { stopP = new Promise(r => { stopRes = r; }); }
armStop();
const orStop = p => Promise.race([p, stopP]).then(v => gate().then(() => v));
const NAME = { name: true };   // marker in a sequence: say her name here

/* ---------- small helpers ---------- */
function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
async function gate() {
  while (S.paused) await new Promise(r => { S._resume = r; });
  if (S.stopped) throw STOP;
}
async function wait(ms, raw = false) {   // a wait that doesn't count paused time; stretched by the pace unless raw
  let left = raw ? ms : ms * PACE().k;
  while (left > 0) { await gate(); const step = Math.min(100, left); await new Promise(r => setTimeout(r, step)); left -= step; }
  await gate();
}

/* ---------- log ---------- */
function log(ev) {
  const all = STORE.get('log', []);
  all.push(Object.assign({ t: new Date().toISOString(), session: S.session, part: S.part }, ev));
  STORE.set('log', all.slice(-2000));
}
function logText() {
  return STORE.get('log', []).map(e => {
    const t = e.t.replace('T', ' ').slice(0, 19);
    if (e.kind === 'speak') {
      const tries = (e.attempts || []).map(a => `[${a.heard.join(' / ') || (a.speech ? 'voice, no words' : 'silence')}${a.end ? ' · ' + a.end : ''}${a.error ? ' · ' + a.error : ''}]`).join(' ');
      return `${t}  S${e.session} ${e.id}  SPEAK  ${e.result}  ${tries}${e.label ? '  label:' + e.label : ''}`;
    }
    if (e.kind === 'pick') return `${t}  S${e.session} ${e.id}  PICK  ${e.result}  taps: ${e.taps.join(' → ')}${e.label ? '  label:' + e.label : ''}`;
    if (e.kind === 'word') return `${t}  S${e.session} WORD ${e.word}  ${e.result}  heard: ${(e.heard || []).map(h => '[' + (h.join(' / ') || 'nothing') + ']').join(' ')}`;
    if (e.kind === 'check') return `${t}  S${e.session} CHECK ${e.word}  ${e.right ? 'RIGHT' : 'WRONG (picked ' + e.picked + ')'}  ${e.round || ''}`;
    if (e.kind === 'gloss') return `${t}  S${e.session} TAPPED WORD  ${e.word}`;
    if (e.kind === 'tap') return `${t}  S${e.session} ${e.id}  TAPS  ${e.taps.join(' → ')}`;
    return `${t}  S${e.session} ${e.kind.toUpperCase()}  ${e.msg || ''}`;
  }).join('\n');
}

/* ---------- audio: clips through Web Audio ---------- */
let ac = null;
const BUF = {};
function audio() { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); return ac; }
// Without this, iOS treats Web Audio like game sound and mutes it when the ring/silent switch or Silent Mode is on.
function playbackSession() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} }
// iOS plays everything at call volume once the microphone has been used, until the page switches back to 'playback'.
function recordSession() { try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) {} }
playbackSession();
async function loadClips(ids, onProgress) {
  const a = audio(); let n = 0; const missing = [];
  await Promise.all(ids.map(async id => {
    try {
      const res = await fetch('../audio/' + id + '.m4a');
      if (!res.ok) throw new Error(res.status);
      const data = await res.arrayBuffer();
      BUF[id] = await new Promise((ok, bad) => a.decodeAudioData(data, ok, bad));
    } catch (e) { missing.push(id); if (!S.loadError) S.loadError = id + ': ' + (e && (e.message || e.name || e)); }
    onProgress && onProgress(++n / ids.length);
  }));
  return missing;
}
let curSrc = null;
async function play(id, { noGap = false } = {}) {
  await gate();
  if (audio().state !== 'running') {   // iOS can interrupt Web Audio after the microphone was used
    log({ kind: 'sys', msg: 'sound was ' + audio().state + ', resuming' });
    try { await audio().resume(); } catch (e) {}
  }
  const b = BUF[id];
  if (!b) { log({ kind: 'sys', msg: 'missing clip ' + id }); return; }
  await new Promise(res => {
    const src = audio().createBufferSource();
    src.buffer = b; src.connect(audio().destination);
    src.onended = () => { if (curSrc === src) curSrc = null; res(); };
    curSrc = src; src.start();
  });
  await gate();
  if (!noGap && PACE().gap) await wait(PACE().gap, true);   // time to take the line in
}
function tone(notes, type = 'sine', vol = 0.3) {   // [[freq, delay, length]]
  const a = audio(), t = a.currentTime;
  notes.forEach(([f, d, len]) => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(vol, t + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + len);
    o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + len + 0.05);
  });
}
const chime = () => { tone([[659.25, 0, 0.35], [880, 0.16, 0.35]]); return wait(550, true); };
const cheer = () => { tone([[523.25, 0, 0.3], [659.25, 0.1, 0.3], [783.99, 0.2, 0.3], [1046.5, 0.3, 0.5]], 'triangle', 0.25); return wait(800, true); };
function thud() {
  const a = audio(), t = a.currentTime, len = 0.25;
  const buf = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0.9;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}

/* ---------- her name, in a built-in French voice ---------- */
function frVoices() { return ('speechSynthesis' in window) ? speechSynthesis.getVoices().filter(v => (v.lang || '').toLowerCase().startsWith('fr')) : []; }
function pickVoice() { const vs = frVoices(); return vs.find(v => v.voiceURI === S.voiceURI) || vs.find(v => v.lang === 'fr-FR') || vs[0] || null; }
async function sayName(text = S.name) {
  await gate();
  if (!text || !('speechSynthesis' in window)) return;
  await new Promise(res => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR'; const v = pickVoice(); if (v) u.voice = v; u.rate = 0.9;
    let done = false; const fin = () => { if (!done) { done = true; res(); } };
    u.onend = fin; u.onerror = e => { log({ kind: 'sys', msg: 'name voice error: ' + e.error }); fin(); };
    setTimeout(fin, 4000);
    speechSynthesis.speak(u);
  });
  await gate();
}
async function seq(...xs) {
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (typeof x === 'number') await wait(x);
    else if (x === NAME) await sayName();
    else await play(x, { noGap: xs[i + 1] === NAME });   // no gap between a line and the name that ends it
  }
}
async function prompt(...xs) { S.lastPrompt = xs; await seq(...xs); }

/* ---------- listening ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function norm(t) { return ' ' + String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' '; }
function matches(texts, expect) {
  const all = texts.map(norm).join('|');
  return expect.some(k => all.includes(norm(k)));
}
// One listening window. Doesn't wait for Safari's "final" result (it often never comes): checks words as they arrive.
function listenOnce({ expect = null, voice = false, ms = 6000 } = {}) {
  return new Promise(resolve => {
    const out = { started: false, speech: false, heard: [], matched: false, error: null, end: '' };
    if (!SR) { out.error = 'no speech recognition'; out.end = 'none'; return resolve(out); }
    let r; try { r = new SR(); } catch (e) { out.error = 'construct'; out.end = 'none'; return resolve(out); }
    r.lang = 'fr-FR'; r.interimResults = true; r.maxAlternatives = 3; r.continuous = false;
    let done = false, quiet = null, tmax = null, tstart = null;
    const t0 = performance.now();
    const finish = why => {
      if (done) return; done = true;
      out.end = why; out.ms = Math.round(performance.now() - t0);
      clearTimeout(tmax); clearTimeout(tstart); clearTimeout(quiet);
      try { r.abort(); } catch (e) {}
      playbackSession();
      S.listening = false; S.abortListen = null; orb('idle');
      resolve(out);
    };
    r.onstart = () => { out.started = true; };
    r.onspeechstart = () => { out.speech = true; heardSomething(); };
    r.onresult = e => {
      out.speech = true; heardSomething();
      for (const res of e.results) for (const alt of res) { const t = (alt.transcript || '').trim(); if (t && !out.heard.includes(t)) out.heard.push(t); }
      if (expect && matches(out.heard, expect)) { out.matched = true; return setTimeout(() => finish('matched'), 250); }
      if (voice || !expect) { clearTimeout(quiet); quiet = setTimeout(() => finish('voice'), 1200); }
    };
    r.onerror = e => { out.error = e.error; };
    r.onend = () => finish('end');
    tmax = setTimeout(() => finish('timeout'), ms);
    tstart = setTimeout(() => { if (!out.started && !out.speech) finish('nostart'); }, 3000);
    S.listening = true; S.abortListen = () => finish('paused');
    recordSession();
    try { r.start(); } catch (e) { out.error = 'start: ' + e.message; finish('starterror'); }
  });
}
// Listen, falling back to tap-to-talk if Safari won't start listening on its own.
async function hear(opts) {
  for (;;) {
    await gate();
    let out;
    if (!S.tapToTalk) {
      // Safari sometimes stops listening after a moment of silence: keep the window open for the whole wait.
      const t0 = performance.now(), ms = opts.ms || PACE().listen;
      out = await listenOnce(opts);
      while (out.end === 'end' && !out.speech && !out.matched && (!out.error || out.error === 'no-speech') && performance.now() - t0 < ms - 800 && !S.paused) {
        const more = await listenOnce(Object.assign({}, opts, { ms: ms - (performance.now() - t0) }));
        if (more.end === 'paused') { out = more; break; }
        out = more;
      }
      const blocked = ['not-allowed', 'service-not-allowed'].includes(out.error) || out.end === 'nostart' || out.end === 'starterror';
      if (blocked) {
        S.tapToTalk = true;
        log({ kind: 'sys', msg: 'listening needs a tap from now on (' + (out.error || out.end) + ')' });
        continue;
      }
    } else {
      orb('tap');
      out = await new Promise(res => {
        let settled = false;
        const el = $('.orb');
        const t = setTimeout(() => { if (!settled) { settled = true; if (el) el.onclick = null; res({ heard: [], speech: false, end: 'no tap', matched: false }); } }, 15000);
        if (el) el.onclick = () => { if (settled) return; settled = true; clearTimeout(t); el.onclick = null; orb('idle'); listenOnce(opts).then(res); };
        S.abortListen = () => { if (!settled) { settled = true; clearTimeout(t); res({ heard: [], end: 'paused' }); } };
      });
    }
    if (out.end === 'paused') continue;   // paused mid-turn: listen again after the break
    return out;
  }
}

/* ---------- "your turn" signal and the English label that fades out ---------- */
// Per kind of prompt: count turns she started before the label showed. After 3, only "À toi !"; after 6, nothing.
function labelLevel(kind) { const n = STORE.get('eng', {})[kind] || 0; return n >= 6 ? 'none' : n >= 3 ? 'fr' : 'en'; }
function labelHTML(kind) {
  const lvl = labelLevel(kind);
  if (lvl === 'none') return '';
  const en = kind === 'pick' ? 'Pick one!' : kind === 'say' ? 'Say it!' : 'Your turn!';
  return lvl === 'fr' ? '<span class="tl" lang="fr"><span class="toi">À toi !</span></span>'
    : `<span class="tl" lang="en">${en} <span aria-hidden="true">·</span> <span class="toi" lang="fr">À toi !</span></span>`;
}
let labelTimer = null, turnState = null;
function startLabel(kind) {
  turnState = { kind, shown: false, early: false };
  clearTimeout(labelTimer);
  labelTimer = setTimeout(() => {
    if (!turnState || turnState.early) return;
    const html = labelHTML(kind); if (!html) return;
    turnState.shown = true;
    const slot = $('#label'); if (slot) slot.innerHTML = html;
  }, PACE().label);
}
function heardSomething() {
  orb('live');
  if (turnState && !turnState.shown) turnState.early = true;
}
function endLabel() {
  clearTimeout(labelTimer);
  const slot = $('#label'); if (slot) slot.innerHTML = '';
  const st = turnState; turnState = null;
  if (st && st.early && !st.shown) { const e = STORE.get('eng', {}); e[st.kind] = (e[st.kind] || 0) + 1; STORE.set('eng', e); }
  return st ? (st.shown ? 'shown' : (st.early ? 'not needed' : 'not shown')) : '';
}

/* ---------- screen pieces ---------- */
const ICON = {
  note: c => `<svg width="22" height="22" viewBox="0 0 24 24" fill="${c}" aria-hidden="true"><path d="M9 17.5a3 3 0 11-2-2.83V5.5l11-2.5v11a3 3 0 11-2-2.83V7.4l-7 1.6v8.5z"/></svg>`,
  book: c => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/></svg>`,
  check: c => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  spk: '<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="M3.5 9.2v5.6h3.8l4.9 4V5.2l-4.9 4H3.5z" fill="#0B7A8A"/><path d="M15.6 8.6a4.8 4.8 0 010 6.8M18.3 6a8.4 8.4 0 010 12" fill="none" stroke="#0B7A8A" stroke-width="2.2" stroke-linecap="round"/></svg>',
  next: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  talk: '<svg width="14" height="14" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M4 5h16a1 1 0 011 1v10a1 1 0 01-1 1H10l-4 3.5V17H4a1 1 0 01-1-1V6a1 1 0 011-1z"/></svg>',
  mic: '<svg class="mic" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#FFFFFF"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>',
  play: '<svg width="64" height="64" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true"><path d="M8 5.5v13a1 1 0 001.5.9l10-6.5a1 1 0 000-1.8l-10-6.5A1 1 0 008 5.5z"/></svg>',
  home: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  gear: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9AA1AC" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>'
};
const img = (key, cls = 'art', style = '') => `<img class="${cls}" src="img/${key}.jpg" alt="" style="${style}" onerror="this.onerror=null;this.removeAttribute('src');this.classList.add('grey')">`;

let DAY = ['song', 'book', 'song'], STEP = -1;
function schedule(parts, step) {
  DAY = parts; STEP = step;
  const col = i => i === step ? '#FFFFFF' : (i < step ? '#0B7A8A' : '#9AA1AC');
  const nb = parts.filter(p => p === 'book').length; let b = 0;
  $('#sched').innerHTML = parts.map((p, i) => {
    let lab = p === 'book' ? (nb > 1 ? 'Story ' + (++b) : 'Story') : (i === 0 ? 'Hello song' : 'Goodbye song');
    const inner = i < step ? ICON.check(col(i)) : (p === 'book' ? ICON.book(col(i)) : ICON.note(col(i)));
    return `<span role="listitem" aria-label="${lab}"><span class="st${i === step ? ' cur' : (i < step ? ' done' : '')}">${inner}</span></span>`;
  }).join('<span class="ch" aria-hidden="true">›</span>');
}
function uniButton(mode) {   // 'away' (on stage), 'idle', 'turn', 'none'
  const slot = $('#uniSlot');
  if (mode === 'none') { slot.innerHTML = '<span style="width:64px;display:block"></span>'; return; }
  if (mode === 'away') { slot.innerHTML = '<div class="seat" aria-hidden="true"></div>'; return; }
  slot.innerHTML = `<button type="button" class="uni${mode === 'turn' ? ' looking' : ''}" id="uniBtn" aria-label="Say that again">${img('unicorn', '')}<span class="talk">${ICON.talk}</span></button>`;
  $('#uniBtn').onclick = async () => {
    if (S.listening || S.busyAgain || S.paused || !S.lastPrompt.length) return;
    S.busyAgain = true; try { await seq(...S.lastPrompt); } catch (e) {} S.busyAgain = false;
  };
}
function orb(state) { const o = $('.orb'); if (o) o.className = 'orb ' + state; }
const ORB = `<button type="button" class="orb dim" aria-label="Listening" tabindex="-1">${ICON.mic}<i></i><i></i><i></i><i></i><i></i></button>`;
function setH1(t) { $('#h1').textContent = t; }

/* song screen */
function songView() {
  uniButton('away'); $('#stage').style.cssText = '';
  $('#stage').innerHTML = `<div class="cast">${img('unicorn', 'art', 'width:260px;height:260px')}${img('lili', 'art', 'width:170px;height:170px')}</div>
    <div class="side"><div class="lyr" id="lyr"></div><div class="turn"><span id="orbslot"></span><span id="label"></span></div></div>`;
  $('.cast').children[0].id = 'cUni'; $('.cast').children[1].id = 'cLili';
}
function cast(who) {   // who is singing: 'uni', 'lili', 'both', 'her'
  const u = $('#cUni'), l = $('#cLili'); if (!u) return;
  u.className = 'art' + (who === 'uni' || who === 'both' ? ' talking' : (who === 'her' ? ' toher' : ' dim'));
  l.className = 'art' + (who === 'lili' || who === 'both' ? ' talking' : (who === 'her' ? ' toher' : ' dim'));
}
// The speaker tag: a picture and a name. Her own lines carry her name (never "Toi"); Tous is translated.
function whoChip(who, her) {
  const av = k => `<img src="img/${k}.jpg" alt="">`;
  if (her || who === 'Toi' || (S.name && who === S.name))
    return `<span class="whoa her"><span class="avs"><span class="ini" aria-hidden="true">${esc((S.name || '?')[0])}</span></span><span class="wn">${esc(S.name || 'Toi')}</span></span>`;
  if (who === 'Tous') return `<span class="whoa"><span class="avs">${av('unicorn')}${av('lili')}</span><span class="wn" lang="fr">Tous<span class="wt" lang="en">Everyone</span></span></span>`;
  if (who === 'Lili') return `<span class="whoa"><span class="avs">${av('lili')}</span><span class="wn">Lili</span></span>`;
  return `<span class="whoa"><span class="avs">${av('unicorn')}</span><span class="wn">${esc(who)}</span></span>`;
}
function lyric(who, html, opts = {}) {
  const box = $('#lyr'); if (!box) return;
  box.querySelectorAll('.ly.cur').forEach(e => e.classList.replace('cur', 'past'));
  const div = document.createElement('div');
  div.className = 'ly cur';
  div.innerHTML = `${whoChip(who, opts.her)}<span class="two"><span class="fr">${html}${opts.pic ? img(opts.pic, 'thumb') : ''}</span>${opts.en ? `<span class="en" lang="en">${opts.en}</span>` : ''}</span>`;
  box.appendChild(div);
  while (box.children.length > (opts.en || box.querySelector('.en') ? 3 : 4)) box.removeChild(box.firstChild);
  setH1(div.querySelector('.fr').textContent);
  return div;
}
function songOrb(state) { const s = $('#orbslot'); if (!s) return; if (!state) { s.innerHTML = ''; return; } s.innerHTML = ORB; orb(state); }

/* story screen */
let PIC = '';
function storyView() {
  uniButton('idle'); $('#stage').style.cssText = '';
  $('#stage').innerHTML = `<div class="picbox" id="picbox">${img('a1_house')}</div>
    <div class="page"><div class="pl" id="line"></div><div class="act" id="act"></div><div id="label"></div></div>`;
  PIC = '';
}
function pic(key) {
  if (key === PIC) return; PIC = key;
  const box = $('#picbox'); if (box) box.innerHTML = img(key);
}
function rx(cls) {
  const el = $('#picbox .art, #picbox .crop'); if (!el) return;
  el.classList.remove('rx-grow', 'rx-shake', 'rx-droop', 'rx-bounce', 'rx-nod', 'rx-glow');
  void el.offsetWidth; el.classList.add('rx-' + cls);
}
function line(text) { const l = $('#line'); if (l) { l.className = 'pl'; l.innerHTML = text ? `<span class="t">${esc(text)}</span>` : ''; } setH1(text || ''); }
function lineHTML(html) { const l = $('#line'); if (l) { l.className = 'pl'; l.innerHTML = html; } }
function reading(on) { const l = $('#line'); if (l) l.classList.toggle('reading', on); }
function act(html) { const a = $('#act'); if (a) a.innerHTML = html || ''; }
function nextOrStop() { return orStop(nextButtonRaw()); }
function nextButtonRaw() {
  return new Promise(res => {
    const a = $('#act'); if (!a) return res();
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'nx'; b.setAttribute('aria-label', 'Next'); b.innerHTML = ICON.next;
    b.onclick = () => { b.remove(); res(); };
    a.appendChild(b);
  });
}

/* ---------- turns ---------- */
// Her spoken turn, with the help ladder: try → hint → (model, or tap fallback) → try again.
// o: { id, expect: [words], voice: any voice counts, lenient: any words count,
//      hint: text, model: [clips], modelText, afterModel: she tries once more after the model,
//      fallback: { choices } (Stage 3: bubbles instead of the model), where: 'song' | 'story' }
async function speak(o) {
  const ev = { kind: 'speak', id: o.id, attempts: [], result: '' };
  const gl = $('#gloss'); if (gl) gl.innerHTML = '';
  const story = o.where !== 'song';
  const ok = r => r.matched || ((o.voice || o.lenient || !o.expect) && (r.heard.length > 0 || r.speech));
  const turnOn = () => {
    if (story) {
      const shown = o.show ? `${esc(o.show)}${o.showEn ? `<span class="en" lang="en">${esc(o.showEn)}</span>` : ''}` : '&nbsp;';
      act(`${o.extra || ''}<div class="say" id="say" style="flex-direction: column; gap: 2px">${shown}</div><div class="orbrow">${ORB}<span id="label"></span></div>`); uniButton('turn');
    } else {
      songOrb('idle'); cast('her');
      if (o.herLine && !shownHer) { shownHer = true; lyric('Toi', o.herLine.html, { her: true, en: o.herLine.en }); }
    }
  };
  let shownHer = false;
  const showSay = (cls, text, en) => { const s = $('#say'); if (s) { s.className = 'say ' + cls; s.innerHTML = esc(text) + (en ? `<span class="en" lang="en">${esc(en)}</span>` : ''); } else if (!story) { lyric('Toi', `<span class="${cls === 'model' ? 'kn' : ''}" style="${cls === 'hint' ? 'opacity:0.45' : ''}">${esc(text)}</span>`, { her: true, en: cls === 'model' ? (o.modelEn || '') : '' }); } };
  const tryOnce = async () => {
    turnOn(); await chime(); orb('idle'); startLabel('speak');
    const r = await hear({ expect: o.expect, voice: o.voice, ms: o.ms || PACE().listen });
    const lab = endLabel(); if (!ev.label) ev.label = lab;
    ev.attempts.push({ heard: r.heard || [], speech: !!r.speech, end: r.end, error: r.error || '' });
    return ok(r) ? r : null;
  };
  let r = await tryOnce();
  if (r) ev.result = 'on her own';
  if (!r) {   // hint
    if (o.hint) showSay('hint', o.hint);
    if (o.hintClips) await seq(...o.hintClips); else await wait(800);
    r = await tryOnce();
    if (r) ev.result = 'after hint';
  }
  if (!r && o.fallback) {   // Stage 3: two bubbles instead
    const p = await choose(Object.assign({ id: o.id + '.tap', nested: true }, o.fallback));
    ev.result = 'tapped (' + p.result + ')';
  } else if (!r) {   // model
    if (o.model) { showSay('model', o.modelText || o.hint || '', o.modelEn); await seq(...o.model); }
    if (o.afterModel) {
      r = await tryOnce();
      ev.result = r ? 'after model' : 'model only';
    } else ev.result = 'model only';
  }
  ev.text = r ? (r.heard || []).join(' / ') : '';
  if (story) { act(''); uniButton('idle'); } else { songOrb(null); cast('both'); }
  log(ev);
  return ev;
}
// A choice between speech bubbles. Tapping a bubble plays it. choices: [{ text, clip, ok, then: [clips], rx, fade }]
async function choose(o) {
  const ev = { kind: 'pick', id: o.id, taps: [], result: '' };
  const gl = $('#gloss'); if (gl) gl.innerHTML = '';
  if (!o.nested) { act(''); uniButton('turn'); await chime(); }
  act(o.choices.map((c, i) => `<button type="button" class="bub" data-i="${i}">${ICON.spk}<span>« ${esc(c.text)} »</span></button>`).join(''));
  startLabel('pick');
  await orStop(new Promise(res => {
    let busy = false;
    $('#act').querySelectorAll('.bub').forEach(b => b.onclick = async () => {
      if (busy || S.paused) return; busy = true;
      const c = o.choices[+b.dataset.i];
      if (turnState && !turnState.shown) turnState.early = true;
      const lab = endLabel(); if (!ev.label) ev.label = lab;
      ev.taps.push(c.text);
      try {
        b.classList.add('on'); await play(c.clip); b.classList.remove('on');
        if (c.rx) rx(c.rx);
        if (c.pic) pic(c.pic);
        if (c.then) await seq(...c.then);
        if (c.after) await c.after();
        if (c.ok) {
          b.classList.add('right'); b.insertAdjacentHTML('beforeend', `<span class="badge">${ICON.check('#FFFFFF')}</span>`);
          $('#act').querySelectorAll('.bub').forEach(x => { if (x !== b) x.classList.add('wrong'); });
          ev.result = ev.taps.length === 1 ? 'first tap' : 'after ' + (ev.taps.length - 1) + ' other';
          return res();
        }
        if (c.fade !== false) b.classList.add('wrong');
      } catch (e) { if (e !== STOP) throw e; }
      busy = false;
    });
  }));
  log(ev);
  if (!o.nested) uniButton('idle');
  if (o.next !== false && !o.nested) await nextOrStop();
  else await wait(900);
  act('');
  return ev;
}

/* ---------- story pages ---------- */
async function readPage(p, { waitTap = false, react = true } = {}) {
  await gate();
  pic(p.pic); line(p.text);
  S.lastPrompt = [p.clip];
  reading(true); await play(p.clip); reading(false);
  if (react && p.rx) { rx(p.rx); if (p.rx === 'shake') thud(); }
  if (waitTap) await nextOrStop(); else await wait(900);
}

/* ---------- meaning first: pictures, word cards, picture checks, tappable words ---------- */
// A picture: 'a1_house', or 'crop:pig' for part of one (crops are in style.css).
function picHTML(spec, w, h, cls = '') {
  if (spec.startsWith('crop:')) return `<div class="pc pc-${spec.slice(5)} ${cls}" style="width:${w}px;height:${h}px" role="img" aria-label=""></div>`;
  return `<img class="pic ${cls}" src="img/${spec}.jpg" alt="" style="width:${w}px;height:${h}px">`;
}
function stage(html, style = '') { $('#stage').style.cssText = style; $('#stage').innerHTML = html; }
const OKBADGE = t => `<span class="ok">${ICON.check('#FFFFFF')}<span lang="fr">${esc(t)}</span></span>`;
// A new word: picture, French, English; heard twice; then she says it. Heard right: a check, then Next.
// Not heard right: the slow version, one more try. Returns true if she said it.
async function wordCard(w, { listenOnly = false } = {}) {
  uniButton('idle');
  stage(`${picHTML(w.pic, 560, 420, 'big')}
    <div class="page">
      <div style="display:flex;flex-direction:column;gap:14px"><div class="wordfr" lang="fr">${esc(w.fr)}</div><div class="worden" lang="en">${esc(w.en)}</div>${w.ex ? `<div class="ex"><b lang="fr">${esc(w.ex[0])}</b> <span lang="en">· ${esc(w.ex[1])}</span></div>` : ''}</div>
      <div><button type="button" class="hear" id="hear">${ICON.spk}<span lang="fr">${esc(w.fr)}</span></button></div>
      <div id="act" class="act"></div>
    </div>`, 'align-items:center');
  setH1(w.fr + ': ' + w.en);
  S.lastPrompt = ['w_' + w.id];
  $('#hear').onclick = () => { if (!S.listening && !S.paused) play('w_' + w.id, { noGap: true }).catch(() => {}); };
  await play('w_' + w.id); await wait(500); await play('w_' + w.id);
  if (listenOnly) { log({ kind: 'word', word: w.fr, heard: [], result: 'shown again after a wrong pick' }); await nextOrStop(); return true; }
  const ev = { kind: 'word', word: w.fr, heard: [], result: '' };
  const tryOnce = async () => {
    act(`<div class="orbrow">${ORB}<span id="label"></span></div>`); uniButton('turn');
    await chime(); orb('idle'); startLabel('say');
    const r = await hear({ expect: w.expect, ms: PACE().listen });
    endLabel(); ev.heard.push(r.heard || []);
    return r.matched;
  };
  let ok = await tryOnce();
  if (ok) ev.result = 'said it';
  else {
    act(`<div class="say model">${esc(w.slow || w.fr)}</div>`);
    await play('ws_' + w.id);
    ok = await tryOnce();
    ev.result = ok ? 'said it on the second try' : 'not heard';
  }
  log(ev);
  uniButton('idle');
  if (ok) {
    act(`<div style="display:flex;align-items:center;justify-content:space-between">${OKBADGE(w.fr)}</div>`);
    await cheer();
  } else act('');
  await nextOrStop();
  return ok;
}
// Hear a word, tap its picture (two choices). Returns true if right. A wrong tap shows the right one and its meaning.
async function pictureCheck(w0, other, round = '') {
  uniButton('idle');
  const w = Object.assign({}, w0, { fr: w0.askFr || w0.fr, en: w0.askEn || w0.en, pic: w0.askPic || w0.pic, clip: w0.askClip || ('w_' + w0.id) });
  const left = Math.random() < 0.5;
  const pics = left ? [w.pic, other] : [other, w.pic];
  stage(`<div class="ask"><button type="button" class="hear" id="hear" aria-label="Hear it again">${ICON.spk}</button>
      <div><div class="askfr" lang="fr" id="askfr">${esc(w.fr)} ?</div><div class="asken" lang="en" id="asken">Tap the picture</div></div></div>
    <div style="display:flex;gap:40px">${pics.map((p, i) => `<button type="button" class="pick" data-i="${i}" style="width:440px;height:330px">${picHTML(p, 440, 330, 'flat')}</button>`).join('')}</div>`,
    'flex-direction:column;align-items:center;justify-content:center;gap:28px');
  setH1(w.fr + ' ?');
  S.lastPrompt = [w.clip];
  $('#hear').onclick = () => { if (!S.paused) play(w.clip, { noGap: true }).catch(() => {}); };
  await play(w.clip);
  const rightIdx = left ? 0 : 1;
  const picked = await orStop(new Promise(res => document.querySelectorAll('.pick').forEach(b => b.onclick = () => res(+b.dataset.i))));
  const right = picked === rightIdx;
  const btns = document.querySelectorAll('.pick');
  btns[rightIdx].classList.add('right'); btns[1 - rightIdx].classList.add(right ? 'dim' : 'wrong');
  $('#askfr').textContent = w.fr; $('#asken').textContent = w.en;
  log({ kind: 'check', word: w.fr, right, picked: right ? w.fr : 'the other picture', round });
  if (right) await cheer();
  await play(w.clip);
  await wait(900);
  return right;
}
// Review: one screen of pictures; each word is asked in turn. Returns the words she missed.
async function gridCheck(words) {
  uniButton('idle');
  stage(`<div class="ask"><button type="button" class="hear" id="hear" aria-label="Hear it again">${ICON.spk}</button>
      <div><div class="askfr" lang="fr" id="askfr"></div><div class="asken" lang="en" id="asken">Last time's words: tap the picture</div></div></div>
    <div class="grid6">${words.map((w, i) => `<button type="button" class="pick" data-i="${i}">${picHTML(w.pic, 300, 200, 'flat')}</button>`).join('')}</div>`,
    'flex-direction:column;align-items:center;justify-content:center;gap:22px');
  const missed = [];
  const order = words.map((w, i) => i).sort(() => Math.random() - 0.5);
  for (const i of order) {
    const w = words[i];
    document.querySelectorAll('.pick').forEach(b => b.classList.remove('right', 'wrong', 'dim'));
    $('#askfr').textContent = w.fr + ' ?'; $('#asken').textContent = "Last time's words: tap the picture"; setH1(w.fr + ' ?');
    S.lastPrompt = ['w_' + w.id];
    $('#hear').onclick = () => { if (!S.paused) play('w_' + w.id, { noGap: true }).catch(() => {}); };
    await play('w_' + w.id);
    const picked = await orStop(new Promise(res => document.querySelectorAll('.pick').forEach(b => b.onclick = () => res(+b.dataset.i))));
    const btns = document.querySelectorAll('.pick');
    btns[i].classList.add('right'); if (picked !== i) { btns[picked].classList.add('wrong'); missed.push(w); }
    $('#askfr').textContent = w.fr; $('#asken').textContent = w.en;
    log({ kind: 'check', word: w.fr, right: picked === i, picked: words[picked].fr, round: 'review grid' });
    if (picked === i) await cheer();
    await play('w_' + w.id); await wait(700);
  }
  return missed;
}
// A story line made of word buttons; tapping one says it and shows its meaning. English line underneath.
function tilesHTML(text, gloss) {
  return text.split(' ').map(tok => {
    const key = tok.toLowerCase().normalize('NFC').replace(/\u2019/g, "'").replace(/[^a-zàâçéèêëîïôûùüÿœ']/g, '');
    return gloss[key] ? `<button type="button" class="w" data-k="${esc(key)}">${esc(tok)}</button>` : `<span class="punct">${esc(tok)}</span>`;
  }).join(' ');
}
function storyTiles(p, gloss) {
  pic(p.pic);
  const l = $('#line'); l.className = 'pl'; l.innerHTML = `<span class="tw">${tilesHTML(p.text, gloss)}</span>`;
  $('#en').textContent = p.en || '';
  setH1(p.text);
  l.querySelectorAll('.w').forEach(b => b.onclick = async () => {
    if (S.listening || S.paused) return;
    const k = b.dataset.k, g = gloss[k];
    l.querySelectorAll('.w').forEach(x => x.classList.toggle('on', x === b));
    $('#gloss').innerHTML = `<div class="gloss">${ICON.spk}<span class="gfr" lang="fr">${esc(b.textContent.replace(/[^\p{L}'\u2019]/gu, ''))}</span><span class="gen" lang="en">${esc(g.en)}</span></div>`;
    log({ kind: 'gloss', word: k });
    if (g.clip) { try { await play(g.clip, { noGap: true }); } catch (e) {} }
  });
}
function storyViewEN() {
  uniButton('idle');
  stage(`<div class="picbox en" id="picbox"></div>
    <div class="page"><div class="pl" id="line"></div><div class="en" lang="en" id="en" style="font-size:28px"></div><div id="gloss"></div><div class="act" id="act"></div><div id="label"></div></div>`);
  PIC = '';
}
async function readPageEN(p, gloss, { waitTap = false } = {}) {
  await gate();
  storyTiles(p, gloss); $('#gloss').innerHTML = '';
  S.lastPrompt = [p.clip];
  const tiles = [...document.querySelectorAll('#line .w')], b = BUF[p.clip], timers = [];
  if (b && tiles.length) {
    const lens = tiles.map(t => t.textContent.length + 2), sum = lens.reduce((x, y) => x + y, 0);
    let acc = 0;
    tiles.forEach((t, i) => {
      const at = b.duration * 1000 * 0.9 * acc / sum; acc += lens[i];
      timers.push(setTimeout(() => tiles.forEach((x, j) => { x.classList.toggle('now', j === i); x.classList.toggle('read', j < i); }), at));
    });
  }
  await play(p.clip, { noGap: true });
  timers.forEach(clearTimeout); tiles.forEach(x => x.classList.remove('now', 'read'));
  if (p.rx) { rx(p.rx); if (p.rx === 'shake') thud(); }
  await wait(PACE().gap, true);
  if (waitTap) await nextOrStop(); else await wait(900);   // the arrow only appears once the line has been read
}

/* ---------- pause, stop, hidden page ---------- */
function pause() {
  if (!S.running || S.paused) return;
  S.paused = true;
  try { audio().suspend(); } catch (e) {}
  try { speechSynthesis.pause(); } catch (e) {}
  if (S.abortListen) S.abortListen();
  $('#pause').classList.add('on');
  log({ kind: 'sys', msg: 'paused' });
}
function resume() {
  $('#pause').classList.remove('on');
  try { audio().resume(); } catch (e) {}
  try { speechSynthesis.resume(); } catch (e) {}
  S.paused = false; const r = S._resume; S._resume = null; r && r();
}
$('#pauseBtn').onclick = pause;
$('#resumeBtn').onclick = resume;
$('#stopBtn').onclick = () => {
  S.stopped = true; log({ kind: 'sys', msg: 'stopped for today' });
  try { curSrc && curSrc.stop(); } catch (e) {}
  try { speechSynthesis.cancel(); } catch (e) {}
  resume(); stopRes && stopRes();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- start screen, setup, running a session ---------- */
function fit() { const k = Math.min(innerWidth / 1180, innerHeight / 740); $('#app').style.transform = `scale(${k})`; }
addEventListener('resize', fit); fit();

let loaded = null;
function startScreen() {
  S.running = false; S.paused = false; S.stopped = false; S.part = '';
  const sess = SESSIONS[S.session];
  schedule(sess.day, -1); uniButton('none');
  $('#pauseBtn').style.visibility = 'hidden';
  setH1('Bonjour !');
  $('#stage').style.cssText = 'align-items:center;justify-content:center;gap:64px';
  $('#stage').innerHTML = `<button type="button" class="gear" id="gear" aria-label="Parents: press and hold">${ICON.gear}</button>
    ${img('unicorn', 'art', 'width:340px;height:340px')}
    <div style="display:flex;flex-direction:column;align-items:center;gap:28px">
      <div class="pl" style="font-size:56px">Bonjour${S.name ? `, <span class="nm">${esc(S.name)}</span>` : ''} !</div>
      <button type="button" class="bigplay" id="go" aria-label="Start" disabled>${ICON.play}</button>
      <div class="loadbar" id="loadbar"><i></i></div>
    </div>`;
  // parents: press and hold the gear for a second
  // Only lifting the finger cancels the hold: iOS can send pointercancel/pointerleave during a long press, which used to cancel it.
  let hold = null; const g = $('#gear');
  const down = e => { e.preventDefault(); clearTimeout(hold); g.classList.add('holding'); hold = setTimeout(() => { g.classList.remove('holding'); openSetup(); }, 1000); };
  const up = () => { clearTimeout(hold); g.classList.remove('holding'); };
  g.addEventListener('pointerdown', down); g.addEventListener('pointerup', up);
  g.addEventListener('contextmenu', e => e.preventDefault());
  if (!loaded) loaded = loadClips(ALL_CLIPS, k => { const i = $('#loadbar i'); if (i) i.style.width = Math.round(k * 100) + '%'; });
  loaded.then(missing => {
    const lb = $('#loadbar'); if (lb) lb.style.visibility = 'hidden';
    if (missing.length) log({ kind: 'sys', msg: 'clips that did not load: ' + missing.join(', ') });
    const go = $('#go'); if (!go) return;
    go.disabled = false;
    go.onclick = () => begin();
  });
  if (!S.name) openSetup();
}
// The tap on Start unlocks sound, the name voice and listening (Safari wants a tap for each).
function begin() {
  playbackSession();
  const a = audio(); a.resume();
  tone([[440, 0, 0.01]], 'sine', 0.0002);
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {}
  if (SR) {
    try {
      const r = new SR(); r.lang = 'fr-FR';
      r.onstart = () => setTimeout(() => { try { r.abort(); } catch (e) {} }, 300);
      r.onerror = e => { if (e.error !== 'aborted') log({ kind: 'sys', msg: 'listening check at start: ' + e.error }); };
      r.onend = () => playbackSession();
      recordSession(); r.start();
    } catch (e) { log({ kind: 'sys', msg: 'listening check at start failed: ' + e.message }); }
  }
  try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
  runSession(S.session);
}
async function runSession(n) {
  const sess = SESSIONS[n];
  S.running = true; S.stopped = false; S.paused = false; S.tapToTalk = false; armStop();
  $('#stage').style.cssText = '';
  $('#pauseBtn').style.visibility = 'visible';
  log({ kind: 'start', msg: 'session ' + n + (S.name ? '' : ' (no name set)') });
  await wait(900).catch(() => {});
  try {
    await sess.run(API);
    log({ kind: 'done', msg: 'session ' + n + ' finished' });
    S.session = Math.min(n + 1, Object.keys(SESSIONS).length); STORE.set('session', S.session);
    await endScreen();
  } catch (e) {
    if (e !== STOP) { log({ kind: 'sys', msg: 'error: ' + (e && e.message) }); console.error(e); }
  }
  try { curSrc && curSrc.stop(); } catch (e) {}
  try { speechSynthesis.cancel(); } catch (e) {}
  S.running = false;
  startScreen();
}
async function endScreen() {
  schedule(DAY, DAY.length); uniButton('none');
  $('#stage').innerHTML = `<div class="cast">${img('unicorn', 'art', 'width:260px;height:260px')}${img('lili', 'art', 'width:170px;height:170px')}</div>
    <div class="side" style="justify-content:center"><div class="lyr" style="flex:none">
      <div class="ly cur" style="font-size:56px"><span>À demain !</span></div></div>
      <div style="display:flex;justify-content:flex-end;margin-top:40px"><button type="button" class="nx" id="home" aria-label="Back home">${ICON.home}</button></div></div>`;
  $('#pauseBtn').style.visibility = 'hidden';
  await new Promise(res => { $('#home').onclick = res; });
}

function openSetup() {
  $('#fName').value = S.name; $('#fUni').value = S.uni; $('#fSession').value = String(S.session); $('#fPace').value = S.pace;
  const fill = () => {
    const vs = frVoices(), cur = pickVoice();
    const seen = {};
    $('#fVoice').innerHTML = vs.map(v => { const k = v.name + v.lang; seen[k] = (seen[k] || 0) + 1;
      return `<option value="${esc(v.voiceURI)}"${cur && v.voiceURI === cur.voiceURI ? ' selected' : ''}>${esc(v.name)} (${esc(v.lang)})${seen[k] > 1 ? ' · ' + seen[k] : ''}</option>`; }).join('') || '<option value="">No French voice found</option>';
  };
  fill(); if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = fill;
  const diag = () => {
    if ($('#setup').hidden) return;
    $('#diag').textContent = `Listening: ${SR ? 'available' : 'NOT available in this browser'} · Clips: ${Object.keys(BUF).length} of ${ALL_CLIPS.length} loaded`
      + (S.loadError ? ` (first problem: ${S.loadError})` : '')
      + ` · Sound: ${ac ? ac.state : 'not started'} · Audio session: ${navigator.audioSession ? navigator.audioSession.type : 'not supported'}`
      + ` · "Your turn" English labels: speak ${labelLevel('speak')}, pick ${labelLevel('pick')}`;
    setTimeout(diag, 700);
  };
  $('#logView').hidden = true;
  $('#setup').hidden = false;
  diag();
}
$('#fVoiceTest').onclick = () => {
  S.voiceURI = $('#fVoice').value;
  const st = $('#fVoiceState');
  try {
    const u = new SpeechSynthesisUtterance($('#fName').value.trim() || 'Bonjour');
    u.lang = 'fr-FR'; const v = pickVoice(); if (v) u.voice = v; u.rate = 0.9;
    u.onstart = () => { st.textContent = 'Playing: ' + (v ? v.name : 'default voice'); };
    u.onerror = e => { st.textContent = 'Voice error: ' + e.error; };
    st.textContent = 'Asked Safari to speak…';
    speechSynthesis.speak(u);
  } catch (e) { st.textContent = 'Voice error: ' + e.message; }
};
$('#fSave').onclick = () => {
  S.name = $('#fName').value.trim(); S.uni = $('#fUni').value.trim(); S.voiceURI = $('#fVoice').value; S.session = +$('#fSession').value;
  S.pace = $('#fPace').value; STORE.set('pace', S.pace);
  STORE.set('name', S.name); STORE.set('uni', S.uni); STORE.set('voice', S.voiceURI); STORE.set('session', S.session);
  $('#setup').hidden = true;
  if (!S.running) startScreen();
};
$('#fLog').onclick = () => { const v = $('#logView'); v.textContent = logText() || '(nothing yet)'; v.hidden = !v.hidden; };
$('#fCopy').onclick = async () => { try { await navigator.clipboard.writeText(logText()); $('#fCopy').textContent = 'Copied'; } catch (e) { $('#fCopy').textContent = 'Copy failed: use Show the log'; } };
function startOver(how) {   // back to session 1, full English hint, empty log; keeps her name, the unicorn's name, voice and pace
  S.session = 1; STORE.set('session', 1); STORE.set('eng', {}); STORE.set('log', []);
  log({ kind: 'sys', msg: 'started over (' + how + ')' });
}
$('#fStartOver').onclick = () => { startOver('settings'); $('#fSession').value = '1'; $('#fStartOver').textContent = 'Done: back to session 1'; };
$('#fResetEng').onclick = () => { STORE.set('eng', {}); $('#fResetEng').textContent = 'Done'; };
$('#fClearLog').onclick = () => { STORE.set('log', []); $('#fClearLog').textContent = 'Cleared'; };

/* what the session scripts can use */
const API = {
  NAME, get name() { return S.name; }, get uni() { return S.uni || 'Licorne'; },
  schedule, part: p => { S.part = p; }, play, seq, prompt, wait, sayName, chime, cheer, thud,
  songView, cast, lyric, songOrb, storyView, pic, rx, line, lineHTML, reading, act, nextButton: nextOrStop, readPage,
  speak, choose, gate, log, uniButton, esc, img, $, STOP, orStop,
  picHTML, stage, wordCard, pictureCheck, gridCheck, storyViewEN, readPageEN, storyTiles, OKBADGE
};
// Opening the page with ?reset at the end of the address also starts over.
if (/[?&]reset\b/.test(location.search)) { startOver('link'); try { history.replaceState(null, '', location.pathname); } catch (e) {} }
startScreen();
