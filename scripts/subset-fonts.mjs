import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'design', 'fonts-src');
const OUT_DIR = path.join(ROOT, 'public', 'fonts');
const CHARS_FILE = path.join(SRC_DIR, 'chars.txt');
const GENERATED_CSS = path.join(ROOT, 'src', 'app', 'fonts.generated.css');

// 1) 从源码抽取汉字（含 design 里的展示稿，保证 about 页大字也被覆盖）
const SCAN_ROOTS = [path.join(ROOT, 'src'), path.join(ROOT, 'design')];
const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(ts|tsx|md|html)$/.test(entry.name)) files.push(p);
  }
}
for (const r of SCAN_ROOTS) if (existsSync(r)) walk(r);

const set = new Set();
for (const f of files) {
  for (const ch of readFileSync(f, 'utf8')) {
    const cp = ch.codePointAt(0);
    if (cp >= 0x4e00 && cp <= 0x9fff) set.add(ch);
  }
}
// 必补：中文标点、引号、全角空格、数字、拉丁字母、常用符号
const EXTRA = [
  '，。！？、；：',
  '\u201c\u201d\u2018\u2019',
  '（）《》〈〉【】…—·',
  '\u3000',
  '0123456789',
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
  '%+-/.,:;!?()[]{}<>@#$&=~*"\'',
].join('');
for (const ch of EXTRA) set.add(ch);
mkdirSync(SRC_DIR, { recursive: true });
writeFileSync(CHARS_FILE, [...set].join(''), 'utf8');
console.log(`[chars] ${set.size} chars -> design/fonts-src/chars.txt`);

// 2) 逐款字体产出；中文两款做子集，Inter 只做哈希改名与许可保留
const specs = [
  { key: 'inter-latin', source: 'InterVariable.woff2', subset: false, family: 'XuanYi Inter', weight: '100 900', display: 'swap' },
  { key: 'noto-sans-sc-subset', source: 'NotoSansCJK-VF.otf', subset: true, family: 'XuanYi Noto Sans SC', weight: '100 900', display: 'swap' },
  { key: 'smiley-sans-subset', source: 'SmileySans-Oblique.otf', subset: true, family: 'XuanYi Smiley Sans', weight: '400', display: 'optional' },
];

mkdirSync(OUT_DIR, { recursive: true });
const faces = [];
for (const spec of specs) {
  const srcPath = path.join(SRC_DIR, spec.source);
  if (!existsSync(srcPath)) {
    console.warn(`[skip] 缺少源字体 ${spec.source}，跳过；该字体将回退系统栈`);
    continue;
  }
  const raw = readFileSync(srcPath);
  const hash = createHash('sha256').update(raw).update([...set].join(''), 'utf8').digest('hex').slice(0, 8);
  const outName = `${spec.key}.${hash}.woff2`;
  const outPath = path.join(OUT_DIR, outName);
  if (spec.subset) {
    execFileSync('pyftsubset', [
      srcPath,
      `--text-file=${CHARS_FILE}`,
      '--flavor=woff2',
      "--layout-features='*'",
      "--name-IDs='*'",
      "--name-languages='*'",
      `--output-file=${outPath}`,
    ], { stdio: 'inherit' });
  } else {
    writeFileSync(outPath, raw);
  }
  faces.push(`@font-face {
  font-family: '${spec.family}';
  src: url('/fonts/${outName}') format('woff2');
  font-weight: ${spec.weight};
  font-style: normal;
  font-display: ${spec.display};
}`);
  console.log(`[ok] ${outName} ${Math.round(readFileSync(outPath).length / 1024)}KB`);
}

writeFileSync(GENERATED_CSS, faces.join('\n\n') + '\n', 'utf8');
console.log(`[ok] ${GENERATED_CSS}`);
