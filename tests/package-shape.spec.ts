// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { apply, inject, name } from '../src/index.ts'

const root = resolve(import.meta.dirname, '..')

describe('DSH package boundary', () => {
  it('declares a client-only public package', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as Record<string, any>
    expect(pkg.name).toBe('dsh-path-opener')
    expect(pkg.version).toBe('0.1.0')
    expect(pkg.engines.node).toBe('>=20')
    expect(pkg.dependencies ?? {}).toEqual({})
    expect(pkg.dsh.bundle.patch).toBe('./cordis.patch.yml')
    expect(pkg.dsh.client.platform).toBe('web')
    expect(pkg.files).toContain('lib/client.js')
    const patch = readFileSync(resolve(root, 'cordis.patch.yml'), 'utf8')
    expect(patch).toMatch(/name:\s*['"]dsh-path-opener['"]/)
  })

  it('registers one effect and resolves the current workspace opener at activation time', async () => {
    let setup: (() => void | (() => void)) | undefined
    const first = vi.fn(async (_path: string) => {})
    const second = vi.fn(async (_path: string) => {})
    const ctx = {
      workspaces: { openPath: first },
      sessions: { list: { getSnapshot: () => ({ current: 's1', byId: { s1: { cwd: '/work' } } }) } },
      effect: (callback: () => void | (() => void)) => { setup = callback },
    }
    apply(ctx)
    expect(name).toBe('dsh-path-opener')
    expect(inject).toEqual(['workspaces', 'sessions'])
    const dispose = setup?.()
    ctx.workspaces.openPath = second
    const message = document.createElement('div'); message.className = 'markdown-body'
    const code = document.createElement('code'); code.textContent = 'README.md'; message.appendChild(code); document.body.appendChild(message)
    code.click()
    await vi.waitFor(() => { expect(second).toHaveBeenCalledWith('/work/README.md') })
    expect(first).not.toHaveBeenCalled()
    expect(document.querySelector('[data-dsh-path-opener-ready]')).not.toBeNull()
    if (typeof dispose === 'function') dispose()
    expect(document.querySelector('[data-dsh-path-opener-ready]')).toBeNull()
  })

  it('documents coexistence, installation, removal, and supported platforms', () => {
    for (const file of ['README.md', 'README_EN.md']) {
      const text = readFileSync(resolve(root, file), 'utf8')
      expect(text).toMatch(/dsh-better-sidebar/)
      expect(text).toMatch(/dsh-simple-sidebar/)
      expect(text).toMatch(/file:.*dsh-path-opener-0\.1\.0\.tgz/s)
      expect(text).toMatch(/remove dsh-path-opener/)
      expect(text).toMatch(/Intel/)
      expect(text).toMatch(/Apple Silicon/)
      expect(text).toMatch(/Windows/)
    }
  })

  it('ships reviewable local-tarball installers without source edits', () => {
    for (const file of ['scripts/install.sh', 'scripts/install.ps1']) {
      const text = readFileSync(resolve(root, file), 'utf8')
      expect(text).toMatch(/(?:PROFILE|Profile).*web/)
      expect(text).toMatch(/dsh plugin.*--profile.*add/s)
      expect(text).toMatch(/file:/)
      expect(text).not.toMatch(/Documents\/DSH\/deepseek-harness|packages\/client/)
    }
  })

  it('ships browser-native CSS rather than CSS Modules-only syntax', () => {
    const css = readFileSync(resolve(root, 'src/style.css'), 'utf8')
    expect(css).not.toContain(':global(')
    expect(css).toContain('[data-dsh-path-candidate]')
    expect(css).toContain('.dsh-path-opener-notice')
  })
})
