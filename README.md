# MarkFlow

跨平台（macOS / Windows / Linux）的 Markdown 阅读与编辑工具：打开文件夹按目录浏览文档，阅读 / 编辑 / 分栏三种视图，完整的 Markdown 语法与公式、图表等高级特性渲染，并注册为系统的 Markdown “打开方式”。也能打开任何文本和代码文件（语法高亮、保留原编码与换行符），二进制文件显示其类型图标。

![MarkFlow](docs/screenshot.png)

## 功能

**阅读与编辑**

- 三种视图：阅读（渲染预览）、编辑（源码）、分栏（左右实时预览，双向同步滚动）
- **阅读模式下直接编辑**：双击任意内容块，或点悬停工具栏上的铅笔按钮，就会在原位置打开这一块的 Markdown 源码进行编辑；按 Esc 或 ⌘/Ctrl+Enter 完成，点“取消”放弃修改。文末的“添加内容”可以追加新内容。阅读模式下也能用 ⌘/Ctrl+Z 撤销。双击编辑可在「设置 → 预览」中关闭
- **单块源码**：悬停工具栏上的 `</>` 按钮可把任意一块切换成高亮显示的 Markdown 源码，再点一次恢复渲染；打印和导出始终使用渲染结果
- **图形放大查看**：点击 Mermaid / Graphviz / ECharts / PlantUML 图表或图片，打开全屏查看器。支持滚轮缩放、拖动平移、双击放大或还原、适应窗口、1:1 原始大小，图表可导出为 SVG
- CodeMirror 6 编辑器：Markdown 语法高亮、代码块内多语言高亮、列表自动续写、查找替换、多光标
- **查找与替换**：悬浮在编辑区右上角的查找面板，跟随浅色 / 深色主题，显示匹配数（如 `3/120`），支持区分大小写、全字匹配、正则和选中全部结果，替换行可折叠。输入时自动跳到第一个结果（中文输入法选词完成后才搜索），结果滚动到视图中央；当前结果以橙色实底突出，并有放大回弹效果，其余结果为黄色。阅读模式的查找栏外观和效果相同。大文档只在按回车时跳转，匹配数在后台分片统计，不会卡住界面
- 格式工具栏与快捷键：加粗、斜体、标题、引用、列表、任务、代码块、表格、公式…
- **Sublime Text 风格快捷键**：多光标（⌘D 选中下一个、⇧⌘L 拆分多行、⌃⇧↑/↓ 加光标）、行操作（⇧⌘D 复制行、⌃⌘↑/↓ 移动行、⌘J 合并行、⌃⇧K 删除行）、`⌘K` 组合键（⌘K ⌘U 大写、⌘K ⌘1–9 按标题级别折叠…）、命令面板（⇧⌘P）、Goto Anything（⌘P，支持 `文件:行号`、`@标题`、`#文件夹内标题`）、⌘R 跳转到标题、⌃G 跳转到行、书签（⌘F2 / F2）、跳回 / 前进（⌃- / ⌃⇧-）、⌘1–9 切换标签页、专注模式（⌃⇧⌘F）。Windows / Linux 使用 Sublime 对应的 Ctrl / Alt 键位，完整列表见 [docs/shortcuts.md](docs/shortcuts.md)
- 粘贴 / 拖入图片自动保存到文档旁的 `assets/` 目录并插入相对链接
- **从 Excel / Numbers / WPS / Google 表格复制的单元格粘贴为 Markdown 表格**（第一行作表头，数字列右对齐，单元格内换行转为 `<br>`，合并单元格展开）；只复制一个单元格时粘贴其值。从 Word 或网页复制的富文本粘贴为文字，而不是它附带的截图；只有剪贴板里确实只有图片时才按图片粘贴。想要原始的制表符文本可用 ⇧⌘V（粘贴并匹配缩进）
- 在阅读模式中直接点击任务列表复选框即可修改源文件
- 多标签页、未保存提示、自动保存（可选）、文件被外部修改时自动重载或提示
- **崩溃恢复**：新建或修改后尚未保存的内容会实时备份（停止输入约 0.7 秒后写入）。程序崩溃、被强制结束或断电后再次打开，这些文档会以“未保存”状态自动恢复。如果期间磁盘上的文件被别处修改过，会提示冲突，由你选择保留哪个版本。关闭窗口或退出时如有未保存的文档，除了“保存”和“不保存”，还可以选择 **“暂存”**：修改不写入文件，下次打开 MarkFlow 时以“未保存”状态原样恢复（macOS 上关闭最后一个窗口后程序仍在运行，再打开的新窗口也会恢复）。超大文件无法备份，有这类文档未保存时不提供“暂存”。正常保存，或选择“不保存”，都会删除对应备份
- 导出 HTML（含已渲染的图表）、导出 PDF、打印

