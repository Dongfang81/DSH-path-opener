import type { PathOpenerContext } from './context-types.ts'
import { registerConversationPathInterception } from './conversation-intercept.ts'
import { resolveWorkspacePath } from './workspace-path.ts'
import './style.css'

export const name = 'dsh-path-opener'
export const inject = ['workspaces', 'sessions'] as const

export function apply(ctx: PathOpenerContext): void {
  ctx.effect(() => {
    const marker = document.createElement('span')
    marker.hidden = true
    marker.setAttribute('data-dsh-path-opener-ready', '')
    document.body.appendChild(marker)
    const dispose = registerConversationPathInterception({
      openPath: path => {
        const snapshot = ctx.sessions.list.getSnapshot()
        const cwd = snapshot.current === undefined ? undefined : snapshot.byId[snapshot.current]?.cwd
        return ctx.workspaces.openPath(resolveWorkspacePath(cwd, path))
      },
    })
    return () => { dispose(); marker.remove() }
  }, 'dsh-path-opener: conversation paths')
}
