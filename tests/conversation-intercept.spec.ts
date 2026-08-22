// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerConversationPathInterception } from '../src/conversation-intercept.ts'

function inlineCode(text = 'README.md'): HTMLElement {
  const message = document.createElement('div')
  message.className = 'markdown-body'
  const code = document.createElement('code')
  code.textContent = text
  message.appendChild(code)
  document.body.appendChild(message)
  return code
}

afterEach(() => { document.body.innerHTML = '' })

describe('conversation path interception', () => {
  it('decorates existing and dynamically inserted candidates without requiring a pointer', async () => {
    const existing = inlineCode('README.md')
    const dispose = registerConversationPathInterception({ openPath: async () => {} })
    expect(existing.getAttribute('tabindex')).toBe('0')
    const added = inlineCode('./docs/spec.md')
    await vi.waitFor(() => { expect(added.getAttribute('tabindex')).toBe('0') })
    dispose()
  })

  it('decorates a streamed code node when its text becomes a path', async () => {
    const streamed = inlineCode('loading')
    const dispose = registerConversationPathInterception({ openPath: async () => {} })
    expect(streamed.hasAttribute('tabindex')).toBe(false)
    streamed.textContent = 'README.md'
    await vi.waitFor(() => { expect(streamed.getAttribute('tabindex')).toBe('0') })
    dispose()
  })

  it('decorates and opens eligible inline paths once', async () => {
    const openPath = vi.fn(async () => {})
    const dispose = registerConversationPathInterception({ openPath })
    const code = inlineCode('`README.md`')
    code.dispatchEvent(new Event('pointerover', { bubbles: true }))
    expect(code.dataset.dshPathCandidate).toBe('')
    expect(code.getAttribute('role')).toBe('button')
    expect(code.getAttribute('tabindex')).toBe('0')
    expect(code.title).toMatch(/打开/)
    code.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }))
    await vi.waitFor(() => { expect(openPath).toHaveBeenCalledTimes(1) })
    expect(openPath).toHaveBeenCalledWith('README.md')
    dispose()
  })

  it.each(['Enter', ' '])('supports the %j keyboard key', async key => {
    const openPath = vi.fn(async () => {})
    const dispose = registerConversationPathInterception({ openPath })
    const code = inlineCode()
    code.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key }))
    await vi.waitFor(() => { expect(openPath).toHaveBeenCalledWith('README.md') })
    dispose()
  })

  it('excludes code outside messages and inside interactive or block ancestors', () => {
    const openPath = vi.fn(async () => {})
    const dispose = registerConversationPathInterception({ openPath })
    const outside = document.createElement('code'); outside.textContent = 'README.md'; document.body.appendChild(outside)
    outside.click()
    for (const tag of ['pre', 'a', 'button'] as const) {
      const message = document.createElement('div'); message.className = 'markdown-body'
      const parent = document.createElement(tag); const code = document.createElement('code'); code.textContent = 'README.md'
      parent.appendChild(code); message.appendChild(parent); document.body.appendChild(message); code.click()
    }
    expect(openPath).not.toHaveBeenCalled()
    dispose()
  })

  it('leaves modified clicks and rejected candidates untouched', () => {
    const openPath = vi.fn(async () => {})
    const dispose = registerConversationPathInterception({ openPath })
    inlineCode().dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0, metaKey: true }))
    inlineCode('react.useState').click()
    expect(openPath).not.toHaveBeenCalled()
    dispose()
  })

  it('surfaces opener errors without throwing from the event handler', async () => {
    const dispose = registerConversationPathInterception({ openPath: async () => { throw new Error('open failed') } })
    inlineCode().click()
    await vi.waitFor(() => { expect(document.querySelector('.dsh-path-opener-notice')?.textContent).toContain('open failed') })
    dispose()
  })

  it('surfaces synchronous opener failures too', async () => {
    const dispose = registerConversationPathInterception({ openPath: (() => { throw new Error('sync failed') }) as () => Promise<void> })
    inlineCode().click()
    await vi.waitFor(() => { expect(document.querySelector('.dsh-path-opener-notice')?.textContent).toContain('sync failed') })
    dispose()
  })

  it('tears down listeners and decorations', () => {
    const openPath = vi.fn(async () => {})
    const dispose = registerConversationPathInterception({ openPath })
    const code = inlineCode(); code.dispatchEvent(new Event('pointerover', { bubbles: true }))
    dispose(); code.click()
    expect(openPath).not.toHaveBeenCalled()
    expect(code.hasAttribute('data-dsh-path-candidate')).toBe(false)
    expect(code.hasAttribute('role')).toBe(false)
    expect(code.hasAttribute('tabindex')).toBe(false)
  })

  it('chains through a Better Sidebar-style current opener exactly once', async () => {
    const original = vi.fn(async (_path: string) => {})
    const betterSidebar = vi.fn(async (path: string) => { await original(path) })
    const dispose = registerConversationPathInterception({ openPath: betterSidebar })
    inlineCode('./docs/spec.md:12').click()
    await vi.waitFor(() => { expect(betterSidebar).toHaveBeenCalledWith('./docs/spec.md') })
    expect(betterSidebar).toHaveBeenCalledTimes(1)
    expect(original).toHaveBeenCalledTimes(1)
    dispose()
  })
})
