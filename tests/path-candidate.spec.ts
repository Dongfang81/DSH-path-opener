import { describe, expect, it } from 'vitest'
import { isPathCandidate, normalizePathCandidate } from '../src/path-candidate.ts'

describe('path candidates', () => {
  it('normalizes useful macOS, Linux, and Windows paths', () => {
    expect(normalizePathCandidate('`README.md`')).toBe('README.md')
    expect(normalizePathCandidate('./docs/spec.md:42')).toBe('./docs/spec.md')
    expect(normalizePathCandidate('/Users/alice/report.md')).toBe('/Users/alice/report.md')
    expect(normalizePathCandidate('C:\\Users\\Alice\\report.docx')).toBe('C:\\Users\\Alice\\report.docx')
    expect(normalizePathCandidate('Annual Report 2026.docx')).toBe('Annual Report 2026.docx')
    expect(normalizePathCandidate('../docs')).toBe('../docs')
    expect(isPathCandidate('photo.PNG')).toBe(true)
  })

  it('rejects prose, URLs, email, commands, members, and unsafe input', () => {
    expect(normalizePathCandidate('hello world')).toBeUndefined()
    expect(normalizePathCandidate('https://example.com/a.md')).toBeUndefined()
    expect(normalizePathCandidate('person@example.com')).toBeUndefined()
    expect(normalizePathCandidate('pnpm test')).toBeUndefined()
    expect(normalizePathCandidate('rm ./README.md')).toBeUndefined()
    expect(normalizePathCandidate('sudo cat /etc/passwd')).toBeUndefined()
    expect(normalizePathCandidate('sudo -u root cat /etc/passwd')).toBeUndefined()
    expect(normalizePathCandidate('env DEBUG=1 bash ./scripts/install.sh')).toBeUndefined()
    expect(normalizePathCandidate('bash ./scripts/install.sh')).toBeUndefined()
    expect(normalizePathCandidate('sh ./scripts/install.sh')).toBeUndefined()
    expect(normalizePathCandidate('zsh ./scripts/install.sh')).toBeUndefined()
    expect(normalizePathCandidate('type C:\\Users\\Alice\\report.docx')).toBeUndefined()
    expect(normalizePathCandidate('Get-Content .\\report.md')).toBeUndefined()
    expect(normalizePathCandidate('Start-Process C:\\Temp\\report.pdf')).toBeUndefined()
    expect(normalizePathCandidate('react.useState')).toBeUndefined()
    expect(normalizePathCandidate('a.md\nb.md')).toBeUndefined()
    expect(normalizePathCandidate('README.unknownextension')).toBeUndefined()
  })
})
