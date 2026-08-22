# dsh-path-opener Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and release a client-only DSH companion plugin that makes conservative inline-code file paths clickable and delegates them through `ctx.workspaces.openPath()`.

**Architecture:** Pure recognition lives in `src/path-candidate.ts`; DOM eligibility and activation live in `src/conversation-intercept.ts`; `src/index.ts` registers one Cordis client effect. The package owns no host routes and never references `betterSidebar`, so the full Better Sidebar can remain the active `openPath` wrapper.

**Tech Stack:** TypeScript 5.6, React-free browser code, Cordis/DSH client runtime peer types, Vitest + jsdom, tsdown, pnpm 11, Playwright for packed DSH mount smoke.

**Spec:** `docs/superpowers/specs/2026-08-23-dsh-path-opener-design.md`

## Global Constraints

- Package/repository name is exactly `dsh-path-opener`; initial version is `0.1.0`.
- Node.js floor is 20; supported packaging targets are macOS Intel, macOS Apple Silicon, and Windows.
- The plugin is client-only: no host API, HTTP route, filesystem access, sidebar provider, terminal, or native dependency.
- Every accepted activation delegates exactly once to the current `ctx.workspaces.openPath(normalizedPath)`.
- Only inline code in recognized conversation/Markdown containers is eligible; code blocks and interactive/editable ancestors are excluded.
- GitHub Release tarball is the distribution channel; npm publication is not required.

---

### Task 1: Pure path recognition and project test harness

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `tests/path-candidate.spec.ts`
- Create: `src/path-candidate.ts`

**Interfaces:**
- Produces: `normalizePathCandidate(raw: string): string | undefined`
- Produces: `isPathCandidate(raw: string): boolean`

- [ ] **Step 1: Create the test harness and failing recognition test**

Create a minimal ESM package with scripts `test`, `typecheck`, `build`, and `pack`; dev dependencies are `typescript`, `vitest`, `jsdom`, `tsdown`, `@types/node`, `@deepseek-ai/cordis`, and the DSH client runtime packages used by Task 3. Configure Vitest for Node by default and use the jsdom file pragma where needed.

Write `tests/path-candidate.spec.ts` with exact assertions for:

```ts
expect(normalizePathCandidate('`README.md`')).toBe('README.md')
expect(normalizePathCandidate('./docs/spec.md:42')).toBe('./docs/spec.md')
expect(normalizePathCandidate('/Users/alice/report.md')).toBe('/Users/alice/report.md')
expect(normalizePathCandidate('C:\\Users\\Alice\\report.docx')).toBe('C:\\Users\\Alice\\report.docx')
expect(normalizePathCandidate('Annual Report 2026.docx')).toBe('Annual Report 2026.docx')
expect(normalizePathCandidate('https://example.com/a.md')).toBeUndefined()
expect(normalizePathCandidate('person@example.com')).toBeUndefined()
expect(normalizePathCandidate('pnpm test')).toBeUndefined()
expect(normalizePathCandidate('react.useState')).toBeUndefined()
expect(normalizePathCandidate('a.md\nb.md')).toBeUndefined()
```

- [ ] **Step 2: Run the test and verify RED**

Run: `pnpm test tests/path-candidate.spec.ts`

Expected: FAIL because `src/path-candidate.ts` does not exist or does not export the requested functions.

- [ ] **Step 3: Implement conservative normalization**

Implement quote/backtick stripping, `:line[:column]` stripping, URL/email/command/control-character rejection, absolute/relative/separator detection, and a lowercase extension allowlist containing common source/text/image/PDF/Office/archive/application extensions. `isPathCandidate` returns whether normalization succeeded.

- [ ] **Step 4: Run tests and typecheck**

Run: `pnpm test tests/path-candidate.spec.ts && pnpm typecheck`

Expected: all recognition assertions pass and TypeScript exits 0.

- [ ] **Step 5: Commit**

```bash
git add package.json pnpm-lock.yaml tsconfig.json vitest.config.ts .gitignore tests/path-candidate.spec.ts src/path-candidate.ts
git commit -m "feat: recognize safe conversation path candidates"
```

### Task 2: Accessible conversation interception and Better Sidebar chaining

**Files:**
- Create: `tests/conversation-intercept.spec.ts`
- Create: `src/conversation-intercept.ts`
- Create: `src/style.css`

**Interfaces:**
- Consumes: `normalizePathCandidate(raw)` from Task 1.
- Produces: `registerConversationPathInterception(options: { openPath(path: string): Promise<void>; document?: Document }): () => void`

- [ ] **Step 1: Write failing DOM behavior tests**

Under jsdom, construct `.markdown-body > code` and assert pointerover adds `data-dsh-path-candidate`, `role="button"`, `tabindex="0"`, and a tooltip. Assert an unmodified primary click, Enter, and Space each call `openPath('README.md')` exactly once. Add separate tests proving no call occurs for code outside a message, inside `pre`/`a`/`button`, for modified clicks, or for rejected candidates. Add a teardown test asserting listeners stop firing and attributes are removed. Add a chain test where `openPath` is a fake Better Sidebar wrapper that records the path before delegating, and assert one activation reaches it once.

- [ ] **Step 2: Run the DOM test and verify RED**

Run: `pnpm test tests/conversation-intercept.spec.ts`

Expected: FAIL because `registerConversationPathInterception` is missing.

- [ ] **Step 3: Implement delegated capture listeners**

Implement an `eligibleCode(target)` helper using `closest`. Register capture listeners for `pointerover`, `click`, and `keydown`. Decorate only eligible recognized elements; track decorated elements in a `Set<HTMLElement>`. On activation, prevent default/propagation only after recognition, call the injected current opener, and catch rejection to append a temporary `.dsh-path-opener-notice` element. The disposer removes listeners, notices, and all attributes it added.

