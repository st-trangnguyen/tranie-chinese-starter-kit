# 03 · Architecture

> Trạng thái: **Đã chốt** · Ngày: 2026-10-27 · Cập nhật: 2026-11-02 (chuyển sang monorepo)
> Liên quan: [Brainstorm](01-brainstorm.md) · [Roadmap](02-design/roadmap.md) · [Epic & story](02-design/epics-stories.md)

## 1. Tổng quan

- **Monorepo** (pnpm workspaces + Turborepo): app, schema dùng chung, pipeline nội dung và tài liệu nằm chung một repo. Khi có backend (bản 1.0) chỉ cần thêm `apps/api`, spec vẫn ở `docs/` chung.
- **PWA tĩnh, local-first**: toàn bộ app là file tĩnh, tiến độ học lưu trong IndexedDB trên máy.
- **Bản 0.1 và 0.2 không có backend.**
- Nội dung (JSON) và audio (mp3) được một **pipeline** tạo ra trên máy của người soạn, rồi commit vào repo. Cloudflare Pages chỉ build phần app.
- Lớp lưu trữ `ProgressStore` được tách riêng. Đến bản 1.0 chỉ cần thay bằng bản có đồng bộ (ứng viên: Supabase), không phải viết lại app.

```mermaid
flowchart LR
  subgraph Máy người soạn
    R[content/data-raw/<br/>HSK 3.0 · CVDICT · hanzi-writer-data] --> P[content/scripts/<br/>content-fetch · content-build · content-audio · content-check]
    C[content/authored/<br/>YAML soạn tay] --> P
    S[packages/shared<br/>schema zod] -.-> P
    P --> O[apps/web/src/assets/content/*.json<br/>apps/web/src/assets/audio/*.mp3]
  end
  O -->|git push main| CF[Cloudflare Pages<br/>turbo build --filter=@csk/web]
  CF --> B[Trình duyệt / PWA]
  B --> SW[Service worker<br/>precache + audio-cache]
  B --> DB[(IndexedDB · Dexie<br/>tiến độ học)]
```

## 2. Tech stack

| Lớp | Lựa chọn | Ghi chú |
|---|---|---|
| App | **React 19 + Vite 6 + TypeScript**, React Router 7 | Router dùng qua lớp `custom-router-dom` của boilerplate |
| Package manager | **pnpm** workspaces | Theo boilerplate. Version thư viện khai báo một lần bằng **pnpm catalog** trong `pnpm-workspace.yaml`, các package dùng `catalog:` |
| Monorepo | **Turborepo** | Chạy task theo package, có cache và `--affected`. Không dùng Nx (quá nặng cho một app), không dùng Changesets (không publish package) |
| Giao diện | **Tailwind CSS** | Thay cho SCSS global của boilerplate (bỏ `src/stylesheet/` và sass) |
| PWA | **vite-plugin-pwa** (Workbox) | Manifest, service worker, chiến lược cache, báo bản cập nhật |
| Lưu trữ | **Dexie** + `dexie-react-hooks` | Dữ liệu trong IndexedDB đổi thì giao diện tự cập nhật, không cần thêm thư viện quản lý state |
| SRS | **ts-fsrs** | Thư viện FSRS chính thức cho TypeScript |
| Viết chữ | **hanzi-writer** + hanzi-writer-data | Animation nét, chấm từng nét |
| Pinyin | **pinyin-pro** (chỉ dùng trong pipeline, để đối chiếu) + `pinyin.utils.ts` tự viết | Tự viết phần đổi `ni3` → `nǐ` và so sánh pinyin, để kiểm soát và test được |
| Nói | **MediaRecorder** (ghi âm) + **Web Speech API** `zh-CN` (chấm) | Chấm tự động chỉ chạy trên Chrome/Safari khi có mạng |
| TTS | **edge-tts** (Python CLI) | Giọng `zh-CN-XiaoxiaoNeural` (nữ) và `zh-CN-YunxiNeural` (nam). Nằm ngoài pnpm, cài bằng `uv tool install edge-tts`; `audio-gen` kiểm tra lệnh có sẵn chưa, chưa có thì báo lỗi kèm hướng dẫn cài |
| i18n | **i18next** + react-i18next | Hiện chỉ có `vi` |
| Pipeline | Script **Node/TS** chạy bằng `tsx` + **zod** | Package `@csk/content`, import schema từ `@csk/shared` |
| TypeScript | `tsconfig.base.json` ở gốc, mỗi package `extends` | Không dùng project references |
| Test | **Vitest** (`projects` ở `vitest.config.ts` gốc: jsdom cho web, node cho shared và content) + Testing Library + **fake-indexeddb**; **Playwright** cho e2e | Một lệnh `pnpm test:run` chạy toàn repo |
| Lint/format | ESLint (một flat config ở gốc) + Prettier | Theo boilerplate, `--max-warnings 0` cho toàn repo |
| Hosting | **GitHub** + **Cloudflare Pages** | Tự build khi push `main`, có HTTPS (PWA bắt buộc). Root directory là gốc repo, build `pnpm turbo run build --filter=@csk/web`, output `apps/web/dist`, biến môi trường `NODE_VERSION=24.22.1` và `PNPM_VERSION=10.26.2` (khớp `packageManager`), production branch `main`. `apps/web/src/assets/_headers` đặt `no-cache` cho `sw.js`, `index.html`, manifest để banner cập nhật hoạt động |

## 3. Cấu trúc thư mục

### 3.1 Monorepo

| Package | Tên | Vai trò |
|---|---|---|
| `apps/web` | `@csk/web` | PWA |
| `packages/shared` | `@csk/shared` | Schema zod và logic thuần dùng chung: `content.schema`, `progress.schema` (cũng dùng cho đồng bộ sau này), `progress-backup.schema` (file sao lưu tiến độ, S8.5), `pinyin.utils` |
| `content` | `@csk/content` | Pipeline nội dung: nguồn dữ liệu, YAML soạn tay, script build/check/audio |
| `apps/api` | `@csk/api` | **Bản 1.0.** Supabase (`supabase/`: migration, RLS, edge function) hoặc Hono trên Cloudflare Workers. Chưa tạo |

**Quy tắc phụ thuộc:** chỉ một chiều `web → shared ← content` (sau này thêm `api → shared`). `shared` không import ngược lại package nào, không import React hay Dexie.

**Package nội bộ không build:** `packages/shared` khai báo `exports` trỏ thẳng vào `src/index.ts`. Vite, Vitest và tsx đọc trực tiếp source TS.

**Import chéo package** dùng tên package (`import { lessonSchema } from '@csk/shared'`), không dùng alias. `aliases.ts` của boilerplate chỉ dùng **bên trong** `apps/web`.

### 3.2 Cây thư mục

Các thư mục đánh dấu *(khi cần)* chỉ tạo khi bắt đầu dùng tới.

