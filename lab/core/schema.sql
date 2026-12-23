-- Schema SQLite của Prompt Lab. File DB nằm trong repo private: $COYOTE_LAB_DATA/db/lab.sqlite
-- Tài liệu: docs/schema.md. Không ghi đè bản cũ: mọi bảng có version, không UPDATE nội dung đã chốt.
-- `cases` và `prompts` có trigger ở cuối file: chỉ cột trạng thái được UPDATE, sửa nội dung thì tạo version mới.

CREATE TABLE IF NOT EXISTS glossary_terms (
  id            TEXT NOT NULL,            -- slug, ví dụ 'coyote-time'
  version       TEXT NOT NULL,            -- phiên bản glossary, ví dụ 'v0'
  term          TEXT NOT NULL,
  definition    TEXT NOT NULL,            -- viết lại bằng lời mới
  vague_phrases TEXT NOT NULL DEFAULT '[]', -- JSON array
  status        TEXT NOT NULL DEFAULT 'candidate' CHECK (status IN ('candidate','accepted','rejected')),
  provenance    TEXT NOT NULL,            -- JSON: [{url, license, retrieved_at, revid}]
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (id, version)
);

CREATE TABLE IF NOT EXISTS cases (
  id            TEXT NOT NULL,
  version       TEXT NOT NULL,
  split         TEXT NOT NULL CHECK (split IN ('dev','test','sample')),
  vague_prompt  TEXT NOT NULL,
  termed_prompt TEXT,
  term_ids      TEXT NOT NULL DEFAULT '[]', -- JSON array
  test_path     TEXT,                       -- test hành vi
  content_hash  TEXT,                       -- sha256 của file MANIFEST của <id>/v<N> (nối DB với thư mục case)
  source        TEXT NOT NULL,              -- 'human' | 'pipeline' | 'reported'
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  -- Cột trạng thái (được UPDATE). Mọi cột phía trên là nội dung: trigger cuối file chặn sửa.
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')),
  decision_log  TEXT,                       -- lý do nhận/loại của arbiter (bản sao review.json.decision)
  review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','approved','rejected')), -- người duyệt mẫu 20–30%
  reviewed_at   TEXT,                       -- thời điểm người duyệt
  PRIMARY KEY (id, version)
);

CREATE TABLE IF NOT EXISTS prompts (
  id         TEXT NOT NULL,
  version    TEXT NOT NULL,
  body       TEXT NOT NULL,
  parent     TEXT,
  notes      TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- Cột trạng thái duy nhất được UPDATE.
  status     TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','candidate','promoted','retired')),
  PRIMARY KEY (id, version)
);

CREATE TABLE IF NOT EXISTS runs (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  prompt_id       TEXT NOT NULL,
  prompt_version  TEXT NOT NULL,
  dataset_version TEXT NOT NULL,
  split           TEXT NOT NULL,
  model           TEXT NOT NULL,
  agent           TEXT,              -- null = gọi API trực tiếp; 'claude-code' | 'codex' ... (M8)
  with_pack       INTEGER,
  params          TEXT NOT NULL,     -- JSON: temperature, seed, max_tokens...
  started_at      TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at     TEXT,
  batch_id        TEXT               -- id Message Batch (M3); hai run của một vòng A/B chung một batch
);

CREATE TABLE IF NOT EXISTS results (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id      INTEGER NOT NULL REFERENCES runs(id),
  case_id     TEXT NOT NULL,
  case_version TEXT NOT NULL,              -- phiên bản case đã dùng (khớp cases.version)
  attempt     INTEGER NOT NULL DEFAULT 1,  -- chạy N lần để đo độ ổn định
  output      TEXT NOT NULL,
  runs_ok     INTEGER,                     -- tầng 1: code chạy được
  tests_pass  INTEGER,                     -- tầng 2: test hành vi
  rubric      TEXT,                        -- tầng 3: JSON {criterion: {evidence, reason, score}}
  cost_usd    REAL,
  latency_ms  INTEGER,
  meta        TEXT,                        -- JSON (M3): status (ok/no_html_block/truncated/refusal/errored/...), stop_reason, usage, failures, custom_id
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (run_id, case_id, case_version, attempt) -- chạy lại cùng run không ghi trùng dòng
);

CREATE TABLE IF NOT EXISTS annotations (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  result_id  INTEGER NOT NULL REFERENCES results(id),
  annotator  TEXT NOT NULL,     -- 'human' hoặc tên judge
  label      TEXT NOT NULL,     -- nhãn điểm / nhãn lỗi
  note       TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Không ghi đè bản cũ (chốt 2026-12-19): chỉ cột trạng thái được UPDATE; sửa nội dung thì INSERT version mới.
-- `IS NOT` so được cả NULL. Chặn cả DELETE vì `INSERT OR REPLACE` xoá dòng cũ rồi chèn dòng mới, đi vòng qua
-- trigger UPDATE. Trigger DELETE chỉ chạy trong REPLACE khi bật `PRAGMA recursive_triggers` (openDb bật sẵn).
CREATE TRIGGER IF NOT EXISTS cases_content_immutable
BEFORE UPDATE ON cases
WHEN NEW.id IS NOT OLD.id OR NEW.version IS NOT OLD.version OR NEW.split IS NOT OLD.split
  OR NEW.vague_prompt IS NOT OLD.vague_prompt OR NEW.termed_prompt IS NOT OLD.termed_prompt
  OR NEW.term_ids IS NOT OLD.term_ids OR NEW.test_path IS NOT OLD.test_path
  OR NEW.content_hash IS NOT OLD.content_hash OR NEW.source IS NOT OLD.source OR NEW.created_at IS NOT OLD.created_at
BEGIN
  SELECT RAISE(ABORT, 'cases: nội dung đã chốt không được sửa, hãy tạo version mới (chỉ được đổi status, decision_log, review_status, reviewed_at)');
END;

CREATE TRIGGER IF NOT EXISTS cases_no_delete
BEFORE DELETE ON cases
BEGIN
  SELECT RAISE(ABORT, 'cases: không xoá phiên bản case (kể cả qua INSERT OR REPLACE); đặt status = rejected');
END;

CREATE TRIGGER IF NOT EXISTS prompts_content_immutable
BEFORE UPDATE ON prompts
WHEN NEW.id IS NOT OLD.id OR NEW.version IS NOT OLD.version OR NEW.body IS NOT OLD.body
  OR NEW.parent IS NOT OLD.parent OR NEW.notes IS NOT OLD.notes OR NEW.created_at IS NOT OLD.created_at
BEGIN
  SELECT RAISE(ABORT, 'prompts: nội dung đã chốt không được sửa, hãy tạo version mới (chỉ được đổi status)');
END;

CREATE TRIGGER IF NOT EXISTS prompts_no_delete
BEFORE DELETE ON prompts
BEGIN
  SELECT RAISE(ABORT, 'prompts: không xoá phiên bản prompt (kể cả qua INSERT OR REPLACE); đặt status = retired');
END;
