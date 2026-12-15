/* LearnSpeak prototype 2: the A1 story over two lessons, meaning first (the v12 rows on the design canvas).
   Lesson 1: hello song with English · 6 words (hear, say, check) · pages 1-7 twice, with moments · end check · goodbye.
   Lesson 2: hello song · review of lesson 1's words · 5 new words · pages 8-14 twice, with moments · the whole story · end check · goodbye. */
'use strict';

const A1 = [
  { text: 'Le cochon a une maison.', en: 'The pig has a house.', clip: 'a1_p01', pic: 'a1_house', rx: 'glow' },
  { text: 'La maison est jaune.', en: 'The house is yellow.', clip: 'a1_p02', pic: 'a1_house' },
  { text: 'La maison est grande.', en: 'The house is big.', clip: 'a1_p03', pic: 'a1_house', rx: 'grow' },
  { text: 'Le loup est grand.', en: 'The wolf is big.', clip: 'a1_p04', pic: 'a1_wolf_big', rx: 'grow' },
  { text: 'Il est grand.', en: 'He is big.', clip: 'a1_p05', pic: 'a1_wolf_big' },
  { text: 'Le loup dit : « Bonjour ! »', en: 'The wolf says: “Hello!”', clip: 'a1_p06', pic: 'a1_door', rx: 'nod' },
  { text: 'Le cochon dit : « Non ! »', en: 'The pig says: “No!”', clip: 'a1_p07', pic: 'a1_door', rx: 'shake' },
  { text: 'Le loup est triste.', en: 'The wolf is sad.', clip: 'a1_p08', pic: 'a1_wolf_sad', rx: 'droop' },
  { text: 'Il est triste.', en: 'He is sad.', clip: 'a1_p09', pic: 'a1_wolf_sad' },
  { text: 'Le loup dit : « Je suis triste. »', en: 'The wolf says: “I am sad.”', clip: 'a1_p10', pic: 'a1_wolf_sad' },
  { text: 'Le cochon dit : « Salut, l’ami ! »', en: 'The pig says: “Hi, friend!”', clip: 'a1_p11', pic: 'a1_friends', rx: 'glow' },
  { text: 'Le loup est content.', en: 'The wolf is happy.', clip: 'a1_p12', pic: 'a1_happy', rx: 'bounce' },
  { text: 'Le cochon est content.', en: 'The pig is happy.', clip: 'a1_p13', pic: 'a1_happy' },
  { text: 'Le cochon dit : « Je suis content ! »', en: 'The pig says: “I am happy!”', clip: 'a1_p14', pic: 'a1_happy', rx: 'bounce' }
];

