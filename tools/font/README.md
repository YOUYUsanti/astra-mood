# 重建 Astra Daily Fang

日常构建插件可直接使用仓库里的字体。要检查字形或替换自己的图案，使用 Python 3.10 或更高版本和 `fonttools==4.69.1`。以下命令从仓库根目录执行。

本机已有指定版本的 fonttools 时，运行

```sh
python tools/font/build.py --verify
```

也可以直接从本地的纯 Python wheel 离线运行，无需安装。把命令末尾的文件名换成实际位置。

```sh
python -I -B tools/font/build.py --verify --wheel fonttools-4.69.1-py3-none-any.whl
```

脚本只写入 `dist/AstraDaily-Fang.ttf`。它会回读全部 13 个彩色字形，核对单色轮廓、字符宽度和带 U+FE0F 的变体映射。`--verify` 还会逐字节比较 `assets/AstraDaily-Fang.ttf`。原版 SHA-256 为 `562bb9f4b158abb05747c1e182707a85abf41d44983436eff6c4d53eb5d2324e`。

## 修改字形

- `png/` 存放 13 张 96 × 96 的透明 PNG。彩色字体直接嵌入这些图片，重新压缩也会改变文件摘要。
- `glyphs.json` 按字形顺序保存字符和单色后备轮廓。每条记录的 `id` 对应同名 PNG，`outline` 是 48 × 48 网格，`#` 表示填充，`.` 表示留空。
- 修改素材后去掉 `--verify` 重新生成。需要让插件使用新字体时，再将构建结果复制到 `assets/AstraDaily-Fang.ttf` 并执行 `npm run build`。更换字符还需同步维护 `src/index.js` 的 `unicodeRange` 与 `assets/expressions.json`。
