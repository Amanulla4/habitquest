import { dictionary } from './dictionary'


/*
=========================================
LANGUAGES

The English text is the key. A text that
is missing from the dictionary is shown in
English.

{name} is replaced by vars.name. A value
of { t: 'Text' } is translated too.
=========================================
*/

export const LANGUAGES = [
  { id: 'en', label: 'English', locale: 'en-US' },
  { id: 'hinglish', label: 'Hinglish', locale: 'en-US' },
  { id: 'hi', label: 'हिन्दी', locale: 'hi-IN' },
]


export function getLocale(language) {
  return (
    LANGUAGES.find((item) => item.id === language) ?? LANGUAGES[0]
  ).locale
}


export function translate(language, text, vars) {
  const [hinglish, hindi] = dictionary[text] ?? [text, text]

  const template =
    { hinglish, hi: hindi }[language] ?? text

  if (!vars) {
    return template
  }

  return template.replace(/\{(\w+)\}/g, (match, name) => {
    const value = vars[name]

    if (value === undefined) {
      return match
    }

    return value?.t ? translate(language, value.t) : String(value)
  })
}
