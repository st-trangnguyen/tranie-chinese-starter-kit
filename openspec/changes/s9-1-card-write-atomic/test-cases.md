# Test cases: S9.1 Bài xong và thẻ ôn tập được lưu cùng nhau

Bản nháp do `qa` soạn, QA người thật chỉnh khi nghiệm thu.

**Đánh số**: change đã archive `openspec/changes/archive/2026-11-25-s9-1-review-cards/` và e2e `apps/web/e2e/E9/` đã dùng
TC-S9.1-AC1-1…35 và TC-S9.1-AC2-1…27. Change này dùng dải mới: **TC-S9.1-AC1-40** trở đi, **TC-S9.1-AC2-30** trở đi. Mọi
"TC-S9.1-AC1-<1…35>" hay "TC-S9.1-AC2-<1…27>" nhắc trong file này là case của change đã archive.

**Điều kiện đầu chung**

- Dùng lại nguyên các định nghĩa trong `openspec/changes/archive/2026-11-25-s9-1-review-cards/test-cases.md` (mục "Điều kiện đầu
  chung"): **Không có màn hiện thẻ** (e2e đọc danh sách thẻ đã lưu từ phía test; QA chạy tay chỉ kiểm phần người học thấy và đọc kết
  quả e2e cho phần thẻ), **Người học mới**, **"Xong bài"**, **Nạp sẵn**, **Viết xong chữ**, **"Không có mạng"**, và các bài mẫu
  **A (你好, 谢谢)**, **B (人)**, **C (viết 人)**, **H (你好)**, **chủ đề mẫu VC** với **bài VC1 (你好)**, **bài VC2 (人)**.
- **Bài mẫu C' (viết 人 ở câu cuối)** (mới, dev thêm vào bộ bài mẫu cùng PR code, tên người học thấy ghi trong design.md): ít nhất một câu
  về từ "人" (không phải câu viết), rồi **câu cuối** là câu viết chữ "人" (từ "人") trên khung có gợi ý. Không có từ nào khác.
- **Tải lại ngay**: bấm tải lại trang ngay khi màn tổng kết hiện, không chờ, không bấm gì khác trên màn tổng kết. e2e tải lại ngay khi
  thấy màn tổng kết.
- **Đóng app ngay**: đóng tab (chạy tay: hoặc đóng app đã cài) ngay khi màn tổng kết hiện, rồi mở lại app trên cùng trình duyệt, cùng
  địa chỉ. e2e đóng trang rồi mở trang mới trong cùng phiên trình duyệt (giữ dữ liệu).
- **Ở lại màn tổng kết vài giây**: QA chạy tay ở lại màn tổng kết 3 giây rồi mới làm bước tiếp; e2e chờ theo cách dev ghi trong design.md
  (người học không thấy tín hiệu nào).
- **CPU chậm**: e2e giả lập trình duyệt chậm 4 lần (cách làm ghi trong design.md), là điều kiện QA đã tái hiện lỗi 14/15 lần.
- **Giữ việc lưu lại**: chỉ trong e2e, test làm việc lưu lúc kết thúc bài chưa xong được cho tới khi test cho phép (cách làm ghi trong
  design.md). Dùng để chắc chắn tải lại rơi đúng vào lúc đang lưu, thay vì trông vào may rủi.
- **Giả lập lỗi**: chỉ trong e2e, QA chạy tay không tạo được trên bản build. "Bỏ giả lập" = các lần lưu sau chạy bình thường. Các mức:
  - **"lỗi lưu thẻ"**: việc ghi thẻ ôn tập thất bại.
  - **"lỗi ghi tiến độ bài"**: việc ghi tiến độ của bài (bài "Đã xong" ở lần xong đầu, hoặc tiến độ bài khi làm lại) thất bại.
  - **"lỗi nạp dữ liệu lập thẻ: <thẻ đã có | chữ đã viết | danh sách từ | dữ liệu nét chữ>"**: việc đọc đúng loại dữ liệu đó **lúc lập thẻ khi kết
    thúc bài** thất bại; màn học trước đó chạy bình thường. "chữ đã viết" = đọc danh sách chữ người học đã viết xong thất bại.
  - **"lỗi lưu lần viết"**: chỉ việc ghi nhận lần viết xong ở câu viết chữ trong bài thất bại; mọi lần lưu khác của bài thành công.
