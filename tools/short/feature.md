# 测试全绿 · 功能篇

这只白龙接了一个活，给 Codex 聊天换一套表情。她把十三项字形测试跑了个全绿，然后发现绿龙还在。

[下载配乐版](https://github.com/YOUYUsanti/astra-mood/releases/download/v1.1.0/astra-all-green-demo-zh.mp4) · [下载完整工程](https://github.com/YOUYUsanti/astra-mood/releases/download/v1.1.0/astra-short-zh-source.zip) · [下载字幕](https://github.com/YOUYUsanti/astra-mood/releases/download/v1.1.0/astra-all-green-zh.srt)

## 播放与修改

竖版 1080 × 1920，30 帧每秒，共 41.4 秒。成片里的聊天框是动画示意。插件只在本机改变显示，原消息中的文字和表情仍照常计入 token。

使用 Node.js 22.2 以上版本和带 libx264、AAC 的 FFmpeg。在本目录执行以下命令。

```sh
npm install --no-save --ignore-scripts @napi-rs/canvas@1.2.1
node render-zh.cjs
node render-zh.cjs --render
```

第二行生成二十格预览 `check-zh.png`。第三行同时生成 `film-zh.mp4`。默认使用微软雅黑，也可将有权使用的中文字体放在当前目录并命名为 `local.ttf`。分镜、对白与动作在 `render-zh.cjs` 中。

把自己的混音放在同目录，命名为 `score-zh.wav`。建议用 48 kHz、41.4 秒的立体声音频。没有这个文件时输出静音视频。发布版音轨不单独分发。可按 `astra-zh.srt` 录旁白，画面已内置重点文字。如需嵌入可选的整段中文字幕轨，可执行

```sh
ffmpeg -i film-zh.mp4 -i astra-zh.srt -map 0:v -map 0:a -map 1:s -c copy -c:s mov_text -metadata:s:s:0 language=zho -movflags +faststart subtitled.mp4
```

## 加入旁白

保留配乐版 MP4，录好与字幕时间对齐的独立人声后，用 Python 3 和 FFmpeg 执行下列命令。示例中的 `music-cut.mp4` 指随工程交付的 41.4 秒配乐版文件。可替换为它的实际文件名。

```sh
python mix-voice.py music-cut.mp4 voice.wav -o dubbed.mp4
```

脚本在说话时自动压低配乐，保留原画面和中文字幕，不会覆盖已有的输出文件。念到“当然可以”时语气放松一点。等老大看清绿龙，再轻轻说“龙也绿着呢”。最后的绿龙不用替它配音。

## 分镜

| 起点（秒） | 画面 |
| --- | --- |
| 0.00 | Codex 表情替换插件，三枚普通表情翻面变成白龙 |
| 6.00 | 老大提出额外消耗要低，防御龙开始敲键盘 |
| 10.61 | 十三个字形逐一出现，盖章测试全绿 |
| 13.35 | 绿龙从聊天框里走出来 |
| 16.77 | 防御龙沉默，防住了自己 |
| 20.42 | 重试，白龙抱盾亮相 |
| 22.60 | 同一句话做上下对照，强调本机换图不增加 token |
| 28.72 | 同一条助手回复中重复笑脸，心情条升至第三档 |
| 35.98 | 开源，保留最后一秒的彩蛋 |

[白龙心情条源码和插件](https://github.com/YOUYUsanti/astra-mood) · 插画由 AI 辅助制作，代码、原创角色图及字幕按 MIT 许可证提供。
