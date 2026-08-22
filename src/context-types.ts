export interface PathOpenerContext {
  workspaces: { openPath(path: string): Promise<void> }
  effect(setup: () => void | (() => void), label?: string): void
}
