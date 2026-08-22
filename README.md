# dsh-path-opener

一个很小的 DeepSeek Harness 客户端伴生插件：识别对话 Markdown 中的文件/目录路径，让它们可以用鼠标或键盘一键打开。

它不提供自己的侧边栏，而是把路径交给 DSH 当前的 `workspaces.openPath()`。因此它可以与完整的 `dsh-better-sidebar` 共存：Better Sidebar 会继续提供 Files、Terminal、Side Chat 等全部功能，同时接管本插件产生的文件打开请求。

## 适用组合

- 个人/高级用户：`dsh-better-sidebar` + `dsh-path-opener`。需要 Side Chat 时建议使用已联调的 `dsh-better-sidebar@0.15.2` 或更高兼容版本。
- 公司精简客户端：只使用 `dsh-simple-sidebar`；`dsh-simple-sidebar@0.1.x` 已内置相同能力，请勿重复安装本插件。
- 普通 DSH：本插件会回退到 DSH 默认文件打开方式。

支持 macOS Intel、macOS Apple Silicon 和 Windows；要求 Node.js 20 或更高版本。没有 `node-pty`、原生二进制、HTTP 路由或文件系统服务。

## 安装

从 [GitHub Releases](https://github.com/Dongfang81/DSH-path-opener/releases) 下载 `dsh-path-opener-0.1.0.tgz`，然后执行：

```bash
dsh plugin --profile web add file:/绝对路径/dsh-path-opener-0.1.0.tgz
```

也可以使用仓库内的安装脚本：

```bash
bash scripts/install.sh /绝对路径/dsh-path-opener-0.1.0.tgz
```

Windows PowerShell：

```powershell
.\scripts\install.ps1 -Tarball C:\完整路径\dsh-path-opener-0.1.0.tgz
```

安装后重启 DSH 客户端或服务，并硬刷新页面。

## 验证

让助手输出内联路径，例如 `README.md`、`./docs/spec.md:42` 或 `C:\Users\Alice\report.docx`。候选路径会出现虚线下划线；点击或聚焦后按 Enter/空格即可打开。

插件会排除代码块、URL、邮箱、命令和 `react.useState` 这类成员表达式，减少误触。

## 移除

```bash
dsh plugin --profile web remove dsh-path-opener
```

移除后重启 DSH。完整 `dsh-better-sidebar` 不受影响。

## 开发

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm pack
```

许可证：MIT。