// Today's words. pic: a picture, or 'crop:…' for part of one (crops in style.css). other: the wrong picture in its check.
const WORDS1 = [
  { id: 'le_cochon', fr: 'le cochon', en: 'the pig', pic: 'crop:pig', other: 'crop:wolf', expect: ['cochon'], slow: 'le… cochon' },
  { id: 'la_maison', fr: 'la maison', en: 'the house', pic: 'crop:house', other: 'crop:pig', expect: ['maison'], slow: 'la… maison' },
  { id: 'jaune', fr: 'jaune', en: 'yellow', pic: 'crop:yellow', other: 'crop:wolf', expect: ['jaune'], slow: 'jaune' },
  { id: 'le_loup', fr: 'le loup', en: 'the wolf', pic: 'a1_wolf_big', other: 'a1_house', expect: ['loup'], slow: 'le… loup' },
  { id: 'grand', fr: 'grand', en: 'big', pic: 'a1_wolf_big', other: 'a1_wolf_sad', expect: ['grand', 'grande'], slow: 'grand' },
  { id: 'non', fr: 'non', en: 'no', pic: 'a1_door', other: 'a1_friends', expect: ['non'], slow: 'non' }
];
const WORDS2 = [
  { id: 'bonjour', fr: 'bonjour', en: 'hello', pic: 'a1_door', other: 'a1_wolf_sad', expect: ['bonjour'], slow: 'bon… jour' },
  { id: 'triste', fr: 'triste', en: 'sad', pic: 'a1_wolf_sad', other: 'a1_wolf_happy', expect: ['triste'], slow: 'triste' },
  { id: 'content', fr: 'content', en: 'happy', pic: 'a1_wolf_happy', other: 'a1_wolf_sad', expect: ['content', 'contente'], slow: 'con… tent' },
  { id: 'je_suis', fr: 'je suis', en: 'I am', pic: 'a1_wolf_sad', other: 'a1_wolf_sad', expect: ['je suis', 'suis'], slow: 'je… suis',
    ex: ['je suis triste', 'I am sad'], askFr: 'je suis content', askEn: 'I am happy', askPic: 'a1_wolf_happy', askClip: 'ask_je_suis_content' },
  { id: 'salut', fr: 'salut, l’ami', en: 'hi, friend', pic: 'a1_friends', other: 'a1_door', expect: ['salut', 'ami'], slow: 'salut… l’ami' }
];
// Every word on the page can be tapped: its sound (if there's a clip) and its meaning.
const GLOSS = {
  le: { en: 'the', clip: 'g_le' }, la: { en: 'the', clip: 'g_la' }, cochon: { en: 'pig', clip: 'g_cochon' }, a: { en: 'has', clip: 'g_a' },
  une: { en: 'a', clip: 'g_une' }, maison: { en: 'house', clip: 'g_maison' }, est: { en: 'is' }, jaune: { en: 'yellow', clip: 'g_jaune' },
  grande: { en: 'big', clip: 'g_grande' }, loup: { en: 'wolf', clip: 'g_loup' }, grand: { en: 'big', clip: 'g_grand' }, il: { en: 'he', clip: 'g_il' },
  dit: { en: 'says', clip: 'g_dit' }, bonjour: { en: 'hello', clip: 'g_bonjour' }, non: { en: 'no', clip: 'g_non' },
  triste: { en: 'sad', clip: 'g_triste' }, je: { en: 'I', clip: 'g_je' }, suis: { en: 'am', clip: 'g_suis' }, salut: { en: 'hi', clip: 'g_salut' },
  "l'ami": { en: 'friend', clip: 'g_ami' }, content: { en: 'happy', clip: 'g_content' }
};

const ALL_CLIPS = [
  'song_chorus_1', 'song_chorus_2', 'song_chorus_3', 'song_chorus_4', 'song_uni_name', 'song_lili_name', 'song_hello_lili',
  'song_hello', 'song_name_model', 'song_bye_lili', 'song_demain', 'a1_x_non', 'a1_x_salut', 'a1_x_iltriste', 'a1_x_ilcontent',
  'ask_je_suis_content', 'l2_encore',
  ...A1.map(p => p.clip),
  ...[...WORDS1, ...WORDS2].flatMap(w => ['w_' + w.id, 'ws_' + w.id]),
  ...Object.values(GLOSS).filter(g => g.clip).map(g => g.clip)
];

