/* Question banks for short, untimed practice rounds. */

const PRACTICE_VOCABULARY = [
  { en: 'apple', zh: '蘋果', icon: '🍎', clue: '它是一種水果，開頭是 a。' },
  { en: 'banana', zh: '香蕉', icon: '🍌', clue: '它是一種水果，開頭是 b。' },
  { en: 'bread', zh: '麵包', icon: '🍞', clue: '它是一種食物，開頭是 br。' },
  { en: 'milk', zh: '牛奶', icon: '🥛', clue: '它是一種飲料，開頭是 m。' },
  { en: 'cat', zh: '貓', icon: '🐱', clue: '牠會喵喵叫，這個字開頭是 c。' },
  { en: 'dog', zh: '狗', icon: '🐶', clue: '牠會汪汪叫，這個字開頭是 d。' },
  { en: 'bird', zh: '鳥', icon: '🐦', clue: '牠有羽毛，這個字開頭是 b。' },
  { en: 'fish', zh: '魚', icon: '🐟', clue: '牠住在水裡，這個字開頭是 f。' },
  { en: 'book', zh: '書', icon: '📕', clue: '它有很多頁，開頭是 b。' },
  { en: 'pen', zh: '筆', icon: '🖊️', clue: '它可以拿來寫字，這個字只有三個字母。' },
  { en: 'bag', zh: '袋子', icon: '👜', clue: '它可以裝東西，開頭是 b。' },
  { en: 'chair', zh: '椅子', icon: '🪑', clue: '它可以讓你坐下，開頭是 ch。' },
  { en: 'sun', zh: '太陽', icon: '☀️', clue: '白天的天空會看到它，開頭是 s。' },
  { en: 'moon', zh: '月亮', icon: '🌙', clue: '晚上常會看到它，開頭是 m。' },
  { en: 'star', zh: '星星', icon: '⭐', clue: '它在夜空中閃閃發亮，開頭是 st。' },
  { en: 'tree', zh: '樹', icon: '🌳', clue: '它有樹幹和樹葉，最後是 ee。' }
];

