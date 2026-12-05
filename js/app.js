import { DENTISTS, openSlot, closeSlot, listSlots } from './time-slots.js'
import { SERVICES, formatPrice } from './pricing.js'
import { freeSlots, bookAppointment, bookingForSlot, bookingsByPhone, cancelBooking } from './booking.js'

const $ = (selector) => document.querySelector(selector)
const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time
const dentistName = (id) => DENTISTS.find((d) => d.id === id)?.name ?? id
const formatDate = (date) => date.split('-').reverse().join('/')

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

const emptyItem = (text) => el('li', { className: 'empty', textContent: text })

// ---------- Đặt lịch khám ----------
let chosenSlotId = null

function freeSlotItem(slot) {
  const item = el('li', { className: slot.id === chosenSlotId ? 'selected' : '' },
    el('span', {}, `${slot.time} · ${dentistName(slot.dentistId)}`),
    el('button', {
      type: 'button',
      className: 'secondary',
      textContent: slot.id === chosenSlotId ? 'Đã chọn' : 'Chọn',
      onclick: () => { chosenSlotId = slot.id; render() },
    }))
  return item
}

function renderBooking() {
  const slots = freeSlots($('#book-date').value)
  const chosen = slots.find((s) => s.id === chosenSlotId)
  if (!chosen) chosenSlotId = null

  $('#free-slot-list').replaceChildren(...(slots.length
    ? slots.map(freeSlotItem)
    : [emptyItem('Ngày này không còn khung giờ trống.')]))
  $('#chosen-slot').textContent = chosen
    ? `Khung giờ đã chọn: ${chosen.time} ngày ${formatDate(chosen.date)} · ${dentistName(chosen.dentistId)}`
    : 'Chưa chọn khung giờ.'
}

// ---------- Lịch hẹn của tôi ----------
let lookupPhone = null

function myBookingItem(booking) {
  const slot = booking.slot
  const service = SERVICES.find((s) => s.code === booking.serviceCode)?.name ?? ''
  const when = slot ? `${slot.time} ngày ${formatDate(slot.date)} · ${dentistName(slot.dentistId)}` : 'Khung giờ không còn'
  return el('li', {},
    el('span', {}, when, el('span', { className: 'muted', textContent: `${booking.patientName} · ${service}` })),
    el('button', {
      className: 'danger',
      textContent: 'Huỷ lịch',
      onclick: () => {
        if (!confirm('Bạn chắc chắn muốn huỷ lịch hẹn này?')) return
        attempt(() => cancelBooking(booking.id), 'Đã huỷ lịch hẹn.')
      },
    }))
}

function renderMyBookings() {
  if (lookupPhone === null) {
    $('#my-bookings').replaceChildren()
    return
  }
  const bookings = bookingsByPhone(lookupPhone)
  $('#my-bookings').replaceChildren(...(bookings.length
    ? bookings.map(myBookingItem)
    : [emptyItem('Không có lịch hẹn nào với số điện thoại này.')]))
}

// ---------- Lễ tân ----------
const STATUS_LABEL = { open: 'Còn trống', booked: 'Đã đặt' }

function slotItem(slot) {
  const booking = slot.status === 'booked' ? bookingForSlot(slot.id) : null
  const info = el('span', {}, `${slot.time} · ${dentistName(slot.dentistId)}`,
    el('span', { className: `badge ${slot.status}`, textContent: STATUS_LABEL[slot.status] }))
  if (booking) {
    const service = SERVICES.find((s) => s.code === booking.serviceCode)?.name ?? ''
    info.append(el('span', { className: 'muted', textContent: `${booking.patientName} · ${booking.phone} · ${service}` }))
  }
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

function renderReception() {
  const slots = listSlots($('#view-date').value)
  $('#slot-list').replaceChildren(...(slots.length
    ? slots.map(slotItem)
    : [emptyItem('Chưa có khung giờ nào trong ngày này.')]))
}

function render() {
  renderBooking()
  renderMyBookings()
  renderReception()
}

// ---------- Khởi tạo ----------
$('#price-list').append(...SERVICES.map((s) =>
  el('tr', {}, el('td', { textContent: s.name }), el('td', { textContent: formatPrice(s.price) }))))
$('#service-select').append(...SERVICES.map((s) =>
  el('option', { value: s.code, textContent: `${s.name} (${formatPrice(s.price)})` })))
$('#dentist-select').append(...DENTISTS.map((d) => el('option', { value: d.id, textContent: d.name })))

$('#book-date').value = today()
$('#view-date').value = today()
$('#book-date').addEventListener('change', render)
$('#view-date').addEventListener('change', render)

$('#book-form').addEventListener('submit', (event) => {
  event.preventDefault()
  const form = new FormData(event.target)
  attempt(() => {
    const booking = bookAppointment({
      slotId: chosenSlotId,
      serviceCode: form.get('serviceCode'),
      patientName: form.get('patientName'),
      phone: form.get('phone'),
      note: form.get('note'),
    })
    chosenSlotId = null
    event.target.reset()
    $('#view-date').value = $('#book-date').value
    return booking
  }, 'Đặt lịch thành công. Phòng khám sẽ chờ bạn đúng giờ.')
})

$('#lookup-form').addEventListener('submit', (event) => {
  event.preventDefault()
  const phone = new FormData(event.target).get('phone')
  try {
    bookingsByPhone(phone) // checks the number before it is kept
    lookupPhone = phone
    render()
  } catch (error) {
    toast(error.message, true)
  }
})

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
