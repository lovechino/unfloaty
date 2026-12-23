// Cổng PII: quét văn bản bằng regex, trả về vị trí và giá trị ĐÃ CHE. Không bao giờ trả về giá trị gốc,
// để báo cáo (stdout, log CI, review.json) không vô tình chép lại dữ liệu nhạy cảm.
// Giới hạn: chỉ bắt được dạng có cấu trúc (email, số điện thoại, khoá, URL, đường dẫn). Tên người, địa chỉ nhà,
// số CCCD viết rời... không bắt được bằng regex; người duyệt mẫu vẫn phải đọc.

/** Thư mục người dùng không phải tên người thật. */
const NON_PERSONAL_USER_DIRS = new Set(['public', 'default', 'default user', 'all users', 'shared', 'guest', 'runner', 'node', 'root', 'username', 'user', 'name', 'you', 'me', 'example']);
const isPlaceholderUser = name => /^[<%${[]/.test(name) || NON_PERSONAL_USER_DIRS.has(name.toLowerCase());

/** Mỗi luật: kind, regex (cờ g), và hàm che. `accept(match)` trả false để bỏ qua (ví dụ placeholder). */
export const PII_RULES = [
  {
    kind: 'private-key',
    re: /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/g,
    mask: () => '-----BEGIN *** PRIVATE KEY-----',
  },
  {
    kind: 'api-key',
    // Anthropic / OpenAI (sk-...), AWS, GitHub, GitLab, Slack, Google, Stripe, npm, Hugging Face
    re: /(?<![A-Za-z0-9_-])(?:sk-ant-[A-Za-z0-9_-]{20,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35}|[rs]k_live_[0-9A-Za-z]{16,}|npm_[A-Za-z0-9]{36}|hf_[A-Za-z0-9]{30,})/g,
    mask: m => `${m.slice(0, 3)}***`,
  },
  {
    kind: 'url-credentials',
    // https://user:pass@host
    re: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@"'<>]+:[^\s/@"'<>]+@[^\s"'<>]+/gi,
    mask: m => `${m.split('://')[0]}://***:***@***`,
  },
  {
    kind: 'url-sensitive-query',
    re: /\bhttps?:\/\/[^\s"'<>]*?[?&#](?:access_token|refresh_token|id_token|token|api_key|apikey|key|secret|client_secret|password|passwd|pwd|sig|signature|auth|session|sessionid|sid|code)=[^\s&"'<>]+/gi,
    mask: m => {
      const param = m.match(/[?&#]([a-z_]+)=[^&]*$/i)?.[1] ?? 'token';
      return `${m.split('://')[0]}://***?${param}=***`;
    },
  },
  {
    kind: 'email',
    re: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}(?![A-Za-z0-9-])/g,
    mask: m => `${m[0]}***@***`,
  },
  {
    kind: 'phone-vn',
    // +84 / 84 / 0 rồi 9–10 chữ số, cho phép cách bằng dấu cách, '.' hoặc '-'. Sau số 0 đầu phải là chữ số
    // (không phải dấu chấm) để không bắt nhầm số thực như 0.0166 trong code game.
    re: /(?<![\w.+-])(?:\+84[ .-]?|0084[ .-]?|84(?=[35789]\d{8}(?!\d))|0(?=\d))\d(?:[ .-]?\d){8,9}(?![\w.])/g,
    accept: m => {
      const digits = m.replace(/\D/g, '');
      const national = digits.replace(/^(0084|84|0)/, '');
      return (national.length === 9 || national.length === 10) && national[0] !== '0';
    },
    mask: m => `${m.replace(/\D/g, '').slice(0, 2)}******${m.replace(/\D/g, '').slice(-2)}`,
  },
  {
    kind: 'phone-intl',
    // +<mã nước> rồi 7–13 chữ số. Bỏ +84 (đã có luật riêng). Không bắt `x+16` vì phía trước là chữ/số.
    re: /(?<![\w)\].+-])\+(?!84)[1-9](?:[ .-]?\d){7,13}(?![\w.])/g,
    mask: m => `+${m.replace(/\D/g, '').slice(0, 1)}******${m.replace(/\D/g, '').slice(-2)}`,
  },
  {
    kind: 'user-path',
    // C:\Users\<tên>, /home/<tên>, /Users/<tên> (macOS)
    re: /(?:\b[A-Za-z]:[\\/]{1,2}Users|(?<![\w.])\/(?:home|Users))[\\/]{1,2}([^\\/\s"'<>`:*?|]+)/g,
    accept: (m, groups) => !isPlaceholderUser(groups[0]),
    mask: m => `${m.slice(0, m.search(/[\\/]{1,2}[^\\/]*$/))}${m.includes('\\') ? '\\' : '/'}***`,
  },
];

/**
 * Quét một chuỗi. Trả về `[{ kind, line, column, masked }]` (dòng/cột tính từ 1).
 * Một đoạn đã khớp luật trước (ví dụ url-credentials) không bị luật sau (email) báo lại.
 */
export function scanText(text, rules = PII_RULES) {
  const findings = [];
  const taken = [];
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStarts.push(i + 1);
  const locate = idx => {
    let lo = 0, hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= idx) lo = mid; else hi = mid - 1;
    }
    return { line: lo + 1, column: idx - lineStarts[lo] + 1 };
  };
  for (const rule of rules) {
    for (const m of text.matchAll(rule.re)) {
      const start = m.index, end = m.index + m[0].length;
      if (taken.some(([s, e]) => start < e && end > s)) continue;
      if (rule.accept && !rule.accept(m[0], m.slice(1))) continue;
      taken.push([start, end]);
      findings.push({ kind: rule.kind, ...locate(start), masked: rule.mask(m[0]) });
    }
  }
  return findings.sort((a, b) => a.line - b.line || a.column - b.column);
}
