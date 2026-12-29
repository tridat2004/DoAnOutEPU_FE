# Jira V2 – Giao diện quản lý dự án

Giao diện web của đồ án tốt nghiệp: hệ thống quản lý dự án nội bộ theo kiểu Jira/Trello, có AI hỗ trợ phân công việc theo kỹ năng và tải công việc.

**Dùng thử:** https://app.nguyentridat.id.vn. Tài khoản và các bước nằm trong [README của backend](https://github.com/tridat2004/DoAnOutEPU_BE#dùng-thử-trên-web).

Đây là một trong ba phần của hệ thống:

| Phần | Công nghệ | Cổng |
|---|---|---|
| **Giao diện (repo này)** | React, Vite, TypeScript | 5173 |
| [Backend](https://github.com/tridat2004/DoAnOutEPU_BE) | NestJS, PostgreSQL, Redis, Socket.IO | 3000 |
| [Dịch vụ AI](https://github.com/tridat2004/AI_AGENT_DATN) | FastAPI, Google Gemini hoặc Ollama | 8001 |

Giao diện chỉ gọi backend. Backend mới là nơi gọi dịch vụ AI.

## Chức năng chính

- **Board:** kéo thả task giữa các cột, cập nhật ngay trên màn hình của mọi người đang mở cùng board.
- **Agent lập kế hoạch sprint:** AI đề xuất người nhận cho nhiều task cùng lúc và hiện từng bước đang làm. Người dùng xem lại rồi mới áp dụng.
- **Gợi ý người nhận:** xếp hạng thành viên cho một task theo kỹ năng và giờ còn trống.
- **Kỹ năng từ CV:** đọc CV, cho người dùng chọn kỹ năng cần thêm. Kỹ năng chưa có trong danh mục sẽ chờ admin duyệt.
- **Summary:** biểu đồ tiến độ, tải công việc của từng người, tóm tắt và cảnh báo rủi ro bằng AI.
- **Timeline, danh sách task, thông báo, thùng rác, nhật ký hoạt động.**
- **Quản trị:** quản lý tài khoản và danh mục kỹ năng.

## Chạy trên máy

Cần Node.js 22 và backend đang chạy ở cổng 3000. Các chức năng AI cần thêm dịch vụ AI.

```bash
npm install
```

Tạo file `.env` ở thư mục gốc của repo:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

```bash
npm run dev
```

Mở http://localhost:5173. Backend chỉ chấp nhận đúng địa chỉ này, nên không đổi cổng.

Hệ thống không có trang đăng ký. Cách tạo tài khoản admin và dữ liệu demo nằm trong README của backend.

## Các lệnh

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy khi phát triển |
| `npm run build` | Kiểm tra kiểu và build ra `dist/` |
| `npm run preview` | Xem thử bản build |
| `npm run lint` | Kiểm tra code bằng ESLint |
| `npm run test:e2e` | Test giao diện tự động trên Chrome, khoảng 2-3 phút |

## Test giao diện

`npm run test:e2e` tự bấm trên Chrome như người dùng thật. Cần có:

- Google Chrome
- PostgreSQL và Redis đang bật
- Repo backend `task-core-nestjs` nằm cạnh repo này, đã `npm install` và có `.env`. Để ở chỗ khác thì đặt biến `E2E_BACKEND_DIR`

Test tự bật một backend riêng với database tạm và AI giả, nên không đụng dữ liệu đang có và vẫn chạy được khi đang mở `npm run dev`. Ảnh chụp lúc lỗi nằm ở `node_modules/.e2e/results`.

## Cấu trúc code

```text
src/
├── app/          # định tuyến và provider
├── components/   # layout và thành phần dùng chung
├── features/     # mỗi chức năng một thư mục
│   └── board/    # ví dụ: api, hooks, components, pages, types
├── lib/          # axios, socket
└── types/
```

- Dữ liệu từ server dùng TanStack Query, trạng thái phía trình duyệt dùng Zustand.
- Đăng nhập dùng cookie httpOnly. Khi hết hạn, `src/lib/axios.ts` tự gia hạn rồi gọi lại một lần.
- Form dùng react-hook-form và zod. Kéo thả dùng dnd-kit. Trình soạn thảo dùng Tiptap.
