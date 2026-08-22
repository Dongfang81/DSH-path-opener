# dsh-path-opener

A tiny DeepSeek Harness client companion that recognizes file and directory paths in conversation Markdown and makes them accessible by mouse and keyboard.

It owns no sidebar. Every accepted path is delegated to DSH's current `workspaces.openPath()` method, so it coexists with the full `dsh-better-sidebar`: Files, Terminal, Side Chat, and the rest remain available while Better Sidebar receives the new inline path activations.

## Supported combinations

- Personal/power users: `dsh-better-sidebar` + `dsh-path-opener`. For Side Chat, use the tested `dsh-better-sidebar@0.15.2` or a newer compatible release.
- Focused company client: `dsh-simple-sidebar` only. Do not combine this plugin with `dsh-simple-sidebar@0.1.x`, which already includes the same interaction.
- Plain DSH: the plugin falls back to DSH's default workspace opener.

Supports macOS Intel, macOS Apple Silicon, and Windows with Node.js 20 or newer. It has no `node-pty`, native binary, HTTP route, or filesystem service.

## Install

Download `dsh-path-opener-0.1.0.tgz` from [GitHub Releases](https://github.com/Dongfang81/DSH-path-opener/releases), then run:

```bash
dsh plugin --profile web add file:/absolute/path/dsh-path-opener-0.1.0.tgz
```

Or use the included scripts:

```bash
bash scripts/install.sh /absolute/path/dsh-path-opener-0.1.0.tgz
```

```powershell
.\scripts\install.ps1 -Tarball C:\absolute\path\dsh-path-opener-0.1.0.tgz
```

Restart DSH and hard-refresh the page after installation.

## Verify

Have the assistant emit inline paths such as `README.md`, `./docs/spec.md:42`, or `C:\Users\Alice\report.docx`. A candidate receives a dotted underline; click it or focus it and press Enter/Space.

Code blocks, URLs, email addresses, commands, and member expressions such as `react.useState` are excluded.

## Remove

```bash
dsh plugin --profile web remove dsh-path-opener
```

Restart DSH afterward. The full `dsh-better-sidebar` remains untouched.

## Development

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm pack
```

License: MIT.
