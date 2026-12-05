import { DENTISTS, openSlot, closeSlot, listSlots } from './time-slots.js'
import { SERVICES, formatPrice } from './pricing.js'

const $ = (selector) => document.querySelector(selector)
const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time
const dentistName = (id) => DENTISTS.find((d) => d.id === id)?.name ?? id

// Builds an element with text only, so nothing typed by a user is ever read as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

function toast(message, isError = false) {
  const box = $('#toast')
  box.textContent = message
  box.className = isError ? 'error' : ''
  box.hidden = false
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => { box.hidden = true }, 3500)
}

// Runs one user action: shows its error instead of failing silently, then redraws the page.
function attempt(action, successMessage) {
  try {
    action()
    toast(successMessage)
  } catch (error) {
    toast(error.message, true)
  }
  render()
}

const STATUS_LABEL = { open: 'Còn trống' }

function slotItem(slot) {
  const info = el('span', {}, `${slot.time} · ${dentistName(slot.dentistId)}`,
    el('span', { className: `badge ${slot.status}`, textContent: STATUS_LABEL[slot.status] }))
  const item = el('li', {}, info)
  if (slot.status === 'open') {
    item.append(el('button', {
      className: 'danger',
      textContent: 'Đóng',
      onclick: () => attempt(() => closeSlot(slot.id), `Đã đóng khung giờ ${slot.time}.`),
    }))
  }
  return item
}

function render() {
  const slots = listSlots($('#view-date').value)
  $('#slot-list').replaceChildren(...(slots.length
    ? slots.map(slotItem)
    : [el('li', { className: 'empty', textContent: 'Chưa có khung giờ nào trong ngày này.' })]))
}

$('#price-list').append(...SERVICES.map((s) =>
  el('tr', {}, el('td', { textContent: s.name }), el('td', { textContent: formatPrice(s.price) }))))
$('#dentist-select').append(...DENTISTS.map((d) => el('option', { value: d.id, textContent: d.name })))
$('#view-date').value = today()
$('#view-date').addEventListener('change', render)

$('#open-slot-form').addEventListener('submit', (event) => {
  event.preventDefault()
  const form = new FormData(event.target)
  const date = form.get('date')
  attempt(() => {
    openSlot(form.get('dentistId'), date, form.get('time'))
    $('#view-date').value = date
  }, 'Đã mở khung giờ khám.')
})

render()
