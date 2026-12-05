// Khung giờ khám: lễ tân mở và đóng khung giờ của từng bác sĩ, và xem các khung giờ trong một ngày.
const KEY = 'nks.slots'

export const DENTISTS = [
  { id: 'bs-an', name: 'BS. Nguyễn Văn An' },
  { id: 'bs-binh', name: 'BS. Trần Thị Bình' },
]

export const loadSlots = () => JSON.parse(localStorage.getItem(KEY) ?? '[]')
export const saveSlots = (slots) => localStorage.setItem(KEY, JSON.stringify(slots))

export const isPast = (slot) => new Date(`${slot.date}T${slot.time}`) <= new Date()

export function openSlot(dentistId, date, time) {
  if (!DENTISTS.some((d) => d.id === dentistId)) throw new Error('Vui lòng chọn bác sĩ.')
  if (!date || !time) throw new Error('Vui lòng chọn ngày và giờ khám.')
  if (isPast({ date, time })) throw new Error('Không thể mở khung giờ đã qua.')

  const slots = loadSlots()
  if (slots.some((s) => s.dentistId === dentistId && s.date === date && s.time === time)) {
    throw new Error('Bác sĩ này đã có khung giờ đó rồi.')
  }

  const slot = { id: crypto.randomUUID(), dentistId, date, time, status: 'open' }
  saveSlots([...slots, slot])
  return slot
}

// Only a free slot can be closed: a booked one still has a patient coming.
export function closeSlot(id) {
  const slots = loadSlots()
  const slot = slots.find((s) => s.id === id)
  if (!slot) throw new Error('Không tìm thấy khung giờ này.')
  if (slot.status !== 'open') throw new Error('Khung giờ đã có bệnh nhân đặt, không thể đóng.')
  saveSlots(slots.filter((s) => s.id !== id))
}

export const listSlots = (date) =>
  loadSlots()
    .filter((s) => s.date === date)
    .sort((a, b) => a.time.localeCompare(b.time) || a.dentistId.localeCompare(b.dentistId))
