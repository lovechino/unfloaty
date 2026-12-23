# When to ask instead of guessing

Ask a short clarifying question when the request is too broad to map to one term, or when two terms fit equally well. Offer the candidate terms as options in plain words, and keep the user's own wording.

## "modern" (umbrella term)

'Modern' points at several opposite styles; a wrong guess gives exactly the template look the user wants to avoid.

'Hiện đại' trỏ tới nhiều phong cách trái ngược nhau; đoán sai sẽ ra đúng giao diện mẫu mà người dùng muốn tránh.

Ask:

- Which kind of modern: clear type and grid with little decoration, flat with simple colour areas, or some frosted-glass layers? Is there a site you like?
- Hiện đại theo kiểu nào: chữ và lưới rõ ràng ít trang trí, phẳng với mảng màu đơn giản, hay có lớp kính mờ? Có trang nào bạn thấy đúng ý không?

If the user has no preference, start with: `type-scale`, `grid-system`.

Typical phrasing:

- "làm cho hiện đại hơn"
- "trông cũ quá"
- "hien dai len"
- "nhìn cho trendy"
- "make it look modern"
- "it looks dated"
- "make it sleek"

## "clean" (umbrella term)

Clutter can come from too many text sizes, too many colours, too little space or misalignment, and each has a different fix.

Rối có thể do quá nhiều cỡ chữ, quá nhiều màu, thiếu khoảng trống hoặc lệch hàng; mỗi nguyên nhân sửa khác nhau.

Ask:

- What feels most cluttered: text in many sizes, many colours, blocks too close together, or things not lining up?
- Chỗ nào làm bạn thấy rối nhất: chữ nhiều cỡ, nhiều màu, các khối sát nhau hay lệch hàng?

If the user has no preference, start with: `type-scale`, `grid-system`.

Typical phrasing:

- "làm cho gọn gàng sạch sẽ"
- "rối quá"
- "thoáng hơn"
- "nhin roi mat"
- "nhìn rối mắt"
- "make it cleaner"
- "it's cluttered"
- "less busy"

## "premium" (umbrella term)

A premium look depends mostly on real images, restraint and typography, not on dark backgrounds and gold.

'Sang' phụ thuộc thương hiệu và người xem; thường là do kiềm chế (ít màu, chữ tinh chỉnh, ảnh thật) hơn là thêm hiệu ứng.

Ask:

- Do you have real photos of the product or place? Does the brand already have colours and a font?
- Bạn có ảnh thật của sản phẩm hoặc nơi chốn không? Thương hiệu đã có màu và font riêng chưa?

If the user has no preference, start with: `letter-spacing`, `line-length`, `widows-orphans`.

Typical phrasing:

- "làm cho sang hơn"
- "trông rẻ tiền quá"
- "xịn xò lên"
- "cao cap hon"
- "make it look premium"
- "it looks cheap"
- "more high-end"

## "professional" (umbrella term)

It usually means consistent and trustworthy, which depends on real content as much as on style.

Thường do thiếu nhất quán hoặc nội dung giả; ít khi do phong cách.

Ask:

- Do you have real content (figures, reviews, photos) to replace the placeholders?
- Có nội dung thật (số liệu, đánh giá, ảnh) để thay phần đang giữ chỗ không?

If the user has no preference, start with: `design-system`, `filler-text`.

Typical phrasing:

- "làm cho chuyên nghiệp hơn"
- "nhìn nghiệp dư quá"
- "trông không đáng tin"
- "chuyen nghiep hon"
- "make it look professional"
- "it looks amateur"
- "make it trustworthy"

## "less ai looking" (umbrella term)

The generic look has several separate causes, listed in slop-signs.md.

Không nói điều gì cụ thể sai; cần chỉ ra dấu hiệu nào người dùng thấy (xem slop_signs_v0.json).

Ask:

- What looks most AI-made to you: the colours, the type, the row of identical cards, or the text and images?
- Điều gì làm bạn thấy nó giống AI nhất: màu, chữ, bố cục ba thẻ giống nhau, hay nội dung và hình ảnh?

If the user has no preference, start with: `filler-text`.

Typical phrasing:

- "nhìn là biết AI làm"
- "bớt giống AI đi"
- "trông như mẫu có sẵn"
- "dep hon di"
- "it looks AI-generated"
- "make it look less generic"
- "make it prettier"

## Visual hierarchy (umbrella term)

The order in which size, colour, contrast and position lead the eye. Saying a page is confusing may mean hierarchy, spacing or grouping.

Cách sắp xếp kích thước, màu, độ tương phản và vị trí để mắt người xem đi theo đúng thứ tự quan trọng: thứ chính nổi nhất, thứ phụ lùi lại.

Ask:

- What should people notice first on this screen, and what second?

Typical phrasing:

- "giao diện rối mắt, không biết nhìn vào đâu"
- "cái gì cũng to như nhau"
- "nút chính không nổi bật"
- "nhin vao roi mat"
- "the page is cluttered and confusing"
- "nothing stands out"

## Dark pattern (umbrella term)

A design that tricks people or makes a choice hard on purpose (hidden cost, difficult cancellation). Recognise it and warn the user; do not build it.

Thiết kế giao diện cố ý đánh lừa hoặc gây khó để người dùng làm điều họ không định làm (đăng ký gói trả phí, khó huỷ, chia sẻ thêm dữ liệu).

Ask:

- This may mislead your visitors. Shall I build a clear version that makes the choice just as easy both ways?

Typical phrasing:

- "làm nút huỷ đăng ký khó thấy thôi"
- "tự tích sẵn ô đồng ý nhận quảng cáo"
- "hiện đếm ngược 'sắp hết hàng' cho người ta mua nhanh"
- "giau nut huy di"
- "make the cancel button harder to find"
- "pre-check the marketing consent box"

## Options to offer, by area

- **accessibility**: Focus indicator (`focus-indicator`), Reduced motion (`reduced-motion`), Touch target size (`touch-target-size`), Contrast ratio (`color-contrast`)
- **color**: Color scheme (`color-scheme`), Tint and shade (`tint-shade`)
- **content**: Filler text (`filler-text`), Stock photography (`stock-photography`)
- **feedback**: Optimistic UI (`optimistic-ui`), Skeleton screen (`skeleton-screen`), Toast notification (`toast`)
- **interaction**: Debounce (`debounce`), Tooltip (`tooltip`), Modal dialog (`modal-dialog`), Undo (`undo`), Autosave (`autosave`)
- **layout**: White space (`whitespace`), Responsive design (`responsive-design`), Grid system (`grid-system`)
- **performance**: Layout shift (`layout-shift`)
- **system**: Design system (`design-system`), Design token (`design-token`)
- **typography**: Line height (`leading`), Type scale (`type-scale`), Line length (`line-length`), Letter spacing (`letter-spacing`), Typographic alignment (`typographic-alignment`), Widows and orphans (`widows-orphans`)
- **visual-style**: International Typographic Style (`swiss-style`), Flat design (`flat-design`), Neumorphism (`neumorphism`), Glassmorphism (`glassmorphism`)
