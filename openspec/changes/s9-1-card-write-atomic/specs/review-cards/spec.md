## ADDED Requirements

### Requirement: Bài xong và thẻ ôn tập được lưu cùng nhau
Khi người học xong một bài học thường chưa "Đã xong", hệ thống MUST lưu trạng thái "Đã xong" của bài và các thẻ ôn tập của bài cùng nhau.
Tải lại trang hoặc đóng app ở bất kỳ lúc nào, kết quả SHALL là đúng một trong hai: bài "Đã xong" và có đủ thẻ của bài; hoặc bài chưa "Đã
xong", không có thẻ mới và mở lại làm được. Màn tổng kết vẫn hiện ngay khi làm hết bài, không chờ lưu xong.

#### Scenario: S9.1-AC1 Tải lại ngay khi màn tổng kết hiện
- **WHEN** người học chưa có thẻ nào, làm hết bài học có từ "你好" và "谢谢" lần đầu, không bỏ qua câu nào, và tải lại trang ngay khi màn
  tổng kết hiện
- **THEN** kết quả là đúng một trong hai: (a) bài đó là "Đã xong" trên bản đồ và danh sách thẻ ôn tập có đúng 4 thẻ: "你好" và "谢谢", mỗi
  từ chiều nghĩa và chiều nghe; (b) bài đó không phải "Đã xong" trên bản đồ, mở được để làm, và danh sách thẻ ôn tập không có thẻ nào

#### Scenario: S9.1-AC1 Đóng app ngay khi màn tổng kết hiện
- **WHEN** người học chưa có thẻ nào, làm hết bài học có từ "你好" lần đầu, không bỏ qua câu nào, đóng app ngay khi màn tổng kết hiện rồi
  mở lại app
- **THEN** kết quả là đúng một trong hai: (a) bài đó là "Đã xong" và danh sách thẻ ôn tập có thẻ "你好" chiều nghĩa và chiều nghe; (b) bài
  đó không phải "Đã xong" và danh sách thẻ ôn tập không có thẻ nào

#### Scenario: S9.1-AC1 Ở lại màn tổng kết rồi tải lại thì có cả bài xong và thẻ
- **WHEN** người học chưa có thẻ nào, làm hết bài học có từ "你好" lần đầu, không bỏ qua câu nào, ở lại màn tổng kết vài giây rồi tải lại
  trang
- **THEN** bài đó là "Đã xong" trên bản đồ
- **AND** danh sách thẻ ôn tập có thẻ "你好" chiều nghĩa và chiều nghe ở trạng thái "mới"

#### Scenario: S9.1-AC2 Bài có câu viết chữ, tải lại ngay khi màn tổng kết hiện
- **WHEN** người học mới, chưa có thẻ nào, chưa từng viết chữ nào, làm hết bài học có câu viết chữ "人" (từ "人") lần đầu, viết đúng hết
  các nét ở câu đó, không bỏ qua câu nào, và tải lại trang ngay khi màn tổng kết hiện
- **THEN** kết quả là đúng một trong hai: (a) bài đó là "Đã xong" và danh sách thẻ ôn tập có thẻ "人" chiều nghĩa, chiều nghe và chiều
  viết; (b) bài đó không phải "Đã xong" và danh sách thẻ ôn tập không có thẻ nào

#### Scenario: S9.1-AC1 Tải lại ngay sau tổng kết bài kiểm tra vượt cấp
- **WHEN** người học chưa có thẻ nào, làm bài kiểm tra vượt cấp của một chủ đề, trả lời đúng mọi câu, và tải lại trang ngay khi màn tổng
  kết hiện
- **THEN** danh sách thẻ ôn tập không có thẻ nào

### Requirement: Đủ thẻ của bài khi xong bài
Hệ thống SHALL coi "đủ thẻ của bài" là mọi thẻ quy tắc hiện hành cho phép tạo lúc xong bài:

| Thẻ | Tính? |
|---|---|
| Chiều nghĩa, chiều nghe còn thiếu của từ trong bài | Có |
| Chiều viết đủ điều kiện, kể cả nhờ câu viết trong bài đã lưu được (cả câu cuối) | Có |
| Chiều viết chỉ nhờ lần viết trong bài không lưu được | Không |
| Thẻ đã có | Không, giữ nguyên |

#### Scenario: S9.1-AC2 Câu viết là câu cuối của bài thì vẫn có thẻ chiều viết
- **WHEN** người học mới, chưa có thẻ nào, chưa từng viết chữ nào, làm hết bài học có từ "人" mà câu cuối là câu viết chữ "人", viết đúng
  hết các nét ở câu đó, không bỏ qua câu nào, ở lại màn tổng kết vài giây rồi tải lại trang
