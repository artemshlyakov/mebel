// Локальный поиск. Ни текст запроса, ни список просмотренных моделей не нужны серверу.
export const dimensions = { width: 'Ширина', height: 'Высота', depth: 'Глубина' }
const axes = Object.keys(dimensions)
const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replaceAll('ё', 'е')
const sku = (value) => normalize(value).replace(/[^а-яa-z0-9]/g, '')
const stopWords = new Set(
  'и в во из с со для под по на к мне хочу купить ищу нужен нужна нужно найти покажи мебель'.split(' '),
)
const keyboard = "qwertyuiop[]asdfghjkl;'zxcvbnm,."
const russian = 'йцукенгшщзхъфывапролджэячсмитьбю'

function stem(word) {
  if (/^(тв|tv|телек|телевизор[а-я]*)$/.test(word)) return 'телевизор'
  if (/^(лоджи[а-я]*|балкон[а-я]*)$/.test(word)) return 'балкон'
  if (word.startsWith('гардероб')) return 'гардероб'
  if (word.startsWith('зеркал')) return 'зеркал'
  if (word.length <= 4) return word
  return word.replace(
    /(?:иями|ями|ами|ого|ыми|ими|ая|яя|ое|ые|ие|ый|ий|ой|ую|юю|ам|ям|ах|ях|ом|ем|ов|[ьаяеиоуыю])$/,
    '',
  )
}

function terms(text) {
  return (normalize(text).match(/[а-яa-z0-9]+/g) || []).filter((w) => !stopWords.has(w)).map(stem)
}

// Допускаем одну опечатку, в том числе перестановку соседних букв.
// У чисел и коротких слов слишком много похожих соседей.
function near(a, b) {
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length !== b.length)
    return a.slice(i + Number(a.length > b.length)) === b.slice(i + Number(b.length > a.length))
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  )
}

function constraint(axis, mode, amount, unit = 'см') {
  const scale = { мм: 0.1, см: 1, м: 100 }[unit]
  const value = Number((Number(amount.replace(',', '.')) * scale).toFixed(4))
  const op =
    {
      до: '≤',
      максимум: '≤',
      'не более': '≤',
      от: '≥',
      минимум: '≥',
      'не менее': '≥',
      меньше: '<',
      больше: '>',
    }[mode] || '='
  return { axis, value, op }
}

const relation = '(до|от|максимум|минимум|не более|не менее|меньше|больше)?'
const amount = '(\\d{1,5}(?:[.,]\\d{1,3})?)'
const unit = '(мм|см|м)?(?![а-я0-9])'
const fullSize = new RegExp(
  relation + '\\s*' + [amount, amount, amount].join('\\s*[xх×]\\s*') + '\\s*' + unit,
  'g',
)
const oneAxis = new RegExp(
  '(ширин|высот|глубин)[а-я]*\\s*[:=]?\\s*' + relation + '\\s*' + amount + '\\s*' + unit,
  'g',
)

function parse(text) {
  const limits = []
  const rest = text
    .replace(fullSize, (_, mode, w, h, d, unit) => {
      const sizes = [w, h, d]
      sizes.forEach((value, i) => limits.push(constraint(axes[i], mode, value, unit)))
      return ' '
    })
    .replace(oneAxis, (_, word, mode, value, unit) => {
      const axis = { ширин: 'width', высот: 'height', глубин: 'depth' }[word]
      limits.push(constraint(axis, mode, value, unit))
      return ' '
    })
  const words = terms(rest)
  const tone = words.find((w) => w === 'светл' || w === 'темн')
  return {
    limits,
    tone,
    terms: words.filter((w) => w !== tone),
    room: rest.match(
      /(?:^|\s)(?:в|для|на)\s+(?:рабоч[а-я]+\s+)?((?:спальн|гостин|кухн|прихож|детск|ванн|кабинет|гардеробн|балкон|лоджи)[а-я]*)/,
    )?.[1],
  }
}

function inside(product, { axis, op, value }) {
  const actual = Number(product.size?.split(/[×хx]/)[axes.indexOf(axis)])
  if (!Number.isFinite(actual) || actual <= 0 || value <= 0) return false
  return {
    '≤': actual <= value,
    '≥': actual >= value,
    '<': actual < value,
    '>': actual > value,
    '=': actual === value,
  }[op]
}