```
chinese-starter-kit/
├── package.json  pnpm-workspace.yaml  pnpm-lock.yaml  turbo.json
├── tsconfig.base.json  eslint.config.mjs  vitest.config.ts  .prettierrc  .editorconfig
├── CLAUDE.md                                  # bối cảnh chung, sơ đồ repo, lệnh chạy
├── .mcp.json                                  # (khi cần) MCP dùng chung
├── .claude/
│   ├── settings.json                          # permission + hook dùng chung
│   ├── rules/                                 # rule theo đuôi file: typescript, react, styles
│   ├── skills/  commands/                     # openspec-* và /opsx:* (sinh bởi `openspec init`), frontend, content-authoring…
│   ├── agents/                                # (khi cần) test-writer, implementer, reviewer…
│   └── hooks/                                 # (khi cần) lint/typecheck sau khi sửa, chạy test trước khi xong
├── openspec/                                  # config.yaml, specs/ (hành vi đã giao), changes/ (đang làm, archive/)
├── .github/workflows/ci-workflow.yml          # openspec validate · typecheck lint test:run content:check · build + check:fonts
├── docs/                                      # tài liệu chung cho mọi package
│   ├── 01-brainstorm.md  02-design/  03-architecture.md
│   ├── 04-specs/                              # spec chi tiết theo epic, AC ghi phạm vi [web] [api] [contract]
│   ├── 05-standards/                          # tài liệu standard gốc, .claude/rules trỏ tới
│   ├── 06-ai-practice/                        # kế hoạch luyện level, effort log, retro
│   └── plans/  decisions/                     # (khi cần) plan theo story, ADR ngắn
├── scripts/                                   # (khi cần) script cấp repo, ví dụ ac-coverage.ts
│
├── packages/shared/                           # @csk/shared
│   ├── package.json  tsconfig.json
│   └── src/
│       ├── index.ts
│       ├── content.schema.ts                  # Stage, Unit, Lesson, Exercise (theo kind), Word, Sentence…
│       ├── progress.schema.ts                 # LessonProgress, Settings, DailyStat (+ localDateKeySchema), Card; mỗi bản ghi có
│       │                                      # schema khoan dung (đọc DB) + bản *StrictSchema (đọc file sao lưu)
│       ├── progress-backup.schema.ts          # PROGRESS_BACKUP_FORMAT/_FORMAT_VERSION, progressBackupEnvelopeSchema,
│       │                                      # progressBackupV1Schema, ProgressSnapshot, ProgressBackupFile (S8.5)
│       ├── stroke.schema.ts                   # StrokeData (định dạng hanzi-writer), StrokeIndex, hanCharacterSchema
│       ├── audio-index.schema.ts              # audioIndexSchema (units, bytes, precached), INTRO_STAGE_ID
│       └── pinyin.utils.ts                    # đổi ni3 → nǐ, so sánh pinyin (+ *.test.ts cạnh file)
│
├── content/                                   # @csk/content
│   ├── package.json  tsconfig.json
│   ├── authored/                              # soạn tay: path.yaml (lộ trình), lessons/**/*.yaml, vi-meanings.yaml, tts-overrides.yaml
│   ├── data-raw/                              # bản đã lọc của nguồn mở (hsk1.words.json, cvdict.hsk1.json) + README nguồn/license;
│   │                                          # file gốc ở .cache/ (không commit), fonts/ (TTF không commit, font:subset tự tải)
│   └── scripts/                               # content-fetch → content-build → content-audio → font-subset; content-check
│                                              # output ghi vào apps/web/src/assets/{content,audio,fonts}
│
└── apps/web/                                  # @csk/web
    ├── package.json  CLAUDE.md                # CLAUDE.md riêng: quy ước frontend
    ├── aliases.ts  tsconfig.json  vite.config.ts  playwright.config.ts
    ├── e2e/                                   # Playwright, chia theo epic: E1/s1.2-offline.spec.ts…
    └── src/                                   # Vite root, publicDir = assets
    ├── index.html  index.css               # index.css nạp styles/tailwind/main.css
    ├── styles/tailwind/                    # design system: tokens/ (màu, spacing, chữ), base/ (font, nền), themes/_dark.css
    ├── assets/
    │   ├── i18n/vi/{common,home,learning-path,lesson,review,settings,stroke-order,writing-practice}.json
    │   ├── icons/  images/
    │   ├── fonts/                          # ← LXGW WenKai đã cắt (content: font:subset)
    │   ├── content/                        # ← output JSON của pipeline
    │   └── audio/                          # ← output mp3 của pipeline
    ├── config/environment.ts
    ├── test/
    │   ├── setup.ts                        # jest-dom, cleanup, fake-indexeddb, xóa DB sau mỗi test
    │   ├── render.tsx                      # renderWithProviders: i18n → MemoryRouter (không có SettingsProvider, xem 6.2)
    │   ├── factories.ts                    # makeWord, makeSentence, makeLesson, makeExercise(kind), makeCard, makeLessonProgress…
    │   └── i18n.ts                         # instance i18n cho test, nạp vi/*.json thật
    └── app/
        ├── App.tsx  app.routes.ts  AppErrorBoundaryFallback.tsx  AppSuspense.tsx
        ├── core/
        │   ├── constants/                  # DB_NAME, ROUTE_PATHS, giới hạn mỗi ngày, ngưỡng mở khóa 80%,
        │   │                               # study-time.constants.ts (STUDY_TIME_FLUSH_INTERVAL_MS = 15 giây),
        │   │                               # audio.constants.ts (AUDIO_CACHE_NAME = 'audio-cache'),
        │   │                               # backup.constants.ts (MAX_BACKUP_FILE_BYTES, REVOKE_OBJECT_URL_DELAY_MS)…
        │   ├── helpers/db.helper.ts        # khai báo schema và migration Dexie (version 3: thêm dailyStats)
        │   ├── hooks/                      # useAudioPlayer, useRecorder, useOnlineStatus,
        │   │                               # useStrokeAnimation (phát từng nét), useInitialReducedMotion,
        │   │                               # useStrokeQuiz (chấm nét người viết vẽ, huỷ khi unmount/đổi chữ),
        │   │                               # usePageVisibility (trang đang hiện, useSyncExternalStore),
        │   │                               # useVisibleTimeSegments (phát đoạn thời gian trang hiện: mỗi chu kỳ,
        │   │                               # khi ẩn, khi unmount; thời gian nền không tính)
        │   ├── modules/
        │   │   ├── custom-router-dom/      # giữ từ boilerplate, bỏ PrivateRoute
        │   │   └── pwa/                    # đăng ký service worker, banner "Có bản mới";
        │   │                               # audio-caching.config.ts (precache audio theo index, route audio-cache, §7)
        │   └── services/
        │       ├── i18n.service.ts
        │       ├── progress-store.service.ts   # interface ProgressStore + DexieProgressStore
        │       ├── audio.service.ts            # phát audio, ghi âm; play(src, rate) gán src trước rồi mới đặt
        │       │                               # defaultPlaybackRate + playbackRate (gán src sau sẽ reset về 1x)
        │       ├── speech.service.ts           # adapter Web Speech
        │       ├── content-source.service.ts   # fetch + validate JSON nội dung (cả strokes/index.json, strokes/<chữ>.json,
        │       │                               # audio-index.json qua getAudioIndex)
        │       ├── audio-cache.service.ts      # adapter Cache Storage `audio-cache`: tìm file đã có, tải, xóa;
        │       │                               # lỗi tải phân loại 'network' / 'storage-full' (QuotaExceededError)
        │       ├── file-saver.service.ts       # interface FileSaver + AnchorFileSaver: tải file xuống bằng <a download> (S8.5)
        │       └── stroke-writer.service.ts    # adapter hanzi-writer, file duy nhất import `hanzi-writer`:
        │                                       # createStrokeWriter (S6.1), createStrokeQuiz (S6.2)
        ├── pages/
        │   ├── Page.tsx  page.routes.ts    # khung app: header + <Outlet/> + thanh điều hướng dưới
        │   ├── onboarding/ learning-path/ lesson/ review/ practice/ dictionary/ settings/ error/
        │   │   └── (mỗi feature) <feature>.routes.ts · containers/ · components/ · hooks/
        │   ├── onboarding/containers/StartGate.tsx   # route `/`: chưa xong onboarding → /onboarding, đã xong → /home
        │   ├── home/
        │   │   ├── home.routes.ts              # /home
        │   │   ├── containers/HomeContainer.tsx   # bài tiếp theo, phút hôm nay / mục tiêu, link "Xem lộ trình"
        │   │   ├── components/NextLessonCard.tsx · TodayStudyStatus.tsx
        │   │   └── hooks/useHome.ts            # nạp bài tiếp theo; đọc phút hôm nay khi mount và khi trang hiện lại
        │   ├── learning-path/
        │   │   ├── components/OfflineAudioBlock.tsx      # khối audio offline của chủ đề: tải, tiến độ, xóa, thông báo lỗi
        │   │   ├── components/OfflineAudioAnnouncer.tsx  # vùng thông báo cho trình đọc màn hình (bắt đầu/xong tải, lỗi, xóa)
        │   │   └── hooks/useOfflineAudio.ts    # trạng thái audio offline từng chủ đề, gọi OfflineAudioService
        │   ├── lesson/hooks/useStudyTimeRecorder.ts   # LessonRunnerContainer gọi: ghi thời gian học khi màn bài hiện
        │   ├── lesson/hooks/useLessonPreferences.ts   # đọc Cài đặt mỗi lần vào bài (đổi lessonId thì đọc lại),
        │   │                                          # null khi đang đọc; LessonRunnerContainer bọc runner bằng
        │   │                                          # AudioSpeedProvider(initialIsSlow) + PinyinVisibilityProvider
        │   ├── review/
        │   │   ├── review.routes.ts            # /review-session
        │   │   ├── containers/ReviewSessionContainer.tsx   # phiên ôn tập: mặt hỏi → mặt đáp → chấm, thông báo
        │   │   │                                           # phiên rỗng / hết thẻ, lỗi tải + "Thử lại", lỗi lưu
        │   │   ├── components/ReviewQuestionFace · ReviewAnswerFace · ReviewCardCounter · ReviewRatingButtons
        │   │   ├── components/ReviewSessionMessage · ReviewLoadError · ReviewHomeLink
        │   │   └── hooks/useReviewSession.ts   # nạp phiên, lật thẻ, chấm qua ReviewService, đếm thẻ, retry
        │   ├── settings/
        │   │   ├── settings.routes.ts          # /settings (vào từ liên kết "Cài đặt" trên màn Lộ trình)
        │   │   ├── containers/SettingsContainer.tsx   # "Về lộ trình", 3 nhóm, một thông báo lỗi lưu role="alert",
        │   │   │                                      # mục "Sao lưu tiến độ" (S8.5)
        │   │   ├── components/DailyGoalSetting · AudioSpeedSetting · PinyinVisibilitySetting   # value + onChange
        │   │   ├── components/ProgressBackupSection.tsx   # nút Xuất/Nhập, input file ẩn, thông báo kết quả (S8.5)
        │   │   ├── components/ImportConfirmDialog.tsx     # hộp xác nhận ghi đè: ngày xuất + số bài đã xong
        │   │   ├── hooks/useSettings.ts        # đọc tùy chọn (lỗi → mặc định), đổi lạc quan từng khóa, lưu lỗi
        │   │   │                               # thì trả về giá trị đã lưu chắc chắn; saveErrorId;
        │   │   │                               # reloadPreferences (đọc lại sau khi nhập tiến độ)
        │   │   └── hooks/useProgressBackup.ts  # pha idle/exporting/checking/confirming/importing, gọi BackupService,
        │   │                                   # nhập xong gọi onImported (container truyền reloadPreferences)
        │   ├── stroke-order/
        │   │   ├── stroke-order.routes.ts      # /characters/:character?/stroke-order
        │   │   ├── containers/StrokeOrderContainer.tsx   # + link "Tập viết" sang writing-practice
        │   │   └── hooks/useStrokeOrder.ts     # nạp dữ liệu nét, trạng thái tải/lỗi/chưa có, retry
        │   └── writing-practice/
        │       ├── writing-practice.routes.ts  # /characters/:character/writing-practice
        │       ├── containers/WritingPracticeContainer.tsx
        │       ├── components/WritingPracticeFeedback.tsx   # báo sai nét, xong chữ + "Viết lại"
        │       └── hooks/useWritingPractice.ts # nạp dữ liệu nét, state lượt viết, retry, viết lại
        └── shared/
            ├── components/
            │   ├── common/  layout/  partials/
            │   ├── exercises/              # mỗi dạng bài tập 1 component + exercise.registry.ts;
            │   │                           # StrokeWritingPad (khung viết theo nét, S6.2)
            │   └── StrokeGlyph · StrokeOrderAnimation · StrokeOrderStatic   # thứ tự nét (S6.1), nhận props
            ├── contexts/                   # AudioSpeedContext (+ useAudioSpeed; prop initialIsSlow, chỉ dùng lúc mount),
            │                               # PinyinVisibilityContext (+ usePinyinVisibility, mặc định true ngoài provider),
            │                               # RecordingModeContext; không có SettingsProvider toàn app (xem 6.2);
            │                               # useOfflineAudioService (mặc định singleton, test thay instance)
            ├── models/                     # type riêng của UI (home.model: NextLesson, TodayStudy, StudyTimeShare;
            │                               # settings.model: LearningPreferences, LessonPreferences;
            │                               # progress-backup.model: BackupCheck, ImportInspection, ImportPreview,
            │                               # BackupFileSource, ProgressBackupView;
            │                               # offline-audio.model: trạng thái chủ đề, thông báo);
            │                               # schema nội dung và tiến độ lấy từ @csk/shared
            ├── services/                   # content · srs · review · progress · backup · stroke-order ·
            │                               # writing-practice · offline-audio (.service.ts)
            └── utils/                      # date.utils.ts (toLocalDateKey `YYYY-MM-DD` giờ máy, startOfNextLocalDay,
                                            # formatLocalDateKey),
                                            # offline-audio.utils.ts (định dạng dung lượng, phần trăm tiến độ, số nguyên)…
```

