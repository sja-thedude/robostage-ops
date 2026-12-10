export interface PluralForms {
  zero?: string
  one: string
  two?: string
  few?: string
  many?: string
  other: string
}

const rulesCache = new Map<string, Intl.PluralRules>()

function rules(locale: string) {
  let r = rulesCache.get(locale)
  if (!r) {
    r = new Intl.PluralRules(locale)
    rulesCache.set(locale, r)
  }
  return r
}

/**
 * Picks the right plural form using CLDR rules via Intl.PluralRules.
 * Russian: one (1, 21, 101), few (2-4, 22-24), many (0, 5-20, 25-30), other (fractions).
 */
export function selectPlural(locale: string, count: number, forms: PluralForms): string {
  const cat = rules(locale).select(count) as keyof PluralForms
  return (forms[cat] ?? forms.other).replace(/\{count\}/g, new Intl.NumberFormat(locale).format(count))
}
