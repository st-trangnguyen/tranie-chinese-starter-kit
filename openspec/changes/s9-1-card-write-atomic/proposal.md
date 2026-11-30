# Proposal: S9.1 Bài xong và thẻ ôn tập được lưu cùng nhau

Story **S9.1 Tạo thẻ ôn tập · F4** ([docs/02-design/epics-stories.md](../../../docs/02-design/epics-stories.md#s91-tạo-thẻ-ôn-tập--f4)),
issue gốc [#39](https://github.com/st-trangnguyen/tranie-chinese-starter-kit/issues/39) (đã đóng), change đã archive
`openspec/changes/archive/2026-11-25-s9-1-review-cards/` · sửa lỗi QA phát hiện trên bản build production.

Refs #39

## Why

Màn tổng kết hiện ngay khi người học làm hết bài, còn việc lưu chạy nền sau đó: ghi bài "Đã xong" rồi mới tạo thẻ ôn tập, hai lần ghi
riêng, cách nhau một bước nạp nội dung. Người học tải lại trang hoặc đóng app ngay khi màn tổng kết hiện (cửa sổ khoảng 25 ms trên máy
dev, 55–70 ms khi CPU chậm) thì bài đã "Đã xong" mà không có thẻ nào. QA tái hiện 14/15 lần. Theo spec hiện hành, thẻ thiếu không bao giờ
được tạo bù trừ khi người học làm lại đúng bài đó, nên người học mất thẻ của bài mà không biết. Điều này phá AC1 của S9.1 ("Học xong một
từ thì tạo thẻ theo 2 chiều") và AC2 với thẻ chiều viết tạo lúc xong bài.

## Layer đích (CLAUDE.md §1)

| Việc | Layer |
|---|---|
| Use case "kết thúc bài": chuẩn bị thẻ rồi ghi "Đã xong" và thẻ trong một lần ghi | `shared/services/` (lesson/srs service, Phần 3) |
| Ghi tiến độ bài và thẻ ôn tập trong cùng một giao dịch IndexedDB | `core/services/` (`ProgressStore`) |
| Hàng đợi lưu lúc kết thúc bài gọi use case mới, báo "Chưa lưu được" khi lỗi | `pages/lesson/hooks/` |

Không đổi schema IndexedDB, không đổi file sao lưu, không đổi giao diện.

## What Changes

- Lúc người học xong một bài học thường, trạng thái "Đã xong" của bài và các thẻ ôn tập của bài (chiều nghĩa, nghe, và chiều viết nếu đủ
  điều kiện) được lưu **cùng nhau**: tải lại hoặc đóng app ở bất kỳ lúc nào thì hoặc có cả hai, hoặc không có gì thay đổi. Không bao
  giờ có bài vừa "Đã xong" mà thiếu thẻ của lần xong đó.
- "Đủ thẻ của bài" là các thẻ mà quy tắc tạo thẻ hiện hành cho phép tại thời điểm xong bài; lần viết ở câu viết trong bài đã báo viết
  xong và lưu được (kể cả câu viết là câu cuối) được tính cho thẻ chiều viết, lần viết không lưu được thì không.
- Làm lại bài đã "Đã xong" (kể cả bài được đánh dấu xong nhờ kiểm tra vượt cấp): hoặc có đủ thẻ còn thiếu, hoặc mọi thứ như trước lúc
  làm lại; lưu lỗi (ghi tiến độ bài, ghi thẻ, hoặc nạp dữ liệu cần để lập thẻ, ví dụ thẻ đã có, chữ đã viết, danh sách từ của bài, dữ liệu nét chữ) thì bài vẫn "Đã xong", thẻ như trước, hiện "Chưa lưu được kết quả
  bài này".
- Không lưu được thẻ (kể cả thẻ chiều viết tạo lúc xong bài, và kể cả không nạp được mọi dữ liệu cần để lập thẻ, ví dụ thẻ đã có,
  chữ đã viết, danh sách từ của bài, dữ liệu nét chữ) thì bài **không** thành
  "Đã xong" ở lần xong đầu tiên, và màn tổng kết hiện thông báo đã có của S3.4
  "Chưa lưu được kết quả bài này". Đây là đổi hành vi so với Requirement cũ "Không lưu được thẻ thì bài vẫn xong" (REMOVED, thay bằng
  Requirement mới "Không lưu được thì bài và thẻ cùng chưa lưu").
- Màn tổng kết vẫn hiện ngay khi làm hết bài, không chờ lưu xong.
- Delta capability `review-cards`: ADDED "Bài xong và thẻ ôn tập được lưu cùng nhau", "Đủ thẻ của bài khi xong bài", "Làm lại bài đã xong thì thẻ được lưu trọn
  vẹn", "Không lưu được thì bài và thẻ cùng chưa lưu", "Làm lại bài đã xong mà lưu lỗi thì giữ nguyên như trước"; MODIFIED "Từ đã
  học xong cho thẻ chiều viết" (chú thích dòng "bài đã xong, chưa có thẻ chiều nghĩa" cho đúng hành vi mới) và "Không lưu được thẻ chiều
  viết thì vẫn báo viết xong" (giới hạn phạm vi: chỉ lúc viết xong chữ; lỗi lưu thẻ lúc xong bài theo Requirement mới); REMOVED "Không lưu được thẻ
  thì bài vẫn xong".

## Không làm (out of scope)

- **Tạo bù thẻ cho bài đã "Đã xong" mà thiếu thẻ** (người học đã gặp lỗi này trước bản sửa): không làm (người thật xác nhận
  2026-11-30, xem Open Questions); người học làm lại bài đó thì có thẻ. Requirement "Không tạo bù thẻ cho bài đã xong từ trước" giữ nguyên.
- Không đổi quy tắc từ nào được tạo thẻ, khi nào xét tạo thẻ, thẻ chiều viết tạo lúc viết xong chữ (ngoài lúc xong bài), lịch ôn của thẻ.
- Không đổi bài kiểm tra cuối chủ đề và bài kiểm tra vượt cấp: vẫn không tạo thẻ; cách ghi "Đã xong" cho cả chủ đề (S3.6) giữ nguyên.
- Không đổi lúc lưu vị trí câu (S3.3) và nội dung màn tổng kết (S3.4).
- Không xử lý trường hợp lưu thất bại vì hết dung lượng bộ nhớ trình duyệt ngoài thông báo "Chưa lưu được kết quả bài này" đã có.

## Capabilities

### New Capabilities
Không có.

### Modified Capabilities
- `review-cards`: ADDED 5 Requirement về lưu cùng nhau (xong lần đầu, làm lại), định nghĩa "đủ thẻ của bài" và lỗi lưu (xong lần đầu, làm lại); MODIFIED
  "Từ đã học xong cho thẻ chiều viết" và "Không lưu được thẻ chiều viết thì vẫn báo viết xong"; REMOVED "Không lưu được thẻ thì bài vẫn xong".

## Open Questions

- [x] **Có tạo bù thẻ cho bài đã "Đã xong" nhưng thiếu thẻ không (người học đã gặp lỗi trước bản sửa)?** → (a) không tạo bù (người thật
  xác nhận 2026-11-30). Lý do: tiến độ không phân biệt được bài tự làm xong với bài xong nhờ vượt cấp / từ trước tính năng thẻ / nhập từ
  sao lưu cũ; S9.1 mới lên `main` từ 2026-11-25 nên ít người bị ảnh hưởng; người học làm lại bài đó thì có thẻ như spec hiện hành.
- [x] **Scenario mang ID nào?** → `S9.1-AC1` cho bài và thẻ chiều nghĩa/nghe, `S9.1-AC2` cho thẻ chiều viết tạo lúc xong bài. Đây là lỗi
  của hành vi AC1/AC2 đã giao, không phải tiêu chí mới, nên không thêm AC3 vào story và không sửa `epics-stories.md` (ba đề xuất, chờ
  người thật xác nhận)
- [x] **Không lưu được thẻ thì bài có còn "Đã xong" không?** → không, ở lần xong đầu tiên bài và thẻ cùng chưa lưu; màn tổng kết hiện
  "Chưa lưu được kết quả bài này" (thông báo đã có của S3.4), bài còn mở để làm lại. Bắt buộc theo yêu cầu "không bao giờ có bài Đã xong
  mà thiếu thẻ"; Requirement cũ "Không lưu được thẻ thì bài vẫn xong" bị REMOVED (ba đề xuất, chờ người thật xác nhận)
- [x] **Làm lại bài đã "Đã xong" mà lưu lỗi thì sao?** → bài vẫn "Đã xong" như trước (không lùi tiến độ), thẻ như trước lần làm lại, màn
  tổng kết hiện "Chưa lưu được kết quả bài này"; thẻ còn thiếu được tạo ở lần xong bài sau lưu được (ba đề xuất, chờ người thật xác nhận)
- [x] **Màn tổng kết có chờ lưu xong mới hiện không?** → không, vẫn hiện ngay khi làm hết bài như hiện nay; chỉ cách lưu đổi (ba đề xuất,
  chờ người thật xác nhận)
- [x] **"Áp dụng cả nhánh placement" nghĩa là gì?** → bài kiểm tra vượt cấp vẫn không tạo thẻ; tải lại ngay sau tổng kết của nó cũng không
  sinh thẻ. Bài được đánh dấu xong nhờ vượt cấp rồi người học tự làm hết được xử lý như làm lại bài đã xong: hoặc có đủ thẻ, hoặc không có
  thẻ nào của bài như trước (ba đề xuất, chờ người thật xác nhận)
- [x] **Sau khi tải lại mà bài chưa "Đã xong", người học mở lại ở câu nào?** → spec chỉ cam kết bài không phải "Đã xong" và mở được để làm;
  câu bắt đầu theo các Requirement đã có của lesson-runner (S3.3), không đổi trong change này (ba đề xuất, chờ người thật xác nhận)
- [x] **(Duyệt vòng 1) Requirement "Làm lại bài đã xong mà lưu lỗi" chỉ nói lỗi lưu thẻ?** → mở rộng thành không lưu được bài hoặc thẻ
  (gồm lỗi ghi tiến độ bài khi làm lại và không nạp được dữ liệu lập thẻ): hiện "Chưa lưu được kết quả bài này", bài giữ "Đã xong", thẻ
  như trước; thêm Scenario "Làm lại bài đã xong mà ghi bài lỗi", đổi tên Scenario cũ thành "…mà lưu thẻ lỗi" (ba đề xuất, chờ người thật
  xác nhận)
- [x] **(Duyệt vòng 1) Scenario "THEN hoặc X / AND hoặc Y" đọc thành X và Y?** → viết lại thành một THEN "kết quả là đúng một trong hai:
  (a) …; (b) …" ở các Scenario tải lại/đóng app ngay và làm lại rồi tải lại ngay
- [x] **(Duyệt vòng 1) "Chờ tới khi lưu xong" không phải hành động người học?** → đổi thành "ở lại màn tổng kết vài giây rồi tải lại";
  Scenario đổi tên "Ở lại màn tổng kết rồi tải lại thì có cả bài xong và thẻ"
- [x] **(Duyệt vòng 1) "Đủ thẻ của bài" là gì?** → các thẻ quy tắc hiện hành cho phép tại thời điểm xong bài (Requirement mới "Đủ thẻ của
  bài khi xong bài", tách riêng cho gọn); lần viết trong bài đã báo viết xong và lưu được, kể cả câu viết là câu cuối, được tính cho thẻ
  chiều viết; lần viết không lưu được thì không (theo Requirement "Không lưu được thẻ chiều viết thì vẫn báo viết xong"). Thêm hai
  Scenario S9.1-AC2 cho hai nhánh này (ba đề xuất, chờ người thật xác nhận)
- [x] **(Duyệt vòng 1) Không nạp được dữ liệu để lập thẻ thì sao?** → tính là không lưu được: bài chưa "Đã xong", không có thẻ mới, hiện
  "Chưa lưu được kết quả bài này"; thêm Scenario "Không nạp được dữ liệu để lập thẻ thì bài chưa xong" (ba đề xuất, chờ người thật xác nhận)
- [x] **(Duyệt vòng 1) Dòng bảng "bài đã xong, chưa có thẻ chiều nghĩa (lưu lỗi, tiến độ cũ)" của spec hiện hành lỗi thời?** → MODIFIED
  Requirement "Từ đã học xong cho thẻ chiều viết": chú thích còn "tiến độ cũ, hoặc làm lại bài đã xong mà lưu lỗi", kết quả "Không, tới lần
  xong bài sau lưu được"
- [x] **(Duyệt vòng 2) Requirement hiện hành "Không lưu được thẻ chiều viết thì vẫn báo viết xong" ghi "MUST NOT hiện thông báo lỗi" không
  giới hạn phạm vi, mâu thuẫn với Requirement mới khi lưu thẻ chiều viết lỗi lúc xong bài?** → MODIFIED Requirement đó: chỉ áp dụng lúc
  viết xong chữ (màn luyện viết hoặc câu viết trong bài); lỗi lưu thẻ (kể cả chiều viết) lúc xong bài theo "Không lưu được thì bài và thẻ
  cùng chưa lưu" / "Làm lại bài đã xong mà lưu lỗi thì giữ nguyên như trước"; lần xong bài tạo bù thẻ chiều viết phải "lưu được". Ba
  Scenario cũ giữ nguyên tên và nội dung. Requirement "Không lưu được thì bài và thẻ cùng chưa lưu" nói rõ "bất kỳ thẻ nào của bài (kể cả
  chiều viết)" và được viết gọn lại để dưới giới hạn độ dài của validate (ba đề xuất, chờ người thật xác nhận)
- [x] **(Duyệt vòng 2) Danh sách dữ liệu cần để lập thẻ thiếu "chữ đã viết"?** → viết thành "mọi dữ liệu cần để lập thẻ, ví dụ thẻ đã có,
  chữ đã viết, danh sách từ của bài, dữ liệu nét chữ" ở spec (hai Requirement lỗi lưu và các Scenario nạp dữ liệu lỗi) và proposal
- [x] **(Duyệt vòng 2) Dòng bảng "làm lại bài đã xong mà lưu lỗi → Không, tới lần xong bài sau lưu được" chưa có Scenario?** → thêm
  Scenario "S9.1-AC2 Làm lại bài đã xong mà lưu lỗi rồi luyện viết thì chưa có thẻ chiều viết" vào MODIFIED "Từ đã học xong cho thẻ chiều
  viết"
- [x] **(Duyệt vòng 2) Scenario "Làm lại bài đã xong mà ghi bài lỗi" chưa nói nhánh không nạp được dữ liệu lập thẻ?** → thêm Scenario riêng
  "S9.1-AC1 Làm lại bài đã xong mà không nạp được dữ liệu để lập thẻ": cùng kết quả (thông báo "Chưa lưu được kết quả bài này", bài vẫn
  "Đã xong", không có thẻ "你好"); Requirement nêu rõ cả lỗi ghi thẻ chiều viết

## Impact

- Code sửa: hàng đợi lưu lúc kết thúc bài ở màn học; use case kết thúc bài và tạo thẻ; thêm một lần ghi gộp tiến độ bài + thẻ trong
  `ProgressStore`. Planner chọn cách gộp.
- Không thêm dependency. Không đổi schema IndexedDB, không đổi định dạng file sao lưu.
- Tầng test: Vitest cho use case (lỗi ghi thẻ thì không có "Đã xong", lỗi ghi tiến độ thì không có thẻ, làm lại bài giữ nguyên tiến độ),
  Vitest cho giao dịch của store (một phần lỗi thì không phần nào được ghi); Playwright cho tải lại ngay khi màn tổng kết hiện.
