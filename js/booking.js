// Đặt lịch khám: bệnh nhân xem các khung giờ còn trống trong ngày và đặt lịch khám cho dịch vụ đã chọn.
import { loadSlots, saveSlots, isPast } from './time-slots.js'
import { SERVICES } from './pricing.js'

const KEY = 'nks.bookings'
const PHONE = /^0\d{9}$/

const loadBookings = () => JSON.parse(localStorage.getItem(KEY) ?? '[]')
const saveBookings = (bookings) => localStorage.setItem(KEY, JSON.stringify(bookings))
const cleanPhone = (phone) => (phone ?? '').replace(/\s/g, '')
const isValidPhone = (phone) => PHONE.test(phone)

export const freeSlots = (date) => loadSlots()
  .filter((s) => s.date === date && s.status === 'open' && !isPast(s))
  .sort((a, b) => a.time.localeCompare(b.time) || a.dentistId.localeCompare(b.dentistId))

export function bookAppointment({ slotId, serviceCode, patientName, phone, note }) {
  const name = (patientName ?? '').trim()
  const tel = cleanPhone(phone)
  if (!slotId) throw new Error('Vui lòng chọn một khung giờ còn trống.')
  if (!SERVICES.some((s) => s.code === serviceCode)) throw new Error('Vui lòng chọn dịch vụ.')
  if (!name) throw new Error('Vui lòng nhập họ tên.')
  if (!isValidPhone(tel)) throw new Error('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.')

  const slots = loadSlots()
  const slot = slots.find((s) => s.id === slotId)
  if (!slot || slot.status !== 'open' || isPast(slot)) {
    throw new Error('Khung giờ này không còn trống, vui lòng chọn khung khác.')
  }

  slot.status = 'booked'
  const booking = {
    id: crypto.randomUUID(),
    slotId,
    serviceCode,
    patientName: name,
    phone: tel,
    note: (note ?? '').trim(),
    status: 'booked',
    createdAt: new Date().toISOString(),
  }
  saveSlots(slots)
  saveBookings([...loadBookings(), booking])
  return booking
}

export const bookingForSlot = (slotId) => loadBookings().find((b) => b.slotId === slotId && b.status === 'booked')

// Huỷ lịch: bệnh nhân tra cứu lịch hẹn của mình bằng số điện thoại và huỷ lịch; khung giờ được mở lại cho người khác.
export function bookingsByPhone(phone) {
  const tel = cleanPhone(phone)
  if (!isValidPhone(tel)) throw new Error('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.')
  const slots = loadSlots()
  return loadBookings()
    .filter((b) => b.phone === tel && b.status === 'booked')
    .map((b) => ({ ...b, slot: slots.find((s) => s.id === b.slotId) }))
    .sort((a, b) => `${a.slot?.date} ${a.slot?.time}`.localeCompare(`${b.slot?.date} ${b.slot?.time}`))
}

export function cancelBooking(id) {
  const bookings = loadBookings()
  const booking = bookings.find((b) => b.id === id && b.status === 'booked')
  if (!booking) throw new Error('Không tìm thấy lịch hẹn, hoặc lịch đã được huỷ.')

  booking.status = 'cancelled'
  const slots = loadSlots()
  const slot = slots.find((s) => s.id === booking.slotId)
  if (slot) slot.status = 'open'
  saveBookings(bookings)
  saveSlots(slots)
}