**任意文件**

- **任何文本文件都能打开和编辑**，与扩展名无关（`.log`、`.conf`、`Dockerfile`、无扩展名的脚本…）：打开时读取文件开头判断是否为文本
- **新建文档可设置类型**：新建的文档默认是 Markdown，点状态栏右下角的类型名（或右键标签页、在命令面板输入“设置文档类型”）可改为纯文本、HTML、JavaScript 等 140 多种类型；内容和撤销历史都保留，标签名、语法高亮和保存时建议的扩展名随之变化。保存后以文件名为准（选了 HTML 却存成 `.md`，就是 Markdown 文档）
- **代码语法高亮**：140 多种语言（TypeScript、Python、Go、Rust、Java、C/C++、Shell、SQL、YAML、JSON、Dockerfile、Nginx…），按文件名、常见文件名（`Makefile`、`.bashrc`、`Gemfile`…）和首行 `#!` 自动识别；点状态栏的语言名或在命令面板输入“设置语法”可手动切换。代码文件里 Markdown 格式快捷键（⌘B 等）不生效，⌘/ 按该语言的注释语法切换注释
- **编码与换行符**：自动识别 UTF-8、UTF-8 BOM、UTF-16 LE/BE、GB18030（GBK）、Big5、Shift_JIS、EUC-KR、Windows-1252，并保留 LF / CRLF；保存时沿用原编码和换行符。点状态栏的编码可“通过编码重新打开”或“通过编码保存”（例如把 GBK 文件转为 UTF-8），点 LF / CRLF 可切换换行符。若内容中有原编码无法表示的字符，会询问是否改用 UTF-8 保存，不会静默丢字
- **大文件**（16 MB 以上，最大 1 GB，参考 Sublime 的做法）：文件分块读取、解码后直接变成编辑器的行，界面显示打开进度，可随时取消；不会出现一份完整的大字符串，也不会在界面状态里再存一份副本。纯 ASCII / 拉丁字符的行按单字节存储，只有含中文等宽字符的行才占双字节，内存约为文件大小的 1.5 倍（250 MB 的 SQL 导出约 1 秒打开、占用约 360 MB）。编辑时不再每次按键都复制整篇文本；保存时分块写入临时文件再替换原文件，保留原编码和换行符。大文件模式下关闭预览、字数统计、崩溃备份、自动保存和自动换行（超长行只绘制可见部分），默认不做语法高亮（可在状态栏手动选择语法）；文件在外部被修改时按修改时间判断并重新载入
- **二进制文件**（压缩包、PDF、音视频、字体、可执行文件…）在中间显示系统的文件类型图标、类型、大小和修改时间，可“用默认应用打开”或在访达 / 资源管理器中显示；内容被误判为二进制时可“仍以文本方式打开”
- 文件树标题栏的眼睛按钮可在“只显示 Markdown”和“显示所有文件”之间切换；显示所有文件时，文件夹搜索也会搜索其中的文本文件

**文件夹工作区**

- 打开文件夹后在侧边栏以目录树浏览（默认只显示 Markdown 文件，可切换显示全部）
- 新建 / 重命名 / 删除（移到废纸篓）、在访达 / 资源管理器中显示、复制路径
- 文件夹实时监听：增删文件自动刷新。macOS / Windows 上整个文件夹只用一个系统原生的递归监听（FSEvents / ReadDirectoryChangesW），几千个子目录的大文件夹也能秒开、秒关；Linux 使用 inotify
- 大纲面板（当前标题高亮）、全文搜索（大小写 / 全字 / 正则）、快速打开 / Goto Anything（⌘P / Ctrl+P）
- 相对链接、`[[双链]]`、`![[图片嵌入]]` 在应用内直接跳转
- 启动时恢复上次的文件夹和标签页

