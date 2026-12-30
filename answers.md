# Bài 09 - Tách phần lịch ra file riêng

## 1. Đường API và các trường hợp chưa có test (trước khi refactor)

| Đường API | Trường hợp chưa có test | Hành vi hiện tại | Đã chọn viết test? |
|---|---|---|---|
| `GET /api/rooms` | Gọi không có tham số `?date` | Trả danh sách phòng, không có `bookedSlots` | Có |
| `POST /api/bookings/:id/cancel` | Dùng phương thức `POST` với body rỗng | Hủy lịch như `PATCH`, trả `200` | Có |
| `PATCH /api/bookings/:id/cancel` | Hủy lại lịch đã ở trạng thái `cancelled` | Trả `200` với `cancelledIds: []` (idempotent) | Có |
| `PATCH /api/bookings/:id/reschedule` | Gửi JSON hỏng (`{bad`) hoặc body rỗng (`""`) | `{bad` trả `400 Dữ liệu không hợp lệ`; `""` trả `400 Giờ kết thúc phải sau giờ bắt đầu`; máy chủ vẫn sống | Có |
| `GET /api/unknown-endpoint` | Đường `/api/...` không tồn tại | Trả `404 {"error":"Không tìm thấy"}` | Có |
| `POST /api/bookings` | Body rỗng `""` | Trả `400 {"error":"Dữ liệu không hợp lệ"}` | Ghi nhận |

### Hành vi lạ ghi nhận (không sửa trong commit refactor)
- Hủy một lịch đã bị hủy trước đó vẫn trả về `200` (`cancelledIds: []`), trong khi đổi giờ (`reschedule`) lịch đã hủy lại trả `409`.
- `PATCH /api/bookings/:id/cancel` khi nhận body `null` không báo lỗi `400` mà tự hiểu là `scope = 'single'` và trả `200`.

## 2. Commit trước và sau refactor

1. **Commit viết test giữ hành vi (`d79012c`)**: Thêm 4 test mới vào [tests/safety.api.test.js](tests/safety.api.test.js) trước khi chạm vào `server/`.
2. **Commit refactor (`7b2a2b7`)**: Tách toàn bộ các đường `/api/bookings*` sang [server/bookings.js](server/bookings.js) qua hàm `handleBookingRoutes(request, response, url, send)`.

### So sánh số test & danh sách file đổi

| Giai đoạn | Số test | Kết quả | File thay đổi |
|---|---|---|---|
| Baseline (`starter-booking-app`) | 27 | 27/27 qua | — ([npm-test-before.txt](evidence/npm-test-before.txt)) |
| Sau khi thêm test giữ hành vi (`d79012c`) | 31 | 31/31 qua | `tests/safety.api.test.js` ([npm-test-with-new-tests.txt](evidence/npm-test-with-new-tests.txt)) |
| Sau khi tách `server/bookings.js` (`7b2a2b7`) | 31 | 31/31 qua | Chỉ `server/bookings.js` (+239) và `server/index.js` (-202); **không sửa file test** ([npm-test-after.txt](evidence/npm-test-after.txt), [refactor-files.txt](evidence/refactor-files.txt)) |

## 3. Kiểm thử luồng đặt, hủy một lịch, hủy chuỗi lặp

Xem chi tiết tại [web-flows.txt](evidence/web-flows.txt):
- Đặt một lịch đơn (`POST /api/bookings`): `201 {"ok":true}`
- Hủy một lịch (`PATCH /api/bookings/4/cancel` với `{"scope":"single"}`): `200 {"ok":true,"id":4,"status":"cancelled","cancelledIds":[4]}`
- Đặt chuỗi lặp 3 tuần (`POST /api/bookings` với `repeatWeekly: true, weeks: 3`): `201`, tạo 3 lịch
- Hủy chuỗi lặp (`PATCH /api/bookings/5/cancel` với `{"scope":"following"}`): `200`, `cancelledIds: [5, 6, 7]`