- **THEN** bài đó là "Đã xong" trên bản đồ
- **AND** danh sách thẻ ôn tập có thẻ "人" chiều nghĩa, chiều nghe và chiều viết, cả ba ở trạng thái "mới"

#### Scenario: S9.1-AC2 Lần viết trong bài không lưu được thì bài xong không có thẻ chiều viết
- **WHEN** người học mới, chưa có thẻ nào, chưa từng viết chữ nào, làm hết bài học có câu viết chữ "人" (từ "人"), viết đúng hết các nét ở
  câu đó nhưng lưu lần viết bị lỗi, mọi lần lưu khác của bài thành công, không bỏ qua câu nào, ở lại màn tổng kết vài giây rồi tải lại trang
- **THEN** màn tổng kết không hiện thông báo "Chưa lưu được kết quả bài này"
- **AND** bài đó là "Đã xong" trên bản đồ
- **AND** danh sách thẻ ôn tập có thẻ "人" chiều nghĩa và chiều nghe, không có thẻ "人" chiều viết

### Requirement: Làm lại bài đã xong thì thẻ được lưu trọn vẹn
Khi người học làm lại hết một bài học thường đã "Đã xong" (kể cả bài được đánh dấu xong nhờ kiểm tra vượt cấp), bài SHALL vẫn "Đã xong"
và tải lại hoặc đóng app ở bất kỳ lúc nào thì MUST có đủ thẻ còn thiếu của bài, hoặc thẻ như trước lần làm lại, không có trường hợp chỉ
có một phần thẻ.

#### Scenario: S9.1-AC1 Làm lại bài đã xong rồi tải lại ngay
- **WHEN** bài học có từ "你好" đã "Đã xong" nhưng chưa có thẻ "你好" nào, người học làm lại bài đó hết, không bỏ qua câu nào, và tải lại
  trang ngay khi màn tổng kết hiện
- **THEN** bài đó vẫn là "Đã xong" trên bản đồ
- **AND** kết quả là đúng một trong hai: (a) danh sách thẻ ôn tập có cả thẻ "你好" chiều nghĩa và chiều nghe; (b) danh sách thẻ ôn tập
  không có thẻ "你好" nào

#### Scenario: S9.1-AC1 Bài được đánh dấu xong nhờ vượt cấp, làm hết rồi tải lại ngay
- **WHEN** các bài của một chủ đề được đánh dấu "Đã xong" nhờ kiểm tra vượt cấp, người học chưa có thẻ nào, mở một bài trong đó có từ
  "你好", làm hết, không bỏ qua câu nào, và tải lại trang ngay khi màn tổng kết hiện
- **THEN** bài đó vẫn là "Đã xong" trên bản đồ
- **AND** kết quả là đúng một trong hai: (a) danh sách thẻ ôn tập có cả thẻ "你好" chiều nghĩa và chiều nghe; (b) danh sách thẻ ôn tập
  không có thẻ nào

### Requirement: Không lưu được thì bài và thẻ cùng chưa lưu
Khi xong lần đầu một bài học thường mà không lưu được bài "Đã xong" hoặc bất kỳ thẻ nào của bài (kể cả chiều viết), hệ thống MUST NOT
lưu phần còn lại: bài chưa "Đã xong", không có thẻ mới; màn tổng kết SHALL vẫn hiện, kèm "Chưa lưu được kết quả bài này". Không nạp được
mọi dữ liệu cần để lập thẻ, ví dụ thẻ đã có, chữ đã viết, danh sách từ của bài, dữ liệu nét chữ, cũng tính là không lưu được. Thẻ còn
thiếu MUST được tạo ở lần xong bài sau lưu được.

#### Scenario: S9.1-AC1 Không lưu được thẻ thì bài chưa xong
- **WHEN** người học chưa có thẻ nào, làm hết bài học có từ "你好" lần đầu, không bỏ qua câu nào, nhưng lưu thẻ ôn tập bị lỗi
- **THEN** màn tổng kết vẫn hiện điểm, thời gian, số câu sai và thông báo "Chưa lưu được kết quả bài này"
- **AND** trên bản đồ bài đó không phải "Đã xong"
- **AND** danh sách thẻ ôn tập không có thẻ nào