/* ---------- pieces both lessons use ---------- */
const CHORUS = ['Bonjour, bonjour, bonjour !', 'Bonjour, bonjour, ça va ?', 'Ça va, ça va, ça va bien !', 'Bonjour, bonjour, ça va !'];
const CHORUS_EN = ['Hello, hello, hello!', 'Hello, hello, how are you?', 'Fine, fine, I’m fine!', 'Hello, hello, all good!'];
async function chorusEN(E, join) {
  E.cast('both');
  if (join) E.songOrb('join');
  await E.wait(300);
  for (let i = 0; i < 4; i++) { E.lyric('Tous', E.esc(CHORUS[i]), { en: CHORUS_EN[i] }); await E.play('song_chorus_' + (i + 1), { noGap: i < 3 }); }
  E.songOrb(null);
  await E.wait(400);
}
const bub = (text, clip, ok, more = {}) => Object.assign({ text, clip, ok }, more);
// Word cards for a list; a word she couldn't say comes back once at the end.
async function learnWords(E, words) {
  const missed = [];
  for (const w of words) if (!(await E.wordCard(w))) missed.push(w);
  for (const w of missed) await E.wordCard(w);
}
// One picture check per word; a wrong pick brings the word card back (just to hear and see), then asks once more.
async function checkWords(E, words, round) {
  const wrong = [];
  for (const w of words) if (!(await E.pictureCheck(w, w.other, round))) wrong.push(w);
  for (const w of wrong) { await E.wordCard(w, { listenOnly: true }); await E.pictureCheck(w, w.other, round + ', asked again'); }
  return wrong;
}
async function endCheck(E, words, wrong) {
  E.part('end check');
  const pool = [...wrong, ...words.filter(w => !wrong.includes(w))].slice(0, 3);
  for (const w of pool) await E.pictureCheck(w, w.other, 'end of the lesson');
}
async function goodbye(E, day, words) {
  const N = E.esc(E.name || '');
  E.schedule(day, day.length - 1); E.part('goodbye');
  E.songView(); E.cast('both');
  E.lyric('Tous', `Au revoir, Lili ! Au revoir, <span class="nm">${N}</span> !`, { en: `Goodbye, Lili! Goodbye, ${N}!` });
  await E.prompt('song_bye_lili', E.NAME);
  E.lyric('Tous', '<span class="kn">À demain !</span>', { en: 'See you tomorrow!' });
  await E.play('song_demain'); await E.cheer();
  E.$('.side').innerHTML = `<div style="font-size:22px;font-weight:700;color:#4B5563" lang="en">Today's words</div>
    <div class="tiles">${words.map(w => `<div class="tile">${E.picHTML(w.pic, 150, 84)}<b lang="fr">${E.esc(w.fr)}</b><span lang="en">${E.esc(w.en)}</span></div>`).join('')}</div>
    <div id="act" style="display:flex;justify-content:flex-end"></div>`;
  E.$('.side').style.justifyContent = 'center';
  await E.nextButton();
}

/* ---------- lesson 1 ---------- */
const LESSON_DAY = ['song', 'book', 'song'];
async function lesson1(E) {
  const U = E.esc(E.uni), N = E.esc(E.name || '');
  E.schedule(LESSON_DAY, 0); E.part('hello song');
  E.songView();
  await chorusEN(E);
  // names: Lili shows how a turn works first
  E.cast('uni'); E.lyric(E.uni, `Je m'appelle ${U}. Et toi ?`, { en: `My name is ${U}. And you?` }); await E.play('song_uni_name');
  E.cast('lili'); E.lyric('Lili', "Je m'appelle Lili !", { en: 'My name is Lili!' }); await E.play('song_lili_name');
  E.cast('both'); E.lyric('Tous', 'Bonjour, Lili !', { en: 'Hello, Lili!' }); await E.play('song_hello_lili');
  await E.wait(500);
  // her turn: the screen shows HER line, not the question
  E.cast('uni'); E.lyric(E.uni, `Je m'appelle ${U}. Et toi ?`, { en: `My name is ${U}. And you?` });
  await E.prompt('song_uni_name');
  await E.speak({ id: 'name', where: 'song', voice: true,
    herLine: { html: `<span class="kn">Je m'appelle</span> <span class="box"></span>`, en: 'My name is <span class="boxen"></span>' },
    hint: "Je m'a…", model: ['song_name_model'], modelText: "Je m'appelle…", modelEn: 'My name is…', afterModel: true });
  E.cast('both'); E.lyric('Tous', `<span class="kn">Bonjour, <span class="nm">${N}</span> !</span>`, { en: `Hello, ${N}!` });
  await E.seq('song_hello', E.NAME); await E.wait(500);

  // today's six words: meaning first, then she says each one, then a picture check for each
  E.schedule(LESSON_DAY, 1); E.part('words');
  await learnWords(E, WORDS1);
  E.part('checks');
  const wrong = await checkWords(E, WORDS1, 'after the words');

  // the story, pages 1-7: she turns the pages and can tap any word
  E.part('pages 1-7');
  E.storyViewEN();
  for (const p of A1.slice(0, 7)) await E.readPageEN(p, GLOSS, { waitTap: true });
  // second time through, with three moments
  E.part('pages 1-7, second time');
  for (let i = 0; i < 7; i++) {
    await E.readPageEN(A1[i], GLOSS, { waitTap: true });
    if (i === 2) await E.choose({ id: 'L1 after p3', choices: [
      bub('Le loup est grand.', 'a1_p04', false),
      bub('La maison est grande.', 'a1_p03', true, { rx: 'grow', then: ['a1_p03'] })] });
    if (i === 4) await E.choose({ id: 'L1 after p5', choices: [
      bub('La maison est jaune.', 'a1_p02', false),
      bub('Le loup est grand.', 'a1_p04', true, { rx: 'grow', then: ['a1_p04'] })] });
    if (i === 6) {
      await E.speak({ id: 'L1 after p7: Non', expect: ['non'], show: 'Non !', showEn: 'No!', hint: 'N…',
        model: ['a1_x_non'], modelText: 'Non !', modelEn: 'No!', afterModel: true });
      E.rx('shake'); E.thud(); await E.wait(900);
    }
  }
  await endCheck(E, WORDS1, wrong);
  await goodbye(E, LESSON_DAY, WORDS1);
}