- **Nạp sẵn tiến độ bài H "Đã xong" không thẻ**: bài mẫu H (你好) "Đã xong", không có thẻ và chữ đã viết nào (như người học đã gặp lỗi
  trước bản sửa). **Nạp sẵn tiến độ bài B "Đã xong" không thẻ**: tương tự với bài mẫu B (人).
- **Nạp sẵn "你好" một phần thẻ**: bài mẫu H (你好) "Đã xong"; chỉ có thẻ "你好" chiều nghĩa ở trạng thái "đã ôn một lần" (trạng thái và
  ngày ôn tiếp theo cụ thể, khác thẻ mới); không có thẻ "你好" chiều nghe.
- **Đủ thẻ của bài** (theo Requirement "Đủ thẻ của bài khi xong bài"): thẻ chiều nghĩa và chiều nghe còn thiếu của mọi từ trong bài; thẻ
  chiều viết đủ điều kiện, kể cả nhờ câu viết trong bài đã lưu được (cả khi là câu cuối); **không** gồm thẻ chiều viết chỉ nhờ lần viết
  không lưu được; thẻ đã có giữ nguyên trạng thái và ngày ôn tiếp theo. Mỗi case ghi rõ danh sách thẻ cụ thể.
- **Hai kết quả hợp lệ** sau khi tải lại / mở lại ở lần xong đầu tiên:
  - **Đủ**: bài đó "Đã xong" trên bản đồ **và** có đủ thẻ của bài như case ghi, thẻ mới đều ở trạng thái "mới".
  - **Chưa lưu**: bài đó không phải "Đã xong" trên bản đồ, mở được để làm (bấm vào bài thì vào màn học), **và** danh sách thẻ rỗng.
  - Mọi kết quả khác là **Fail** (vd bài "Đã xong" mà thiếu thẻ, hoặc bài chưa "Đã xong" mà đã có thẻ).
- **Không tạo bù** (người thật đã chốt): bài đã "Đã xong" mà thiếu thẻ từ trước bản sửa không được tạo bù khi mở app; các case dưới không
  kiểm tạo bù. Case TC-S9.1-AC1-30/31 của change đã archive vẫn còn hiệu lực.

**Cột Tự động**: `e2e` = đưa vào Playwright trong PR code (thao tác thật trên bản build, đọc danh sách thẻ từ phía test). `không` = QA
chạy tay mỗi lần nghiệm thu.

## AC1: Bài xong và thẻ chiều nghĩa, chiều nghe được lưu cùng nhau