const PRACTICE_SENTENCES = [
  {
    id: 'i-am-happy', group: 'be', template: 'I ___ happy.', zh: '我很開心。',
    choices: ['am', 'is', 'are'], answer: 'am', hint: '看看開頭的主詞 I。', explanation: 'I 和 am 搭配。'
  },
  {
    id: 'she-is-my-sister', group: 'be', template: 'She ___ my sister.', zh: '她是我的姊妹。',
    choices: ['am', 'is', 'are'], answer: 'is', hint: 'She 指的是一個人。', explanation: 'She 和 is 搭配。'
  },
  {
    id: 'we-are-friends', group: 'be', template: 'We ___ friends.', zh: '我們是朋友。',
    choices: ['am', 'is', 'are'], answer: 'are', hint: 'We 的意思是「我們」。', explanation: 'We 和 are 搭配。'
  },
  {
    id: 'he-is-ten', group: 'be', template: 'He ___ ten.', zh: '他十歲。',
    choices: ['am', 'is', 'are'], answer: 'is', hint: 'He 的意思是「他」。', explanation: 'He 和 is 搭配。'
  },
  {
    id: 'they-are-at-school', group: 'be', template: 'They ___ at school.', zh: '他們在學校。',
    choices: ['am', 'is', 'are'], answer: 'are', hint: 'They 的意思是「他們」。', explanation: 'They 和 are 搭配。'
  },
  {
    id: 'you-are-kind', group: 'be', template: 'You ___ kind.', zh: '你很親切。',
    choices: ['am', 'is', 'are'], answer: 'are', hint: 'You 的意思是「你」。', explanation: 'You 和 are 搭配。'
  },
  {
    id: 'an-apple', group: 'article', template: 'I see ___ apple.', zh: '我看到一顆蘋果。',
    choices: ['a', 'an'], answer: 'an', hint: '念念看 apple，聽聽第一個音。', explanation: 'apple 的開頭是母音，所以用 an。'
  },
  {
    id: 'a-dog', group: 'article', template: 'I see ___ dog.', zh: '我看到一隻狗。',
    choices: ['a', 'an'], answer: 'a', hint: '念念看 dog，聽聽開頭的 d 音。', explanation: 'dog 的開頭是子音，所以用 a。'
  },
  {
    id: 'an-egg', group: 'article', template: 'This is ___ egg.', zh: '這是一顆蛋。',
    choices: ['a', 'an'], answer: 'an', hint: '念念看 egg，聽聽第一個音。', explanation: 'egg 的開頭是母音，所以用 an。'
  },
  {
    id: 'a-book', group: 'article', template: 'This is ___ book.', zh: '這是一本書。',
    choices: ['a', 'an'], answer: 'a', hint: '念念看 book，聽聽開頭的 b 音。', explanation: 'book 的開頭是子音，所以用 a。'
  },
  {
    id: 'an-umbrella', group: 'article', template: 'I have ___ umbrella.', zh: '我有一把雨傘。',
    choices: ['a', 'an'], answer: 'an', hint: '念念看 umbrella，聽聽第一個音。', explanation: 'umbrella 的開頭是母音，所以用 an。'
  },
  {
    id: 'a-pen', group: 'article', template: 'I have ___ pen.', zh: '我有一支筆。',
    choices: ['a', 'an'], answer: 'a', hint: '念念看 pen，聽聽開頭的 p 音。', explanation: 'pen 的開頭是子音，所以用 a。'
  },
  {
    id: 'i-like-milk', group: 'meaning', zh: '我喜歡牛奶。', choices: ['I like milk.', 'I like apples.', 'I like cats.'],
    answer: 'I like milk.', hint: '找找看哪一句有「牛奶」這個字。', explanation: 'I like 表示「我喜歡」，milk 是「牛奶」。'
  },
  {
    id: 'i-have-a-book', group: 'meaning', zh: '我有一本書。', choices: ['I have a book.', 'I have a pen.', 'I have a bag.'],
    answer: 'I have a book.', hint: '找找看哪一句有「書」這個字。', explanation: 'I have 表示「我有」，a book 是「一本書」。'
  },
  {
    id: 'this-is-a-cat', group: 'meaning', zh: '這是一隻貓。', choices: ['This is a cat.', 'This is a dog.', 'This is a bird.'],
    answer: 'This is a cat.', hint: '找找看哪一句有「貓」這個字。', explanation: 'This is 表示「這是」，a cat 是「一隻貓」。'
  },
  {
    id: 'i-can-run', group: 'meaning', zh: '我會跑步。', choices: ['I can run.', 'I can jump.', 'I can swim.'],
    answer: 'I can run.', hint: '找找看哪一句有「跑步」這個字。', explanation: 'I can 表示「我會」，run 是「跑步」。'
  },
  {
    id: 'i-see-the-moon', group: 'meaning', zh: '我看見月亮。', choices: ['I see the moon.', 'I see the sun.', 'I see a bird.'],
    answer: 'I see the moon.', hint: '想想晚上天空中的「月亮」怎麼說。', explanation: 'I see 表示「我看見」，the moon 是「月亮」。'
  },
  {
    id: 'this-is-my-bag', group: 'meaning', zh: '這是我的袋子。', choices: ['This is my bag.', 'This is your bag.', 'This is my book.'],
    answer: 'This is my bag.', hint: '要找的是「我的」和「袋子」，兩個都要對。', explanation: 'my 是「我的」，bag 是「袋子」。'
  }
];

const PRACTICE_ALPHABET = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
const PRACTICE_LETTER_GROUPS = ['BDPQ', 'CGOQ', 'EFHLIT', 'MNWVU', 'KXZY', 'GJIS', 'ARHP'];

// Carefully chosen whole words: speech synthesis can pronounce words more reliably than isolated phonemes.
const VOWEL_WORDS = {
  a: [ ['cap', '帽子', 'cape', '披風'], ['tap', '輕敲', 'tape', '膠帶'], ['mad', '生氣的', 'made', '做了'], ['hat', '帽子', 'hate', '討厭'] ],
  e: [ ['pet', '寵物', 'Pete', '彼得'], ['ten', '十', 'these', '這些'], ['them', '他們', 'theme', '主題'], ['bed', '床', 'scene', '場景'] ],
  i: [ ['kit', '工具組', 'kite', '風箏'], ['pin', '別針', 'pine', '松樹'], ['fin', '魚鰭', 'fine', '很好'], ['rid', '擺脫', 'ride', '騎乘'] ],
  o: [ ['hop', '跳', 'hope', '希望'], ['not', '不', 'note', '筆記'], ['rod', '竿子', 'rode', '騎了'], ['cod', '鱈魚', 'code', '密碼'] ],
  u: [ ['cub', '幼獸', 'cube', '立方體'], ['tub', '盆子', 'tube', '管子'], ['cut', '切', 'cute', '可愛的'], ['hug', '擁抱', 'huge', '巨大的'] ]
};