#### Scenario: S9.1-AC1 Không lưu được bài xong thì không có thẻ
- **WHEN** người học chưa có thẻ nào, làm hết bài học có từ "你好" lần đầu, không bỏ qua câu nào, nhưng ghi bài "Đã xong" bị lỗi
- **THEN** màn tổng kết hiện thông báo "Chưa lưu được kết quả bài này"
- **AND** trên bản đồ bài đó không phải "Đã xong"
- **AND** danh sách thẻ ôn tập không có thẻ nào

#### Scenario: S9.1-AC1 Không nạp được dữ liệu để lập thẻ thì bài chưa xong
- **WHEN** người học chưa có thẻ nào, làm hết bài học có từ "你好" lần đầu, không bỏ qua câu nào, nhưng đọc dữ liệu cần để lập thẻ (thẻ đã có,
  chữ đã viết, danh sách từ của bài, hoặc dữ liệu nét chữ) bị lỗi
- **THEN** màn tổng kết hiện thông báo "Chưa lưu được kết quả bài này"
- **AND** trên bản đồ bài đó không phải "Đã xong"
- **AND** danh sách thẻ ôn tập không có thẻ nào

#### Scenario: S9.1-AC1 Thẻ còn thiếu được tạo ở lần xong bài sau lưu được
- **WHEN** lần trước làm hết bài học có từ "你好" mà lưu bị lỗi, người học làm lại và xong bài đó, không bỏ qua câu nào, lần này lưu được
- **THEN** bài đó là "Đã xong" trên bản đồ
- **AND** danh sách thẻ ôn tập có thẻ "你好" chiều nghĩa và chiều nghe ở trạng thái "mới"

### Requirement: Làm lại bài đã xong mà lưu lỗi thì giữ nguyên như trước
Khi người học làm lại hết một bài đã "Đã xong" mà không lưu được bài hoặc thẻ ôn tập (gồm lỗi ghi tiến độ của bài, lỗi ghi thẻ kể cả thẻ
chiều viết, và không nạp được mọi dữ liệu cần để lập thẻ, ví dụ thẻ đã có, chữ đã viết, danh sách từ của bài, dữ liệu nét chữ), hệ thống SHALL giữ bài "Đã xong", giữ thẻ như trước lần làm lại, hiện thông báo "Chưa lưu được kết quả
bài này" trên màn tổng kết, và MUST NOT hiện thông báo lỗi nào khác.

#### Scenario: S9.1-AC1 Làm lại bài đã xong mà lưu thẻ lỗi
- **WHEN** bài học có từ "你好" đã "Đã xong" nhưng chưa có thẻ "你好" nào, người học làm lại bài đó hết, không bỏ qua câu nào, nhưng lưu
  thẻ ôn tập bị lỗi
- **THEN** màn tổng kết hiện thông báo "Chưa lưu được kết quả bài này"
- **AND** trên bản đồ bài đó vẫn là "Đã xong"
- **AND** danh sách thẻ ôn tập không có thẻ "你好" nào

#### Scenario: S9.1-AC1 Làm lại bài đã xong mà ghi bài lỗi
- **WHEN** bài học có từ "你好" đã "Đã xong" nhưng chưa có thẻ "你好" nào, người học làm lại bài đó hết, không bỏ qua câu nào, nhưng ghi
  tiến độ của bài bị lỗi
- **THEN** màn tổng kết hiện thông báo "Chưa lưu được kết quả bài này"
- **AND** trên bản đồ bài đó vẫn là "Đã xong"
- **AND** danh sách thẻ ôn tập không có thẻ "你好" nào

#### Scenario: S9.1-AC1 Làm lại bài đã xong mà không nạp được dữ liệu để lập thẻ
- **WHEN** bài học có từ "你好" đã "Đã xong" nhưng chưa có thẻ "你好" nào, người học làm lại bài đó hết, không bỏ qua câu nào, nhưng đọc
  dữ liệu cần để lập thẻ (thẻ đã có, chữ đã viết, danh sách từ của bài, hoặc dữ liệu nét chữ) bị lỗi
- **THEN** màn tổng kết hiện thông báo "Chưa lưu được kết quả bài này"
- **AND** trên bản đồ bài đó vẫn là "Đã xong"
- **AND** danh sách thẻ ôn tập không có thẻ "你好" nào

## MODIFIED Requirements

### Requirement: Từ đã học xong cho thẻ chiều viết
Hệ thống SHALL coi một từ là đã học xong (điều kiện thứ nhất của thẻ chiều viết) theo bảng sau:

