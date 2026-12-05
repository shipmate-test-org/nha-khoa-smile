// Bảng giá dịch vụ: danh sách dịch vụ nha khoa và giá tiền, để bệnh nhân xem trước khi đặt lịch.
export const SERVICES = [
  { code: 'checkup', name: 'Khám tổng quát', price: 150000 },
  { code: 'cleaning', name: 'Cạo vôi răng', price: 300000 },
  { code: 'filling', name: 'Trám răng', price: 450000 },
  { code: 'extraction', name: 'Nhổ răng', price: 600000 },
]

export const formatPrice = (vnd) => `${vnd.toLocaleString('vi-VN')} đ`