Create CSS for dotted candidate underlines and a fixed non-blocking notice using DSH color variables with safe fallback colors.

- [ ] **Step 4: Run focused and full tests**

Run: `pnpm test tests/conversation-intercept.spec.ts && pnpm test`

Expected: all interaction, exclusion, chaining, error, and teardown tests pass.

- [ ] **Step 5: Commit**

```bash
git add tests/conversation-intercept.spec.ts src/conversation-intercept.ts src/style.css
git commit -m "feat: delegate accessible inline path clicks"
```

### Task 3: DSH client bundle and release boundary

**Files:**
- Create: `src/index.ts`
- Create: `src/context-types.ts`
- Create: `tsdown.config.ts`
- Create: `cordis.patch.yml`
- Create: `types/index.d.ts`
- Create: `tests/package-shape.spec.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: `registerConversationPathInterception` from Task 2.
- Produces: DSH client plugin exports `name`, `inject`, and `apply(ctx)`.

- [ ] **Step 1: Write failing package/client tests**

Assert `package.json` has name/version, a `dsh.bundle.patch`, client platform `web`, an explicit `files` allowlist, no production dependencies, and Node `>=20`. Assert `cordis.patch.yml` inserts only `dsh-path-opener`. Import the client entry with a fake Context and assert `apply` registers one effect whose setup delegates through the *current* `ctx.workspaces.openPath`; replacing that method after `apply` but before activation must be observed.

- [ ] **Step 2: Run the package test and verify RED**

Run: `pnpm test tests/package-shape.spec.ts`

Expected: FAIL because the manifest/client entry/bundle patch are absent.

- [ ] **Step 3: Implement the DSH entry and bundle**

Define the narrow Context surface (`effect`, `workspaces.openPath`). Export `inject = ['workspaces']`. In the effect, pass `openPath: path => ctx.workspaces.openPath(path)` rather than capturing the method early. Configure tsdown to emit one browser CJS module-loader artifact `lib/client.js` registered as `dsh-path-opener`, inline the plugin code/CSS, and leave DSH/React platform modules external only if they are actually imported. Add hand-maintained public declarations without Node types.

- [ ] **Step 4: Build and inspect the artifact**

Run: `pnpm test && pnpm typecheck && pnpm build && pnpm pack`

Expected: commands exit 0; tarball contains only the manifest, patch, `lib/client.js`, types, READMEs, license, and install scripts. Run `tar -tzf dsh-path-opener-0.1.0.tgz` and `rg -n "node-pty|/sidebar/|betterSidebar|node:" lib/client.js`; the grep must return no matches.

- [ ] **Step 5: Commit**

```bash
git add src/index.ts src/context-types.ts tsdown.config.ts cordis.patch.yml types/index.d.ts tests/package-shape.spec.ts package.json pnpm-lock.yaml
git commit -m "feat: package dsh-path-opener client plugin"
```

### Task 4: Documentation, cross-platform CI, real DSH smoke, and public release

**Files:**
- Create: `README.md`
- Create: `README_EN.md`
- Create: `LICENSE`
- Create: `scripts/install.sh`
- Create: `scripts/install.ps1`
- Create: `scripts/e2e-mount.sh`
- Create: `tests/e2e/mount.e2e.ts`
- Create: `playwright.config.ts`
- Create: `.github/workflows/ci.yml`

**Interfaces:**
- Consumes: packed `dsh-path-opener-0.1.0.tgz` from Task 3.
- Produces: public installation, rollback, CI, and GitHub Release workflow.

- [ ] **Step 1: Write README/install-script assertions**

Extend `tests/package-shape.spec.ts` to require Chinese/English documentation covering full Better Sidebar coexistence, the warning not to combine with `dsh-simple-sidebar@0.1.x`, file-tarball installation, removal, and the supported platforms. Assert both install scripts invoke the official `dsh plugin --profile web add file:<tarball>` route and never edit DSH source.

- [ ] **Step 2: Run the package test and verify RED**

Run: `pnpm test tests/package-shape.spec.ts`

Expected: FAIL on missing documentation/scripts.

- [ ] **Step 3: Add docs, scripts, CI, and smoke fixture**

Document installation and acceptance checks. Add Bash and PowerShell scripts that take an explicit local tarball path, validate it, and call DSH. Add CI jobs for typecheck/test/build/package on Ubuntu and build/package matrices on `macos-15-intel`, `macos-latest`, and `windows-latest`. Add a packed-plugin smoke that creates a temporary DSH web profile, installs the tarball, boots DSH, and asserts `[data-dsh-path-opener-ready]` is present without loading any sidebar of its own.

- [ ] **Step 4: Run complete verification**

Run:

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm pack
pnpm test:mount
git diff --check
```

Expected: every command exits 0. Then temporarily install the tarball beside the local `dsh-better-sidebar@0.12.2`, restart the test DSH profile, inject `.markdown-body > code` with `README.md`, and verify the Better Sidebar wrapper receives exactly one open while its Terminal and Side Chat registrations remain present.

- [ ] **Step 5: Commit and publish through GitHub**

```bash
git add README.md README_EN.md LICENSE scripts tests/e2e playwright.config.ts .github/workflows/ci.yml package.json pnpm-lock.yaml
git commit -m "docs: prepare dsh-path-opener v0.1.0 release"
git push -u origin codex/initial-release
```

Create a PR into `main`, wait for every CI job, squash merge it, then create public Release `v0.1.0` with `dsh-path-opener-0.1.0.tgz` attached. Finally download the release asset to a fresh temporary directory, inspect its SHA-256/tar contents, and run the file installation command against a scratch DSH profile.
