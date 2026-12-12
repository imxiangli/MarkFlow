// 生成 THIRD_PARTY_NOTICES.md：收集会被打包进应用的第三方依赖（直接依赖 + 传递依赖）的许可文本。
// 用法：node scripts/gen-notices.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))

// 仅构建 / 开发期使用、不会进入安装包的直接依赖
const BUILD_ONLY = new Set(['electron', 'electron-builder', 'electron-vite', 'vite', 'typescript', 'sharp', 'playwright-core'])
const roots = Object.keys(pkg.devDependencies ?? {}).filter((n) => !BUILD_ONLY.has(n) && !n.startsWith('@types/'))

function resolveDir(name, from) {
  let dir = from
  while (true) {
    const p = path.join(dir, 'node_modules', name)
    if (fs.existsSync(path.join(p, 'package.json'))) return p
    const up = path.dirname(dir)
    if (up === dir) return null
    dir = up
  }
}

const found = new Map()
function visit(name, from) {
  const dir = resolveDir(name, from)
  if (!dir) return
  const real = fs.realpathSync(dir)
  const j = JSON.parse(fs.readFileSync(path.join(real, 'package.json'), 'utf8'))
  const key = `${j.name}@${j.version}`
  if (found.has(key)) return
  found.set(key, { dir: real, json: j })
  for (const dep of Object.keys(j.dependencies ?? {})) visit(dep, real)
}
for (const n of roots) visit(n, root)

// 个别包的 package.json 缺少 license 字段，按上游仓库声明补全
const OVERRIDE = { khroma: 'MIT' }
const licOf = (j) => OVERRIDE[j.name] ?? ((typeof j.license === 'string' ? j.license : j.license?.type) || (j.licenses ? j.licenses.map((l) => l.type).join(' OR ') : 'UNKNOWN'))
function licenseText(dir) {
  const f = fs.readdirSync(dir).find((n) => /^(licen[sc]e|copying|unlicense)(\..*)?$/i.test(n))
  return f ? fs.readFileSync(path.join(dir, f), 'utf8').trim() : null
}

const entries = [...found.entries()].sort(([a], [b]) => a.localeCompare(b))
let out = `# Third-Party Notices / 第三方开源软件声明\n\nMarkFlow 使用了下列开源软件。各组件的版权与许可归其各自作者所有，以下为其许可声明。\nMarkFlow includes the following open-source components, each under its own license.\n\n共 ${entries.length} 个组件 / ${entries.length} components.\n\n## 汇总 / Summary\n\n| 组件 | 版本 | 许可 |\n|---|---|---|\n`
for (const [, { json }] of entries) out += `| ${json.name} | ${json.version} | ${licOf(json).replace(/\|/g, '/')} |\n`
out += '\n## 许可全文 / License texts\n'
for (const [key, { dir, json }] of entries) {
  const text = licenseText(dir)
  out += `\n---\n\n### ${key}\n\nLicense: ${licOf(json)}${json.homepage ? `\nHomepage: ${json.homepage}` : ''}\n\n`
  out += text ? '```text\n' + text + '\n```\n' : `(包内未附许可文件，许可类型见上 / no license file shipped; see license identifier above.)\n`
}
fs.writeFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), out)
console.log(`wrote THIRD_PARTY_NOTICES.md with ${entries.length} packages`)
