// Đọc tham số thư mục/phiên bản chung cho collector và build-glossary, để chạy được cho domain khác
// (ví dụ data/domains/ui-ux) và cho phiên bản mới (ví dụ v1) mà không đổi hành vi mặc định.
//   --dir=<thư mục dữ liệu>       mặc định data/glossary (tương đối với gốc repo)
//   --version=<vN>                mặc định v0: đọc candidates_<vN>.json, selection_<vN>.json, ghi glossary_<vN>.json
//   --candidates=<a.json,b.json>  ghép nhiều file ứng viên theo thứ tự (mặc định candidates_<vN>.json)
//   --selection=<file.json>       mặc định selection_<vN>.json nếu có, không có thì mọi mục là candidate
import { join, relative, isAbsolute } from 'node:path';

const opt = (argv, name) => argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);

/** Hàm thuần: argv → cấu hình đường dẫn. Không đụng tới đĩa. */
export function parseDataArgs(argv, root) {
  const dirArg = opt(argv, 'dir') ?? join('data', 'glossary');
  const dir = isAbsolute(dirArg) ? dirArg : join(root, dirArg);
  const rel = relative(root, dir).split('\\').join('/');
  if (rel.startsWith('..')) throw new Error(`--dir phải nằm trong repo: ${dirArg}`);
  if (/(^|\/)dataset\/(test|dev)(\/|$)|(^|\/)coyote-lab(\/|$)/.test(rel)) throw new Error(`--dir trỏ vào dữ liệu private: ${rel}`);
  const version = opt(argv, 'version') ?? 'v0';
  if (!/^v\d+$/.test(version)) throw new Error(`--version phải có dạng vN: ${version}`);
  const candidates = (opt(argv, 'candidates') ?? `candidates_${version}.json`).split(',').map(s => s.trim()).filter(Boolean);
  const selection = opt(argv, 'selection') ?? `selection_${version}.json`;
  return { dir, rel, version, candidates, selection, output: `glossary_${version}.json` };
}
