import { describe, expect, it } from 'vitest'
import { selectPlural } from './plural'
import { plural, translate } from './index'
import en from './en'
import ru from './ru'

describe('Russian plurals', () => {
  const robots = ru.units.robots
  const cases: [number, string][] = [
    [1, '1 робот'],
    [2, '2 робота'],
    [4, '4 робота'],
    [5, '5 роботов'],
    [11, '11 роботов'],
    [12, '12 роботов'],
    [14, '14 роботов'],
    [21, '21 робот'],
    [22, '22 робота'],
    [25, '25 роботов'],
    [101, '101 робот'],
    [111, '111 роботов'],
    [0, '0 роботов'],
  ]
  it.each(cases)('%i -> %s', (n, expected) => {
    expect(selectPlural('ru-RU', n, robots)).toBe(expected)
  })

  it('declines other nouns too', () => {
    expect(plural('ru', 'units.days', 1)).toBe('1 день')
    expect(plural('ru', 'units.days', 3)).toBe('3 дня')
    expect(plural('ru', 'units.days', 7)).toBe('7 дней')
    expect(plural('ru', 'units.guests', 1500)).toBe('1 500 гостей')
  })
})

describe('English plurals', () => {
  it('uses one and other', () => {
    expect(plural('en', 'units.robots', 1)).toBe('1 robot')
    expect(plural('en', 'units.robots', 2)).toBe('2 robots')
    expect(plural('en', 'units.robots', 0)).toBe('0 robots')
  })
})

describe('dictionaries', () => {
  const leaves = (o: unknown, p = ''): string[] =>
    o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => leaves(v, p ? `${p}.${k}` : k)) : [p]

  it('Russian has every English key', () => {
    const ruKeys = new Set(leaves(ru))
    const missing = leaves(en).filter((k) => !ruKeys.has(k) && !/\.(few|many|zero|two)$/.test(k))
    expect(missing).toEqual([])
  })

  it('every Russian plural has one, few and many forms', () => {
    for (const forms of Object.values(ru.units)) {
      expect(forms.few).toBeTruthy()
      expect(forms.many).toBeTruthy()
    }
  })

  it('contains no em or en dashes in any UI string', () => {
    const all = [...leaves(en).map((k) => translate('en', k)), ...leaves(ru).map((k) => translate('ru', k))]
    expect(all.filter((s) => /[–—]/.test(s))).toEqual([])
  })
})