export function offers(product) {
  const variants = (product.variants || []).map((variant) => ({
    ...product,
    ...variant,
    id: product.id,
    variantId: variant.id,
  }))
  return [{ ...product, variantId: '' }, ...variants]
}

function relevance(product, parsed, groups) {
  if (parsed.room && !terms(product.rooms.join(' ')).includes(stem(parsed.room))) return 0
  if (parsed.tone === 'светл' && !/светл|молоч|песоч|бел|беж|крем/.test(normalize(product.color))) return 0
  if (parsed.tone === 'темн' && !/темн|черн|графит|антрацит|венге/.test(normalize(product.color))) return 0

  const labels = product.paths.map((path) => {
    const [group, index] = path.split(':')
    return groups.find((g) => g.id === group)?.subs[index]
  })
  const title = terms(product.name)
  const tags = terms(
    [
      product.sku,
      product.color,
      product.material,
      product.style,
      product.label,
      product.facade,
      ...product.rooms,
      ...labels,
    ].join(' '),
  )
  const detail = terms(product.description)
  let score = 1
  for (const word of parsed.terms) {
    if (title.includes(word)) score += 12
    else if (tags.includes(word)) score += 6
    else if (word.length >= 2 && !/\d/.test(word) && [...title, ...tags].some((t) => t.startsWith(word)))
      score += 4
    else if ([...title, ...tags].some((t) => near(word, t))) score += 2
    else if (detail.includes(word) && !['шкаф', 'стол', 'кроват', 'тумб', 'комод'].includes(word)) score++
    else return 0
  }
  return score
}

export function findProducts(products, groups, params) {
  const group = params.get('group')
  const sub = params.get('sub')
  const room = params.get('room')
  const query = normalize(params.get('q')).trim().slice(0, 100)
  const sizes = axes.filter((k) => params.get(k)).map((k) => constraint(k, 'до', params.get(k)))
  const order = params.get('sort')
  const run = (text) => {
    const parsed = parse(text)
    const article = sku(text)
    const exact = article && products.find((item) => sku(item.sku) === article)
    const category = groups.find((g) => normalize(g.name) === text)
    if (text && !parsed.terms.length && !parsed.limits.length && !parsed.tone && text !== 'мебель') return []
    const limits = [...sizes, ...parsed.limits]
    const results = []
    for (const product of products) {
      if (exact && product !== exact) continue
      if (category && !product.paths.some((p) => p.startsWith(category.id + ':'))) continue
      if (group && !product.paths.some((p) => (sub ? p === group + ':' + sub : p.startsWith(group + ':'))))
        continue
      if (room && !product.rooms.includes(room)) continue
      // Решение о соответствии принимается для одной конкретной комплектации.
      let match
      for (const offer of offers(product)) {
        if (['material', 'color', 'style'].some((k) => params.get(k) && offer[k] !== params.get(k))) continue
        if (!limits.every((limit) => inside(offer, limit))) continue
        const score = exact || category || !text ? 1 : relevance(offer, parsed, groups)
        if (score && (!match || score > match.score)) match = { product, offer, score }
      }
      if (match) results.push(match)
    }
    const width = (entry) => Number(entry.offer.size?.split(/[×хx]/)[0])
    results.sort((a, b) => {
      if (order === 'name') return a.product.name.localeCompare(b.product.name, 'ru')
      if (order === 'narrow' || order === 'wide') {
        if (!width(a) || !width(b)) return Number(!!width(b)) - Number(!!width(a))
        return (width(a) - width(b)) * (order === 'wide' ? -1 : 1)
      }
      return b.score - a.score
    })
    return results
  }

  const results = run(query)
  if (query && !results.length && /^[a-z\s[\];',.]+$/.test(query)) {
    const corrected = [...query].map((c) => russian[keyboard.indexOf(c)] ?? c).join('')
    const alternatives = run(corrected)
    if (alternatives.length) return { results: alternatives, corrected }
  }
  return { results, corrected: '' }
}
