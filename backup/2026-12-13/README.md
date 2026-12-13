# Bản lưu trước khi dọn máy (2026-12-13)

## Nội dung
- `du-lieu/public-data.sql.gz`: dữ liệu schema `public` của Supabase cục bộ (dữ liệu thử).
- `du-lieu/auth-users-khong-mat-khau.csv`: id và email `@example.com` của tài khoản thử, không kèm mật khẩu.
- `cau-hinh/`, `ghi-chu/`: file chỉ có trên máy, chưa từng commit.

Không lưu: `.env.local` (khóa), mật khẩu, `node_modules`, `.next`, lịch sử trò chuyện.

## Nhánh chưa merge
Nằm dưới `backup/2026-12-13/` trên remote.

## Khôi phục dữ liệu
1. `make db-start && make db-reset`
2. Nạp `auth.users` theo đúng id trong file CSV (đặt mật khẩu mới qua script seed hoặc Auth Admin API).
3. Xóa dữ liệu seed trong các bảng `public`, rồi nạp dump với `session_replication_role = replica`
   (bảng `tasks` có khóa ngoại vòng).

Quy trình khôi phục này chưa được chạy thử.
