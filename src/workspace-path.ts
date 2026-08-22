const ABSOLUTE_PATH = /^(?:\/|[a-z]:[\\/]|\\\\)/i

/** Resolve chat-relative paths the same way DSH's conversation surface does. */
export function resolveWorkspacePath(cwd: string | undefined, path: string): string {
  if (ABSOLUTE_PATH.test(path) || !cwd) return path
  const separator = cwd.includes('\\') ? '\\' : '/'
  return `${cwd.replace(/[\\/]+$/, '')}${separator}${path}`
}
