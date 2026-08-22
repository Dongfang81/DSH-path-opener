import { describe, expect, it } from 'vitest'
import { resolveWorkspacePath } from '../src/workspace-path.ts'

describe('workspace path resolution', () => {
  it('resolves relative paths against POSIX and Windows session roots', () => {
    expect(resolveWorkspacePath('/work/project', 'README.md')).toBe('/work/project/README.md')
    expect(resolveWorkspacePath('C:\\Work\\Project', '.\\README.md')).toBe('C:\\Work\\Project\\.\\README.md')
  })

  it('preserves absolute paths and paths without an available session root', () => {
    expect(resolveWorkspacePath('/work', '/tmp/report.md')).toBe('/tmp/report.md')
    expect(resolveWorkspacePath('C:\\Work', 'D:\\Reports\\report.docx')).toBe('D:\\Reports\\report.docx')
    expect(resolveWorkspacePath('/work', '\\\\server\\share\\report.pdf')).toBe('\\\\server\\share\\report.pdf')
    expect(resolveWorkspacePath(undefined, 'README.md')).toBe('README.md')
  })
})
