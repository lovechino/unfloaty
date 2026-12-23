// Bộ kiểm JSON Schema tối giản, không dependency. Chỉ hỗ trợ các từ khoá dùng trong case.schema.json:
// type, enum, const, required, properties, additionalProperties, propertyNames, pattern, minLength, maxLength,
// minimum, maximum, items, minItems, maxItems, uniqueItems, $ref (chỉ "#/..."), allOf, not, if/then/else.
// Gặp từ khoá khác thì ném lỗi, để không âm thầm bỏ qua một ràng buộc mà người viết schema tưởng là có.

const SUPPORTED = new Set([
  '$schema', '$id', '$defs', 'title', 'description', 'default',
  'type', 'enum', 'const', 'required', 'properties', 'additionalProperties', 'propertyNames',
  'pattern', 'minLength', 'maxLength', 'minimum', 'maximum',
  'items', 'minItems', 'maxItems', 'uniqueItems', '$ref', 'allOf', 'not', 'if', 'then', 'else',
]);

function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (Number.isInteger(v)) return 'integer';
  return typeof v; // number, string, boolean, object
}

function typeMatches(v, t) {
  const actual = typeOf(v);
  return actual === t || (t === 'number' && actual === 'integer');
}

function resolveRef(root, ref) {
  if (!ref.startsWith('#/')) throw new Error(`$ref không hỗ trợ: ${ref}`);
  let node = root;
  for (const part of ref.slice(2).split('/')) {
    node = node?.[part.replaceAll('~1', '/').replaceAll('~0', '~')];
    if (node === undefined) throw new Error(`$ref không tìm thấy: ${ref}`);
  }
  return node;
}

const canon = v => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));
const ptr = (path, key) => `${path}/${String(key).replaceAll('~', '~0').replaceAll('/', '~1')}`;

/**
 * Kiểm `value` theo `schema`. Trả về mảng lỗi `{ path, message }` (path dạng JSON Pointer, '' là gốc).
 * `root` là schema gốc để giải $ref; mặc định chính `schema`.
 */
export function validate(value, schema, root = schema, path = '') {
  const errors = [];
  if (schema === true) return errors;
  if (schema === false) return [{ path, message: 'không được có giá trị ở đây' }];
  for (const k of Object.keys(schema)) if (!SUPPORTED.has(k)) throw new Error(`json-schema.mjs không hỗ trợ từ khoá "${k}" (ở ${path || '/'})`);

  if (schema.$ref) errors.push(...validate(value, resolveRef(root, schema.$ref), root, path));

  if (schema.type !== undefined) {
    const types = [].concat(schema.type);
    if (!types.some(t => typeMatches(value, t))) {
      errors.push({ path, message: `phải là ${types.join(' | ')}, đang là ${typeOf(value)}` });
      return errors; // sai kiểu thì các ràng buộc còn lại vô nghĩa
    }
  }
  if (schema.enum && !schema.enum.some(e => canon(e) === canon(value)))
    errors.push({ path, message: `phải là một trong ${schema.enum.map(e => JSON.stringify(e)).join(', ')}` });
  if ('const' in schema && canon(schema.const) !== canon(value)) errors.push({ path, message: `phải bằng ${JSON.stringify(schema.const)}` });

  if (typeof value === 'string') {
    const len = [...value].length;
    if (schema.minLength !== undefined && len < schema.minLength) errors.push({ path, message: `dài tối thiểu ${schema.minLength} ký tự` });
    if (schema.maxLength !== undefined && len > schema.maxLength) errors.push({ path, message: `dài tối đa ${schema.maxLength} ký tự` });
    if (schema.pattern && !new RegExp(schema.pattern, 'u').test(value)) errors.push({ path, message: `không khớp mẫu ${schema.pattern}` });
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push({ path, message: `phải ≥ ${schema.minimum}` });
    if (schema.maximum !== undefined && value > schema.maximum) errors.push({ path, message: `phải ≤ ${schema.maximum}` });
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push({ path, message: `cần ít nhất ${schema.minItems} phần tử` });
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push({ path, message: `tối đa ${schema.maxItems} phần tử` });
    if (schema.uniqueItems && new Set(value.map(canon)).size !== value.length) errors.push({ path, message: 'các phần tử phải khác nhau' });
    if (schema.items) value.forEach((v, i) => errors.push(...validate(v, schema.items, root, ptr(path, i))));
  }
  if (typeOf(value) === 'object') {
    for (const req of schema.required ?? []) if (!(req in value)) errors.push({ path, message: `thiếu trường bắt buộc "${req}"` });
    const props = schema.properties ?? {};
    for (const [k, v] of Object.entries(value)) {
      if (schema.propertyNames) errors.push(...validate(k, schema.propertyNames, root, ptr(path, k)).map(e => ({ ...e, message: `tên khoá: ${e.message}` })));
      if (k in props) errors.push(...validate(v, props[k], root, ptr(path, k)));
      else if (schema.additionalProperties === false) errors.push({ path: ptr(path, k), message: 'trường không có trong schema' });
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object')
        errors.push(...validate(v, schema.additionalProperties, root, ptr(path, k)));
    }
  }

  for (const sub of schema.allOf ?? []) errors.push(...validate(value, sub, root, path));
  if (schema.not && validate(value, schema.not, root, path).length === 0) errors.push({ path, message: `không được khớp ${JSON.stringify(schema.not)}` });
  if (schema.if) {
    const ok = validate(value, schema.if, root, path).length === 0;
    const branch = ok ? schema.then : schema.else;
    if (branch) errors.push(...validate(value, branch, root, path));
  }
  return errors;
}
