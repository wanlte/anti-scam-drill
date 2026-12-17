# 字体源（临时目录，产物入库到 public/fonts/）

- InterVariable.woff2 — rsms/inter releases，SIL OFL 1.1，许可随包
- NotoSansCJK-VF.otf — notofonts/noto-cjk releases，SIL OFL 1.1
- SmileySans-Oblique.otf — atelier-anchor/smiley-sans releases，SIL OFL 1.1

运行 `npm run fonts:subset`（等价于 `node scripts/subset-fonts.mjs`）生成产物。
MiSans 因子集化授权灰区不入库（设计文档 §6.6）。