| ID | Scenario | Loại | Các bước | Kết quả mong đợi | Tự động |
|---|---|---|---|---|---|
| TC-S9.1-AC1-40 | S9.1-AC1 Tải lại ngay khi màn tổng kết hiện | Chức năng | Người học mới; xong bài mẫu A (你好, 谢谢); tải lại ngay | Đúng một trong hai: **Đủ** (bài mẫu A "Đã xong", danh sách thẻ có đúng 4 thẻ: "你好" nghĩa, "你好" nghe, "谢谢" nghĩa, "谢谢" nghe) hoặc **Chưa lưu** (bài mẫu A không "Đã xong", mở được, danh sách thẻ rỗng) | e2e |
| TC-S9.1-AC1-41 | S9.1-AC1 Tải lại ngay khi màn tổng kết hiện | Biên | Lặp 10 lần, mỗi lần là người học mới, có CPU chậm: xong bài mẫu A (你好, 谢谢); tải lại ngay | Cả 10 lần đều cho **Đủ** (4 thẻ như TC-S9.1-AC1-40) hoặc **Chưa lưu**; không lần nào bài "Đã xong" mà có ít hơn 4 thẻ | e2e |
| TC-S9.1-AC1-42 | S9.1-AC1 Tải lại ngay khi màn tổng kết hiện | Biên | Người học mới; giữ việc lưu lại; xong bài mẫu A (你好, 谢谢); kiểm màn tổng kết; tải lại khi việc lưu vẫn đang bị giữ | Màn tổng kết hiện ngay khi làm hết bài, có điểm, thời gian, số câu sai, dù việc lưu chưa xong. Sau khi tải lại: **Chưa lưu** (bài mẫu A không "Đã xong", mở được, danh sách thẻ rỗng) | e2e |
| TC-S9.1-AC1-43 | S9.1-AC1 Tải lại ngay khi màn tổng kết hiện | Chức năng | QA chạy tay trên bản build, lặp 5 lần (mỗi lần người học mới): xong một bài học thật bất kỳ, tải lại ngay | Màn tổng kết hiện ngay như trước, không có thông báo mới. Sau mỗi lần tải lại: app mở bình thường, không có thông báo lỗi; bài đó "Đã xong", hoặc chưa "Đã xong" và bấm vào thì vào được màn học (phần thẻ xem kết quả TC-S9.1-AC1-40, TC-S9.1-AC1-41) | không |
| TC-S9.1-AC1-44 | S9.1-AC1 Đóng app ngay khi màn tổng kết hiện | Chức năng | Người học mới; xong bài mẫu H (你好); đóng app ngay; mở lại app | Đúng một trong hai: **Đủ** (bài mẫu H "Đã xong", có đúng thẻ "你好" nghĩa và "你好" nghe) hoặc **Chưa lưu** (bài mẫu H không "Đã xong", danh sách thẻ rỗng) | e2e |
| TC-S9.1-AC1-45 | S9.1-AC1 Đóng app ngay khi màn tổng kết hiện | Offline | Người học mới; mở app, tắt mạng; xong bài mẫu H (你好); đóng app ngay; mở lại app khi vẫn không có mạng | Như TC-S9.1-AC1-44: **Đủ** hoặc **Chưa lưu**; app mở được khi không có mạng | e2e |
| TC-S9.1-AC1-46 | S9.1-AC1 Đóng app ngay khi màn tổng kết hiện | Chức năng | QA chạy tay trên bản build đã cài như app (hoặc tab nếu không cài được): người học mới, xong một bài thật, đóng app ngay; mở lại app | App mở bình thường, không có thông báo lỗi; bài đó "Đã xong", hoặc chưa "Đã xong" và vào được màn học (phần thẻ xem kết quả TC-S9.1-AC1-44) | không |
| TC-S9.1-AC1-47 | S9.1-AC1 Ở lại màn tổng kết rồi tải lại thì có cả bài xong và thẻ | Chức năng | Người học mới; xong bài mẫu H (你好); ở lại màn tổng kết vài giây; tải lại trang | Màn tổng kết không có thông báo "Chưa lưu được kết quả bài này". Sau khi tải lại: bài mẫu H "Đã xong"; danh sách thẻ có đúng thẻ "你好" nghĩa và "你好" nghe, cả hai "mới" | e2e |
| TC-S9.1-AC1-48 | S9.1-AC1 Ở lại màn tổng kết rồi tải lại thì có cả bài xong và thẻ | Offline | Như TC-S9.1-AC1-47 nhưng mở app rồi tắt mạng trước khi vào bài, tải lại khi vẫn không có mạng | Như TC-S9.1-AC1-47; không có thông báo lỗi | e2e |
| TC-S9.1-AC1-49 | S9.1-AC1 Tải lại ngay sau tổng kết bài kiểm tra vượt cấp | Chức năng | Người học mới; làm bài kiểm tra vượt cấp của chủ đề mẫu VC, trả lời đúng mọi câu; tải lại ngay | Danh sách thẻ rỗng | e2e |
| TC-S9.1-AC1-50 | S9.1-AC1 Làm lại bài đã xong rồi tải lại ngay | Chức năng | Nạp sẵn tiến độ bài H "Đã xong" không thẻ; làm lại bài mẫu H (你好) hết, không bỏ qua câu nào; tải lại ngay | Bài mẫu H vẫn "Đã xong"; danh sách thẻ hoặc có đúng thẻ "你好" nghĩa và "你好" nghe (cả hai "mới"), hoặc rỗng; không có trường hợp chỉ một trong hai thẻ | e2e |
| TC-S9.1-AC1-51 | S9.1-AC1 Làm lại bài đã xong rồi tải lại ngay | Biên | Lặp 10 lần, có CPU chậm, mỗi lần bắt đầu từ nạp sẵn tiến độ bài H "Đã xong" không thẻ: làm lại bài mẫu H hết; tải lại ngay | Cả 10 lần: bài mẫu H "Đã xong"; thẻ "你好" có đủ cả hai chiều hoặc không có thẻ nào | e2e |
| TC-S9.1-AC1-52 | S9.1-AC1 Làm lại bài đã xong rồi tải lại ngay | Biên | Nạp sẵn "你好" một phần thẻ; giữ việc lưu lại; làm lại bài mẫu H hết; tải lại khi việc lưu vẫn đang bị giữ. Rồi làm lại bài mẫu H hết lần nữa, ở lại màn tổng kết vài giây, tải lại | Sau lần tải lại đầu: bài mẫu H vẫn "Đã xong"; chỉ có thẻ "你好" nghĩa, giữ nguyên trạng thái và ngày ôn tiếp theo như lúc nạp; không có thẻ "你好" nghe. Sau lần hai: thêm thẻ "你好" nghe "mới"; thẻ "你好" nghĩa vẫn như lúc nạp, chỉ một thẻ mỗi chiều | e2e |
| TC-S9.1-AC1-53 | S9.1-AC1 Bài được đánh dấu xong nhờ vượt cấp, làm hết rồi tải lại ngay | Chức năng | Người học mới; làm và đạt bài kiểm tra vượt cấp của chủ đề mẫu VC (mọi bài của chủ đề "Đã xong", chưa có thẻ); mở bài VC1 (你好), làm hết, không bỏ qua câu nào; tải lại ngay | Bài VC1 vẫn "Đã xong"; danh sách thẻ hoặc có đúng thẻ "你好" nghĩa và "你好" nghe (cả hai "mới"), hoặc rỗng; không có thẻ của từ nào khác | e2e |
| TC-S9.1-AC1-54 | S9.1-AC1 Không lưu được thẻ thì bài chưa xong | Chức năng | Người học mới; giả lập lỗi lưu thẻ; xong bài mẫu H (你好) | Màn tổng kết hiện điểm, thời gian, số câu sai và thông báo "Chưa lưu được kết quả bài này". Về bản đồ: bài mẫu H không "Đã xong". Danh sách thẻ rỗng | e2e |
| TC-S9.1-AC1-55 | S9.1-AC1 Không lưu được thẻ thì bài chưa xong | Biên | Tiếp TC-S9.1-AC1-54 (giả lập vẫn bật): tải lại trang | Bài mẫu H vẫn không "Đã xong", bấm vào thì vào được màn học; danh sách thẻ rỗng | e2e |
| TC-S9.1-AC1-56 | S9.1-AC1 Không lưu được bài xong thì không có thẻ | Chức năng | Người học mới; giả lập lỗi ghi tiến độ bài; xong bài mẫu H (你好) | Màn tổng kết hiện thông báo "Chưa lưu được kết quả bài này". Về bản đồ: bài mẫu H không "Đã xong". Danh sách thẻ rỗng (kể cả sau khi tải lại) | e2e |
| TC-S9.1-AC1-57 | S9.1-AC1 Thẻ còn thiếu được tạo ở lần xong bài sau lưu được | Chức năng | Tiếp TC-S9.1-AC1-54: bỏ giả lập; làm lại và xong bài mẫu H (你好), không bỏ qua câu nào | Màn tổng kết không có thông báo "Chưa lưu được kết quả bài này"; bài mẫu H "Đã xong"; có đúng thẻ "你好" nghĩa và "你好" nghe, cả hai "mới" | e2e |
| TC-S9.1-AC1-58 | S9.1-AC1 Thẻ còn thiếu được tạo ở lần xong bài sau lưu được | Biên | Tiếp TC-S9.1-AC1-56 (lỗi ghi tiến độ bài): bỏ giả lập; làm lại và xong bài mẫu H (你好), không bỏ qua câu nào | Như TC-S9.1-AC1-57 | e2e |
| TC-S9.1-AC1-59 | S9.1-AC1 Không nạp được dữ liệu để lập thẻ thì bài chưa xong | Chức năng | Người học mới; giả lập lỗi nạp dữ liệu lập thẻ: thẻ đã có; xong bài mẫu H (你好), không bỏ qua câu nào | Màn tổng kết hiện điểm, thời gian, số câu sai và thông báo "Chưa lưu được kết quả bài này". Về bản đồ: bài mẫu H không "Đã xong", bấm vào thì vào được màn học. Danh sách thẻ rỗng (kể cả sau khi tải lại) | e2e |
| TC-S9.1-AC1-60 | S9.1-AC1 Không nạp được dữ liệu để lập thẻ thì bài chưa xong | Biên | Như TC-S9.1-AC1-59 nhưng giả lập lỗi nạp dữ liệu lập thẻ: danh sách từ | Như TC-S9.1-AC1-59 | e2e |
| TC-S9.1-AC1-61 | S9.1-AC1 Không nạp được dữ liệu để lập thẻ thì bài chưa xong | Biên | Như TC-S9.1-AC1-59 nhưng giả lập lỗi nạp dữ liệu lập thẻ: dữ liệu nét chữ | Như TC-S9.1-AC1-59 | e2e |
| TC-S9.1-AC1-62 | S9.1-AC1 Thẻ còn thiếu được tạo ở lần xong bài sau lưu được | Biên | Tiếp TC-S9.1-AC1-59: bỏ giả lập; làm lại và xong bài mẫu H (你好), không bỏ qua câu nào | Như TC-S9.1-AC1-57 | e2e |
| TC-S9.1-AC1-63 | S9.1-AC1 Làm lại bài đã xong mà lưu thẻ lỗi | Chức năng | Nạp sẵn tiến độ bài H "Đã xong" không thẻ; giả lập lỗi lưu thẻ; làm lại bài mẫu H (你好) hết, không bỏ qua câu nào; rồi tải lại trang | Màn tổng kết hiện thông báo "Chưa lưu được kết quả bài này" và không có thông báo lỗi nào khác. Về bản đồ (cả trước và sau khi tải lại): bài mẫu H vẫn "Đã xong". Danh sách thẻ không có thẻ "你好" nào | e2e |
| TC-S9.1-AC1-64 | S9.1-AC1 Làm lại bài đã xong mà lưu thẻ lỗi | Biên | Nạp sẵn "你好" một phần thẻ; giả lập lỗi lưu thẻ; làm lại bài mẫu H hết | Thông báo "Chưa lưu được kết quả bài này", không thông báo lỗi nào khác; bài mẫu H vẫn "Đã xong"; thẻ "你好" nghĩa giữ nguyên trạng thái và ngày ôn tiếp theo như lúc nạp; không có thẻ "你好" nghe | e2e |
| TC-S9.1-AC1-65 | S9.1-AC1 Làm lại bài đã xong mà lưu thẻ lỗi | Biên | Tiếp TC-S9.1-AC1-63: bỏ giả lập; làm lại bài mẫu H hết | Không có thông báo "Chưa lưu được kết quả bài này"; bài mẫu H "Đã xong"; có đúng thẻ "你好" nghĩa và "你好" nghe, cả hai "mới" | e2e |
| TC-S9.1-AC1-66 | S9.1-AC1 Làm lại bài đã xong mà ghi bài lỗi | Chức năng | Nạp sẵn tiến độ bài H "Đã xong" không thẻ; giả lập lỗi ghi tiến độ bài; làm lại bài mẫu H (你好) hết, không bỏ qua câu nào; rồi tải lại trang | Màn tổng kết hiện thông báo "Chưa lưu được kết quả bài này" và không có thông báo lỗi nào khác. Về bản đồ (cả trước và sau khi tải lại): bài mẫu H vẫn "Đã xong". Danh sách thẻ không có thẻ "你好" nào | e2e |
| TC-S9.1-AC1-67 | S9.1-AC1 Làm lại bài đã xong mà ghi bài lỗi | Biên | Nạp sẵn "你好" một phần thẻ; giả lập lỗi ghi tiến độ bài; làm lại bài mẫu H hết | Thông báo "Chưa lưu được kết quả bài này", không thông báo lỗi nào khác; bài mẫu H vẫn "Đã xong"; thẻ "你好" nghĩa giữ nguyên trạng thái và ngày ôn tiếp theo như lúc nạp; không có thẻ "你好" nghe | e2e |
| TC-S9.1-AC1-68 | S9.1-AC1 Làm lại bài đã xong mà không nạp được dữ liệu để lập thẻ | Chức năng | Nạp sẵn tiến độ bài H "Đã xong" không thẻ; giả lập lỗi nạp dữ liệu lập thẻ: thẻ đã có; làm lại bài mẫu H (你好) hết, không bỏ qua câu nào; rồi tải lại trang | Như TC-S9.1-AC1-66: màn tổng kết hiện "Chưa lưu được kết quả bài này", không thông báo lỗi nào khác; bài mẫu H vẫn "Đã xong" (trước và sau khi tải lại); danh sách thẻ không có thẻ "你好" nào | e2e |
| TC-S9.1-AC1-69 | S9.1-AC1 Không lưu được thẻ thì bài chưa xong | Biên | Lỗi lưu thẻ ở bài có câu viết (thẻ chiều viết cũng lưu lúc xong bài): người học mới (chưa viết chữ nào); giả lập lỗi lưu thẻ; xong bài mẫu C (viết 人): ở câu viết chữ "人" viết đúng hết các nét, làm hết các câu còn lại, không bỏ qua câu nào; rồi tải lại trang | Ở câu viết, màn báo đã viết xong chữ như bình thường, không có thông báo lỗi. Màn tổng kết hiện thông báo "Chưa lưu được kết quả bài này". Về bản đồ (trước và sau khi tải lại): bài mẫu C không "Đã xong", bấm vào thì vào được màn học. Danh sách thẻ rỗng (không có thẻ "人" nào, kể cả chiều viết) | e2e |
| TC-S9.1-AC1-70 | S9.1-AC1 Thẻ còn thiếu được tạo ở lần xong bài sau lưu được | Biên | Tiếp TC-S9.1-AC1-69: bỏ giả lập; làm lại và xong bài mẫu C: ở câu viết chữ "人" viết đúng hết các nét, không bỏ qua câu nào; ở lại màn tổng kết vài giây; tải lại trang | Màn tổng kết không có thông báo "Chưa lưu được kết quả bài này". Bài mẫu C "Đã xong"; danh sách thẻ có đúng 3 thẻ: "人" nghĩa, "人" nghe, "人" viết, cả ba "mới" | e2e |
| TC-S9.1-AC1-71 | S9.1-AC1 Không nạp được dữ liệu để lập thẻ thì bài chưa xong | Biên | Như TC-S9.1-AC1-59 nhưng giả lập lỗi nạp dữ liệu lập thẻ: chữ đã viết | Như TC-S9.1-AC1-59 | e2e |