const VOWEL_TEAMS = {
  a: [['rain','雨','ai'], ['train','火車','ai'], ['tail','尾巴','ai'], ['play','玩','ay'], ['day','白天','ay'], ['stay','停留','ay']],
  e: [['tree','樹','ee'], ['green','綠色','ee'], ['feet','雙腳','ee'], ['sea','海','ea'], ['leaf','葉子','ea'], ['tea','茶','ea']],
  i: [['night','夜晚','igh'], ['light','光','igh'], ['right','右邊','igh'], ['pie','派','ie'], ['tie','領帶','ie'], ['my','我的','y'], ['fly','飛','y']],
  o: [['boat','船','oa'], ['coat','外套','oa'], ['goat','山羊','oa'], ['snow','雪','ow'], ['grow','生長','ow'], ['blow','吹','ow']],
  u: [['blue','藍色','ue'], ['glue','膠水','ue'], ['true','真的','ue'], ['few','少數','ew'], ['chew','咀嚼','ew'], ['fruit','水果','ui'], ['juice','果汁','ui']]
};
const VOWEL_TEAM_PATTERNS = { a: ['ai','ay'], e: ['ee','ea'], i: ['igh','ie','y'], o: ['oa','ow'], u: ['ue','ew','ui'] };

function vowelTeamVariants(concept) {
  const match = /^vowel-team-([aeiou])$/.exec(concept);
  if (!match) return [];
  const vowel = match[1];
  return VOWEL_TEAMS[vowel].map(([word, meaning, pattern]) => ({
    id: word, concept, instruction: '聽單字，找出這個字的長母音拼法。',
    prompt: word, promptLang: 'en', context: meaning, optionLang: 'en',
    speakBefore: word, choices: VOWEL_TEAM_PATTERNS[vowel], answer: pattern,
    hint: '看一看單字中的字母，再聽一次整個字。',
    explanation: `${word}（${meaning}）中的 ${pattern} 是長母音的拼法。${vowel === 'u' ? '長 u 有 /uː/ 和 /juː/ 等讀法，請聽整個單字。' : '再聽一次，跟著念念看。'}`
  }));
}

function buildVowelStageRound(stage, previousIds = []) {
  const kinds = ['a', 'e', 'i', 'o', 'u'];
  let pool;
  if (stage === 'short') {
    pool = kinds.flatMap(letter => VOWEL_WORDS[letter].map(([word, meaning]) => ({
      id: word, concept: `vowel-short-${letter}`,
      instruction: '聽單字，找出中間的短母音字母。', prompt: word, promptLang: 'en', context: meaning,
      speakBefore: word, speakAfter: word, optionLang: 'en',
      choices: [letter, ...Array.from('aeiou').filter(item => item !== letter).slice(0, 2)], answer: letter,
      hint: '聽一聽單字，看看中間的母音字母。',
      explanation: `${word}（${meaning}）有短母音 ${letter}。再聽一次，跟著念念看。`
    })));
  } else if (stage === 'magic') {
    pool = kinds.flatMap(letter => vowelVariants(`vowel-magic-${letter}`));
  } else if (stage === 'teams') {
    pool = kinds.flatMap(letter => vowelTeamVariants(`vowel-team-${letter}`));
  } else if (stage === 'contrast') {
    pool = kinds.flatMap(letter => VOWEL_WORDS[letter].flatMap(([short, shortMeaning, long, longMeaning]) =>
      [false, true].map(isLong => {
        const word = isLong ? long : short;
        const meaning = isLong ? longMeaning : shortMeaning;
        return {
          id: word.toLowerCase(), concept: `vowel-${isLong ? 'magic' : 'short'}-${letter}`,
          instruction: isLong ? '哪個字有 magic e，讀出長母音？' : '哪個字讀出短母音？',
          prompt: `${short} · ${long}`, promptLang: 'en', context: `${short}：${shortMeaning}　${long}：${longMeaning}`,
          compareWords: [short, long], speakAfter: word, optionLang: 'en', choices: [short, long], answer: word,
          hint: isLong ? '找一找字尾不發音的 e。' : '看看沒有字尾 e 的單字。',
          explanation: `${word}（${meaning}）是${isLong ? '長' : '短'}母音 ${letter}。聽一聽，跟著念念看。`
        };
      })));
  } else throw new RangeError('Unknown vowel stage');
  const questions = selectPracticeItems(pool, 6, previousIds, item => item.id);
  if (questions.length !== 6 || new Set(questions.map(item => item.id)).size !== 6 ||
      !questions.every(item => item.choices.includes(item.answer) && new Set(item.choices).size === item.choices.length)) {
    throw new Error('Invalid vowel stage questions');
  }
  return questions.map(item => ({ ...item, choices: shufflePracticeItems(item.choices) }));
}

