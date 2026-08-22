import { normalizePathCandidate } from './path-candidate.ts'

export interface ConversationPathOptions {
  openPath(path: string): Promise<void>
  document?: Document
}

const MESSAGE = '[data-message-id], [data-turn-id], [data-role], .markdown-body, [class*="markdown"], [class*="message"]'
const EXCLUDED = 'pre, a, button, input, textarea, select, [contenteditable="true"], [contenteditable=""]'

interface PreviousAttributes {
  candidate: string | null
  role: string | null
  tabindex: string | null
  title: string | null
}

export function registerConversationPathInterception(options: ConversationPathOptions): () => void {
  const doc = options.document ?? document
  const decorated = new Map<HTMLElement, PreviousAttributes>()
  const notices = new Set<HTMLElement>()

  const eligibleCode = (target: EventTarget | null): HTMLElement | null => {
    const code = target instanceof doc.defaultView!.Element ? target.closest('code') : null
    if (!(code instanceof doc.defaultView!.HTMLElement)) return null
    if (code.closest(EXCLUDED) || !code.closest(MESSAGE)) return null
    return code
  }

  const candidateOf = (target: EventTarget | null): { code: HTMLElement; path: string } | undefined => {
    const code = eligibleCode(target)
    if (!code) return undefined
    const path = normalizePathCandidate(code.textContent ?? '')
    return path === undefined ? undefined : { code, path }
  }

  const decorate = (code: HTMLElement): void => {
    if (!decorated.has(code)) decorated.set(code, {
      candidate: code.getAttribute('data-dsh-path-candidate'), role: code.getAttribute('role'),
      tabindex: code.getAttribute('tabindex'), title: code.getAttribute('title'),
    })
    code.setAttribute('data-dsh-path-candidate', '')
    code.setAttribute('role', 'button')
    code.setAttribute('tabindex', '0')
    if (!code.title) code.title = '点击打开文件或目录'
  }

  const notice = (message: string): void => {
    const node = doc.createElement('div')
    node.className = 'dsh-path-opener-notice'
    node.textContent = `无法打开：${message}`
    doc.body.appendChild(node)
    notices.add(node)
    doc.defaultView?.setTimeout(() => { notices.delete(node); node.remove() }, 2600)
  }

  const activate = (event: Event, path: string): void => {
    event.preventDefault()
    event.stopPropagation()
    void Promise.resolve().then(() => options.openPath(path))
      .catch(error => { notice(error instanceof Error ? error.message : String(error)) })
  }

  const onPointerOver = (event: Event): void => {
    const candidate = candidateOf(event.target)
    if (candidate) decorate(candidate.code)
  }
  const onClick = (event: MouseEvent): void => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    const candidate = candidateOf(event.target)
    if (candidate) activate(event, candidate.path)
  }
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const candidate = candidateOf(event.target)
    if (candidate) activate(event, candidate.path)
  }

  const scan = (root: ParentNode): void => {
    const codes = root instanceof doc.defaultView!.HTMLElement && root.matches('code')
      ? [root]
      : [...root.querySelectorAll<HTMLElement>('code')]
    for (const code of codes) {
      const candidate = candidateOf(code)
      if (candidate) decorate(candidate.code)
    }
  }

  scan(doc)
  const observer = new doc.defaultView!.MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') {
        if (record.target.parentElement) scan(record.target.parentElement)
        continue
      }
      for (const node of record.addedNodes) {
        if (node instanceof doc.defaultView!.HTMLElement) scan(node)
        else if (node.parentElement) scan(node.parentElement)
      }
    }
  })
  observer.observe(doc.body, { childList: true, characterData: true, subtree: true })

  doc.addEventListener('pointerover', onPointerOver, true)
  doc.addEventListener('click', onClick, true)
  doc.addEventListener('keydown', onKeyDown, true)
  return () => {
    observer.disconnect()
    doc.removeEventListener('pointerover', onPointerOver, true)
    doc.removeEventListener('click', onClick, true)
    doc.removeEventListener('keydown', onKeyDown, true)
    for (const [code, previous] of decorated) {
      for (const [name, value] of Object.entries(previous)) {
        const attribute = name === 'candidate' ? 'data-dsh-path-candidate' : name
        if (value === null) code.removeAttribute(attribute)
        else code.setAttribute(attribute, value)
      }
    }
    for (const node of notices) node.remove()
    decorated.clear(); notices.clear()
  }
}
