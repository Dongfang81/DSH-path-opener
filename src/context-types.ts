export interface PathOpenerContext {
  workspaces: { openPath(path: string): Promise<void> }
  sessions: {
    list: {
      getSnapshot(): {
        current?: string
        byId: Record<string, { cwd?: string } | undefined>
      }
    }
  }
  effect(setup: () => void | (() => void), label?: string): void
}