## AC2: Thẻ chiều viết tạo lúc xong bài được lưu cùng bài

| ID | Scenario | Loại | Các bước | Kết quả mong đợi | Tự động |
|---|---|---|---|---|---|
| TC-S9.1-AC2-30 | S9.1-AC2 Bài có câu viết chữ, tải lại ngay khi màn tổng kết hiện | Chức năng | Người học mới (chưa viết chữ nào); xong bài mẫu C (viết 人): ở câu viết chữ "人" viết đúng hết các nét, làm hết các câu còn lại, không bỏ qua câu nào; tải lại ngay | Đúng một trong hai: **Đủ** (bài mẫu C "Đã xong", danh sách thẻ có đúng 3 thẻ: "人" nghĩa, "人" nghe, "人" viết) hoặc **Chưa lưu** (bài mẫu C không "Đã xong", danh sách thẻ rỗng) | e2e |
| TC-S9.1-AC2-31 | S9.1-AC2 Bài có câu viết chữ, tải lại ngay khi màn tổng kết hiện | Biên | Lặp 10 lần, mỗi lần người học mới, có CPU chậm: như TC-S9.1-AC2-30 | Cả 10 lần đều cho **Đủ** (3 thẻ) hoặc **Chưa lưu**; không lần nào bài "Đã xong" mà thiếu thẻ "人" viết hay thẻ nào khác | e2e |
| TC-S9.1-AC2-32 | S9.1-AC2 Bài có câu viết chữ, tải lại ngay khi màn tổng kết hiện | Biên | Người học mới; giữ việc lưu lại; xong bài mẫu C như TC-S9.1-AC2-30; tải lại khi việc lưu vẫn đang bị giữ | Màn tổng kết hiện ngay khi làm hết bài. Sau khi tải lại: **Chưa lưu** (bài mẫu C không "Đã xong", mở được, danh sách thẻ rỗng) | e2e |
| TC-S9.1-AC2-33 | S9.1-AC2 Bài có câu viết chữ, tải lại ngay khi màn tổng kết hiện | Biên | Như TC-S9.1-AC2-30 nhưng ở lại màn tổng kết vài giây rồi mới tải lại | Bài mẫu C "Đã xong"; đúng 3 thẻ "人" nghĩa, nghe, viết, cả ba "mới" | e2e |
| TC-S9.1-AC2-34 | S9.1-AC2 Bài có câu viết chữ, tải lại ngay khi màn tổng kết hiện | Offline | Như TC-S9.1-AC2-30 nhưng mở app rồi tắt mạng trước khi vào bài, tải lại khi vẫn không có mạng | Như TC-S9.1-AC2-30: **Đủ** hoặc **Chưa lưu**; app mở được khi không có mạng | e2e |
| TC-S9.1-AC2-35 | S9.1-AC2 Câu viết là câu cuối của bài thì vẫn có thẻ chiều viết | Chức năng | Người học mới (chưa viết chữ nào); xong bài mẫu C' (viết 人 ở câu cuối): làm các câu đầu, ở câu cuối viết đúng hết các nét chữ "人", không bỏ qua câu nào; ở lại màn tổng kết vài giây; tải lại trang | Màn tổng kết không có thông báo "Chưa lưu được kết quả bài này". Sau khi tải lại: bài mẫu C' "Đã xong"; danh sách thẻ có đúng 3 thẻ: "人" nghĩa, "人" nghe, "人" viết, cả ba "mới" | e2e |
| TC-S9.1-AC2-36 | S9.1-AC2 Câu viết là câu cuối của bài thì vẫn có thẻ chiều viết | Biên | Lặp 10 lần, mỗi lần người học mới, có CPU chậm: xong bài mẫu C' như TC-S9.1-AC2-35; tải lại ngay | Cả 10 lần đều cho **Đủ** (bài mẫu C' "Đã xong", đúng 3 thẻ "人" nghĩa, nghe, viết) hoặc **Chưa lưu** (bài mẫu C' không "Đã xong", danh sách thẻ rỗng); không lần nào bài "Đã xong" mà thiếu thẻ "人" viết | e2e |
| TC-S9.1-AC2-37 | S9.1-AC2 Lần viết trong bài không lưu được thì bài xong không có thẻ chiều viết | Chức năng | Người học mới (chưa viết chữ nào); giả lập lỗi lưu lần viết; xong bài mẫu C (viết 人): ở câu viết chữ "人" viết đúng hết các nét, làm hết các câu còn lại, không bỏ qua câu nào; ở lại màn tổng kết vài giây; tải lại trang | Ở câu viết, màn báo đã viết xong chữ như bình thường, không có thông báo lỗi. Màn tổng kết không có thông báo "Chưa lưu được kết quả bài này". Sau khi tải lại: bài mẫu C "Đã xong"; danh sách thẻ có đúng 2 thẻ "人" nghĩa và "人" nghe ("mới"), không có thẻ "人" viết | e2e |
| TC-S9.1-AC2-38 | S9.1-AC2 Lần viết trong bài không lưu được thì bài xong không có thẻ chiều viết | Biên | Như TC-S9.1-AC2-37 nhưng với bài mẫu C' (câu viết là câu cuối) | Như TC-S9.1-AC2-37 (với bài mẫu C') | e2e |
| TC-S9.1-AC2-39 | S9.1-AC2 Bài được mở nhờ kiểm tra vượt cấp không đủ để tạo thẻ chiều viết | Chức năng | Dùng lại case TC-S9.1-AC2-16 của change đã archive, không mở test e2e mới (test e2e mang tên TC-S9.1-AC2-16 giữ nguyên, phải còn pass): người học mới; đạt bài kiểm tra vượt cấp của chủ đề mẫu VC (bài VC2 "Đã xong", chưa làm); luyện viết xong chữ "人" | Danh sách thẻ không có thẻ nào của "人" | e2e |
| TC-S9.1-AC2-40 | S9.1-AC2 Làm lại bài đã xong mà lưu lỗi rồi luyện viết thì chưa có thẻ chiều viết | Chức năng | Nạp sẵn tiến độ bài B "Đã xong" không thẻ; giả lập lỗi lưu thẻ; làm lại bài mẫu B (人, không có câu viết chữ) hết, không bỏ qua câu nào; bỏ giả lập; mở luyện viết chữ "人" trên khung có gợi ý, viết đúng hết các nét (lần viết này lưu được); kiểm danh sách thẻ; rồi làm lại bài mẫu B hết, ở lại màn tổng kết vài giây, tải lại | Sau lần làm lại đầu: thông báo "Chưa lưu được kết quả bài này", bài mẫu B vẫn "Đã xong". Sau khi luyện viết: danh sách thẻ không có thẻ nào của "人". Sau lần làm lại hai: bài mẫu B "Đã xong"; đúng 3 thẻ "人" nghĩa, nghe, viết, cả ba "mới" | e2e |

