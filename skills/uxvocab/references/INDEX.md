# Index: UI/UX design vocabulary

32 terms (glossary v0). Search this table (or run `node scripts/lookup.mjs "<user sentence>"`), then open the term file.

| id | term | category | typical user phrasing | file |
|---|---|---|---|---|
| `debounce` | Debounce | interaction | "gõ tìm kiếm mỗi chữ lại tải lại một lần"; "ô tìm kiếm giật, gõ không kịp"; "search reloads on every keystroke" | [terms/debounce.md](terms/debounce.md) |
| `optimistic-ui` | Optimistic UI | feedback | "bấm thích phải chờ một lúc mới đổi màu"; "app phản hồi chậm dù mạng nhanh"; "the like button takes a second to respond" | [terms/optimistic-ui.md](terms/optimistic-ui.md) |
| `skeleton-screen` | Skeleton screen | feedback | "lúc tải trang trắng xoá"; "nội dung hiện ra cái bụp, giật mắt"; "the page is blank while loading" | [terms/skeleton-screen.md](terms/skeleton-screen.md) |
| `toast` | Toast notification | feedback | "lưu xong không thấy báo gì"; "thông báo hiện lên rồi tắt nhanh quá chưa kịp đọc"; "no confirmation after saving" | [terms/toast.md](terms/toast.md) |
| `tooltip` | Tooltip | interaction | "di chuột vào icon không biết nút làm gì"; "chú thích bật lên ngay làm rối mắt"; "I don't know what this icon does" | [terms/tooltip.md](terms/tooltip.md) |
| `modal-dialog` | Modal dialog | interaction | "mở popup mà trang phía sau vẫn cuộn được"; "popup không tắt được bằng phím Esc"; "the page behind the popup still scrolls" | [terms/modal-dialog.md](terms/modal-dialog.md) |
| `focus-indicator` | Focus indicator | accessibility | "bấm Tab không biết đang ở nút nào"; "bỏ cái viền xanh khi bấm nút đi"; "I can't see where I am when tabbing" | [terms/focus-indicator.md](terms/focus-indicator.md) |
| `undo` | Undo | interaction | "lỡ tay xoá là mất luôn"; "xoá nhầm không lấy lại được"; "I deleted it by accident and can't get it back" | [terms/undo.md](terms/undo.md) |
| `autosave` | Autosave | interaction | "đang gõ lỡ tải lại trang mất hết"; "mất mạng là mất bài đang viết"; "I lost everything when the page reloaded" | [terms/autosave.md](terms/autosave.md) |
| `layout-shift` | Layout shift | performance | "đang đọc thì chữ bị đẩy xuống"; "định bấm nút thì nó nhảy chỗ khác"; "the text jumps while I'm reading" | [terms/layout-shift.md](terms/layout-shift.md) |
| `reduced-motion` | Reduced motion | accessibility | "hiệu ứng chuyển trang làm chóng mặt"; "muốn tắt bớt animation cho người dễ say"; "the animations make me dizzy" | [terms/reduced-motion.md](terms/reduced-motion.md) |
| `touch-target-size` | Touch target size | accessibility | "nút nhỏ quá bấm trên điện thoại hay trượt"; "hay bấm nhầm sang nút bên cạnh"; "the buttons are too small to tap" | [terms/touch-target-size.md](terms/touch-target-size.md) |
| `whitespace` | White space | layout | "giao diện chật chội, các thứ dính vào nhau"; "nhìn bị ngợp, thiếu chỗ thở"; "everything is crammed together" | [terms/whitespace.md](terms/whitespace.md) |
| `leading` | Line height | typography | "đọc mệt, các dòng dính sát nhau"; "đoạn văn dài khó đọc"; "the text is hard to read" | [terms/leading.md](terms/leading.md) |
| `color-contrast` | Contrast ratio | accessibility | "chữ xám nhạt trên nền trắng khó đọc"; "ra ngoài nắng không đọc được"; "the grey text is hard to read" | [terms/color-contrast.md](terms/color-contrast.md) |
| `responsive-design` | Responsive design | layout | "mở trên điện thoại bị vỡ giao diện"; "phải phóng to mới đọc được trên điện thoại"; "the site breaks on my phone" | [terms/responsive-design.md](terms/responsive-design.md) |
| `type-scale` | Type scale | typography | "chữ chỗ to chỗ nhỏ lung tung"; "tiêu đề với chữ thường nhìn không ăn nhập"; "font sizes are all over the place" | [terms/type-scale.md](terms/type-scale.md) |
| `line-length` | Line length | typography | "đọc bài dài mỏi mắt quá"; "chữ chạy tràn hết màn hình"; "reading long text is tiring" | [terms/line-length.md](terms/line-length.md) |
| `letter-spacing` | Letter spacing | typography | "chữ in hoa ở menu dính vào nhau"; "tiêu đề to mà chữ thưa thớt"; "the all-caps labels look cramped" | [terms/letter-spacing.md](terms/letter-spacing.md) |
| `typographic-alignment` | Typographic alignment | typography | "chỗ nào cũng căn giữa nhìn lơ lửng"; "đọc đoạn văn căn giữa khó theo dõi"; "everything is centered and floating" | [terms/typographic-alignment.md](terms/typographic-alignment.md) |
| `grid-system` | Grid system | layout | "các khối lệch nhau một chút nhìn khó chịu"; "bố cục lộn xộn không thẳng hàng"; "things don't line up" | [terms/grid-system.md](terms/grid-system.md) |
| `color-scheme` | Color scheme | color | "màu mè quá"; "nhìn như cầu vồng"; "too many colors" | [terms/color-scheme.md](terms/color-scheme.md) |
| `tint-shade` | Tint and shade | color | "muốn có nền nhạt hơn mà thêm màu khác vào nhìn lạc tông"; "hover đổi sang màu khác hẳn"; "the hover color doesn't match" | [terms/tint-shade.md](terms/tint-shade.md) |
| `design-system` | Design system | system | "nút chỗ này bo tròn chỗ kia vuông"; "mỗi trang một kiểu"; "every page looks different" | [terms/design-system.md](terms/design-system.md) |
| `design-token` | Design token | system | "muốn đổi màu chủ đạo mà phải sửa cả trăm chỗ"; "khoảng cách mỗi chỗ một số lẻ"; "changing the brand color means editing everything" | [terms/design-token.md](terms/design-token.md) |
| `swiss-style` | International Typographic Style | visual-style | "muốn kiểu hiện đại mà nghiêm túc, nhiều chữ"; "kiểu tối giản như poster châu Âu"; "modern but serious, typography-led" | [terms/swiss-style.md](terms/swiss-style.md) |
| `flat-design` | Flat design | visual-style | "bỏ hết bóng đổ cho phẳng"; "nhìn sạch kiểu app điện thoại mới"; "make it flat" | [terms/flat-design.md](terms/flat-design.md) |
| `neumorphism` | Neumorphism | visual-style | "kiểu nút nổi mềm mềm cùng màu nền"; "nhìn như nặn từ đất sét"; "soft extruded buttons" | [terms/neumorphism.md](terms/neumorphism.md) |
| `glassmorphism` | Glassmorphism | visual-style | "chỗ nào cũng mờ mờ trong suốt đọc không ra"; "kiểu kính mờ của Apple"; "everything is blurry and translucent" | [terms/glassmorphism.md](terms/glassmorphism.md) |
| `filler-text` | Filler text | content | "trang nhìn giả quá, như trang mẫu"; "còn mấy chữ tiếng La-tinh"; "it looks like a template" | [terms/filler-text.md](terms/filler-text.md) |
| `stock-photography` | Stock photography | content | "ảnh nhìn chung chung như ảnh mạng"; "người trong ảnh không phải nhân viên mình"; "the photos look generic" | [terms/stock-photography.md](terms/stock-photography.md) |
| `widows-orphans` | Widows and orphans | typography | "tiêu đề xuống dòng còn trơ một chữ"; "dòng cuối lẻ loi một từ"; "the headline wraps with one word alone" | [terms/widows-orphans.md](terms/widows-orphans.md) |
