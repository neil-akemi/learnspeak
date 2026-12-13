/* LearnSpeak prototype: sessions 1–3 as scripts.
   Sources: docs/learning/05_A1-active-passes.md (A1 stages 1–3) and 06_hello-song.md (the song and its loop).
   A2's Meet moments aren't scripted in 05; the four here follow A1's Meet pattern and are a draft. */
'use strict';

const A1 = [
  { text: 'Le cochon a une maison.', clip: 'a1_p01', pic: 'a1_house', rx: 'glow' },
  { text: 'La maison est jaune.', clip: 'a1_p02', pic: 'a1_house' },
  { text: 'La maison est grande.', clip: 'a1_p03', pic: 'a1_house', rx: 'grow' },
  { text: 'Le loup est grand.', clip: 'a1_p04', pic: 'a1_wolf_big', rx: 'grow' },
  { text: 'Il est grand.', clip: 'a1_p05', pic: 'a1_wolf_big' },
  { text: 'Le loup dit : « Bonjour ! »', clip: 'a1_p06', pic: 'a1_door', rx: 'nod' },
  { text: 'Le cochon dit : « Non ! »', clip: 'a1_p07', pic: 'a1_door', rx: 'shake' },
  { text: 'Le loup est triste.', clip: 'a1_p08', pic: 'a1_wolf_sad', rx: 'droop' },
  { text: 'Il est triste.', clip: 'a1_p09', pic: 'a1_wolf_sad' },
  { text: 'Le loup dit : « Je suis triste. »', clip: 'a1_p10', pic: 'a1_wolf_sad' },
  { text: 'Le cochon dit : « Salut, l’ami ! »', clip: 'a1_p11', pic: 'a1_friends', rx: 'glow' },
  { text: 'Le loup est content.', clip: 'a1_p12', pic: 'a1_happy', rx: 'bounce' },
  { text: 'Le cochon est content.', clip: 'a1_p13', pic: 'a1_happy' },
  { text: 'Le cochon dit : « Je suis content ! »', clip: 'a1_p14', pic: 'a1_happy', rx: 'bounce' }
];
const A2 = [
  { text: 'Le chat a une pomme.', clip: 'a2_p01', pic: 'a2_cat_apple', rx: 'glow' },
  { text: 'La pomme est rouge.', clip: 'a2_p02', pic: 'a2_cat_apple' },
  { text: 'Le chien a un gâteau.', clip: 'a2_p03', pic: 'a2_dog_cake', rx: 'glow' },
  { text: 'Le gâteau est grand.', clip: 'a2_p04', pic: 'a2_dog_cake', rx: 'grow' },
  { text: 'Le chat est triste.', clip: 'a2_p05', pic: 'a2_cat_sad', rx: 'droop' },
  { text: 'Le chat dit : « Un gâteau ? »', clip: 'a2_p06', pic: 'a2_ask' },
  { text: 'Le chien dit : « Oui ! »', clip: 'a2_p07', pic: 'a2_ask', rx: 'nod' },
  { text: 'Le chat mange le gâteau.', clip: 'a2_p08', pic: 'a2_eat' },
  { text: 'Le chien mange la pomme.', clip: 'a2_p09', pic: 'a2_eat' },
  { text: 'Le chat dit : « Je mange ! »', clip: 'a2_p10', pic: 'a2_eat', rx: 'bounce' },
  { text: 'Le chat boit de l’eau.', clip: 'a2_p11', pic: 'a2_drink' },
  { text: 'Le chien boit, boit, boit.', clip: 'a2_p12', pic: 'a2_drink', rx: 'bounce' },
  { text: 'Le chien a une maison.', clip: 'a2_p13', pic: 'a2_dog_house' },
  { text: 'La maison est grande.', clip: 'a2_p14', pic: 'a2_dog_house', rx: 'grow' },
  { text: 'Le chat dit : « Merci, l’ami ! »', clip: 'a2_p15', pic: 'a2_happy', rx: 'glow' },
  { text: 'Le chat est content.', clip: 'a2_p16', pic: 'a2_happy', rx: 'bounce' },
  { text: 'Le chien est content.', clip: 'a2_p17', pic: 'a2_happy' }
];

