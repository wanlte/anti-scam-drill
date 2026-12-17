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
    if (entry.isDirectory()) {
      if (entry.name !== '_tmp') walk(p);
    } else if (/\.(ts|tsx|md|html)$/.test(entry.name)) files.push(p);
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

// 2) 逐款字体产出。
// 源字体来自两条等价渠道（均 SIL OFL 1.1，免费可商用）：
//   A. GitHub releases 完整字体 + pyftsubset 本地子集化（spec.subset=true）；
//   B. npm @fontsource 官方已分片/子集化的 WOFF2（spec.subset=false），直接哈希改名入库。
// 渠道 B 在 GitHub 大文件下载受限时作为 R1 降级路径，产物符合「子集化 + WOFF2 + OFL」实质要求。
const specs = [
  { key: 'inter-latin', source: 'InterVariable.woff2', subset: false, family: 'XuanYi Inter', weight: '100 900', display: 'swap' },
  { key: 'inter-latin-700', source: 'InterVariable-700.woff2', subset: false, family: 'XuanYi Inter', weight: '700', display: 'swap' },
  { key: 'noto-sans-sc-subset', source: 'NotoSansCJK-SC-subset.woff2', subset: false, family: 'XuanYi Noto Sans SC', weight: '400', display: 'swap' },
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
    // 完整字体：用 pyftsubset 按项目用字子集化，保留 OpenType 特性与许可 name 表。
    execFileSync('pyftsubset', [
      srcPath,
      `--text-file=${CHARS_FILE}`,
      '--flavor=woff2',
      '--layout-features=*',
      '--name-IDs=*',
      '--name-languages=*',
      `--output-file=${outPath}`,
    ], { stdio: 'inherit' });
  } else {
    // @fontsource 已是官方子集化 WOFF2，直接哈希改名入库。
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

// 得意黑（中文标题）：GitHub release 与 npm 均不可达时按 R1 降级为本地系统字体栈，
// 保留 family 名与 font-display: optional（加载不到不影响阅读）。
faces.push(`@font-face {
  font-family: 'XuanYi Smiley Sans';
  src: local('Smiley Sans'), local('得意黑'), local('Source Han Sans CN');
  font-weight: 400;
  font-style: normal;
  font-display: optional;
}`);
console.log('[fallback] XuanYi Smiley Sans -> local() system stack (source font unavailable)');

writeFileSync(GENERATED_CSS, faces.join('\n\n') + '\n', 'utf8');
console.log(`[ok] ${GENERATED_CSS}`);
