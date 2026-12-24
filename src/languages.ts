// Cross-checks: https://en.wiktionary.org/wiki/I_love_you
// https://blog.duolingo.com/how-to-say-i-love-you-other-languages/
// https://www.lovetest.com/languageoflove/
export type Phrase = {
  language: string
  text: string
  meaning: string
  direction: 'ltr' | 'rtl'
  family: string
  usage?: string
  message?: string
}
export function phrase(
  language: string,
  text: string,
  script = '',
  usage?: string,
  meaning = 'I love you',
): Phrase {
  return {
    language,
    text,
    meaning,
    usage,
    direction: script === 'Arabic' ? 'rtl' : 'ltr',
    family: script ? 'Noto Sans ' + script + ' Variable' : 'Letter',
  }
}
const rows: [string, string, string?, string?][] = [
  ['English', 'I love you'],
  ['French', 'Je t’aime'],
  ['Spanish', 'Te amo'],
  ['Italian', 'Ti amo'],
  ['German', 'Ich liebe dich'],
  ['Portuguese', 'Eu te amo', '', 'Brazil'],
  ['Portuguese', 'Amo-te', '', 'Portugal'],
  ['Dutch', 'Ik hou van jou'],
  ['Danish', 'Jeg elsker dig'],
  ['Swedish', 'Jag älskar dig'],
  ['Norwegian', 'Jeg elsker deg'],
  ['Finnish', 'Rakastan sinua'],
  ['Icelandic', 'Ég elska þig'],
  ['Estonian', 'Ma armastan sind'],
  ['Latvian', 'Es mīlu tevi'],
  ['Lithuanian', 'Aš tave myliu'],
  ['Romanian', 'Te iubesc'],
  ['Hungarian', 'Szeretlek'],
  ['Greek', 'Σ’ αγαπώ'],
  ['Polish', 'Kocham cię'],
  ['Czech', 'Miluji tě'],
  ['Slovak', 'Ľúbim ťa'],
  ['Croatian', 'Volim te'],
  ['Russian', 'Я тебя люблю'],
  ['Bulgarian', 'Обичам те'],
  ['Ukrainian', 'Я тебе кохаю'],
  ['Serbian', 'Волим те'],
  ['Albanian', 'Të dua'],
  ['Macedonian', 'Те сакам'],
  ['Basque', 'Maite zaitut'],
  ['Catalan', 'T’estimo'],
  ['Esperanto', 'Mi amas vin'],
  ['Turkish', 'Seni seviyorum'],
  ['Afrikaans', 'Ek is lief vir jou'],
  ['Swahili', 'Nakupenda'],
  ['Hawaiian', 'Aloha wau iā ʻoe'],
  ['Tagalog', 'Mahal kita'],
  ['Indonesian', 'Aku cinta kamu'],
  ['Malay', 'Saya cinta padamu'],
  ['Arabic', 'أحبكِ', 'Arabic', 'Addressed to a woman'],
  ['Persian', 'دوستت دارم', 'Arabic', 'Iranian Persian'],
  ['Hindi', 'मैं तुमसे प्यार करता हूँ', 'Devanagari', 'Male speaker'],
  ['Hindi', 'मैं तुमसे प्यार करती हूँ', 'Devanagari', 'Female speaker'],
  ['Bengali', 'আমি তোমাকে ভালোবাসি', 'Bengali'],
  ['Tamil', 'நான் உன்னைக் காதலிக்கிறேன்', 'Tamil'],
  ['Telugu', 'నేను నిన్ను ప్రేమిస్తున్నాను', 'Telugu'],
  ['Thai', 'ฉันรักเธอ', 'Thai', 'Intimate, often a female speaker'],
  ['Mandarin Chinese', '我爱你', 'SC', 'Simplified script'],
  ['Japanese', '愛してる', 'JP'],
  ['Korean', '사랑해', 'KR', 'Informal'],
  ['Zulu', 'Ngiyakuthanda'],
  ['Azerbaijani', 'Mən səni sevirəm'],
  ['Latin', 'Te amo'],
  ['Galician', 'Ámote'],
  ['Hmong', 'Kuv hlub koj'],
  ['Maltese', 'Inħobbok'],
  ['Uzbek', 'Men seni sevaman'],
  ['Belarusian', 'Я цябе кахаю'],
  ['Bosnian', 'Volim te'],
  ['Cebuano', 'Nahigugma ko nimo'],
  ['Kazakh', 'Мен сені сүйемін'],
  ['Welsh', 'Dw i’n dy garu di'],
]
export const languages = rows.map((row) => phrase(...row))