const ALL_CLIPS = [
  'song_chorus_1', 'song_chorus_2', 'song_chorus_3', 'song_chorus_4', 'song_uni_name', 'song_lili_name', 'song_hello_lili',
  'song_hello', 'song_cava_lili', 'song_cava', 'song_cava_bien', 'song_uni_age', 'song_lili_age', 'song_et_toi', 'song_age_model', 'song_age_bravo',
  'song_bye_lili', 'song_bye', 'song_demain', 'song_name_model', 'prev_s1', 'prev_s2', 'prev_s3',
  'yest_s2_lead', 'yest_s2_model', 'yest_s3_lead', 'yest_s3_model', 'close_s1', 'close_s2', 'close_s3', 'next_a2',
  'a1_x_bonjour', 'a1_x_non', 'a1_x_salut', 'a1_x_iltriste', 'a1_x_ilcontent', 'a1_x_ilgrand', 'a1_x_jesuistriste',
  'a1_x_jesuiscontent', 'a1_x_jesuiscontente', 'a1_x_ilest', 'a1_x_ettoi', 'a1_x_contentettoi', 'a1_x_chant_full', 'a1_x_chant_lead',
  ...['loup', 'cochon', 'maison'].flatMap(s => ['grand', 'triste', 'content', 'jaune'].map(a => `silly_${s}_${a}`)),
  ...A1.map(p => p.clip), ...A2.map(p => p.clip)
];

/* ---------- the song ---------- */
const CHORUS = ['Bonjour, bonjour, bonjour !', 'Bonjour, bonjour, ça va ?', 'Ça va, ça va, ça va bien !', 'Bonjour, bonjour, ça va !'];
async function chorus(E, join) {
  E.cast('both');
  if (join) E.songOrb('join');
  for (let i = 0; i < 4; i++) { E.lyric('Tous', E.esc(CHORUS[i])); await E.play('song_chorus_' + (i + 1), { noGap: i < 3 }); }   // the chorus keeps its beat
  E.songOrb(null);
  await E.wait(400);
}
async function helloName(E) {   // the chorus sings her name back
  E.lyric('Tous', `<span class="kn">Bonjour, <span class="nm">${E.esc(E.name)}</span> !</span>`);
  await E.seq('song_hello', E.NAME);
  await E.wait(400);
}
async function yesterday(E, lead, leadText, expect, hint, model, modelText) {
  E.cast('both');
  E.lyric('Tous', `${E.esc(leadText)} <span class="gap">…</span>`);
  await E.prompt(lead);
  const ev = await E.speak({ id: lead, where: 'song', expect, hint, model: [model], modelText });
  if (ev.result !== 'model only') { E.lyric('Tous', `<span class="kn">${E.esc(modelText)}</span>`); await E.play(model); }
  await E.wait(500);
}
async function preview(E, clip, text, picture) {
  E.cast('uni');
  E.lyric(E.uni, E.esc(text), { pic: picture });
  await E.prompt(clip);
  await E.wait(800);
}
async function closing(E, clip, text) {
  E.songView(); E.cast('both'); E.songOrb('join');
  E.lyric('Tous', `<span class="kn">${E.esc(text)}</span>`);
  await E.prompt(clip); await E.wait(600); await E.play(clip);
  E.songOrb(null); await E.wait(600);
}
async function goodbye(E) {
  E.cast('both');
  E.lyric('Tous', `Au revoir, Lili ! Au revoir, <span class="nm">${E.esc(E.name)}</span> !`);
  await E.prompt('song_bye_lili', E.NAME);
  await E.speak({ id: 'goodbye', where: 'song', expect: ['revoir'], lenient: true, hint: 'Au…', model: ['song_bye'], modelText: 'Au revoir !' });
  E.cast('both');
  E.lyric('Tous', '<span class="kn">À demain !</span>');
  await E.play('song_demain');
  await E.cheer();
}