## Tầng test theo Scenario (dev kiểm thêm, theo `spec-driven.md` §4)

| Scenario | Tầng thấp nhất | Ghi chú |
|---|---|---|
| AC1: Tải lại ngay…, Đóng app ngay…, Ở lại màn tổng kết rồi tải lại…; AC2: Bài có câu viết chữ… | Vitest lần ghi gộp của nơi lưu tiến độ (một phần lỗi thì không phần nào được ghi) + Playwright tải lại / đóng trang | Bài "Đã xong" và thẻ trong cùng một lần ghi |
| AC2: Câu viết là câu cuối…, Lần viết trong bài không lưu được… | Vitest use case kết thúc bài (lần viết đã lưu được tính, kể cả câu cuối; lần viết lỗi lưu không tính) + Playwright | Thẻ chiều viết theo "Đủ thẻ của bài" |
| AC1: Làm lại bài đã xong…, Bài được đánh dấu xong nhờ vượt cấp… | Vitest use case kết thúc bài | Bài vẫn "Đã xong"; thẻ cũ giữ nguyên trạng thái, ngày ôn |
| AC1: Tải lại ngay sau tổng kết bài kiểm tra vượt cấp | Vitest use case | Bài kiểm tra không tạo thẻ |
| AC1: Không lưu được thẻ…, Không lưu được bài xong…, Không nạp được dữ liệu để lập thẻ…, Thẻ còn thiếu…, Làm lại bài đã xong mà lưu thẻ lỗi / ghi bài lỗi / không nạp được dữ liệu để lập thẻ | Vitest use case (lỗi ghi thẻ thì không có "Đã xong", lỗi ghi bài thì không có thẻ, lỗi nạp dữ liệu thì không ghi gì) + Vitest/Testing Library hook màn học | Màn tổng kết vẫn hiện, kèm "Chưa lưu được kết quả bài này"; làm lại bài đã xong thì không lùi tiến độ |
| AC2: Bài được mở nhờ kiểm tra vượt cấp không đủ…, Làm lại bài đã xong mà lưu lỗi rồi luyện viết… | Vitest quy tắc "từ đã học xong" | Dòng bảng "làm lại bài đã xong mà lưu lỗi" → chưa học xong |

