// Cấu hình đọc từ biến môi trường. Không bao giờ hard-code key hay đường dẫn dữ liệu private.
import { existsSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { parseEnv } from 'node:util';

const ROOT = resolve(import.meta.dirname, '..', '..');

/**
 * Nạp .env bằng parser có sẵn của Node (util.parseEnv, cùng cú pháp với --env-file):
 * bỏ dấu nháy, comment cuối dòng và tiền tố `export`. Không ghi đè biến đã có trong `env`.
 * Bỏ BOM UTF-8 ở đầu file (PowerShell 5.1 `Out-File -Encoding utf8`, Notepad cũ), nếu không
 * khoá ở dòng đầu sẽ thành `\uFEFFCOYOTE_LAB_DATA` và biến bị mất.
 */
export function loadDotEnv(file = join(ROOT, '.env'), env = process.env) {
  if (!existsSync(file)) return;
  for (const [key, value] of Object.entries(parseEnv(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))))
    if (env[key] === undefined) env[key] = value;
}

export function getConfig(env = process.env) {
  const labData = env.COYOTE_LAB_DATA ? resolve(ROOT, env.COYOTE_LAB_DATA) : null;
  return {
    root: ROOT,
    labData,
    dbPath: labData ? join(labData, 'db', 'lab.sqlite') : null,
    genModel: env.COYOTE_GEN_MODEL || null,
    judgeModel: env.COYOTE_JUDGE_MODEL || null,
    hasApiKey: Boolean(env.ANTHROPIC_API_KEY),
    evalProvider: env.COYOTE_EVAL_PROVIDER || 'anthropic',
    openrouter: {
      baseUrl: env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
      model: env.OPENROUTER_MODEL || 'minimax/minimax-m3.1-flash', // rẻ, đã chạy đủ hai vòng dev; một số model bị chặn theo khu vực (403), bản :free hay bị 429
      dataCollection: env.OPENROUTER_DATA_COLLECTION || 'deny',
    },
  };
}

/** Dùng khi một lệnh bắt buộc phải có dữ liệu private. */
export function requireLabData(cfg = getConfig()) {
  if (!cfg.labData || !existsSync(cfg.labData)) {
    throw new Error('Thiếu COYOTE_LAB_DATA (trỏ tới bản clone của repo private coyote-lab). Xem .env.example');
  }
  return cfg.labData;
}