function vowelVariants(concept) {
  const match = /^vowel-(short|magic)-([aeiou])$/.exec(concept);
  if (!match) return [];
  const [, kind, vowel] = match;
  return VOWEL_WORDS[vowel].map(([short, shortMeaning, long, longMeaning], index) => {
    const isLong = kind === 'magic';
    const word = isLong ? long : short;
    const meaning = isLong ? longMeaning : shortMeaning;
    const sound = isLong ? `長母音 ${vowel}（magic e）` : `短母音 ${vowel}`;
    const explanation = isLong
      ? `${word}（${meaning}）有 ${sound}。字尾的 e 不發音，試著跟念 ${word}。`
      : `${word}（${meaning}）有${sound}。試著跟念 ${word}。`;
    const common = { id: word.toLowerCase(), concept, optionLang: 'en', speakAfter: word, explanation };
    if (index === 0) return {
      ...common,
      instruction: '先聽英文單字，再選出聽到的字。', prompt: '👂 仔細聽一聽', promptLang: 'zh-TW',
      choices: [short, long], answer: word, speakBefore: word, listeningWord: word,
      completedPrompt: `${word} · ${meaning}`,
      hint: '重聽單字，留意中間母音的聲音。'
    };
    if (index === 1 && !isLong) return {
      ...common,
      instruction: '聽單字，找出中間的母音字母。', prompt: word, promptLang: 'en', context: meaning,
      speakBefore: word, choices: [vowel, ...Array.from('aeiou').filter(letter => letter !== vowel).slice(0, 2)],
      answer: vowel, hint: '聽聽單字中間的聲音，再看一看中間的字母。'
    };
    return {
      ...common,
      instruction: isLong ? '哪個字有 magic e，讀出長母音？' : '哪個字沒有字尾 e，讀出短母音？',
      prompt: `${short} · ${long}`, promptLang: 'en',
      context: `${short}：${shortMeaning}　${long}：${longMeaning}`,
      compareWords: [short, long], choices: [short, long], answer: word,
      hint: isLong ? '找一找字尾不發音的 e。' : '看看哪個字沒有字尾 e。'
    };
  });
}

