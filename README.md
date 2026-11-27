# Phúc Long Badminton — Giải Nội Bộ lần 2 năm 2026

Web quản lý giải đấu nội bộ CLB Phúc Long Badminton: bốc thăm chia đội, lịch thi
đấu 2 sân, nhập điểm trực tiếp, xếp hạng, sơ đồ xương cá play-off/bán kết/chung
kết. Thể thức Cuộc Đua 80 Điểm — 5 đội × 4 VĐV, 8 cặp đấu, 32 trận.

## Chạy local

```bash
npm install
npm run build
ALLOW_MEMORY_DB=1 npm run start   # mo http://localhost:3000
```

Không cần database khi chạy local: app tự dùng Postgres ảo trong bộ nhớ
(pg-mem) và seed đủ dữ liệu giải (20 VĐV, 8 cặp, 32 trận chưa đấu). Dùng
`npm run start` (bản build) để kiểm thử tương tác đầy đủ — `npm run dev`
vẫn chạy được nhưng Next dev tách module theo route nên thao tác ghi không
giữ lại giữa các request. **Bản local chỉ để kiểm thử — bốc thử xong thì
dùng nút "Đặt lại bốc thăm" trong tab Bốc thăm để reset trước giờ bốc
chính thức.**

## API

- `GET /api/health` — kiểm tra server.
- `GET /api/state` — toàn bộ state giải (tự seed khi database trống).
- `POST /api/action` — mọi thao tác: `drawNext`, `redrawDraw`, `swapPlayers`,
  `setTeamBranch`, `resetDraw`, `tapScore`, `undoLastPoint`, `setContentScore`,
  `startMatch`, `endMatch`, `reopenMatch`, `setMatchTimes`, `resetMatch`,
  `resetPairing`, `setPairingWinner`, `renamePlayer`, `changePosition`,
  `addPlayer`, `replacePlayer`, `deletePlayer`.
- Trả JSON `{ ok: true, data }` hoặc `{ ok: false, error }`.

## Database (bản public trên Vercel)

Production **bắt buộc** dùng Postgres thật (Vercel Postgres, free tier).
Tạo trong Vercel Dashboard → Storage → Create → Postgres, gắn vào project
này; Vercel tự thêm biến `POSTGRES_URL`. Không có `POSTGRES_URL` mà chạy
production thì API trả lỗi "Chưa cấu hình database" (không tự dùng bộ nhớ).

Lần đầu mở web, app tự tạo bảng và seed dữ liệu giải (chưa bốc thăm lượt
nào). Muốn reset toàn bộ bốc thăm: nút "Đặt lại bốc thăm" ở tab Bốc thăm.

Biến môi trường (xem `.env.example`):

```bash
POSTGRES_URL=postgres://...   # Vercel Postgres (production)
# DATABASE_URL=...            # thay thế POSTGRES_URL nếu dùng Neon/Supabase
```

Không commit file `.env` thật.

## Trailer video

Trình phát ở tab Giới thiệu đọc file `public/trailer.mp4` (47 giây, đã có
nhạc). File này **không có trong repo** (quá lớn để push qua API): tải lên
bằng GitHub web — mở repo → Add file → Upload files → kéo file
`phuc-long-trailer-v3.mp4` vào thư mục `public/` và đổi tên thành
`trailer.mp4` → Commit. Vercel tự deploy lại và video sẽ hiện. Khi chưa có
file, tab Giới thiệu hiện ghi chú thay vì trình phát.

Logo CLB đã nhúng sẵn trong code (`src/lib/logo.ts`, base64).

## Deploy Vercel

1. Push repo này lên GitHub `tidavn/phuc-long-badminton`.
2. Vercel Dashboard → Add New → Project → Import repo `phuc-long-badminton`
   (cần quyền truy cập GitHub của tài khoản Vercel).
3. Storage → Create Postgres → gắn vào project (tự có `POSTGRES_URL`).
4. Deploy. Mở link `https://phuc-long-badminton.vercel.app` kiểm tra lại:
   bốc đủ 15 lượt, nhập điểm 1 cặp, thử nút sửa nhanh.

## Cấu trúc giải (để đối chiếu)

- Nhánh 1: 3 đội vòng tròn (N1-01, N1-02, N1-03). Nhánh 2: 2 đội (N2-01).
- Play-off PO-01: hạng 3 Nhánh 1 vs hạng 2 Nhánh 2 → thắng vào BK-01.
- BK-01: nhất Nhánh 1 vs thắng PO-01. BK-02: nhì Nhánh 1 vs nhất Nhánh 2.
- CK-01: thắng BK-01 vs thắng BK-02.
- Mỗi cặp: 4 trận đôi — trận 1 cặp (B1+B2), trận 2 cặp (A+Nữ),
  trận 3 cặp (B1+Nữ), trận 4 cặp (A+B2) (Đua 80). Cả 4 trận đều chạm 21
  là thắng trận. Đội thắng cặp tính theo tổng điểm (3 trận đầu + trận 4):
  đội nào chạm 80 tổng trước thì thắng chung cuộc; nếu trận 4 kết thúc mà
  chưa đội nào chạm 80 tổng thì đội có tổng cao hơn thắng cặp. Đội thắng
  cặp được 1 trận thắng + hiệu số (hiệu tổng điểm) cho vòng nhánh.
  Play-off, bán kết và chung kết vẫn đánh đủ 4 trận.
- 3 trận đầu chạm 21 là thắng (không cần cách 2). Đồng hồ đếm lên từ lúc bắt đầu trận.
- Lịch đan xen theo lượt: 2 sân song song, mỗi lượt 15 phút, nghỉ 5 phút
  giữa các lượt (10 phút trước trận Đua 80); vòng nhánh và bán kết nghỉ ít
  nhất 25 phút giữa 2 trận, play-off và chung kết nghỉ 15 phút. Giờ trong
  lịch chỉ là dự kiến — trận có thể nhanh hoặc chậm hơn; khi trận đầu tiên
  bắt đầu, giờ bắt đầu thực tế đó làm mốc chuẩn và các trận sau dời theo
  giờ kết thúc thật (trận nhanh kéo lịch sớm lại, trận chậm đẩy lùi). Giờ
  bắt đầu/kết thúc thực tế của từng trận được ghi vào số liệu. Dự kiến
  kết thúc ~17:20.
- Giải thưởng: Vô Địch Đồng Đội (Giải Nhất, vô địch chung kết), Giải Nhì
  Đồng Đội (thua chung kết), Giải Ba Đồng Đội (2 đội thua bán kết, đồng
  giải Ba), Giải Khuyến khích (đội thua play-off, hạng 5).
