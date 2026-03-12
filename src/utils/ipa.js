// IPA (International Phonetic Alphabet) utilities

// Consonants organized by place and manner of articulation
const IPA_CONSONANTS = {
  plosives: {
    bilabial: ['p', 'b'],
    alveolar: ['t', 'd'],
    retroflex: ['ʈ', 'ɖ'],
    palatal: ['c', 'ɟ'],
    velar: ['k', 'ɡ'],
    uvular: ['q', 'ɢ'],
    glottal: ['ʔ']
  },
  nasals: {
    bilabial: ['m'],
    labiodental: ['ɱ'],
    alveolar: ['n'],
    retroflex: ['ɳ'],
    palatal: ['ɲ'],
    velar: ['ŋ'],
    uvular: ['ɴ']
  },
  trills: {
    bilabial: ['ʙ'],
    alveolar: ['r'],
    uvular: ['ʀ']
  },
  fricatives: {
    bilabial: ['ɸ', 'β'],
    labiodental: ['f', 'v'],
    dental: ['θ', 'ð'],
    alveolar: ['s', 'z'],
    postalveolar: ['ʃ', 'ʒ'],
    retroflex: ['ʂ', 'ʐ'],
    palatal: ['ç', 'ʝ'],
    velar: ['x', 'ɣ'],
    uvular: ['χ', 'ʁ'],
    pharyngeal: ['ħ', 'ʕ'],
    glottal: ['h', 'ɦ']
  },
  approximants: {
    labiodental: ['ʋ'],
    alveolar: ['ɹ'],
    retroflex: ['ɻ'],
    palatal: ['j'],
    velar: ['ɰ'],
    labialvelar: ['w']
  },
  laterals: {
    alveolar: ['l'],
    retroflex: ['ɭ'],
    palatal: ['ʎ'],
    velar: ['ʟ']
  },
  affricates: {
    alveolar: ['t͡s', 'd͡z'],
    postalveolar: ['t͡ʃ', 'd͡ʒ'],
    retroflex: ['ʈ͡ʂ', 'ɖ͡ʐ']
  }
};

// Vowels organized by height and backness
const IPA_VOWELS = {
  close: {
    front: ['i', 'y'],
    central: ['ɨ', 'ʉ'],
    back: ['ɯ', 'u']
  },
  near_close: {
    front: ['ɪ', 'ʏ'],
    back: ['ʊ']
  },
  close_mid: {
    front: ['e', 'ø'],
    central: ['ɘ', 'ɵ'],
    back: ['ɤ', 'o']
  },
  mid: {
    central: ['ə']
  },
  open_mid: {
    front: ['ɛ', 'œ'],
    central: ['ɜ', 'ɞ'],
    back: ['ʌ', 'ɔ']
  },
  near_open: {
    front: ['æ'],
    central: ['ɐ']
  },
  open: {
    front: ['a', 'ɶ'],
    back: ['ɑ', 'ɒ']
  }
};

// Diacritics and suprasegmentals
const IPA_DIACRITICS = {
  voiceless: '̥',
  voiced: '̬',
  aspirated: 'ʰ',
  labialized: 'ʷ',
  palatalized: 'ʲ',
  velarized: 'ˠ',
  pharyngealized: 'ˤ',
  nasalized: '̃',
  long: 'ː',
  half_long: 'ˑ',
  extra_short: '̆',
  syllabic: '̩',
  non_syllabic: '̯',
  rhoticity: '˞',
  dental: '̪',
  creaky_voice: '̰',
  breathy_voice: '̤'
};

const IPA_TONES = {
  extra_high: '̋',
  high: '́',
  mid: '̄',
  low: '̀',
  extra_low: '̏',
  rising: '̌',
  falling: '̂',
  high_rising: '˥˩',
  low_rising: '˩˥',
  high_falling: '˥˧'
};

const IPA_SUPRASEGMENTALS = {
  primary_stress: 'ˈ',
  secondary_stress: 'ˌ',
  syllable_break: '.',
  linking: '‿'
};

// Get all IPA symbols as a flat list
function getAllIPASymbols() {
  const symbols = [];

  function extract(obj) {
    for (const val of Object.values(obj)) {
      if (Array.isArray(val)) {
        symbols.push(...val);
      } else if (typeof val === 'string') {
        symbols.push(val);
      } else {
        extract(val);
      }
    }
  }

  extract(IPA_CONSONANTS);
  extract(IPA_VOWELS);
  extract(IPA_DIACRITICS);
  extract(IPA_TONES);
  extract(IPA_SUPRASEGMENTALS);

  return symbols;
}

// Get IPA chart data for UI display
function getIPAChart() {
  return {
    consonants: IPA_CONSONANTS,
    vowels: IPA_VOWELS,
    diacritics: IPA_DIACRITICS,
    tones: IPA_TONES,
    suprasegmentals: IPA_SUPRASEGMENTALS
  };
}

module.exports = {
  IPA_CONSONANTS,
  IPA_VOWELS,
  IPA_DIACRITICS,
  IPA_TONES,
  IPA_SUPRASEGMENTALS,
  getAllIPASymbols,
  getIPAChart
};