/* ---------- story helpers ---------- */
async function pass1(E, story, opts = {}) {
  for (const p of story) await E.readPage(p, opts);
}
// The second pass: pages play again, and a moment runs after the pages listed in `after`.
async function pass2(E, story, after, opts = {}) {
  for (let i = 0; i < story.length; i++) {
    const n = i + 1;
    if (opts.skip && opts.skip.includes(n)) continue;
    if (opts.at && opts.at[n]) { await opts.at[n](); continue; }   // the moment replaces the page
    await E.readPage(story[i]);
    if (after[n]) await after[n]();
  }
}
const showPage = (E, n, story = A1) => { E.pic(story[n - 1].pic); E.line(story[n - 1].text); };
const bub = (text, clip, ok, more = {}) => Object.assign({ text, clip, ok }, more);

/* ---------- session 1: hello song (first time) · A1 Stage 1, Meet · goodbye ---------- */
async function s1(E) {
  E.schedule(['song', 'book', 'song'], 0); E.part('hello song');
  E.songView();
  await chorus(E);
  // names: the unicorn asks Lili first, so she sees how a turn works
  E.cast('uni'); E.lyric(E.uni, `Je m'appelle ${E.esc(E.uni)}. <span class="kn">Et toi ?</span>`);
  await E.play('song_uni_name');
  E.cast('lili'); E.lyric('Lili', "Je m'appelle Lili !"); await E.play('song_lili_name');
  E.cast('both'); E.lyric('Tous', 'Bonjour, Lili !'); await E.play('song_hello_lili');
  await E.wait(500);
  // her turn: her name
  E.cast('uni'); E.lyric(E.uni, `Je m'appelle ${E.esc(E.uni)}. <span class="kn">Et toi ?</span>`);
  await E.prompt('song_uni_name');
  const nm = await E.speak({ id: 'name', where: 'song', voice: true, hint: "Je m'a…", model: ['song_name_model'], modelText: "Je m'appelle…", afterModel: true });
  E.cast('both'); E.lyric('Tous', `<span class="kn">Bonjour, <span class="nm">${E.esc(E.name)}</span> !</span>`);
  await E.seq('song_hello', E.NAME); await E.wait(500);
  // ça va: Lili first, then her
  E.cast('uni'); E.lyric(E.uni, 'Ça va, Lili ?'); await E.play('song_cava_lili');
  E.cast('lili'); E.lyric('Lili', 'Ça va bien !'); await E.play('song_cava_bien');
  await E.wait(400);
  E.cast('uni'); E.lyric(E.uni, `Ça va, <span class="nm">${E.esc(E.name)}</span> ?`);
  await E.prompt(E.NAME, 'song_cava');
  const cv = await E.speak({ id: 'ca va', where: 'song', expect: ['va', 'bien'], lenient: true, hint: 'Ça va…', model: ['song_cava_bien'], modelText: 'Ça va bien !' });
  if (cv.result !== 'model only') { E.cast('both'); E.lyric('Tous', '<span class="kn">Ça va bien !</span>'); await E.play('song_cava_bien'); }
  await E.wait(400);
  // age: the unicorn is eight (so she hears the exact answer first), Lili is two (the joke), then her
  E.cast('uni'); E.lyric(E.uni, `J'ai huit ans ! <span class="kn">Et toi, Lili ?</span>`); await E.play('song_uni_age');
  E.cast('lili'); E.lyric('Lili', "J'ai deux ans !"); await E.play('song_lili_age');
  await E.wait(400);
  E.cast('uni'); E.lyric(E.uni, '<span class="kn">Et toi ?</span>');
  await E.prompt('song_et_toi');
  const ag = await E.speak({ id: 'age', where: 'song', voice: true, hint: "J'ai…", model: ['song_age_model'], modelText: "J'ai huit ans !" });
  E.cast('both'); E.lyric('Tous', '<span class="kn">Huit ans ! Bravo !</span>'); await E.play('song_age_bravo');
  await E.wait(500);
  // the chorus again, and she's invited to join
  await chorus(E, true);
  await preview(E, 'prev_s1', 'Aujourd’hui… le loup et le cochon !', 'a1_happy');

  // the story: A1, Stage 1 (Meet)
  E.schedule(['song', 'book', 'song'], 1); E.part('A1 meet');
  E.storyView();
  await pass1(E, A1);
  await E.wait(800);
  let back = null;   // a moment that needed the model comes back once at the end of the pass
  const m2 = async () => {
    showPage(E, 7);
    const ev = await E.speak({ id: 'A1.1 m2 Non', expect: ['non'], hint: 'N…', model: ['a1_x_non'], modelText: '« Non ! »', afterModel: true });
    E.rx('shake'); E.thud(); await E.wait(900);
    return ev;
  };
  await pass2(E, A1, {
    5: () => E.choose({ id: 'A1.1 m1 grand', choices: [
      bub('Le loup est grand.', 'a1_p04', true, { rx: 'grow', then: ['a1_p04'] }),
      bub('La maison est jaune.', 'a1_p02', false)] }),
    7: async () => { const ev = await m2(); if (/model/.test(ev.result)) back = m2; },
    9: () => E.choose({ id: 'A1.1 m3 triste', choices: [
      bub('Il est content.', 'a1_x_ilcontent', false),
      bub('Il est triste.', 'a1_x_iltriste', true, { rx: 'droop', then: ['a1_x_iltriste'] })] }),
    11: () => E.choose({ id: 'A1.1 m4 salut', choices: [
      bub('Non !', 'a1_x_non', false, { fade: false, pic: 'a1_wolf_sad', rx: 'droop', then: ['a1_p08'], after: async () => { await E.wait(600); E.pic('a1_friends'); } }),
      bub('Salut, l’ami !', 'a1_x_salut', true, { pic: 'a1_happy', rx: 'bounce', then: ['a1_p12'] })] })
  });
  if (back) { await E.wait(600); await back(); }

  // goodbye song
  E.schedule(['song', 'book', 'song'], 2); E.part('goodbye song');
  await closing(E, 'close_s1', 'Le loup est triste… le loup est content !');
  await goodbye(E);
}

