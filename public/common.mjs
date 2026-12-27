import { icon, e } from './ui.mjs'
export const $ = (sel) => document.querySelector(sel),
  $$ = (sel) => [...document.querySelectorAll(sel)],
  state = JSON.parse($('#state').textContent)
export async function api(path, body) {
  const res = await fetch(
    '/api/' + path,
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : {},
  )
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Ошибка запроса')
  return data
}
export function read(file) {
  return new Promise((ok, fail) => {
    if (!file?.size) return ok('')
    if (file.size > 5242880 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
      return fail(Error('Выберите PNG, JPEG или WebP до 5 МБ'))
    const reader = new FileReader()
    reader.onerror = () => fail(Error('Не удалось прочитать файл'))
    reader.onload = () => ok(reader.result)
    reader.readAsDataURL(file)
  })
}
export const modal = $('#modal')
export function popup(title, body) {
  modal.innerHTML = `<div class="row"><h3>${e(title)}</h3><button data-close aria-label="Закрыть">${icon('close')}</button></div>${body}`
  modal.showModal()
}
let timeout
export function toast(x) {
  const t = $('.toast')
  t.hidden = false
  t.textContent = x
  clearTimeout(timeout)
  timeout = setTimeout(() => (t.hidden = true), 2600)
}
document.addEventListener('click', (ev) => {
  const el = ev.target
  if (el.closest('[data-close]')) el.closest('dialog').close()
  if (el.matches('dialog')) {
    const r = el.getBoundingClientRect()
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom)
      el.close()
  }
})