### 3.3 Từ boilerplate sang

Theo boilerplate [`b-react-vite-ts`](/Users/trang.nguyen/Documents/projects/b-react-vite-ts).

- **Copy vào `apps/web`:** `aliases.ts`, `tsconfig.json`, `vite.config.ts` (root = `src`, `publicDir: 'assets'`, entry `/app/App.tsx`), `.claude/skills/frontend` (chuyển lên `.claude/skills/` ở gốc, sửa đường dẫn).
- **Đưa lên gốc repo:** `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `.editorconfig`, `vitest.config.ts` (đổi sang `projects`), `.github/workflows/ci-workflow.yml` (đổi sang turbo), `CLAUDE.md` (tách phần chung lên gốc, phần frontend để ở `apps/web/CLAUDE.md`).
- **Bỏ:** `core/auth`, axios `api.service`, `config/endpoint.ts`, `PrivateRoute`, `auth.context`, các file mẫu article, `src/stylesheet/` và sass.

## 4. Module & trách nhiệm

Đường dẫn trong bảng: `core/`, `shared/`, `pages/` là thư mục trong `apps/web/src/app/`.

| Module | Trách nhiệm | Epic |
|---|---|---|
| `content/` (`@csk/content`) | Ghép dữ liệu mở với bài soạn tay thành JSON, kiểm tra schema và độ phủ từ, tạo mp3, lọc dữ liệu nét chữ | E2, E7, E11 |
| `packages/shared` (`@csk/shared`) | Schema zod của nội dung và tiến độ, `pinyin.utils` (đổi số → dấu, so sánh pinyin) | E2, E4, E8, E10 |
| `core/modules/pwa` + cấu hình vite-plugin-pwa | Manifest, service worker, cache, banner cập nhật | E1, E8 |
| `core/services/progress-store` + `core/helpers/db.helper` | Nơi duy nhất đọc/ghi IndexedDB | E3, E8, E9 |
| `core/services/audio`, `core/services/speech`, `core/hooks/*` | Phát audio, ghi âm, chấm Web Speech, trạng thái online | E4, E5, E10 |
| `core/services/stroke-writer` + `core/hooks/useStrokeAnimation`, `core/hooks/useInitialReducedMotion` | Adapter hanzi-writer (file duy nhất import `hanzi-writer`): vẽ từng nét vào `<g>` SVG; hook phát tuần tự, tự phát khi mở, "Phát lại", huỷ khi unmount; chốt `prefers-reduced-motion` lúc mở màn | E6 |
| `core/services/stroke-writer` (`createStrokeQuiz`) + `core/hooks/useStrokeQuiz` | Chấm nét người viết vẽ: mỗi lần chấm tạo `<svg>` riêng trong `<g>` host, có `rect` trong suốt làm vùng chạm để nhấn vào chỗ trống vẫn nhận; báo `correct` / `mistake` / `ignored` (chạm một điểm, nét quá ngắn); sau `destroy()` không báo nữa, an toàn khi StrictMode mount hai lần; hook tạo quiz khi mount, huỷ khi unmount hoặc đổi chữ | E6 |
| `shared/services/content.service` | Nạp JSON nội dung, tra từ và câu theo ID, tìm kiếm từ điển | E3, E10 |
| `shared/services/progress.service` | Quy tắc mở khóa, chấm điểm bài, cursor học dở, bài tiếp theo (`findNextLessonId`), thời gian học mỗi ngày (`splitStudyTimeByDay` cắt tại 0 giờ giờ máy, `toStudyMinutes` làm tròn xuống, `isDailyGoalReached`; use case `recordStudyTime`, `getTodayStudy`), Cài đặt (S8.2: rule `isValidAudioSpeed`, `toLessonPreferences`; use case `getLearningPreferences`, `getLessonPreferences` đọc lỗi thì trả mặc định, `changeDailyGoal`, `changeDefaultAudioSpeed`, `changePinyinVisibility` ghi đúng một khóa), streak | E3, E8 |
| `core/hooks/useVisibleTimeSegments` + `pages/lesson/hooks/useStudyTimeRecorder` | Đo thời gian học ở màn bài: chỉ khi trang hiện, ghi mỗi `STUDY_TIME_FLUSH_INTERVAL_MS` (15 giây), khi trang ẩn và khi rời màn; đóng app đột ngột chỉ mất phần sau lần ghi cuối. Chỉ `LessonRunnerContainer` gọi (bài thường, bài kiểm tra, kiểm tra vượt cấp, màn tổng kết) | E8 |
| `shared/services/srs.service` | Tạo thẻ ôn tập (S9.1); chuyển thẻ ↔ `ts-fsrs` qua `shared/utils/fsrs-card.utils.ts` (file duy nhất import `ts-fsrs`: `createEmptyFsrsCard`, `toFsrsCard`, `fromFsrsCard`, `gradeOf`, `nextFsrsCard`, `REVIEW_SCHEDULER` FSRS tham số mặc định, không fuzz). Phần 1: `readAllCards`, `writeNewCards`, `readWrittenCharacters`, `writeWrittenCharacter` qua `ProgressStore`; `readWords`, `readStrokeCharacters` qua `ContentSource`. Phần 2: chỉ bài `lesson` xong không bỏ câu nào mới tạo thẻ, bài `test` (cuối chủ đề, vượt cấp) không bao giờ (`isCardEligibleLesson`); từ của bài (`collectLessonWordIds`: `wordId`, cả hai `wordIds` của cặp âm, câu chỉ có `sentenceId` không có từ); chữ Hán của từ (`charactersOf`); chỉ lần viết xong trên khung có gợi ý mới tính (`countsAsStrokeWritten`, `addWrittenCharacter`); từ đã học xong (`isWordLearned`: có thẻ `meaning` hoặc thuộc bài đang xong); thẻ chiều viết khi mọi chữ của từ có dữ liệu nét và đã viết xong (`canHaveWritingCard`); thẻ "mới" từ `createEmptyCard` (`createNewCard`); thẻ còn thiếu khi xong bài (`planLessonCards`: `meaning` + `listening`, `writing` có điều kiện) và sau một lần viết (`planWritingCards`). Phần 3: `createCardsForFinishedLesson` (lỗi: `Không tạo được thẻ ôn tập.`), `recordCharacterWriting` (ghi chữ trước; lỗi ghi chữ: `Không ghi nhận được chữ đã viết.`, lỗi tạo thẻ viết: `Không tạo được thẻ chiều viết.`). Không use case nào chạy lúc mở app, nhập file hay đánh dấu vượt cấp (không tạo bù) | E9 |
| `shared/services/review.service` | Phiên ôn tập (S9.2). Tách khỏi `srs.service` để file < 300 dòng; hai service không gọi nhau, phần dùng chung là pure util (`fsrs-card.utils`, `lesson-words.utils`). Phần 1: `readAllCards`, `writeCard` (`saveCard`) qua `ProgressStore`; `readContentRoot`, `readLesson`, `readWords` qua `ContentSource`. Phần 2: thẻ "mới" là thẻ chưa chấm (`isNewCard`), luôn đến hạn, thẻ đã chấm đến hạn khi `due <= now` (`isCardDue`); vị trí của từ trong lộ trình = bài đầu tiên chứa từ + thứ tự trong bài (`buildWordPositions`, theo `collectLessonWordIds`); so vị trí từ, từ ngoài lộ trình đứng sau và so `hanzi` theo code point (`compareWordPositions`); thứ tự phiên Q1 đã chấm trước "mới", Q2 hạn sớm trước (thẻ "mới" coi như cùng hạn), Q3 theo `CARD_FACETS`, Q4 theo vị trí từ, cuối cùng so mã thẻ (`compareSessionCards`); chọn phiên chỉ gồm thẻ có từ trong app: không còn thẻ được hỏi → `no-cards`, không thẻ nào đến hạn → `none-due`, còn lại `ready` + `items` đã xếp (`selectReviewSession`); lịch ôn tiếp theo FSRS, không mutate thẻ (`scheduleCard`). Phần 3: `getReviewSession` (bài nạp lỗi chỉ bị bỏ khỏi vị trí từ; lỗi đọc thẻ, lộ trình hoặc danh sách từ: `Không tải được thẻ ôn tập.`), `reviewCard` (chấm rồi lưu; lỗi lưu: `Không lưu được kết quả ôn tập.`, thẻ trong store giữ nguyên) | E9 |
| `shared/services/backup.service` | Sao lưu tiến độ (S8.5). Phần 2: tên file `tranie-tien-do-<YYYY-MM-DD>.json` (`buildBackupFileName`), dựng file từ snapshot (`buildBackupFile`: `format`, `formatVersion`, `exportedOn` giờ máy), JSON thụt lề (`serializeBackupFile`), chặn file > `MAX_BACKUP_FILE_BYTES` (`isBackupFileTooLarge`), phân loại file (`checkBackupText`: `not-backup` · `newer-version` · `corrupted` · `valid`; version 1 qua `progressBackupV1Schema` rồi `upgradeV1File` thành version 2 với `cards: []`, `writtenCharacters: []`, còn lại qua `progressBackupV2Schema`), đếm bài đã xong có trong nội dung app (`countCompletedLessons`). Phần 3: `exportProgress` (đọc `exportAll` → lưu qua `FileSaver`), `inspectImportFile` (kiểm tra + bản xem trước, không ghi gì), `importProgress` (ghi đè qua `importAll`) | E8 |
| `shared/services/stroke-order.service` | Rule chữ hợp lệ (đúng một chữ Hán), chữ có trong `strokes/index.json` mới có dữ liệu nét; nạp dữ liệu nét qua `ContentSource` | E6 |
| `shared/services/writing-practice.service` | Phần 2: rule bắt đầu lượt viết, đếm sai liên tiếp ở nét hiện tại, hiện gợi ý sau 3 lần sai, đúng hết các nét là xong chữ, bỏ qua sự kiện sau khi xong, kết quả câu viết trong màn bài (`lessonResultOf`, S7.1); Phần 3: `loadCharacter` ủy quyền `StrokeOrderService` (rule chữ hợp lệ và có dữ liệu nét giữ một chỗ) | E6 |
| `shared/components/StrokeGlyph`, `StrokeOrderAnimation`, `StrokeOrderStatic` | Vẽ chữ từ dữ liệu nét: animation có chữ mờ nền + nút "Phát lại"; bản tĩnh đánh số nét khi giảm chuyển động | E6 |
| `shared/components/exercises` | Các dạng bài tập + registry theo `kind`; `StrokeWritingPad` (khung viết có nét mờ cả chữ, nét gợi ý; chấm nét qua `core/hooks/useStrokeQuiz`, chỉ nhận props) | E4, E5, E6, E10 |
| `pages/*` | Màn hình: onboarding, home, learning-path, lesson, review (`/review-session`, S9.2), practice, dictionary, settings, stroke-order (có link "Tập viết" sang writing-practice), writing-practice | E1, E3, E6, E8, E9, E10 |

## 5. Pattern (theo boilerplate)

- **Luồng dữ liệu:** `container → pages/<feature>/hooks/use… → shared/services → core/services`.
  - Ví dụ: `useLessonRunner` gọi `ProgressService` để lưu cursor và chấm điểm, gọi `SrsService.createCardsForFinishedLesson` để tạo thẻ (S9.1: sau `finishLesson`, cùng hàng đợi `saveQueueRef`; lỗi bị nuốt bằng `.catch(() => undefined)`, không đổi `isSaved` hay tổng kết). `useLessonStrokeWrite` (câu viết trong bài) và `useWritingPractice` (màn luyện viết) gọi `SrsService.recordCharacterWriting({ character, isGuided: true })` khi vừa xong chữ, cũng nuốt lỗi: use case throw, hook quyết định không báo người học.
- **Service dạng class:**
  - Các service trong `shared/services` giữ một instance `ProgressStore`, giống cách `ArticleService` giữ `ApiService` trong boilerplate.
  - Mỗi service gồm 3 lớp: truy cập dữ liệu (private), quy tắc nghiệp vụ thuần (public, không đụng vào store), use-case điều phối.
  - Service không import React hay router.
- **Component bài tập** chỉ nhận dữ liệu qua props (`exercise`, `onResult`, `isLocked`). Audio và ghi âm lấy qua hook trong `core/hooks`, không import service trực tiếp.
- **Route:** mỗi feature export `PageRoute[]` (container lazy-load) từ `<feature>.routes.ts`, gom về `pages/page.routes.ts` rồi về `app.routes.ts`.
  - Mở app: route `/` (`StartGate`, `start_url` của manifest) chuyển `replace` tới `/onboarding` (chưa xong onboarding) hoặc `/home` (Trang chủ). Vừa xong bước cuối onboarding vẫn vào bài 1; mở `/onboarding` khi đã xong thì về `/home`. Tải lại ở màn khác không đi qua `/`.
  - URL theo RESTful: danh từ tài nguyên, kebab-case, collection số nhiều, tên cụ thể (`/home`, `/learning-paths`, `/lessons/:lessonId`, `/units/:unitId/placement-test`, `/settings`, `/characters/:character?/stroke-order`, `/characters/:character/writing-practice`). `ROUTE_PATHS` trong `core/constants/app.constants.ts` là nguồn duy nhất của URL.
- **i18n:** chuỗi giao diện đặt trong `apps/web/src/assets/i18n/vi/<namespace>.json`, dùng `useTranslation(namespace)`. Nội dung bài học không nằm trong i18n mà nằm trong JSON của pipeline.
- **Alias:** trong `apps/web`, `aliases.ts` là nguồn duy nhất, giữ đồng bộ với `apps/web/tsconfig.json`. Sang package khác thì import bằng tên package (xem 3.1).

## 6. Mô hình dữ liệu

### 6.1 Nội dung (JSON tĩnh, chỉ đọc)

```ts
Stage   { id, title, units: Unit[] }
Unit    { id, title, lessonIds: LessonId[] }    // Nhập môn = 1 unit gồm 12 bài
Lesson  { id, type, title, exercises: Exercise[] }
Exercise = union phân biệt theo `kind`:
  tone-choice | sound-pair | pinyin-type | speak | stroke-write |
  flashcard | listen-choose | meaning-choose | reorder | fill-blank |
  grammar-card | dialogue | roleplay | reading
  // bài tập tham chiếu tới Word/Sentence bằng ID
Word        { id, hanzi, pinyin, vi: string[], viReviewed, hsk, audio }  // id = hanzi; chữ đa âm: `hanzi:pinyin`
Sentence    { id, hanzi, pinyin, vi, audio, voice }
GrammarPoint{ id, title, explanationVi, pattern, examples: SentenceId[] }
// file gốc có `contentVersion`
```

File output (`apps/web/src/assets/content/`): `content.json` (`contentVersion` + `stages`), `words.json`,
`sentences.json`, `lessons/<id>.json`, `strokes/<chữ>.json` (hanzi-writer, chỉ chữ có trong bài),
`strokes/index.json` (danh sách chữ có dữ liệu nét, đã sắp xếp; app tra danh sách này trước khi tải
`strokes/<chữ>.json`), `audio-index.json` (danh sách audio, xem dưới).
Audio: `apps/web/src/assets/audio/<hash>.mp3`, hash của giọng + chữ được đọc.

`audio-index.json` (S8.4) là danh sách audio theo chủ đề, schema `audioIndexSchema` ở `@csk/shared`:

```ts
AudioIndex {
  units:     Record<UnitId, AudioPath[]>   // audio các bài của chủ đề, không trùng, theo thứ tự bài; không có audio: []
  bytes:     Record<AudioPath, number>     // số byte của từng mp3 (số nguyên ≥ 0)
  precached: AudioPath[]                   // audio của mọi chủ đề thuộc stage `intro` (INTRO_STAGE_ID): danh sách precache
}
// mọi path trong units và precached phải có trong bytes
```

File do pipeline sinh: `content:build` ghi cùng các JSON khác (không tính vào `contentVersion`), `content:audio` tạo mp3 xong
thì ghi lại để `bytes` khớp file vừa tạo. App đọc qua `ContentSource.getAudioIndex()`; `vite.config.ts` đọc lúc build để
dựng danh sách precache (§7).

**Lệnh pipeline** (`pnpm --filter @csk/content …`):

| Lệnh | Việc | Cần mạng |
|---|---|---|
| `content:fetch` | Tải nguồn ghim SHA-256 (HSK 3.0, CVDICT), lọc vào `data-raw/*.json`, thêm từ mới vào `vi-meanings.yaml` | Có (lần đầu) |
| `content:build` | Ghép nguồn + YAML soạn tay thành JSON, chép nét chữ và ghi `strokes/index.json`; có lỗi thì không ghi | Không |
| `content:audio` | Tạo mp3 còn thiếu bằng edge-tts (`msedge-tts`), xoá mp3 không còn dùng | Có |
| `font:subset` | Cắt font chữ Hán theo nội dung | Có (lần đầu) |
| `content:check` | Kiểm tra (S2.1–S2.5, câu viết S7.1) + output khớp nguồn; chạy trong CI | Không |

Cấu trúc `Stage → Unit → Lesson` dùng chung cho Nhập môn và mọi cấp HSK. Giai đoạn Nhập môn (stage `intro`) có một
unit `intro-basics` gồm 12 bài (`intro-01` … `intro-12`), có câu viết `stroke-write` cho chữ Hán cơ bản.

Luật câu viết của `content:check` (`lessonStrokeWriteIssues` trong `content/scripts/content-build/lessons.ts`): mỗi câu
`stroke-write` phải là đúng một chữ Hán có dữ liệu nét. Câu viết rỗng, nhiều chữ, không phải chữ Hán hoặc thiếu dữ liệu nét
đều là lỗi (file:dòng), làm `content:check` fail.

### 6.2 Dữ liệu người dùng (các bảng Dexie)

| Bảng | Khóa | Nội dung |
|---|---|---|
| `settings` | key | Khóa–giá trị (`{ key, value }`), mỗi tùy chọn một dòng. Khóa hiện có: `dailyGoalMinutes` (15 · 30 · 60), `hasCompletedOnboarding`, `defaultAudioSpeed` (`'normal' \| 'slow'`, S8.2), `isPinyinVisible` (S8.2). Đọc qua `parseSettings` (Zod): thiếu khóa hoặc giá trị hỏng thì **riêng khóa đó** về mặc định (15 phút, chưa xong onboarding, `'normal'`, `true`). Hai khóa S8.2 không cần Dexie version mới. Sau này thêm giới hạn SRS… S8.5 phải sao lưu đủ mọi khóa, kể cả `defaultAudioSpeed` và `isPinyinVisible` |
| `lessonProgress` | `lessonId` | `status`, `bestScore`, `cursor` (vị trí câu đang dở) |
| `cards` | `id` = `reviewCardId(wordId, facet)` = `"wordId:facet"` | S9.1, Dexie version 4 (`cards: 'id, due'`). Dòng = `ReviewCard` (`reviewCardSchema`, `@csk/shared` `review-card.schema.ts`) + `id`: `wordId`, `facet` (`CARD_FACETS`: `'meaning'` · `'listening'` · `'writing'`), `state` (`CARD_STATES`: `'new'` · `'learning'` · `'review'` · `'relearning'`), `due` (epoch ms, có index cho S9.2), `stability`, `difficulty`, `elapsedDays`, `scheduledDays`, `learningSteps`, `reps`, `lapses`, `lastReview?` (epoch ms, thẻ mới không có). Mirror `Card` của `ts-fsrs` (camelCase, `Date` → epoch ms, `State` số → chuỗi) để S9.2 chấm tiếp không đổi cấu trúc. `wordId` không đối chiếu nội dung (từ lạ vẫn hợp lệ). Dòng hỏng (thiếu field FSRS) bị bỏ cả dòng. Thẻ đã có không bao giờ bị `addNewCards` ghi đè. S8.5 phải sao lưu bảng này |
| `writtenCharacters` | `character` | S9.1, Dexie version 4. Một dòng mỗi chữ Hán đã viết xong trên khung có gợi ý (`writtenCharacterSchema`: `{ character }`, `hanCharacterSchema`); không lưu nguồn hay thời điểm. Viết lại cùng chữ không tạo dòng mới. Dùng cho rule thẻ chiều viết. S8.5 phải sao lưu bảng này |
| `reviewLogs` | auto | Chưa có (S9.2+ nếu cần): `cardId`, `rating`, `reviewedAt`… |
| `dailyStats` | `date` (`YYYY-MM-DD` theo giờ máy) | `studySeconds` (giây, số thực, giữ phần lẻ giữa các lần ghi; Trang chủ hiện phút làm tròn xuống). `goalMinutes` (S8.3, optional): mục tiêu của chính ngày đó, chụp từ `settings.dailyGoalMinutes` mỗi lần ghi phút và khi đổi mục tiêu; ngày ghi trước S8.3 không có, thiếu hoặc hỏng thì đọc ra `undefined` mà không làm hỏng cả dòng. Giữ mọi ngày, không xoá. Dexie version 3 (thêm `goalMinutes` không đổi version vì không đổi khóa hay index). S8.3 dùng cho streak (sẽ thêm `reviews`, `newCards`…); S8.5 phải sao lưu bảng này |

Dexie version 4 (S9.1) thêm hai bảng `cards` và `writtenCharacters`, không đụng dữ liệu cũ nên không có hàm `upgrade`; version 1–3
không sửa. Row type chưa tin cậy (`CardRow`, `WrittenCharacterRow` trong `core/helpers/db.helper.ts`), validate khi đọc.

**Bản ghi âm không được lưu.**

**Cài đặt không có `SettingsProvider` toàn app.** Mỗi nơi cần cài đặt đọc qua hook của feature, gọi `ProgressService`:
màn Cài đặt (`pages/settings/hooks/useSettings`), Trang chủ (`getTodayStudy`), màn học (`pages/lesson/hooks/useLessonPreferences`,
đọc lại **mỗi lần vào bài**). Lý do (design S8.2 D5): provider nạp một lần lúc mở app thì màn học dùng giá trị cache, nên
khi đọc lỗi trong lúc đang dùng app bài vẫn mở theo tùy chọn cũ thay vì mặc định (1x, hiện pinyin) như spec; còn phải đồng bộ
cache sau mỗi lần màn Cài đặt lưu. Tùy chọn đi vào màn học qua hai context hẹp trong `shared/contexts/`:
`AudioSpeedProvider initialIsSlow` (`key={lessonId}`, mount lại mỗi lần vào bài và sau "Làm lại"; bật/tắt "Nghe chậm" trong bài
chỉ đổi state, không ghi Cài đặt) và `PinyinVisibilityProvider` (`SpeakExercise` đọc qua `usePinyinVisibility`, không đổi
hợp đồng `ExerciseProps`).

Đổi một tùy chọn ghi đúng một khóa (`saveSettings({ [khóa]: giá trị })`), không đọc–gộp–ghi: khi không đọc được cài đặt
(màn hiện mặc định) mà ghi thành công thì không đè `hasCompletedOnboarding` hay tùy chọn khác; hai lần đổi nhanh không ghi đè
nhau bằng ảnh chụp cũ. `completeOnboarding` (S1.3) vẫn đọc → gộp → ghi cả object.

### 6.3 Interface

```ts
interface ProgressStore {
  getAllLessonProgress(): Promise<LessonProgress[]>;  // dòng hỏng bị bỏ qua
  getLessonProgress(lessonId): Promise<LessonProgress | undefined>;
  saveLessonProgress(progress): Promise<void>;
  saveLessonProgressBatch(rows): Promise<void>;  // một transaction: một dòng lỗi thì không dòng nào được ghi
  getAllCards(): Promise<ReviewCard[]>;          // S9.1; dòng hỏng (Zod) bị bỏ; chờ các lần ghi đang chờ trong tab
  addNewCards(cards: readonly ReviewCard[]): Promise<void>; // S9.1; một transaction `rw` trên `cards`: chỉ thêm thẻ chưa có
                                                    // (khóa reviewCardId), thẻ đã có giữ trạng thái và lịch ôn; rỗng thì không
                                                    // mở transaction; lỗi thì reject, không thẻ nào được ghi
  getWrittenCharacters(): Promise<string[]>;     // S9.1; dòng hỏng bị bỏ; chờ các lần ghi đang chờ trong tab
  addWrittenCharacter(character: string): Promise<void>; // S9.1; `put({ character })`: viết lại không tạo dòng mới
  saveCard(card: ReviewCard): Promise<void>;     // S9.2; `put` theo khóa reviewCardId (ghi thẻ sau khi chấm); lỗi thì reject,
                                                    // dòng cũ còn nguyên
  getDailyStat(date): Promise<DailyStat | undefined>;  // không có dòng hoặc dòng hỏng (Zod) → undefined; chờ các lần ghi đang chờ trong tab
  addStudySeconds(date, seconds): Promise<void>;        // một transaction rw: đọc + cộng + ghi; dòng hỏng coi là 0 và bị thay; chụp settings.dailyGoalMinutes vào goalMinutes
  getAllDailyStats(): Promise<DailyStat[]>;              // mọi ngày; dòng hỏng (Zod) bị bỏ qua; chờ các lần ghi đang chờ trong tab
  saveDailyGoal(date, goalMinutes): Promise<void>;       // một transaction rw đổi goalMinutes của ngày date, rồi ghi settings qua saveSettings; bước dòng ngày lỗi thì settings không đổi; ngày chưa có dòng hoặc dòng hỏng thì không tạo/không sửa
  getSettings(): Promise<Settings>;                     // gom mọi dòng rồi parseSettings: khóa hỏng → mặc định riêng khóa đó
  saveSettings(patch: Partial<Settings>): Promise<void>; // chỉ ghi các khóa có trong patch với giá trị khác undefined;
                                                         // khóa khác giữ nguyên; patch rỗng thì không ghi
  exportAll(): Promise<ProgressSnapshot>;          // chờ các lần ghi đang chờ trong tab; đọc năm bảng trong một transaction `r`
                                                    // như app đang thấy (dòng hỏng bị bỏ); không ghi gì
  importAll(snapshot: ProgressSnapshot): Promise<void>; // xếp hàng sau các lần ghi đang chờ; một transaction `rw` xóa
                                                    // cả năm bảng rồi ghi snapshot; không gộp; lỗi thì dữ liệu cũ còn nguyên
}

// @csk/shared (progress-backup.schema.ts)
interface ProgressSnapshot {
  settings: Settings;
  lessonProgress: LessonProgress[];
  dailyStats: DailyStat[];
  cards: ReviewCard[];          // S9.1
  writtenCharacters: string[];  // S9.1
}
type ProgressBackupFile = ProgressSnapshot & {
  format: 'tranie-chinese-progress';  // PROGRESS_BACKUP_FORMAT
  formatVersion: 2;                   // PROGRESS_BACKUP_FORMAT_VERSION (S9.1: 2), tách khỏi version Dexie
  exportedOn: string;                 // YYYY-MM-DD giờ máy
};
// progressBackupEnvelopeSchema: { format, formatVersion: number } để phân loại trước khi kiểm chi tiết
// progressBackupV1Schema: formatVersion 1 (S8.5), không có cards/writtenCharacters
// progressBackupV2Schema = V1.extend({ formatVersion: 2, cards (không trùng reviewCardId),
//                                       writtenCharacters (hanCharacterSchema, không trùng) })

// core/services/file-saver.service.ts
interface FileSaver {
  save(fileName: string, content: string, mimeType: string): void; // AnchorFileSaver: blob + <a download>,
                                                                    // thu hồi URL sau REVOKE_OBJECT_URL_DELAY_MS
}

type ExerciseProps<K extends ExerciseKind> = {
  exercise: Extract<Exercise, { kind: K }>;
  onResult: (result: ExerciseResult) => void;
  isLocked: boolean; // true sau khi chấm: khóa đáp án
};
```

- `addStudySeconds` chỉ chụp giá trị mục tiêu đang chọn (`settings.dailyGoalMinutes`, đọc trong cùng transaction) vào `goalMinutes` của dòng: không rẽ nhánh theo mục tiêu, không so phút với mục tiêu, không quy tắc nghiệp vụ. Dùng mục tiêu thế nào (ngày đạt, streak) là việc của `ProgressService` Phần 2 (S8.3).
- `addStudySeconds`, `saveDailyGoal`, `addNewCards`, `saveCard`, `addWrittenCharacter` nối vào cùng một chuỗi ghi trong tab (`pendingWrites` / `enqueueWrite`); `getDailyStat`, `getAllDailyStats`, `getAllCards`, `getWrittenCharacters` chờ chuỗi này nên đọc thấy cả lần ghi vừa gửi (chữ vừa viết ở câu viết trong bài được thấy khi bài kết thúc).
- Bên trong transaction Dexie (`exportAll`, `addNewCards`, ghi snapshot) chỉ đọc bảng thô rồi validate (`parseRows`), không gọi method public chờ `pendingWrites`: chờ promise ngoài Dexie làm transaction commit sớm, chờ chuỗi ghi từ trong một lần ghi thì deadlock.
- "Không ghi đè thẻ đã có" của `addNewCards` là ràng buộc toàn vẹn dữ liệu (như khóa duy nhất), không phải quy tắc nghiệp vụ: tạo thẻ nào do `SrsService` Phần 2 quyết định.
- `importAll` cũng nối vào chuỗi ghi đó; `exportAll` chờ chuỗi này như `getAllDailyStats`. File sao lưu được đọc bằng các schema `*StrictSchema` (không `.catch`: một field sai là cả file sai), còn đọc DB dùng schema khoan dung.
- **Hợp đồng sao lưu:** file sao lưu (version 2, S9.1) chứa `settings` (mọi khóa), `lessonProgress`, `dailyStats` (kể cả `goalMinutes`), `cards` (đủ trạng thái FSRS) và `writtenCharacters`. Thêm bảng dữ liệu người dùng mới (`reviewLogs`…) hoặc khóa `settings` mới thì **phải** thêm vào cả `exportAll`, `importAll`, `ProgressSnapshot` và schema file (đổi hình dạng file thì tăng `PROGRESS_BACKUP_FORMAT_VERSION`, viết schema bản mới và giữ schema bản cũ để vẫn đọc được). Thiếu thì sao lưu rồi nhập lại sẽ mất dữ liệu đó.
- **Đọc file theo version** (`BackupService.checkBackupText`): vỏ sai → `not-backup`; `formatVersion > PROGRESS_BACKUP_FORMAT_VERSION` → `newer-version`; `1` → `progressBackupV1Schema` rồi `upgradeV1File` (Rule: file trước S9.1 nhập như không có thẻ và chữ đã viết, `cards: []`, `writtenCharacters: []`); còn lại → `progressBackupV2Schema`. Không qua schema → `corrupted`. Thẻ sai chiều/thiếu field, thẻ trùng `reviewCardId`, chữ trùng → `corrupted`; thẻ của từ lạ, chữ không có trong nội dung hoặc không có dữ liệu nét vẫn hợp lệ (không đối chiếu nội dung). Nhập ghi đè cả năm bảng, nên nhập file version 1 xóa hết thẻ và chữ đã viết trên máy. Hộp xác nhận nhập (`ImportPreview`) không hiện số thẻ.

Lesson runner, màn ôn tập và màn luyện tự do chỉ làm việc qua `exercise.registry.ts` (map từ `kind` sang component), không cần biết bên trong từng dạng bài. **Ngoại lệ: `stroke-write`** (S7.1).

- Câu viết (`stroke-write`) trong màn bài đi nhánh riêng: `LessonRunner` rẽ nhánh `exercise.kind === 'stroke-write'` **trước** khi tra registry và render `pages/lesson/components/LessonStrokeWrite` (bên trong dùng nguyên `StrokeWritingPad`). Dữ liệu nét và lượt viết lấy từ hook `pages/lesson/hooks/useLessonStrokeWrite` (container gọi, truyền qua trường optional `LessonRunnerView.strokeWrite`); kết quả câu theo rule `WritingPracticeService.lessonResultOf` (chỉ có "Đúng", đúng một lần lúc vừa xong chữ; viết sai nét không cho kết quả).
- Lý do: hợp đồng `ExerciseProps` (4 props) không mang được trạng thái tải dữ liệu nét và lượt viết, còn `shared/components/exercises` không được gọi service (quy tắc lượt viết nằm ở `WritingPracticeService`). Thêm prop riêng cho một dạng bài sẽ vượt ngưỡng props và làm phức tạp type registry. `exerciseRegistry` không đăng ký `stroke-write`.
- Câu viết chưa có `view.strokeWrite` hiện như đang tải, không rơi vào "Dạng bài này chưa có". Không tải được dữ liệu nét thì có nút thử lại và nút bỏ qua câu.

- `ExerciseResult = { isCorrect: boolean; explanation?: string }`. Component dạng bài tự soạn `explanation` từ từ/câu của nó; runner chỉ hiện khi trả lời sai (`LessonService.shouldShowExplanation`).
- `exerciseRegistry` là `Partial<Record<kind, component>>`, rỗng cho tới khi E4–E6 đăng ký. `kind` chưa đăng ký thì runner hiện "Dạng bài này chưa có" kèm nút bỏ qua.
- `LessonService` (`shared/services`) giữ quy tắc phiên làm bài (`LessonSession`: câu hiện tại, pha `answering`/`feedback`/`finished`); `useLessonRunner` chỉ giữ state và gọi service.
- Vòng đời bài: làm hết câu thì `useLessonRunner` gọi `LessonService.finishLesson`, đặt `lessonProgress.status` thành `completed` (bài đã `completed` không bị hạ về `in-progress` khi học lại). Màn tổng kết lấy số liệu từ `LessonService.summarize(session, lessonType)` (điểm %, đúng/đã trả lời, thời gian, số câu sai, số câu bỏ qua, `isPassed`: `null` với bài thường, đạt/chưa đạt với bài kiểm tra).
- Ghi tiến độ lỗi không chặn tổng kết: `finishLesson` trả `isSaved: false`, màn tổng kết hiện cảnh báo `role="alert"` rằng kết quả chưa được lưu.
- Bài kiểm tra cuối chủ đề: `Lesson.type: 'test'`. Đạt khi điểm ≥ `TEST_PASS_PERCENT` (80%, `core/constants/lesson.constants.ts`), quy tắc nằm ở `LessonService.isTestPassed`. Bài kiểm tra luôn bắt đầu từ câu 1 và không lưu vị trí (`cursor`); màn tổng kết có nút "Làm lại".
- Kiểm tra vượt cấp (S3.6): route `/units/:unitId/placement-test` chạy bài `test` cuối của chủ đề (`ContentService.getPlacementTest(unitId)` trả `lessonId` và `lessonIds` của chủ đề; `getUnitLessonIds`, `getLessonTypes` hỗ trợ). Nút "Kiểm tra vượt cấp" trên bản đồ chỉ hiện ở chủ đề chưa mở và có bài `test` (`ProgressService.getPlacementTestLessonId`). Đạt thì `LessonService.finishLesson` đánh dấu mọi bài của chủ đề `completed` qua `ProgressStore.saveLessonProgressBatch` (một transaction, giữ bài đã xong); chưa đạt hoặc còn câu bỏ qua thì không ghi gì.
- `WrongAnswerSink` là cổng chuyển câu sai của bài kiểm tra sang ôn tập. Bản mặc định là no-op, S9.4 thay bằng bản thật; `LessonService.finishLesson` là nơi gọi cổng; `useLessonRunner` không biết cổng và phía sau nó.

## 7. PWA & cache

| Tài nguyên | Chiến lược |
|---|---|
| Khung app (JS/CSS/HTML), toàn bộ JSON nội dung, dữ liệu nét chữ đang dùng (`strokes/*.json` kể cả `index.json`), audio Nhập môn | **Precache** khi cài, nên bản 0.1 học offline được hoàn toàn. Glob precache không gồm mp3; audio chỉ precache các file trong `precached` của `audio-index.json` (audio Nhập môn, pipeline sinh) |
| Audio HSK | **Cache-first** trong `audio-cache`. Nút "Tải chủ đề" (S8.4) nạp sẵn audio của chủ đề vào cache này; xóa thì xóa khỏi cache, trừ audio Nhập môn và audio của chủ đề đang tải (`OfflineAudioService.selectRemovableAudio`) |
| Cập nhật app | Service worker chế độ **prompt**: hiện banner, người học bấm mới tải lại (S1.4) |
| Dữ liệu IndexedDB | Gọi `navigator.storage.persist()` để trình duyệt không tự xóa |

Cấu hình cache audio nằm ở `core/modules/pwa/audio-caching.config.ts` (S8.4):

- `listPrecachedAudioPatterns(indexJson)` parse `audio-index.json` bằng `audioIndexSchema`, trả `precached`. Index sai dạng thì
  throw, build dừng.
- `createAudioRuntimeCaching()` tạo route `audio-cache` (`AUDIO_CACHE_NAME` ở `core/constants/audio.constants.ts`), chiến
  lược `CacheFirst`, `rangeRequests: true`, kèm hai plugin:
  - `stripRangeRequest` (`requestWillFetch`): bỏ header `Range` khi tải từ mạng, để cache luôn giữ bản đầy đủ (200) thay vì
    một đoạn 206.
  - `toPartialResponse` (`handlerWillRespond`): request có `Range` mà response là 200 thì trả 206 cắt từ bản đầy đủ. `rangeRequests`
    lo lần trúng cache, plugin này lo lần trượt cache đầu tiên (Safari iOS không phát audio thiếu 206).
- `vite.config.ts` nạp file này bằng `runnerImport` của Vite, không import tĩnh. Lý do: config bundler của Vite để
  `@csk/shared` là external, và Node không chạy được mã nguồn TS của package đó (import không đuôi). File config chỉ import
  tương đối và `@csk/shared`, không dùng alias.

## 8. Xử lý lỗi

| Tình huống | Cách xử lý |
|---|---|
| Audio không tải được | Hiện nút thử lại. Pinyin vẫn hiển thị nên vẫn làm được bài |
| Mic bị chặn hoặc không có mic | Hướng dẫn cấp quyền, chuyển sang "đọc to rồi tự chấm" (S5.4) |
| Trình duyệt không có Web Speech hoặc đang offline | Ẩn phần chấm tự động (S5.3) |
| Hết dung lượng lưu trữ | Hiện thông báo, gợi ý xóa audio đã tải |
| Hết bộ nhớ khi tải audio chủ đề (`QuotaExceededError` khi ghi `audio-cache`) | Dừng tải, hiện thông báo trong khối audio của chủ đề đó trên bản đồ (kèm vùng thông báo cho trình đọc màn hình); file đã tải xong vẫn giữ. Câu thông báo gợi ý xóa audio của chủ đề khác (S8.4) |
| Đổi cấu trúc IndexedDB | Migration theo version của Dexie trong `db.helper.ts` |
| File import lỗi | `BackupService.checkBackupText` kiểm tra **trước khi** ghi đè: file > 20 MB, rỗng, không phải JSON hoặc sai `format` → "không phải file sao lưu"; `formatVersion` lớn hơn `PROGRESS_BACKUP_FORMAT_VERSION` → "bản mới hơn"; đúng vỏ nhưng sai `progressBackupV1Schema` (Zod) → "file hỏng". Lỗi thì không đụng vào dữ liệu hiện tại; ghi đè (`importAll`) lỗi giữa chừng thì transaction abort, dữ liệu cũ còn nguyên (S8.5) |
| Lỗi render không lường trước | `AppErrorBoundaryFallback` của boilerplate |

## 9. Test

| Loại | Công cụ | Phạm vi |
|---|---|---|
| Unit | Vitest | `@csk/shared` (`pinyin.utils`, schema), `srs.service`, `progress.service` (mở khóa, chấm điểm, streak), `backup.service` (validate import/export), validator của pipeline |
| Store | Vitest + fake-indexeddb | `DexieProgressStore`, migration |
| Component | Vitest + Testing Library | Mỗi dạng bài tập, chạy với Exercise mẫu từ `@test/factories` |
| E2E | Playwright (`apps/web/e2e/`) | Onboarding → học xong 1 bài → bài sau mở; chạy offline; ôn SRS (0.2); export/import (0.2) |
| Nội dung | `pnpm content:check` | Schema, tham chiếu từ, độ phủ từ HSK, thiếu audio hoặc dữ liệu nét chữ |

**Quy ước (theo boilerplate):**
- File test đặt cạnh file nguồn.
- Render qua `@test/render`, dữ liệu mẫu lấy từ `@test/factories`.
- Không import `i18n.service` trong test.
- Kiểm tra bằng `pnpm test:run` ở gốc repo, không dùng `pnpm test` (chế độ watch sẽ không tự thoát).

**TDD:** test viết trước, thấy fail rồi mới code. Mỗi Scenario của OpenSpec có một test mang ID
`S<epic>.<n>-AC<k>`. Quy trình và bảng Scenario → tầng test: `docs/05-standards/spec-driven.md`.

**CI** (`ci-workflow.yml`, chạy khi có PR và push lên main): `pnpm install --frozen-lockfile` →
`openspec validate --all --strict` → `pnpm turbo run typecheck lint test:run content:check` →
build web + `check:fonts`. E2E chưa chạy trong CI.

## 10. Hướng nâng cấp

- **Bản 1.0 (đồng bộ):** thêm `apps/api` (ứng viên Supabase) và một bản cài đặt `ProgressStore` có đồng bộ, kèm tài khoản. Hai phía dùng chung `progress.schema` trong `@csk/shared`. Các service và UI không phải đổi.
- **Audio lớn (HSK 3–4):** chuyển `apps/web/src/assets/audio` sang Cloudflare R2. Pipeline upload lên R2, app đổi base URL của audio.
