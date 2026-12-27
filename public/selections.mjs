// Selections contain catalog identifiers, never client-supplied prices or contact details.
export const keyFor = (id, variantId = '') => variantId ? id + ':' + encodeURIComponent(variantId) : id
export function catalogChoices(products) {
  const index = new Map(products.map(p => [p.id, p]))
  return key => {
    if (typeof key !== 'string' || !key || key.length > 240) return null
    const sep = key.indexOf(':'), id = sep < 0 ? key : key.slice(0, sep)
    let variantId = ''
    try { variantId = sep < 0 ? '' : decodeURIComponent(key.slice(sep + 1)) } catch { return null }
    const p = index.get(id)
    if (!p || (variantId && !p.variants?.some(v => v.id === variantId))) return null
    return {p, id, variantId, key: keyFor(id, variantId)}
  }
}
export function normalizeChoices(raw, pick) {
  return Array.isArray(raw) ? [...new Set(raw.slice(0, 200).map(pick).filter(Boolean).map(r => r.key))].slice(0,100) : []
}
export function normalizeCart(raw, pick) {
  const rows = Object.create(null)
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [k,v] of Object.entries(raw).slice(0,100)) if(pick(k) && Number.isInteger(v) && v>0) rows[k]=Math.min(v,99)
  }
  return rows
}
export function normalizeBoards(list,pick) {
  if (!Array.isArray(list)) return []
  const unique=new Set()
  return list.slice(0,40).filter(b=>b && typeof b.id==='string' && /^[a-zA-Z0-9-]{1,60}$/.test(b.id) && !unique.has(b.id) && unique.add(b.id) && typeof b.title==='string' && b.title.trim()).map(b=>({
    id:b.id, title:b.title.trim().slice(0,70), items:normalizeChoices(b.items,pick), notes:Object.fromEntries(
      Object.entries(b.notes && typeof b.notes==='object' ? b.notes : {}).filter(([k,v])=>pick(k)&&typeof v==='string'&&Array.isArray(b.items)&&b.items.includes(k)).slice(0,100).map(([k,v])=>[k,v.slice(0,500)])
    )
  }))
}
export function shareFragment(keys,pick) {
  // A URL fragment never travels to the server. No notes, titles, addresses or prices are shared.
  const q = new URLSearchParams({v:'1'})
  for (const k of normalizeChoices(keys,pick)) q.append('item',k)
  return '#'+q
}
export function readShared(fragment,pick) {
  if (!fragment || fragment.length>16000) return null
  const q=new URLSearchParams(fragment.replace(/^#/, ''))
  if (q.get('v')!=='1' || !q.has('item')) return null
  return normalizeChoices(q.getAll('item'),pick)
}

