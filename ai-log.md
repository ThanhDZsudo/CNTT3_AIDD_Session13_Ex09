# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 | `Liệt kê các đường API và trường hợp chưa có test trong starter-booking-app, viết ít nhất 3 test giữ hành vi hiện tại vào tests/safety.api.test.js và commit trước khi refactor.` | Agent liệt kê 6 trường hợp chưa có test, viết 4 test mới (5 kịch bản) vào `tests/safety.api.test.js`, chạy `npm test` (31/31 qua) và commit riêng (`d79012c`). | Kiểm `git show --stat d79012c` thấy chỉ sửa `tests/safety.api.test.js`, và `npm test` đạt 31/31. |
| 2 | `Tách toàn bộ các đường về lịch (/api/bookings, /cancel, /reschedule) từ server/index.js sang server/bookings.js, giữ nguyên hoàn toàn hành vi hiện tại và không sửa file test.` | Agent tạo `server/bookings.js` với `handleBookingRoutes` và `readJsonBody`, rút gọn `server/index.js`, chạy lại `npm test` (31/31 qua) và kiểm tra 3 luồng đặt/hủy đơn/hủy chuỗi lặp. | Kiểm `git diff --stat d79012c 7b2a2b7` chỉ có `server/bookings.js` và `server/index.js`, `npm test` vẫn 31/31 qua, và đối chiếu `evidence/web-flows.txt`. |

## 2. Một chỗ agent làm lệch hoặc làm thiếu

Không thấy chỗ lệch. Đã kiểm tra:
- Test mới được commit trước khi refactor (`d79012c`), và commit refactor (`7b2a2b7`) không đụng tới bất kỳ file nào trong `tests/`.
- Hai hành vi lạ (hủy lại lịch đã hủy vẫn trả `200`, gửi `null` vào `/cancel` vẫn trả `200`) được giữ nguyên hành vi và ghi nhận lại trong `answers.md`.
