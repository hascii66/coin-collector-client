import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');

// Load currency codes dynamically from src/types/settings.ts
const settingsSource = fs.readFileSync(path.join(clientRoot, 'src/types/settings.ts'), 'utf8');
const currencyBlockMatch = settingsSource.match(/SUPPORTED_CURRENCIES\s*=\s*\[([\s\S]*?)\]/);
const CURRENCY_CODES = new Set(
  currencyBlockMatch
    ? [...currencyBlockMatch[1].matchAll(/["']([A-Z]{3})["']/g)].map((m) => m[1])
    : ['USD', 'THB', 'EUR', 'GBP', 'JPY', 'SGD', 'AUD', 'CAD']
);

const TECHNICAL_EXACT = new Set([
  'http',
  'https',
  'http://',
  'https://',
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'YYYY-MM-DD',
  'YYYY-MM',
  'DD/MM/YYYY',
  'dd/mm/yyyy',
  'MM/DD/YYYY',
  'HH:mm',
  'hh:mm',
  'NaN',
  'null',
  'undefined',
  'px',
  'ms',
  'utf8',
  'UTF-8',
  'true',
  'false',
  'monospace',
  'tabular-nums',
  'web',
  'ios',
  'android',
  'date',
  'numeric',
  'decimal-pad',
  'number-pad',
  'email-address',
]);

// Known non-UI technical tokens / enum identifiers used inside JS logic, not visible copy
const TECHNICAL_IDENT = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/; // snake_case IDs / backend keys

function isAllowlistedText(raw) {
  const s = raw.trim();
  if (!s) return true;
  if (TECHNICAL_EXACT.has(s)) return true;
  if (CURRENCY_CODES.has(s)) return true;
  if (TECHNICAL_IDENT.test(s)) return true;
  if (/^https?:\/\//i.test(s)) return true;
  if (/^\{[A-Za-z0-9_]+\}$/.test(s)) return true; // i18n template placeholder keys like {date}
  if (/^\.[a-z0-9]{1,6}$/i.test(s)) return true; // .csv, .json
  if (/^[0-9.,:%+\-/*→←×÷•·—–\-_()[\]\s≈$€£¥฿]+$/.test(s)) return true;
  if (/^[YMDHms/\-:.\s]+$/.test(s)) return true;
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return true; // hex colors
  if (!/[A-Za-z\u0E00-\u0E7F]/.test(s)) return true;
  return false;
}

function collectFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      out.push(...collectFiles(full));
    } else if (entry.name.endsWith('.tsx')) {
      out.push(full);
    }
  }
  return out;
}

function stripComments(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1];
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      out += ch;
      i++;
      while (i < src.length) {
        const c = src[i];
        out += c;
        if (c === '\\') {
          i++;
          if (i < src.length) out += src[i];
          i++;
          continue;
        }
        if (c === q) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        out += src[i] === '\n' ? '\n' : ' ';
        i++;
      }
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function lineOf(src, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (src[i] === '\n') line++;
  }
  return line;
}

function readBalanced(src, startIdx, openCh, closeCh) {
  let depth = 0;
  let i = startIdx;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      i++;
      while (i < src.length) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === q) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return i + 1;
    }
    i++;
  }
  return src.length;
}

function readJsxTagEnd(src, ltIdx) {
  let i = ltIdx + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      i++;
      while (i < src.length) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === q) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '{') {
      i = readBalanced(src, i, '{', '}');
      continue;
    }
    if (ch === '>') return i;
    i++;
  }
  return -1;
}

function isLikelyJsxStart(src, ltIdx) {
  // Look backward to distinguish JSX `<Tag` from TS generics (`useState<T>`, `: Foo<T>`) or comparisons (`a < b`).
  let k = ltIdx - 1;
  while (k >= 0 && /\s/.test(src[k])) k--;
  if (k < 0) return false;
  const prev = src[k];
  // Preceded by identifier/closing bracket usually means TS generic or `a < b`: `useState<Foo>`, `React.FC<Props>`, `): Promise<void>`
  if (/[A-Za-z0-9_$\])]/.test(prev)) {
    // Check if keyword `return`, `case`, `yield`, `await`, `else`
    const tail = src.slice(Math.max(0, k - 7), k + 1);
    if (!/\b(return|case|yield|await|else)$/.test(tail)) return false;
  }
  // Check tag head `<Tag` or `<>`
  const head = src.slice(ltIdx, ltIdx + 4);
  return /^<(?:[A-Z][A-Za-z0-9_.]*|div\b|span\b|input\b|button\b|>)/.test(head);
}

function checkExprStringLiterals(expr, baseIdx, src, rel, findings, allowSingleWordEnumSkip = true) {
  // Strip comparison operands like `=== "foo"` / `!== "foo"` so logic checks aren't flagged as UI copy.
  const withoutCmp = expr.replace(/(?:===|!==|==|!=)\s*(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, '');
  // Flag UI display fallbacks / ternaries / direct render strings inside JSX children
  for (const m of withoutCmp.matchAll(/(["'])((?:\\.|(?!\1)[^\\\n])*)\1/g)) {
    const rawLit = m[2];
    const lit = rawLit.trim();
    if (!lit || isAllowlistedText(lit)) continue;
    // Skip short punctuation separators like " · ", " / "
    if (lit.length <= 4 && /^[^A-Za-z\u0E00-\u0E7F]+$/.test(lit)) continue;
    // Skip pure lowercase single-word technical values (e.g. 'asc', 'desc', 'en', 'th', 'row') when not in <Text>
    if (allowSingleWordEnumSkip && /^[a-z0-9_-]+$/.test(lit)) continue;
    findings.push({ file: rel, line: lineOf(src, baseIdx + m.index), kind: 'jsx-expr-str', text: lit });
  }
}

function scanFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const src = stripComments(raw);
  const rel = path.relative(clientRoot, filePath);
  const findings = [];

  // 1) Scan UI string props (e.g. title="...", placeholder={'...'}, label="...")
  const propPattern = /\b(title|placeholder|label|closeLabel|emptyTitle|emptySubtitle|accessibilityLabel|hint|confirmLabel|cancelLabel|ctaLabel)\s*=\s*(?:(["'])((?:\\.|(?!\2)[^\\\n])*)\2|\{\s*(["'])((?:\\.|(?!\4)[^\\\n])*)\4\s*\})/g;
  for (const m of src.matchAll(propPattern)) {
    const val = (m[3] ?? m[5] ?? '').trim();
    if (!isAllowlistedText(val)) {
      findings.push({ file: rel, line: lineOf(src, m.index), kind: `prop:${m[1]}`, text: val });
    }
  }

  // 2) Scan non-style fallback display strings like `|| "Member"` or `?? "Default"` in view/component TSX
  const fallbackPattern = /(?:[|?]{2})\s*(["'])((?:\\.|(?!\1)[^\\\n])*)\1/g;
  for (const m of src.matchAll(fallbackPattern)) {
    const val = m[2].trim();
    if (!isAllowlistedText(val) && (/\s/.test(val) || /^[A-Z]/.test(val) || /[\u0E00-\u0E7F]/.test(val))) {
      if (!/^[A-Z0-9_]+$/.test(val)) {
        findings.push({ file: rel, line: lineOf(src, m.index), kind: 'fallback-str', text: val });
      }
    }
  }

  // 3) Walk JSX tree recursively using shared slice scanner
  findings.push(...scanJsxRange(src, 0, src, rel));
  return findings;
}

function scanJsxRange(slice, offset, fullSrc, rel) {
  const findings = [];
  const tagStack = [];
  let i = 0;
  while (i < slice.length) {
    if (tagStack.length === 0) {
      if (slice[i] === "'" || slice[i] === '"' || slice[i] === '`') {
        const q = slice[i];
        i++;
        while (i < slice.length) {
          if (slice[i] === '\\') { i += 2; continue; }
          if (slice[i] === q) { i++; break; }
          i++;
        }
        continue;
      }
      if (slice[i] === '<' && isLikelyJsxStart(slice, i)) {
        const end = readJsxTagEnd(slice, i);
        if (end !== -1) {
          const tagContent = slice.slice(i + 1, end);
          const selfClosing = tagContent.trimEnd().endsWith('/');
          const tagName = tagContent.match(/^([A-Za-z0-9_.]*)/)?.[1] ?? '';
          if (!selfClosing) tagStack.push(tagName);
          i = end + 1;
          continue;
        }
      }
      i++;
      continue;
    }
    const ch = slice[i];
    if (ch === '{') {
      const closeBrace = readBalanced(slice, i, '{', '}');
      const expr = slice.slice(i + 1, closeBrace - 1);
      const currentTag = tagStack[tagStack.length - 1];
      if ((currentTag === 'Text' || currentTag.endsWith('.Text')) && !/<[A-Z]/.test(expr)) {
        checkExprStringLiterals(expr, offset + i + 1, fullSrc, rel, findings, true);
      } else if (expr.includes('<')) {
        findings.push(...scanJsxRange(expr, offset + i + 1, fullSrc, rel));
      }
      i = closeBrace;
      continue;
    }
    if (ch === '<') {
      if (slice[i + 1] === '/') {
        const end = slice.indexOf('>', i + 2);
        tagStack.pop();
        i = end === -1 ? slice.length : end + 1;
        continue;
      }
      const end = readJsxTagEnd(slice, i);
      if (end !== -1) {
        const tagContent = slice.slice(i + 1, end);
        const selfClosing = tagContent.trimEnd().endsWith('/');
        const tagName = tagContent.match(/^([A-Za-z0-9_.]*)/)?.[1] ?? '';
        if (!selfClosing) tagStack.push(tagName);
        i = end + 1;
        continue;
      }
    }
    let j = i;
    while (j < slice.length && slice[j] !== '{' && slice[j] !== '<') j++;
    const rawText = slice.slice(i, j).replace(/\s+/g, ' ').trim();
    if (rawText && !isAllowlistedText(rawText)) {
      findings.push({ file: rel, line: lineOf(fullSrc, offset + i), kind: 'jsx-text', text: rawText });
    }
    i = j;
  }
  return findings;
}

const targets = [
  ...collectFiles(path.join(clientRoot, 'src/views')),
  ...collectFiles(path.join(clientRoot, 'src/components')),
].sort();

const seen = new Set();
const allFindings = [];
for (const file of targets) {
  for (const f of scanFile(file)) {
    const key = `${f.file}:${f.line}:${f.kind}:${f.text}`;
    if (!seen.has(key)) {
      seen.add(key);
      allFindings.push(f);
    }
  }
}

if (allFindings.length > 0) {
  console.error(`Found ${allFindings.length} hardcoded UI string(s) in src/views and src/components:`);
  for (const f of allFindings) {
    console.error(`  ${f.file}:${f.line} [${f.kind}] ${JSON.stringify(f.text)}`);
  }
  process.exit(1);
}

console.log(`i18n check passed (${targets.length} TSX files scanned, 0 hardcoded UI strings).`);