function shufflePracticeItems(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

function selectPracticeItems(items, count, previousIds, getId) {
  const fresh = items.filter(item => !previousIds.includes(getId(item)));
  const repeated = items.filter(item => previousIds.includes(getId(item)));
  return [...shufflePracticeItems(fresh), ...shufflePracticeItems(repeated)].slice(0, count);
}

function makePracticeLetter(upper, index) {
  const towardUpper = index % 2 === 0;
  const lower = upper.toLowerCase();
  const similar = new Set(PRACTICE_LETTER_GROUPS.filter(group => group.includes(upper)).join(''));
  similar.delete(upper);
  const nearby = [...similar];
  const others = PRACTICE_ALPHABET.filter(letter => letter !== upper && !similar.has(letter));
  const alternatives = [...shufflePracticeItems(nearby), ...shufflePracticeItems(others)].slice(0, 2);
  const answer = towardUpper ? upper : lower;
  return {
    id: upper,
    concept: 'BDPQ'.includes(upper) ? 'letter-shapes' : 'letter-case',
    instruction: towardUpper ? '找出它的大寫字母。' : '找出它的小寫字母。',
    prompt: towardUpper ? lower : upper,
    promptLang: 'en',
    speakBefore: upper,
    optionLang: 'en',
    choices: [answer, ...alternatives.map(letter => towardUpper ? letter : letter.toLowerCase())],
    answer,
    hint: '試著念一下這個字母的名字，看看哪個選項的字母一樣。',
    explanation: `大寫 ${upper} 和小寫 ${lower} 是同一個字母。`
  };
}

function makePracticeWord(item, index) {
  const towardEnglish = index % 2 === 0;
  const wordKey = towardEnglish ? 'en' : 'zh';
  const groupStart = Math.floor(PRACTICE_VOCABULARY.indexOf(item) / 4) * 4;
  const similar = PRACTICE_VOCABULARY.slice(groupStart, groupStart + 4).filter(option => option !== item);
  return {
    id: item.en,
    concept: ['vocab-food', 'vocab-animals', 'vocab-school', 'vocab-nature'][groupStart / 4],
    instruction: towardEnglish ? '選出這個東西的英文。' : '選出這個英文單字的意思。',
    prompt: towardEnglish ? item.zh : item.en,
    promptLang: towardEnglish ? 'zh-TW' : 'en',
    icon: towardEnglish ? item.icon : null,
    speakBefore: towardEnglish ? null : item.en,
    speakAfter: item.en,
    optionLang: towardEnglish ? 'en' : 'zh-TW',
    choices: [item[wordKey], ...shufflePracticeItems(similar).slice(0, 2).map(option => option[wordKey])],
    answer: item[wordKey],
    hint: item.clue,
    explanation: `${item.en} 是「${item.zh}」。`
  };
}

function makePracticeSentence(item) {
  const completedPrompt = item.template?.replace('___', item.answer);
  return {
    id: item.id,
    concept: item.concept || (item.group === 'article' ? `article-${item.answer}`
      : item.group === 'be' ? `be-${item.answer}` : 'sentence-meaning'),
    instruction: item.template ? '選一個字，把句子補完整。' : '選出意思相同的英文句子。',
    prompt: item.template || item.zh,
    promptLang: item.template ? 'en' : 'zh-TW',
    context: item.template ? item.zh : null,
    completedPrompt,
    speakAfter: completedPrompt || item.answer,
    optionLang: 'en',
    choices: item.choices,
    answer: item.answer,
    hint: item.hint,
    explanation: item.explanation
  };
}

function buildPracticeRound(mode, previousIds = []) {
  let questions;
  if (mode === 'letters') {
    questions = selectPracticeItems(PRACTICE_ALPHABET, 6, previousIds, letter => letter).map(makePracticeLetter);
  } else if (mode === 'words') {
    questions = selectPracticeItems(PRACTICE_VOCABULARY, 6, previousIds, item => item.en).map(makePracticeWord);
  } else if (mode === 'sentences') {
    const items = ['be', 'article', 'meaning'].flatMap(group => {
      const groupItems = PRACTICE_SENTENCES.filter(item => item.group === group);
      return selectPracticeItems(groupItems, 2, previousIds, item => item.id);
    });
    questions = shufflePracticeItems(items).map(makePracticeSentence);
  } else if (mode === 'vowels') {
    const previous = new Set(previousIds);
    const choose = kind => shufflePracticeItems(Array.from('aeiou')).slice(0, 3).map((letter, index) => {
      const pool = vowelVariants(`vowel-${kind}-${letter}`);
      const preferred = pool[index];
      if (!previous.has(preferred.id)) return preferred;
      const sameType = pool.filter((item, itemIndex) => !previous.has(item.id) &&
        (index === 0 ? itemIndex === 0 : kind === 'short' && index === 1 ? itemIndex === 1 : itemIndex > 0));
      return shufflePracticeItems(sameType)[0] || preferred;
    });
    questions = shufflePracticeItems([...choose('short'), ...choose('magic')]);
  } else {
    throw new RangeError(`Unknown practice mode: ${mode}`);
  }

  const validQuestions = questions.every(question => (
    question.id && question.prompt && question.instruction && question.hint && question.explanation
    && question.choices.length >= 2 && question.choices.includes(question.answer)
    && new Set(question.choices).size === question.choices.length
  ));
  if (!validQuestions || questions.length !== 6 || new Set(questions.map(question => question.id)).size !== 6) {
    throw new Error(`Invalid practice question set: ${mode}`);
  }
  return questions.map(question => ({ ...question, choices: shufflePracticeItems(question.choices) }));
}
