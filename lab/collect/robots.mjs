// Parse robots.txt (RFC 9309) và kiểm tra một đường dẫn có được phép lấy không. Hàm thuần.

/** Trả về [{agents: [...], rules: [{allow, pattern}], crawlDelay}] */
export function parseRobots(text) {
  const groups = [];
  let cur = null;
  let lastWasAgent = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === 'user-agent') {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [], crawlDelay: null }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!cur) continue;
    if (key === 'allow' || key === 'disallow') {
      if (val === '' && key === 'disallow') continue; // "Disallow:" rỗng = cho phép hết
      cur.rules.push({ allow: key === 'allow', pattern: val });
    } else if (key === 'crawl-delay') {
      const n = Number(val);
      if (Number.isFinite(n)) cur.crawlDelay = n;
    }
  }
  return groups;
}

function patternToRegex(p) {
  const anchored = p.endsWith('$');
  const body = (anchored ? p.slice(0, -1) : p).split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`);
}

/** Chọn nhóm áp dụng cho user-agent: nhóm khớp token cụ thể, nếu không có thì nhóm '*'. */
export function groupFor(groups, uaToken) {
  const t = uaToken.toLowerCase();
  const specific = groups.filter(g => g.agents.some(a => a !== '*' && t.startsWith(a)));
  if (specific.length) return mergeGroups(specific);
  const star = groups.filter(g => g.agents.includes('*'));
  return star.length ? mergeGroups(star) : { agents: [], rules: [], crawlDelay: null };
}
function mergeGroups(gs) {
  return { agents: gs.flatMap(g => g.agents), rules: gs.flatMap(g => g.rules), crawlDelay: gs.map(g => g.crawlDelay).find(d => d != null) ?? null };
}

/** Quy tắc khớp dài nhất thắng; hoà thì Allow thắng. path gồm cả query (vd "/a?b=1"). */
export function isAllowed(groups, uaToken, path) {
  const g = groupFor(groups, uaToken);
  let best = null;
  for (const r of g.rules) {
    if (!patternToRegex(r.pattern).test(path)) continue;
    const len = r.pattern.length;
    if (!best || len > best.len || (len === best.len && r.allow)) best = { len, allow: r.allow };
  }
  return best ? best.allow : true;
}
