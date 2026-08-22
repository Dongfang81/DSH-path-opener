const EXTENSIONS = new Set([
  'md', 'markdown', 'txt', 'log', 'json', 'jsonc', 'yaml', 'yml', 'toml', 'ini', 'conf',
  'js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'css', 'scss', 'less', 'html', 'htm', 'xml',
  'py', 'rb', 'go', 'rs', 'java', 'c', 'h', 'cc', 'cpp', 'hpp', 'cs', 'php', 'sh',
  'zsh', 'bash', 'fish', 'ps1', 'sql', 'graphql', 'vue', 'svelte', 'csv', 'tsv',
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif', 'pdf',
  'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'pages', 'numbers', 'key',
  'zip', 'rar', '7z', 'tar', 'gz', 'dmg', 'exe', 'msi',
])

const SPECIAL_NAMES = /^(?:Makefile|Dockerfile|LICENSE|README|CHANGELOG)$/i
const COMMAND_WRAPPER = /^(?:sudo|doas|env)(?:\s|$)/i
const COMMAND = /^(?:npm|pnpm|yarn|bun|node|deno|python\d*|ruby|php|bash|sh|zsh|fish|csh|ksh|wsl|git|gh|cd|ls|dir|cat|type|open|start|xdg-open|rm|rmdir|del|erase|cp|copy|mv|move|mkdir|md|touch|chmod|chown|grep|rg|find|sed|awk|less|more|head|tail|code|notepad|explorer|cmd(?:\.exe)?|powershell|pwsh|get-content|invoke-item|start-process)\s+/i

export function normalizePathCandidate(raw: string): string | undefined {
  let value = raw.trim()
  if (value.startsWith('`') && value.endsWith('`') && value.length > 2) value = value.slice(1, -1).trim()
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1).trim()
  if (value === '' || value.length > 1024 || /[\r\n\0]/.test(value)) return undefined
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value) || /[|;&<>]/.test(value)) return undefined
  if (/^[^/\\\s]+@[^/\\\s]+$/.test(value) || COMMAND_WRAPPER.test(value) || COMMAND.test(value)) return undefined

  value = value.replace(/:(\d+)(?::\d+)?$/, '')
  const base = value.split(/[\\/]/).pop() ?? ''
  const dot = base.lastIndexOf('.')
  const knownExtension = dot > 0 && EXTENSIONS.has(base.slice(dot + 1).toLowerCase())
  const pathLike = value.startsWith('/') || value.startsWith('./') || value.startsWith('../')
    || /^[a-z]:[\\/]/i.test(value) || value.includes('/') || value.includes('\\')
    || knownExtension || SPECIAL_NAMES.test(base)
  return pathLike ? value : undefined
}

export function isPathCandidate(raw: string): boolean {
  return normalizePathCandidate(raw) !== undefined
}
