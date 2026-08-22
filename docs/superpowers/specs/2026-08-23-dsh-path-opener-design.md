# dsh-path-opener Design

## Goal

Create a small public DSH client plugin that turns likely file and directory references in assistant conversation prose into accessible one-click targets. It must coexist with the full `dsh-better-sidebar`: clicks enter DSH's existing `ctx.workspaces.openPath()` funnel, so Better Sidebar can open the target in its editor while a DSH installation without Better Sidebar retains its normal host/open-app behavior.

## Users and distributions

- Personal/power-user setup: full `dsh-better-sidebar` plus `dsh-path-opener`.
- Company employee setup: `dsh-simple-sidebar` already includes the same interaction and does not install this companion.
- Plain DSH setup: `dsh-path-opener` delegates to the stock workspace opener.

The package and GitHub repository are named `dsh-path-opener`. Version `0.1.0` is distributed as a public GitHub Release tarball; npm publication is not required.

## Architecture

The plugin is client-only and owns no filesystem API, sidebar service, HTTP route, terminal, or native dependency. It injects the conversation/workspace runtime, installs capture listeners on `document`, and delegates an accepted click to the current `ctx.workspaces.openPath` function.

This delegation is deliberate: the full Better Sidebar already wraps `ctx.workspaces.openPath`, so load order does not require a direct dependency on `ctx.betterSidebar`. If Better Sidebar is active, its wrapper receives the request. If it is absent or declines, DSH's original opener receives the request.

The package contains three small units:

1. `path-candidate`: pure normalization and conservative path recognition.
2. `conversation-intercept`: DOM eligibility, decoration, mouse/keyboard activation, and teardown.
3. `index`: Cordis client entry and effect registration.

## Recognition rules

Only inline `<code>` elements inside a recognized conversation/Markdown message container are eligible. The plugin excludes code blocks and interactive/editable ancestors such as `pre`, `a`, `button`, `input`, `textarea`, and contenteditable regions.

Accepted examples include:

- `README.md`
- `./docs/spec.md:42`
- `/Users/alice/project/report.md`
- `C:\Users\Alice\report.docx`
- `Annual Report 2026.docx`
- directory-looking relative/absolute paths containing `/` or `\`

Rejected examples include URLs, email addresses, shell commands, multiline text, prose, and member expressions such as `react.useState`. Bare dotted names are accepted only for a conservative allowlist of common preview, document, archive, and executable extensions.

Markdown backticks, matching quotes, and editor-style `:line[:column]` suffixes are removed before delegation. The plugin does not stat the path or alter it into an absolute path; DSH/Better Sidebar remains the authority for scope and resolution.

## Interaction and accessibility

Eligible inline code receives a dotted underline, pointer cursor, tooltip, `role="button"`, and `tabindex="0"`. A primary unmodified click, Enter, or Space calls `ctx.workspaces.openPath(normalizedPath)` once. Modified clicks and non-primary mouse buttons are left untouched.

Errors from the opener are surfaced as a short non-blocking notice. The plugin prevents default behavior only after a candidate passes recognition. Teardown removes listeners and every attribute added to decorated nodes, making reload/HMR safe.

## Compatibility and ownership

- Supported: DSH web/desktop clients with Node.js 20 or newer on macOS Intel, macOS Apple Silicon, and Windows.
- No direct dependency on `dsh-better-sidebar` or `dsh-simple-sidebar`.
- No `betterSidebar` service provider and no `/sidebar/*` route ownership, so it cannot collide with either sidebar package.
- `dsh-simple-sidebar` users should not install this plugin because the same interaction is already built in; duplicate installation is harmless only if the simple sidebar is changed later to coordinate interception, so it is documented as unsupported for version `0.1.0`.

## Packaging and installation

The package ships one browser client bundle, public type declarations, a Cordis bundle patch, README files, license, and cross-platform install scripts. Production dependencies must be pure JavaScript and must not include `node-pty` or native binaries.

Installation from the GitHub Release uses the official file channel:

```bash
dsh plugin --profile web add file:/absolute/path/dsh-path-opener-0.1.0.tgz
```

After installation, DSH must be restarted or the client page fully reloaded according to the host's plugin reload behavior.

## Testing

Unit tests cover normalization, false positives, DOM scope exclusions, pointer/keyboard activation, single delegation, error notice behavior, and teardown. Package tests assert the client-only artifact boundary and absence of sidebar routes/native dependencies.

An integration fixture chains a fake Better Sidebar-style `openPath` wrapper before the companion and proves one inline-code activation reaches the wrapper exactly once. A real packed-plugin DSH mount smoke verifies the package loads without crashing; manual acceptance uses the installed full Better Sidebar and confirms a Markdown path opens in its Files/editor tab while Terminal and Side Chat remain available.

## Non-goals

- Rendering or editing files.
- Owning a file browser, sidebar, or system-app policy.
- Discovering paths in ordinary prose outside inline code.
- Resolving path existence before delegation.
- Intercepting URLs.
- Replacing Better Sidebar's existing `openPath` preference or editor behavior.