**渲染支持的语法**

| 类别 | 内容 |
| --- | --- |
| CommonMark | 标题、段落、强调、引用、列表、代码、链接、图片、分割线、HTML |
| GFM | 表格（对齐）、删除线、任务列表、自动链接、脚注、提示块 `> [!NOTE]` |
| 数学 | KaTeX：`$…$`、`$$…$$`、```` ```math ````，含 mhchem 化学式 `\ce{}` |
| 图表 | Mermaid（流程图 / 时序图 / 甘特图 / 类图…）、Graphviz（dot）、ECharts、PlantUML（可选，联网） |
| 扩展 | Emoji `:smile:`、上标 `^x^`、下标 `~x~`、高亮 `==x==`、插入 `++x++`、缩写、定义列表、自定义容器 `::: tip`、属性 `{#id .class width=200}`、标题锚点、`[TOC]` 目录、YAML Front Matter |
| 代码 | highlight.js 190+ 种语言高亮、一键复制 |

完整示例见应用内「帮助 → Markdown 语法示例」或 [docs/markdown-guide.zh-CN.md](docs/markdown-guide.zh-CN.md)。

## 系统“打开方式”注册

| 平台 | 注册内容 |
| --- | --- |
| macOS | 在「设置 → 通用 → 文件关联」勾选默认编辑器。取消勾选会恢复先前的应用。若先前的应用不可用，则使用文本编辑（TextEdit）。可把文件夹拖到 Dock 图标上打开 |
| Windows | 通过 NSIS 安装后，在「设置 → 通用 → 文件关联」进入系统“默认应用”页面，按文件类型选择 MarkFlow 或其他编辑器。文件和文件夹的右键菜单也提供 “Open with MarkFlow” |
| Linux | 安装 deb 或将 AppImage 集成到桌面系统后，可在「设置 → 通用 → 文件关联」勾选或取消默认编辑器。设置写入当前用户的 MIME 首选项 |

支持的类型包括 Markdown、纯文本、日志、CSV、JSON、YAML、TOML、XML、HTML、CSS，以及 JavaScript、Python、Go、Rust、Java、C/C++、Shell 等常见源代码。具体类型由各系统的文件关联机制决定。

系统注册随新版安装包更新。通过应用内增量更新升级的用户可安装完整新版以注册新增类型。

应用为单实例：再次双击文件会在已打开的窗口中以新标签打开；打开另一个文件夹会新开窗口。

## 开发

需要 Node.js ≥ 22。

```bash
npm install          # 若 npm 未执行依赖的安装脚本，postinstall 会自动下载 Electron
npm run dev          # 开发模式（热更新）
npm run typecheck    # 类型检查
npm run test:md      # Markdown 渲染单元测试
npm run test:e2e     # 端到端测试（Playwright 驱动真实应用，截图输出到 tests/output/）
npm run test:update  # 增量更新端到端测试（需先 `npx electron-builder --mac --dir`，驱动打包后的应用）
npm run test:recovery  # 崩溃恢复端到端测试（编辑中途强制结束进程，再检查恢复结果）
npm run test:reading   # 阅读模式端到端测试（块编辑、单块源码、图形放大查看）
npm run test:keys      # 快捷键单元测试（键位注册表、编辑命令、标题解析、面板解析）
npm run test:text      # 文本文件单元测试（二进制判断、编码识别与往返、换行符、语法识别）
npm run test:watch     # 文件夹监听单元测试（大文件夹只占一个句柄、关闭耗时、增删改事件、忽略目录）
npm run test:shortcuts # 快捷键端到端测试（真实按键、⌘K 组合键、菜单、命令面板、书签、跳回、专注模式）
npm run test:files     # 任意文件端到端测试（代码高亮、GB18030 / UTF-16 / CRLF 保存、二进制文件视图）
npm run test:large     # 大文件夹端到端测试（2000 个子目录：监听句柄数、目录树更新、退出耗时）
npm run test:paste     # 表格粘贴单元测试（制表符文本解析、Markdown 表格生成）
npm run test:paste-e2e # 表格粘贴端到端测试（Excel / Google 表格 / Word / 网页 / 图片 / 代码文件 / 块编辑器）
npm run test:find      # 查找端到端测试（面板样式、匹配数、边输边跳、居中、高亮与放大、替换、深色主题、阅读模式）
npm run test:largefile # 大文件单元测试（分块解码与换行符、编码中途回退、分块写入、单字节分段）
node tests/large-file-e2e.mjs # 大文件端到端测试（约 250 MB 的 SQL：打开耗时、内存、跳转、超长行、编辑保存、外部修改）
npm run docs:shortcuts # 根据 src/shared/keybindings.ts 重新生成 docs/shortcuts*.md 和 README / 指南里的快捷键表
```

国内网络可在 `~/.npmrc` 中设置 `electron_mirror=https://npmmirror.com/mirrors/electron/`。

## 打包

```bash
npm run dist:mac     # .dmg + .zip（arm64 / x64）
npm run dist:win     # NSIS 安装包 + 便携 zip（x64 / arm64）
npm run dist:linux   # AppImage + deb + tar.gz
```

产物位于 `release/<版本号>/`。NSIS、AppImage、deb 的打包工具是 x86 程序，请在对应平台（或 Apple Silicon 上安装 Rosetta）构建；仓库已附带 GitHub Actions 工作流 [.github/workflows/build.yml](.github/workflows/build.yml)，推送 `v*` 标签即可在三个平台原生构建。

未配置签名证书时，macOS 安装包未签名，从网络下载后首次打开需在“系统设置 → 隐私与安全性”中允许，或执行 `xattr -cr /Applications/MarkFlow.app`。

## 自动更新（增量）

安装包约 130 MB，其中 Electron 运行时占了绝大部分，而且基本不变；应用自身代码压缩后只有约 4 MB，并拆成 280 个左右的独立文件。因此更新分两种：

| 类型 | 何时使用 | 下载量 |
| --- | --- | --- |
| **增量更新** | Electron 版本没变（绝大多数版本） | 只下载内容有变化的文件。实测只改业务代码时约 **30–40 KB** |
| 完整更新 | 升级了 Electron 运行时 | 下载对应平台的完整包，重启时自动安装（见下表） |

更新默认来自 GitHub 仓库 [imxiangli/MarkFlow](https://github.com/imxiangli/MarkFlow) 的 Releases（`package.json` 中的 `"markflow": { "github": "imxiangli/MarkFlow" }`）。完整更新在三个平台上的安装方式：

| 平台 | 下载 | 安装 |
| --- | --- | --- |
| macOS | `MarkFlow-<版本>-mac-<arm64/x64>.zip` | 解压到用户数据目录，退出后替换正在使用的 `MarkFlow.app` 并重新打开。如果应用所在目录不可写（例如直接从 DMG 运行），改为下载后在 Finder 中手动打开 |
| Windows | `MarkFlow-Setup-<版本>-<x64/arm64>.exe` | 退出后以静默模式运行安装程序（`/S --updated --force-run`），保留原安装位置，装完自动启动。便携版（zip）改为打开安装程序 |
| Linux | `MarkFlow-<版本>-linux-x86_64.AppImage` | 替换正在运行的 AppImage 文件并重新启动。通过 `.deb` 安装的用户会下载新的 `.deb` 并交给系统的软件包安装器 |

**工作原理**

- `src/bootstrap/` 是安装包里唯一不会被热更新替换的引导程序。启动时它检查 `<用户数据>/updates/state.json`，如果有更新、兼容且没被标记为失败的版本，就加载 `updates/<版本>/out/main/index.js`，否则加载安装包自带的代码。
- 更新器（`src/main/updater.ts`）每 6 小时读取一次 `releases/latest/download/latest.json`，并用内置的 Ed25519 公钥校验签名（签名从对应版本的标签 `releases/download/v<版本>/latest.json.sig` 读取）。然后逐个文件比对哈希：本地已有的文件直接复制，其余文件从清单里记录的地址下载（预发布 `update-files` 的附件）。全部解压并校验后，才原子地切换到新版本，下次启动生效（也可以点"重启并更新"）。
- **回滚保护**：新版本加载时出错，或连续两次没能完成启动，引导程序会把它标记为失败，自动回到安装包自带的版本，之后也不会再下载这个版本。
- 渲染层的 chunk 使用固定文件名，第三方库拆分到独立的 `vendor-*.js`，所以改一处代码只会影响一个文件，不会连带改动其他文件。

**发布流程（GitHub Releases）**

一次性准备：

```bash
npm run update:keygen      # 生成签名密钥：公钥写入 src/main/update-public-key.ts，私钥在 keys/（已忽略，请务必备份）
```

把 `keys/update-private.pem` 的全部内容添加为仓库密钥 `MARKFLOW_UPDATE_KEY`（GitHub → Settings → Secrets and variables → Actions）。

每次发版，在 main 分支、工作区干净时执行一条命令（用 `pnpm` 或 `npm run` 都行）：

```bash
pnpm release                  # 修订号 +1：1.1.0 → 1.1.1
pnpm release minor            # 次版本 +1：1.1.0 → 1.2.0（major 同理）
pnpm release 1.3.0            # 指定版本号
pnpm release -m "- 新增……\n- 修复……"   # 指定更新说明（会显示在应用的「更新说明」里）
pnpm release --dry-run        # 只检查并显示将要做的事，不改任何东西
npm run release -- --dry-run  # 用 npm 时选项前要加 --
```

脚本 [scripts/release.mjs](scripts/release.mjs) 会依次：检查（在 main、工作区干净、没落后于 origin、版本号合法且没发布过、自上个版本以来有新提交）→ 显示版本号和更新说明并等你确认（`-y` 跳过）→ 类型检查、全部单元测试、构建 → 修改 `package.json` / `package-lock.json` 的版本号并提交 `Release x.y.z` → 打带更新说明的标签 → 把提交和标签一起推送 → 等待 CI 构建发布，再按应用读取的方式校验线上的更新，并告诉你已安装的上一个版本需要下载多少。任何一步失败都会停下并说明仓库有没有被改动；推送失败时会自动撤销本地的版本提交和标签。

更新说明不指定时，用自上个版本以来的提交标题生成；`-e` 可以在编辑器里修改，`-F <文件>` 从文件读取。其他选项：`--skip-checks` 跳过检查，`--no-watch` 推送后不等待 CI，`pnpm release --watch v1.2.0` 只等待并校验已推送的版本，`--help` 查看全部说明。等待 CI 时会请求 GitHub API，匿名每小时 60 次，设置环境变量 `GITHUB_TOKEN` 可以放宽。

> 项目的依赖由 npm 管理。pnpm 12 默认会在运行脚本前先 `pnpm install`，把 `node_modules` 改成 pnpm 的结构，所以仓库里的 [pnpm-workspace.yaml](pnpm-workspace.yaml) 用 `verifyDepsBeforeRun: false` 关掉了它，`pnpm release` 只是运行脚本。安装依赖请继续用 `npm ci`。

推送标签后，[.github/workflows/build.yml](.github/workflows/build.yml) 会在三个平台上构建安装包，然后在 `release` 任务里：

1. 检查标签与 `package.json` 版本一致，并确认签名私钥与应用内置的公钥匹配；
2. 生成签名的 `latest.json` 和 `latest.json.sig`。程序文件（`<sha256>.gz`，按内容哈希命名）统一放在预发布 `update-files` 里，所有版本共用：已有的直接引用，只上传新增或变化的，上传后先逐个下载校验；
3. 先创建草稿 Release 并上传全部安装包和更新文件，最后再正式发布。发布的那一刻 `releases/latest` 才切换过去，所以已安装的应用不会读到上传了一半的版本。

> 版本 Release 页面只有安装包和 `latest.json`。`update-files` 是所有版本共用的程序文件库，已安装的应用从这里下载，请不要删除它或其中的文件。发布完成后，CI 会用 `scripts/verify-github-feed.mjs` 按应用的方式检查一遍线上的更新（签名、每个文件的哈希、每个安装包），也可以随时手动运行：`node scripts/verify-github-feed.mjs imxiangli/MarkFlow`。

**自建更新服务器（可选）**

如果 GitHub 访问不稳定，也可以把更新放在自己的静态服务器上。在应用的「设置 → 更新」里填写服务器地址，或在 `package.json` 中设置 `"markflow": { "updateUrl": "https://你的域名/markflow/" }`（优先于 `github`）。设置里也可以填 `github:用户名/仓库`，改用其他仓库的 Releases。

```bash
npm run build
npm run release:update -- --notes "修复了……"        # 生成 release/update/
npm run deploy:update -- deploy@updates.example.com:/opt/markflow-update/data
npm run verify:update -- https://updates.example.com/markflow/
```

**更新服务器的要求和四种部署方式**（Docker + Caddy 自动 HTTPS、已有 nginx、对象存储 + CDN、Node + systemd）见 [docs/update-server.md](docs/update-server.md)。对应的配置文件都在 [server/](server) 目录下。

> 私钥一旦丢失，已安装的客户端就无法再验证新的更新，只能重新分发安装包。

## 目录结构

```
src/
  bootstrap/   启动引导：选择运行安装包自带的代码还是增量更新后的代码
  main/        Electron 主进程：窗口、菜单、IPC、文件监听、文件关联、本地资源协议、更新器
  preload/     安全的 contextBridge API
  shared/      主进程与渲染进程共享的类型、常量、多语言文案
  renderer/    React 界面
    src/markdown/   Markdown 渲染管线（markdown-it 插件、净化、图表）
    src/editor/     CodeMirror 配置与格式化命令
    src/components/ 侧边栏、标签页、编辑器、预览、设置等
build/         图标与安装包资源（electron-builder）
scripts/       图标生成、发布 / 部署 / 校验增量更新、生成签名密钥
server/        更新服务器：Docker + Caddy、nginx 配置、Node 静态服务器、systemd 单元
docs/          内置的语法示例文档
tests/         单元测试与端到端测试
```

## 快捷键

<!-- shortcuts:start -->
| 命令 | macOS | Windows / Linux |
| --- | --- | --- |
| 快速打开… | ⌘P | Ctrl+P |
| 命令面板… | ⇧⌘P | Ctrl+Shift+P |
| 跳转到标题… | ⌘R | Ctrl+R |
| 跳转到行… | ⌃G | Ctrl+G |
| 在文件夹中搜索 | ⇧⌘F | Ctrl+Shift+F |
| 查找 | ⌘F | Ctrl+F |
| 替换… | ⌥⌘F | Ctrl+H |
| 保存 | ⌘S | Ctrl+S |
| 切换阅读/编辑 | ⌥⌘E | Ctrl+Alt+E |
| 阅读模式 | ⌥⌘1 | Ctrl+Alt+1 或 Alt+Shift+1 |
| 编辑模式 | ⌥⌘2 | Ctrl+Alt+2 或 Alt+Shift+2 |
| 分栏模式 | ⌥⌘3 | Ctrl+Alt+3 或 Alt+Shift+3 |
| 切换侧边栏 | ⌘\\ 或 ⌘K ⌘B | Ctrl+\\ 或 Ctrl+K Ctrl+B |
| 专注模式 | ⌃⇧⌘F | Shift+F11 |
| 加粗 | ⌘B | Ctrl+B |
| 斜体 | ⌘I | Ctrl+I |
| 超链接 | ⌥⌘K | Ctrl+Alt+K |
| 行内代码 | ⌃\` | Ctrl+\` |
| 标题 1–6 | ⌃⌘1 … ⌃⌘6 | Ctrl+1 … Ctrl+6 |
| 选中下一个相同项 | ⌘D | Ctrl+D |
| 拆分为多行光标 | ⇧⌘L | Ctrl+Shift+L |
| 复制行 / 选区 | ⇧⌘D | Ctrl+Shift+D |
| 上移行 | ⌃⌘↑ | Ctrl+Shift+Up |
| 下移行 | ⌃⌘↓ | Ctrl+Shift+Down |
| 切换注释 | ⌘/ | Ctrl+/ |
| 转为大写 | ⌘K ⌘U | Ctrl+K Ctrl+U |
| 后退 | ⌃- | Alt+- |
| 添加 / 取消书签 | ⌘F2 | Ctrl+F2 |
| 下一个标签页 | ⌥⌘→ 或 ⇧⌘\] 或 ⌃⇥ | Ctrl+PageDown 或 Ctrl+Tab |

完整列表见 [docs/shortcuts.md](docs/shortcuts.md)，也可以按 ⇧⌘P / Ctrl+Shift+P 打开命令面板查看。
<!-- shortcuts:end -->

## 许可

本项目采用 [MarkFlow 个人使用许可](LICENSE)：仅允许个人非商业使用，**禁止商业售卖**、付费分发或在营利环境中使用。如需商业授权，请联系作者。