/* ---------- session 2: song loop · A1 Stage 2, Play · goodbye ---------- */
async function slotSwap(E) {   // « Le loup est ___ » with grand / triste / content
  const words = [['grand', 'a1_p04', 'a1_wolf_big'], ['triste', 'a1_p08', 'a1_wolf_sad'], ['content', 'a1_p12', 'a1_wolf_happy']];
  const ev = { kind: 'tap', id: 'A1.2 m1 slot', taps: [] };
  E.line(''); E.lineHTML('Le loup est <span class="gap" id="slotw">…</span>');
  E.act(`<div class="chips">${words.map((w, i) => `<button type="button" class="chip" data-i="${i}">${w[0]}</button>`).join('')}</div>`);
  let target = null, busy = false, free = 0;
  await E.chime();
  await E.orStop(new Promise(res => {
    E.$('#act').querySelectorAll('.chip').forEach(b => b.onclick = async () => {
      if (busy) return; busy = true;
      const [w, clip, picture] = words[+b.dataset.i];
      ev.taps.push(w + (target ? ' (sad face showing)' : ''));
      E.$('#act').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
      E.$('#slotw').textContent = w;
      try {
        if (!target) E.pic(picture);
        await E.play(clip);
        if (!target && ++free >= 3) {   // after three free tries, the wolf shows a face on his own
          target = 'triste'; await E.wait(500); E.pic('a1_wolf_sad'); E.rx('droop'); await E.chime();
          E.$('#slotw').textContent = '…'; E.$('#act').querySelectorAll('.chip').forEach(x => x.classList.remove('on'));
        } else if (target && w === target) { E.rx('nod'); await E.play('a1_p08'); return res(); }
      } catch (e) { if (e !== E.STOP) throw e; }
      busy = false;
    });
  }));
  E.log(ev); await E.nextButton(); E.act('');
}
async function sillyMachine(E) {
  const subj = [['loup', 'Le loup', 'a1_wolf_big'], ['cochon', 'Le cochon', 'a1_house'], ['maison', 'La maison', 'a1_house']];
  const adj = [['grand', 'grand', 'grande'], ['triste', 'triste', 'triste'], ['content', 'content', 'contente'], ['jaune', 'jaune', 'jaune']];
  const crop = { loup: 'background-size:100%;background-position:center', cochon: 'background-size:230%;background-position:4% 78%', maison: 'background-size:150%;background-position:88% 30%' };
  const ev = { kind: 'tap', id: 'A1.2 m5 silly', taps: [] };
  let s = null, a = null, made = 0, busy = false;
  E.line('');
  const draw = () => {
    const box = E.$('#picbox');
    box.innerHTML = s ? `<div class="crop${a ? ' fx-' + a : ''}" style="background-image:url(img/${subj.find(x => x[0] === s)[2]}.jpg);${crop[s]}"></div>` : E.img('a1_happy');
  };
  E.act(`<div class="machine"><div class="chips" id="cs">${subj.map((x, i) => `<button type="button" class="chip" data-i="${i}">${x[1]}</button>`).join('')}</div>
    <div class="est">est</div><div class="chips" id="ca"></div></div>`);
  const adjButtons = () => {
    const f = s === 'maison';
    E.$('#ca').innerHTML = adj.map((x, i) => `<button type="button" class="chip${a === x[0] ? ' on' : ''}" data-i="${i}">${f ? x[2] : x[1]}</button>`).join('');
    E.$('#ca').querySelectorAll('.chip').forEach(b => b.onclick = () => pick('a', +b.dataset.i, b));
  };
  const pick = async (kind, i, b) => {
    if (busy) return; busy = true;
    if (kind === 's') { s = subj[i][0]; E.$('#cs').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); adjButtons(); }
    else a = adj[i][0];
    if (kind === 'a') E.$('#ca').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
    draw();
    try {
      if (s && a) {
        ev.taps.push(s + ' ' + a);
        const f = s === 'maison', sx = subj.find(x => x[0] === s)[1], ax = adj.find(x => x[0] === a)[f ? 2 : 1];
        E.line(`${sx} est ${ax} !`); E.reading(true);
        await E.play(`silly_${s}_${a}`); E.reading(false);
        if (++made === 2) { const nx = E.$('#nextslot'); if (nx) nx.style.display = 'flex'; }
      }
    } catch (e) { if (e !== E.STOP) throw e; }
    busy = false;
  };
  E.$('#cs').querySelectorAll('.chip').forEach(b => b.onclick = () => pick('s', +b.dataset.i, b));
  adjButtons(); draw();
  await E.chime();
  const wrap = document.createElement('div'); wrap.id = 'nextslot'; wrap.style.cssText = 'display:none;justify-content:flex-end';
  E.$('#act').appendChild(wrap);
  await E.orStop(new Promise(res => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nx'; b.setAttribute('aria-label', 'Next');
    b.innerHTML = '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    b.onclick = res; wrap.appendChild(b);
  }));
  E.log(ev); E.act('');
}
async function s2(E) {
  E.schedule(['song', 'book', 'song'], 0); E.part('hello song');
  E.songView();
  await chorus(E, true);
  await helloName(E);
  await yesterday(E, 'yest_s2_lead', 'Le loup est triste… le loup est', ['content', 'contente'], 'con…', 'yest_s2_model', 'content !');
  await preview(E, 'prev_s2', 'Aujourd’hui… je suis content !', 'a1_happy');

  E.schedule(['song', 'book', 'song'], 1); E.part('A1 play');
  E.storyView();
  await pass1(E, A1);
  await E.wait(800);
  await pass2(E, A1, {
    8: () => slotSwap(E),
    10: async () => {
      // the chant: wolf and pig, twice; she joins the pig the second time
      for (let round = 0; round < 2; round++) {
        E.pic('a1_wolf_sad'); E.line('Je suis triste.'); E.reading(true); await E.play('a1_x_jesuistriste'); E.reading(false); E.rx('droop');
        E.pic('a1_happy'); E.line('Je suis content !');
        if (round === 0) { E.reading(true); await E.play('a1_x_jesuiscontent'); E.reading(false); E.rx('bounce'); await E.wait(400); }
        else await E.speak({ id: 'A1.2 m2 chant', expect: ['content', 'contente'], lenient: true, hint: 'Je suis c…', model: ['a1_x_jesuiscontent'], modelText: '« Je suis content ! »' });
      }
      E.rx('bounce'); await E.wait(600);
      // the unicorn turns to her: « Et toi ? »
      E.pic('unicorn'); E.line('Et toi ?');
      E.act(`<div class="faces">${E.img('face_happy', '')}${E.img('face_sad', '')}</div>`);
      await E.prompt('a1_x_ettoi');
      const ev = await E.speak({ id: 'A1.2 m3 et toi', extra: `<div class="faces">${E.img('face_happy', '')}${E.img('face_sad', '')}</div>`, expect: ['content', 'contente', 'triste'], hint: 'Je suis…', model: ['a1_x_jesuiscontente'], modelText: '« Je suis contente ! »', afterModel: true });
      const sad = /triste/i.test(ev.text || '');
      E.act(`<div class="faces">${E.img(sad ? 'face_sad' : 'face_happy', 'big')}</div>`);
      E.line(sad ? 'Je suis triste.' : 'Je suis contente !'); E.reading(true);
      await E.play(sad ? 'a1_x_jesuistriste' : 'a1_x_jesuiscontente'); E.reading(false);
      await E.wait(800); E.act('');
    },
    14: async () => {
      // cumulative chant that stops short
      E.pic('a1_door'); E.line('Le loup dit bonjour, le cochon dit non !');
      E.reading(true); await E.play('a1_x_chant_full'); E.reading(false); await E.wait(300);
      E.lineHTML('<span class="t">Le loup dit bonjour, le cochon dit…</span> <span class="gap">…</span>'); E.reading(true);
      await E.prompt('a1_x_chant_lead'); E.reading(false);
      await E.speak({ id: 'A1.2 m4 chant non', expect: ['non'], hint: 'N…', model: ['a1_x_non'], modelText: '« Non ! »' });
      E.rx('shake'); E.thud();
      E.line('Le loup dit bonjour, le cochon dit non !'); E.reading(true); await E.play('a1_x_chant_full'); E.reading(false);
      await E.wait(600);
      await sillyMachine(E);
    }
  });

  E.schedule(['song', 'book', 'song'], 2); E.part('goodbye song');
  await closing(E, 'close_s2', 'Je suis triste… je suis contente… et toi ?');
  await goodbye(E);
}

