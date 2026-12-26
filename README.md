# 白龙心情条 · Astra Mood

「测试全绿。」<br>
「我看见了。龙也绿着呢。」

[在 B 站看《测试全绿》](https://www.bilibili.com/video/BV1GgS5ziE4K/) · [下载 41 秒功能篇](https://github.com/YOUYUsanti/astra-mood/releases/download/v1.1.0/astra-all-green-demo-zh.mp4) · [看 28 秒原版](https://github.com/YOUYUsanti/astra-mood/releases/download/v1.1.0/astra-all-green.mp4) · [下载离线试玩页](https://github.com/YOUYUsanti/astra-mood/releases/download/v1.1.0/astra-mood-demo.html) · [下载插件](https://github.com/YOUYUsanti/astra-mood/releases/download/v1.1.0/ct-astra-mood-1.1.0.zip)

![防御龙抱盾出场，示例回复下方依次显示偷看、思考和彻底破防](docs/mood.png)

Astra Mood 是一个给 Codex Tweaks 用的社区前端插件。它让聊天里的 🐉 变成一只抱着盾牌的白龙，还会在每条助手回复下方收集最多三种心情。连续笑三次，她会直接笑倒。

**换图这一步额外消耗 0 token。** 插件在本机用字体替换 13 个 Emoji 的显示，再按同一条助手回复里的表情生成心情条。原消息里的文字和 Emoji 照常计入 token，插件不会为了换图再请求一次模型。

## 先逗一下龙

下载上面的 HTML，用桌面浏览器打开。清空输入框，点三次笑脸，或者试试下表里的句子。页面包含全部素材，可以断网玩。

| 输入 | 会出现什么 |
| --- | --- |
| 我先看看 👀　有道理 🤔　等等，说我呢 😭😭😭 | 三种心情并排，最后一只彻底破防 |
| 😂 🤣 😹 | 三个笑脸归在一起，升到「彻底笑爆」 |
| 🐉 | 单独出场的防御龙，最大 112 像素 |
| 我就[再测一个] | 白龙专属梗图 |
| 龙、🐲 | 保持原样 |

悬停看大图，点击固定，点空白处或按 Esc 收起。每条回复重新计数。超过三种时保留最先出现的三种，它们仍然可以继续升级。笑、惊喜、生气、大哭有三档。插件按符号和短标记匹配，不猜测说话人的情绪。

## 装到 Codex

本项目独立于 OpenAI 和 Codex Tweaks。开发环境为 Windows 桌面版 Codex 和 Codex Tweaks 3.5.13，使用 renderer API v3。需要已安装并运行的 Codex Tweaks。

1. 从 [Releases](https://github.com/YOUYUsanti/astra-mood/releases/latest) 下载 `ct-astra-mood-1.1.0.zip`。请选这个插件包，GitHub 自动生成的 Source code 包用于开发。
2. 在 Tweaks 的本地功能包安装入口选择该 ZIP，安装后启用 `ct-astra-mood`。若旧窗口尚未刷新，先保存手头工作，再重载管理器。管理器重启可能影响其他扩展的临时连接。
3. 请助手回复一行含 🐉 的文字，再回复一行含 😂🤣😹 的文字，观察正文和下方心情条。禁用该插件即可撤掉它加的样式和心情条。

字体已嵌入插件。只想试正文表情，可以单独安装 [Astra Daily Fang](assets/AstraDaily-Fang.ttf) 并在支持自选字体的应用中优先使用该字体。它只覆盖下列 13 个字符，其他字符需要后备字体。手动安装或选择过字体的用户要单独恢复原字体设置。

> 😂 🥹 😏 🤔 🤩 😑 😠 😭 👀 😳 😴 🫶 🐉

## 作用范围

- 正文通过字体改变外观，复制出来的纯文字仍保留原字符。其他设备没有同一字体时，看到的可能还是一条绿龙。
- 心情条只收集带有最终回答标记的助手消息。它跳过用户消息、代码、引用、链接和若干工具区域。普通文字「龙」不会触发替换。
- 插件使用页面内的 DOM 和字体接口，自身不联网、不写聊天记录、不修改发送内容，无需 Node 后端权限。运行时会读取匹配到的回复正文，在内存中维护当前心情和界面节点。宿主的权限和数据处理由宿主自行管理。
- 客户端更新可能改变消息标记和字体继承。找不到明确的最终回答节点时，该条回复不会生成心情条。已做离线测试和 Windows 隔离客户端的合成消息测试，未覆盖所有客户端版本。

## 源码与二次创作

Node.js 22.2 或更高版本即可构建插件。核心构建、测试和 ZIP 打包只用 Node 内置模块，无需安装依赖。

```sh
npm test
npm run verify
npm run build
```

输出为 `dist/ct-astra-mood-1.1.0.zip`。`verify` 比较发布版三个文件的 SHA-256，改过代码或图案后应使用普通构建。

| 文件 | 用途 |
| --- | --- |
| [src/index.js](src/index.js) | 识别最终回复、加载字体、增量更新和卸载 |
| [src/mood.js](src/mood.js) | 表情归类、等级、展示与放大 |
| [assets/expressions.json](assets/expressions.json) | 25 组反应、别名与 34 张图的对应关系 |
| [assets/stickers](assets/stickers) | 替换心情条的透明 PNG |
| [tools/font](tools/font) | 从 13 张小图和单色轮廓重建字体 |
| [tools/short](tools/short) | 修改片尾、台词和节奏，重新渲染短片 |
| [功能篇剪辑工程](tools/short/feature.md) | 41 秒功能篇的分镜、中文字幕和旁白混音脚本 |

## 授权与制作

仓库内的代码、原创角色图和字体采用 [MIT 许可证](LICENSE)。白龙与绿龙的插画由 AI 辅助制作，心情条的设计受聊天软件的表情汇总方式启发。发布页成片使用原创生成配乐。视频工程默认输出静音版本，可自行加入有权使用的音轨。仓库不包含客户端、第三方管理器或系统字体。