## Case của change đã archive bị thay hoặc lỗi thời

PR code phải **thay hoặc xoá** các test e2e sau (đang đặt tên theo ID của change đã archive), vì Requirement tương ứng bị REMOVED hoặc
hành vi đổi:

- **TC-S9.1-AC1-16** ("Không lưu được thẻ thì bài vẫn xong"): Requirement bị REMOVED. Test e2e cùng tên trong
  `apps/web/e2e/E9/s9.1-review-cards-errors.spec.ts` đang kỳ vọng bài mẫu H "Đã xong" và không có thông báo lỗi khi lỗi lưu thẻ, sẽ fail
  với hành vi mới. Thay bằng TC-S9.1-AC1-54 (và TC-S9.1-AC1-55).
- **TC-S9.1-AC1-17** ("Thẻ còn thiếu được tạo ở lần xong bài sau"): bắt đầu từ trạng thái của TC-S9.1-AC1-16 (bài "Đã xong" không thẻ),
  trạng thái này không còn xảy ra ở lần xong đầu. Test e2e cùng tên trong `s9.1-review-cards-errors.spec.ts` thay bằng TC-S9.1-AC1-57.
- Dòng tầng test "AC1: Không lưu được thẻ…, Thẻ còn thiếu…" của file archive (ghi chú "Màn tổng kết vẫn hiện, không lỗi") lỗi thời; dùng
  bảng tầng test ở trên. Test Vitest/Testing Library nào đang kỳ vọng "không lỗi, bài vẫn xong" khi lỗi lưu thẻ lúc kết thúc bài cũng
  phải sửa theo TC-S9.1-AC1-54.

Còn hiệu lực, giữ nguyên (lỗi lưu khi **luyện viết**, không phải lúc kết thúc bài): TC-S9.1-AC2-12, AC2-20, AC2-21, AC2-22 trong
`s9.1-review-cards-errors.spec.ts`. Nếu PR code đổi cách giả lập lỗi lưu thẻ dùng chung với các test này, các test đó vẫn phải pass. Mọi
case khác của change đã archive còn hiệu lực.

Không có case A11y, Mobile 375, Sáng/Tối riêng: change không đổi giao diện; màn tổng kết và thông báo "Chưa lưu được kết quả bài này" là
của S3.4, đã có case ở change đó. TC-S9.1-AC1-43 và TC-S9.1-AC1-46 kiểm màn cũ không đổi trên bản build.