/* ---------- session 3: song loop · A1 Stage 3, Talk · A2 Stage 1, Meet · goodbye ---------- */
const DAY3 = ['song', 'book', 'book', 'song'];
async function s3(E) {
  E.schedule(DAY3, 0); E.part('hello song');
  E.songView();
  await chorus(E, true);
  await helloName(E);
  await yesterday(E, 'yest_s3_lead', 'Je suis triste… je suis', ['content', 'contente'], 'con…', 'yest_s3_model', 'contente… et toi ?');
  await preview(E, 'prev_s3', 'Aujourd’hui… le chat et le chien !', 'a2_happy');

  // A1, Stage 3 (Talk): she turns the pages herself, then she says the lines
  E.schedule(DAY3, 1); E.part('A1 talk');
  E.storyView();
  await pass1(E, A1, { waitTap: true });
  await E.wait(800);
  const gapLine = who => E.lineHTML(`<span class="t">${who} dit : « </span><span class="gap">…</span><span class="t"> »</span>`);
  await pass2(E, A1, {}, { at: {
    6: async () => {
      E.pic('a1_door'); E.line('Bonjour !'); E.rx('nod');
      await E.prompt('a1_x_bonjour');
      await E.speak({ id: 'A1.3 m1 bonjour', expect: ['bonjour', 'salut'], hint: 'Bon…',
        fallback: { choices: [bub('Bonjour !', 'a1_x_bonjour', true), bub('Non !', 'a1_x_non', false)] } });
      E.rx('bounce'); await E.wait(700);
    },
    7: async () => {
      E.pic('a1_door'); gapLine('Le cochon');
      await E.speak({ id: 'A1.3 m2 non', expect: ['non'], hint: 'N…',
        fallback: { choices: [bub('Non !', 'a1_x_non', true), bub('Salut, l’ami !', 'a1_x_salut', false)] } });
      E.line('Le cochon dit : « Non ! »'); E.rx('shake'); E.thud(); await E.wait(900);
    },
    9: async () => {
      E.pic('a1_wolf_sad'); E.lineHTML('<span class="t">Il est…</span> <span class="gap">…</span>');
      await E.prompt('a1_x_ilest');
      await E.speak({ id: 'A1.3 m3 il est triste', expect: ['triste'], hint: 'Il est t…',
        fallback: { choices: [bub('Il est triste.', 'a1_x_iltriste', true), bub('Il est content.', 'a1_x_ilcontent', false)] } });
      E.line('Il est triste.'); E.reading(true); await E.play('a1_x_iltriste'); E.reading(false); E.rx('droop'); await E.wait(700);
    },
    11: async () => {
      E.pic('a1_friends'); gapLine('Le cochon');
      await E.speak({ id: 'A1.3 m4 salut', expect: ['salut', 'ami'], hint: 'Sa…',
        fallback: { choices: [bub('Salut, l’ami !', 'a1_x_salut', true), bub('Non !', 'a1_x_non', false)] } });
      E.line('Le cochon dit : « Salut, l’ami ! »'); E.rx('glow'); await E.wait(900);
    },
    14: async () => {
      E.pic('a1_happy'); E.line('Je suis content ! Et toi ?');
      await E.prompt('a1_x_contentettoi');
      await E.speak({ id: 'A1.3 m5 contente', expect: ['content', 'contente'], hint: 'Je suis…',
        fallback: { choices: [bub('Je suis contente !', 'a1_x_jesuiscontente', true), bub('Je suis triste.', 'a1_x_jesuistriste', false)] } });
      E.rx('bounce'); await E.cheer();
    }
  } });

  // A2, Stage 1 (Meet). Draft moments, following A1's Meet pattern.
  E.schedule(DAY3, 2); E.part('A2 meet');
  E.pic('a2_happy'); E.line('Aujourd’hui… le chat et le chien !'); E.act('');
  await E.prompt('next_a2'); await E.wait(800);
  await pass1(E, A2);
  await E.wait(800);
  await pass2(E, A2, {
    4: () => E.choose({ id: 'A2.1 m1 gateau', choices: [
      bub('La pomme est rouge.', 'a2_p02', false),
      bub('Le gâteau est grand.', 'a2_p04', true, { rx: 'grow', then: ['a2_p04'] })] }),
    7: async () => {
      showPage(E, 7, A2);
      await E.speak({ id: 'A2.1 m2 oui', expect: ['oui'], hint: 'Ou…', model: ['a2_p07'], modelText: '« Oui ! »', afterModel: true });
      E.rx('nod'); await E.wait(700);
    },
    10: () => E.choose({ id: 'A2.1 m3 mange', choices: [
      bub('Le chat mange le gâteau.', 'a2_p08', true, { rx: 'bounce', then: ['a2_p08'] }),
      bub('Le chien boit, boit, boit.', 'a2_p12', false)] }),
    16: () => E.choose({ id: 'A2.1 m4 content', choices: [
      bub('Le chat est triste.', 'a2_p05', false),
      bub('Le chat est content.', 'a2_p16', true, { rx: 'bounce', then: ['a2_p16'] })] })
  });

  E.schedule(DAY3, 3); E.part('goodbye song');
  await closing(E, 'close_s3', 'Salut, l’ami ! Je suis contente !');
  await goodbye(E);
}

const SESSIONS = {
  1: { day: ['song', 'book', 'song'], run: s1 },
  2: { day: ['song', 'book', 'song'], run: s2 },
  3: { day: DAY3, run: s3 }
};