| Tình huống của từ | Đã học xong? |
|---|---|
| Đã có thẻ chiều nghĩa | Có |
| Đang làm xong bài học thường chứa từ | Có |
| Chỉ ở bài được đánh dấu xong nhờ vượt cấp, chưa làm | Không |
| Bài chứa từ đã xong, chưa có thẻ chiều nghĩa (tiến độ cũ, hoặc làm lại bài đã xong mà lưu lỗi) | Không, tới lần xong bài sau lưu được |

#### Scenario: S9.1-AC2 Bài được mở nhờ kiểm tra vượt cấp không đủ để tạo thẻ chiều viết
- **WHEN** bài có từ "人" chỉ được đánh dấu "Đã xong" nhờ kiểm tra vượt cấp, người học chưa làm bài đó, rồi luyện viết xong chữ "人"
- **THEN** danh sách thẻ ôn tập không có thẻ nào của "人"

#### Scenario: S9.1-AC2 Làm lại bài đã xong mà lưu lỗi rồi luyện viết thì chưa có thẻ chiều viết
- **WHEN** bài học có từ "人" (không có câu viết chữ) đã "Đã xong" nhưng chưa có thẻ "人" nào, người học làm lại bài đó hết, không bỏ qua
  câu nào, nhưng lưu bị lỗi (màn tổng kết hiện "Chưa lưu được kết quả bài này"); sau đó người học luyện viết xong chữ "人" trên khung có gợi
  ý và lần viết này lưu được
- **THEN** danh sách thẻ ôn tập không có thẻ nào của "人"

### Requirement: Không lưu được thẻ chiều viết thì vẫn báo viết xong
Khi người học viết xong một chữ (ở màn luyện viết hoặc ở câu viết trong bài) mà không lưu được lần viết hoặc thẻ chiều viết, hệ thống
SHALL vẫn báo đã viết xong chữ như bình thường và MUST NOT hiện thông báo lỗi lúc đó. Requirement này chỉ áp dụng lúc viết xong chữ; lỗi
lưu thẻ (kể cả thẻ chiều viết) lúc xong bài theo Requirement "Không lưu được thì bài và thẻ cùng chưa lưu" và "Làm lại bài đã xong mà lưu
lỗi thì giữ nguyên như trước". Thẻ chiều viết còn thiếu MUST được tạo ở lần kế tiếp có một trong hai việc sau, nếu lúc đó đủ hai điều
kiện: người học viết xong một chữ của từ trên khung có gợi ý, hoặc người học làm xong một bài học chứa từ mà lưu được. Lần viết không lưu
được thì không được tính; người học cần viết xong chữ đó thêm một lần.

#### Scenario: S9.1-AC2 Viết xong chữ vẫn báo xong khi không lưu được
- **WHEN** người học đã làm xong bài học có từ "人" (nên đã có thẻ "人" chiều nghĩa và chiều nghe), viết xong chữ "人" nhưng lưu bị lỗi
- **THEN** màn vẫn báo đã viết xong chữ như bình thường, không có thông báo lỗi
- **AND** danh sách thẻ ôn tập không có thẻ "人" chiều viết

#### Scenario: S9.1-AC2 Thẻ chiều viết còn thiếu được tạo ở lần viết xong sau
- **WHEN** lần viết xong chữ "人" trước bị lỗi lưu, người học (đã có thẻ "人" chiều nghĩa và chiều nghe) viết xong chữ "人" thêm một lần và lần
  này lưu được
- **THEN** danh sách thẻ ôn tập có thẻ "人" chiều viết ở trạng thái "mới"

#### Scenario: S9.1-AC2 Thẻ chiều viết còn thiếu được tạo ở lần xong bài sau
- **WHEN** chữ "人" đã được ghi nhận viết xong, từ "人" đã có thẻ chiều nghĩa và chiều nghe, nhưng lưu thẻ "人" chiều viết bị lỗi; sau đó người
  học làm lại và xong bài học có từ "人", lần này lưu được
- **THEN** danh sách thẻ ôn tập có thẻ "人" chiều viết ở trạng thái "mới"

## REMOVED Requirements

### Requirement: Không lưu được thẻ thì bài vẫn xong
**Reason**: Cho bài thành "Đã xong" khi thẻ chưa lưu được chính là trạng thái lỗi cần loại bỏ (bài xong mà thiếu thẻ, không được tạo bù).
**Migration**: Thay bằng Requirement "Không lưu được thì bài và thẻ cùng chưa lưu": lần xong đầu tiên lưu lỗi thì bài chưa "Đã xong" và màn
tổng kết hiện "Chưa lưu được kết quả bài này"; thẻ còn thiếu vẫn được tạo ở lần xong bài sau lưu được.