/* ---------- lesson 2 ---------- */
async function lesson2(E) {
  const N = E.esc(E.name || '');
  E.schedule(LESSON_DAY, 0); E.part('hello song');
  E.songView();
  await chorusEN(E);
  E.cast('both'); E.lyric('Tous', `<span class="kn">Bonjour, <span class="nm">${N}</span> !</span>`, { en: `Hello, ${N}!` });
  await E.seq('song_hello', E.NAME); await E.wait(500);

  // review: lesson 1's words on one screen (grand on its own: a grid can't show "big")
  E.schedule(LESSON_DAY, 1); E.part('review');
  const missed = await E.gridCheck(WORDS1.filter(w => w.id !== 'grand'));
  const grandOk = await E.pictureCheck(WORDS1.find(w => w.id === 'grand'), 'a1_wolf_sad', 'review');
  for (const w of [...missed, ...(grandOk ? [] : [WORDS1.find(w => w.id === 'grand')])]) await E.wordCard(w, { listenOnly: true });

  // five new words, then a picture check for each
  E.part('words');
  await learnWords(E, WORDS2);
  E.part('checks');
  const wrong = await checkWords(E, WORDS2, 'after the words');

  // pages 8-14, then again with two moments
  E.part('pages 8-14');
  E.storyViewEN();
  for (const p of A1.slice(7)) await E.readPageEN(p, GLOSS, { waitTap: true });
  E.part('pages 8-14, second time');
  for (let i = 7; i < 14; i++) {
    await E.readPageEN(A1[i], GLOSS, { waitTap: true });
    if (i === 8) await E.choose({ id: 'L2 after p9', choices: [
      bub('Il est content.', 'a1_x_ilcontent', false),
      bub('Il est triste.', 'a1_x_iltriste', true, { rx: 'droop', then: ['a1_x_iltriste'] })] });
    if (i === 10) {
      await E.speak({ id: 'L2 after p11: Salut', expect: ['salut', 'ami'], show: 'Salut, l’ami !', showEn: 'Hi, friend!', hint: 'Sa…',
        model: ['a1_x_salut'], modelText: 'Salut, l’ami !', modelEn: 'Hi, friend!', afterModel: true });
      E.rx('glow'); await E.wait(900);
    }
  }
  // the whole story, once through
  E.part('whole story');
  E.pic('a1_happy'); E.line('Encore une fois : toute l’histoire !'); E.$('#en').textContent = 'One more time: the whole story!';
  E.$('#gloss').innerHTML = ''; E.act('');
  await E.prompt('l2_encore'); await E.nextButton();
  for (const p of A1) await E.readPageEN(p, GLOSS, { waitTap: true });

  await endCheck(E, WORDS2, wrong);
  await goodbye(E, LESSON_DAY, WORDS2);
}

const SESSIONS = {
  1: { day: LESSON_DAY, run: lesson1 },
  2: { day: LESSON_DAY, run: lesson2 }
};
