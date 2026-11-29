// A small offline sample captured from Quran.com's public v4 API.
// Audio is deliberately not configured in the local fallback dataset.
export const FALLBACK_CHAPTERS = [
  {
    id: 1,
    name_simple: "Al-Fatihah",
    name_arabic: "الفاتحة",
    translated_name: { name: "The Opener" },
    verses_count: 7,
  },
  {
    id: 103,
    name_simple: "Al-'Asr",
    name_arabic: "العصر",
    translated_name: { name: "The Declining Day" },
    verses_count: 3,
  },
  {
    id: 108,
    name_simple: "Al-Kawthar",
    name_arabic: "الكوثر",
    translated_name: { name: "The Abundance" },
    verses_count: 3,
  },
  {
    id: 112,
    name_simple: "Al-Ikhlas",
    name_arabic: "الإخلاص",
    translated_name: { name: "The Sincerity" },
    verses_count: 4,
  },
];

export const FALLBACK_VERSES = {
  1: [
    {
      verse_key: "1:1",
      verse_number: 1,
      text_uthmani: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    },
    {
      verse_key: "1:2",
      verse_number: 2,
      text_uthmani: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ",
    },
    {
      verse_key: "1:3",
      verse_number: 3,
      text_uthmani: "ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    },
    {
      verse_key: "1:4",
      verse_number: 4,
      text_uthmani: "مَـٰلِكِ يَوْمِ ٱلدِّينِ",
    },
    {
      verse_key: "1:5",
      verse_number: 5,
      text_uthmani: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ",
    },
    {
      verse_key: "1:6",
      verse_number: 6,
      text_uthmani: "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ",
    },
    {
      verse_key: "1:7",
      verse_number: 7,
      text_uthmani:
        "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ",
    },
  ],
  103: [
    {
      verse_key: "103:1",
      verse_number: 1,
      text_uthmani: "وَٱلْعَصْرِ",
    },
    {
      verse_key: "103:2",
      verse_number: 2,
      text_uthmani: "إِنَّ ٱلْإِنسَـٰنَ لَفِى خُسْرٍ",
    },
    {
      verse_key: "103:3",
      verse_number: 3,
      text_uthmani:
        "إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّـٰلِحَـٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ",
    },
  ],
  108: [
    {
      verse_key: "108:1",
      verse_number: 1,
      text_uthmani: "إِنَّآ أَعْطَيْنَـٰكَ ٱلْكَوْثَرَ",
    },
    {
      verse_key: "108:2",
      verse_number: 2,
      text_uthmani: "فَصَلِّ لِرَبِّكَ وَٱنْحَرْ",
    },
    {
      verse_key: "108:3",
      verse_number: 3,
      text_uthmani: "إِنَّ شَانِئَكَ هُوَ ٱلْأَبْتَرُ",
    },
  ],
  112: [
    {
      verse_key: "112:1",
      verse_number: 1,
      text_uthmani: "قُلْ هُوَ ٱللَّهُ أَحَدٌ",
    },
    {
      verse_key: "112:2",
      verse_number: 2,
      text_uthmani: "ٱللَّهُ ٱلصَّمَدُ",
    },
    {
      verse_key: "112:3",
      verse_number: 3,
      text_uthmani: "لَمْ يَلِدْ وَلَمْ يُولَدْ",
    },
    {
      verse_key: "112:4",
      verse_number: 4,
      text_uthmani: "وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ",
    },
  ],
};
