import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import type { UserConfig } from 'tsdown'

const CSS_PREFIX = '\0dsh-path-opener-css:'
const CSS_SUFFIX = '.mjs'

const cssPlugin = {
  name: 'dsh-path-opener-css',
  resolveId(source: string, importer?: string) {
    if (!source.endsWith('.css')) return null
    return CSS_PREFIX + resolve(importer ? dirname(importer) : '.', source) + CSS_SUFFIX
  },
  async load(id: string) {
    if (!id.startsWith(CSS_PREFIX)) return null
    const path = id.slice(CSS_PREFIX.length, -CSS_SUFFIX.length)
    const css = await readFile(path, 'utf8')
    return `const css=${JSON.stringify(css)};const old=document.querySelector('style[data-dsh-path-opener]');old?.remove();const tag=document.createElement('style');tag.dataset.dshPathOpener='';tag.textContent=css;document.head.appendChild(tag);export default css;`
  },
}

export default [
  {
    entry: { index: 'src/host.ts' }, outDir: 'lib', format: ['esm'], platform: 'node',
    target: 'es2024', fixedExtension: false, dts: false, clean: true,
  },
  {
    entry: { client: 'src/index.ts' }, outDir: 'lib', format: 'cjs', platform: 'browser',
    target: 'es2024', dts: false, clean: false, plugins: [cssPlugin],
    outputOptions: {
      entryFileNames: 'client.js', codeSplitting: false,
      banner: `window.__ModuleLoader__.load({ id: "dsh-path-opener", factory: (require) => {`,
      intro: 'var module = { exports: {} }; var exports = module.exports;',
      footer: 'return module.exports; } });',
    },
  },
] satisfies UserConfig[]
