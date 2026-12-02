#!/usr/bin/env node
/**
 * 一键发版：
 *
 *   pnpm release                 修订号 +1（1.1.0 → 1.1.1）
 *   pnpm release 1.2.0           指定版本号（也可以写 patch / minor / major）
 *   pnpm release minor -m "- 新增……\n- 修复……"
 *
 * 做的事（任何一步失败都会停下，并说明是否改动过仓库）：
 *   1. 检查：在 main 分支、工作区干净、没落后于 origin、版本号合法且没发布过、有新提交
 *   2. 展示版本号和发布说明，确认后继续（-y 跳过确认）
 *   3. 类型检查、全部单元测试、构建（和 CI 一致，更快失败）
 *   4. 修改 package.json / package-lock.json 的版本号，提交 "Release x.y.z"
 *   5. 打带发布说明的标签 vx.y.z，把提交和标签原子地推送到 origin
 *   6. 等待 GitHub Actions 构建和发布，再按应用读取的方式校验线上的更新
 *
 * 发布说明（标签的说明，会显示在应用的「更新说明」里）：
 *   -m / --notes <文本>        直接给出，`\n` 表示换行
 *   -F / --notes-file <文件>   从文件读取
 *   -e / --edit                在编辑器里修改（以 # 开头的行会被忽略）
 *   都不给时，用自上个版本以来的提交标题自动生成。
 *
 * 其他选项：
 *   -y, --yes           不确认，直接发布
 *   -n, --dry-run       只检查并显示将要做的事，不改任何东西
 *       --skip-checks   跳过类型检查、单元测试和构建
 *       --no-watch      推送后不等待 CI
 *       --watch <标签>  只等待已推送的版本并校验（例如等待中途按了 Ctrl+C）
 *
 * 用 npm 运行时选项前要加 --：npm run release -- 1.2.0 --dry-run
 * GitHub API 匿名每小时 60 次，设置 GITHUB_TOKEN 可以放宽（只在等待 CI 时用到）。
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const tty = process.stdout.isTTY
const paint = (code) => (s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : String(s))
const [bold, dim, red, green, yellow] = [1, 2, 31, 32, 33].map(paint)
const win = process.platform === 'win32'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

class Abort extends Error {}
const fail = (msg) => {
  throw new Abort(msg)
}

// ---------------------------------------------------------------- 参数

function parseArgs(argv) {
  const o = { target: '', notes: '', notesFile: '', edit: false, yes: false, dryRun: false, skipChecks: false, watch: true, watchTag: '' }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const val = () => (i + 1 < argv.length ? argv[++i] : fail(`${a} 需要一个值`))
    switch (a) {
      case '-m':
      case '--notes':
        o.notes = val()
        break
      case '-F':
      case '--notes-file':
        o.notesFile = val()
        break
      case '-e':
      case '--edit':
        o.edit = true
        break
      case '-y':
      case '--yes':
        o.yes = true
        break
      case '-n':
      case '--dry-run':
        o.dryRun = true
        break
      case '--skip-checks':
        o.skipChecks = true
        break
      case '--no-watch':
        o.watch = false
        break
      case '--watch':
        o.watchTag = val()
        break
      case '-h':
      case '--help':
        console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].replace(/^#!.*\n/, '').replace(/^\/\*\*\n|^ \* ?/gm, ''))
        process.exit(0)
        break
      default:
        if (a.startsWith('-')) fail(`未知选项 ${a}（--help 查看用法）`)
        if (o.target) fail('只能指定一个版本号')
        o.target = a
    }
  }
  return o
}

// ---------------------------------------------------------------- 版本号

const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)$/
const parse = (v) => {
  const m = SEMVER.exec(v)
  return m ? m.slice(1).map(Number) : null
}
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
const fmt = (p) => p.join('.')
const bump = (p, kind) => (kind === 'major' ? [p[0] + 1, 0, 0] : kind === 'minor' ? [p[0], p[1] + 1, 0] : [p[0], p[1], p[2] + 1])

// ---------------------------------------------------------------- git

function git(args, { allowFail = false } = {}) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  if (r.status !== 0 && !allowFail) fail(`git ${args.join(' ')} 失败：\n${(r.stderr || r.stdout || '').trim()}`)
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() }
}

const readPkg = () => JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

/** 发版前的所有检查，只读（除了 git fetch）。 */
function preflight(o, pkg) {
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']).out
  if (branch !== 'main') fail(`当前在 ${branch} 分支，请切到 main 再发版`)
  const dirty = git(['status', '--porcelain']).out
  if (dirty) fail(`工作区有未提交的改动，请先提交或暂存：\n${dirty}`)

  const fetched = git(['fetch', 'origin', '--tags', '--quiet'], { allowFail: true })
  if (!fetched.ok) fail(`无法从 origin 获取最新状态：\n${fetched.err}`)
  const [ahead, behind] = git(['rev-list', '--left-right', '--count', 'HEAD...origin/main']).out.split(/\s+/).map(Number)
  if (behind) fail(`本地落后 origin/main ${behind} 个提交，请先 git pull --rebase`)

  const tags = git(['tag', '-l', 'v*']).out.split('\n').filter((t) => parse(t))
  const top = tags.map(parse).sort(cmp).at(-1) ?? null
  const cur = parse(pkg.version) ?? fail(`package.json 的版本号 ${pkg.version} 不是 x.y.z`)

  let target
  let note = ''
  if (!o.target) {
    if (top && cmp(cur, top) > 0) {
      target = cur
      note = `package.json 已经是尚未发布的 ${fmt(cur)}，按它发布`
    } else {
      target = bump(top ?? cur, 'patch')
    }
  } else if (['patch', 'minor', 'major'].includes(o.target)) {
    target = bump(top && cmp(top, cur) > 0 ? top : cur, o.target)
  } else {
    target = parse(o.target) ?? fail(`版本号 "${o.target}" 不合法：请写 x.y.z（暂不支持 -beta 之类的预发布后缀），或 patch / minor / major`)
  }
  const version = fmt(target)
  const tag = `v${version}`
  if (tags.includes(tag)) fail(`标签 ${tag} 已存在`)
  if (top && cmp(target, top) <= 0) fail(`版本 ${version} 不高于已发布的最新版本 ${fmt(top)}`)
  if (cmp(target, cur) < 0) fail(`版本 ${version} 低于 package.json 当前的 ${fmt(cur)}`)

  const lastTag = top ? `v${fmt(top)}` : ''
  const commits = git(['log', ...(lastTag ? [`${lastTag}..HEAD`] : []), '--reverse', '--format=%s'])
    .out.split('\n')
    .filter((s) => s && !/^Release \d/.test(s))
  if (!commits.length) fail(`自 ${lastTag || '开始'} 以来没有新的提交，没有可发布的内容`)

  return { branch, ahead, version, tag, lastTag, current: fmt(cur), commits, note, startSha: git(['rev-parse', 'HEAD']).out }
}

// ---------------------------------------------------------------- 发布说明

function buildNotes(o, info) {
  let text = ''
  if (o.notesFile) text = readFileSync(o.notesFile, 'utf8')
  else if (o.notes) text = o.notes.replace(/\\n/g, '\n')
  else text = info.commits.map((s) => `- ${s}`).join('\n')
  text = text.trim()

  if (o.edit) {
    const editor = git(['var', 'GIT_EDITOR']).out || process.env.EDITOR || 'vi'
    const dir = mkdtempSync(join(tmpdir(), 'markflow-release-'))
    const file = join(dir, 'NOTES.md')
    writeFileSync(file, `${text}\n\n# 上面是发布说明：保存并关闭编辑器后继续；以 # 开头的行会被忽略；内容为空则中止。\n`)
    const r = spawnSync(`${editor} "${file}"`, { shell: true, stdio: 'inherit' })
    const edited = readFileSync(file, 'utf8')
    rmSync(dir, { recursive: true, force: true })
    if (r.status !== 0) fail('编辑器异常退出，已中止')
    text = edited
      .split('\n')
      .filter((l) => !l.startsWith('#'))
      .join('\n')
      .trim()
  }
  if (!text) fail('发布说明为空，已中止')
  return /^MarkFlow \d/.test(text) ? text : `MarkFlow ${info.version}\n\n${text}`
}

// ---------------------------------------------------------------- 检查与改动

function runStep(label, cmd, args) {
  console.log(`  ${dim('▶')} ${label}`)
  const t = Date.now()
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, shell: win })
  if (r.status !== 0) {
    const out = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n').slice(-80).join('\n')
    console.error(`\n${out}\n`)
    fail(`${label} 失败，已中止。仓库没有任何改动。`)
  }
  console.log(`  ${green('✓')} ${label} ${dim(`(${((Date.now() - t) / 1000).toFixed(1)}s)`)}`)
}

function runChecks(pkg) {
  const agent = process.env.npm_config_user_agent ?? ''
  const pm = /^pnpm/.test(agent) ? 'pnpm' : /^yarn/.test(agent) ? 'yarn' : 'npm'
  // 单元测试 = package.json 里用 `node --test` 运行的 test:* 脚本，新增的会自动纳入。
  const unit = Object.entries(pkg.scripts ?? {})
    .filter(([name, cmd]) => name.startsWith('test:') && /node --test/.test(cmd))
    .map(([name]) => name)
  for (const script of ['typecheck', ...unit, 'build']) runStep(`${pm} run ${script}`, pm, ['run', script])
}

/** package.json 和 package-lock.json（如果有）里的版本号是否已经是 version。 */
function versionsMatch(version) {
  for (const file of ['package.json', 'package-lock.json']) {
    let json
    try {
      json = JSON.parse(readFileSync(join(root, file), 'utf8'))
    } catch {
      continue
    }
    if (json.version !== version || (json.packages?.[''] && json.packages[''].version !== version)) return false
  }
  return true
}

function writeVersion(version) {
  for (const file of ['package.json', 'package-lock.json']) {
    const path = join(root, file)
    let json
    try {
      json = JSON.parse(readFileSync(path, 'utf8'))
    } catch {
      if (file === 'package-lock.json') continue
      throw new Error('读取 package.json 失败')
    }
    json.version = version
    if (json.packages?.['']) json.packages[''].version = version
    writeFileSync(path, JSON.stringify(json, null, 2) + '\n')
  }
}

// ---------------------------------------------------------------- 等待 CI

async function watchRelease(repo, tag, sha, prevTag) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  const api = async (path) => {
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'release-script', ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      })
      return res.ok ? await res.json() : null
    } catch {
      return null
    }
  }
  const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
  const started = Date.now()

  let run = null
  for (let i = 0; i < 18 && !run; i++) {
    const d = await api('/actions/runs?event=push&per_page=20')
    run = d?.workflow_runs?.find((r) => r.head_branch === tag && (!sha || r.head_sha === sha)) ?? null
    if (!run) await sleep(10_000)
  }
  if (!run) {
    console.log(yellow(`  没有找到 ${tag} 的构建任务。请到 https://github.com/${repo}/actions 查看（构建不受影响）。`))
    return false
  }
  console.log(`  构建任务：${run.html_url}`)

  let misses = 0
  for (;;) {
    const r = await api(`/actions/runs/${run.id}`)
    if (!r) {
      if (++misses > 10) {
        console.log(yellow(`\n  暂时读不到构建状态（可能触达了 GitHub API 限额，设置 GITHUB_TOKEN 可放宽）。构建仍在进行，稍后可用：pnpm release --watch ${tag}`))
        return false
      }
      await sleep(60_000)
      continue
    }
    misses = 0
    if (r.status === 'completed') {
      process.stdout.write(tty ? '\r\x1b[K' : '')
      if (r.conclusion !== 'success') {
        console.error(red(`  ✗ 构建${r.conclusion === 'cancelled' ? '被取消' : '失败'}（用时 ${mmss(Date.now() - started)}）：${r.html_url}`))
        const jobs = await api(`/actions/runs/${run.id}/jobs?per_page=30`)
        for (const j of jobs?.jobs ?? []) {
          if (j.conclusion && !['success', 'skipped'].includes(j.conclusion)) {
            const steps = j.steps.filter((s) => s.conclusion === 'failure').map((s) => s.name).join('、')
            console.error(`    ${j.name}${steps ? `：${steps}` : ''}  ${j.html_url}`)
          }
        }
        console.error(`  版本 ${tag} 的标签已经推送。修复后需要重新发布时，请告诉我或手动处理标签。`)
        return false
      }
      console.log(`  ${green('✓')} 构建并发布完成（用时 ${mmss(Date.now() - started)}）`)
      break
    }
    const line = `  ⏳ ${r.status === 'queued' ? '排队中' : '构建中'}… 已用 ${mmss(Date.now() - started)}`
    if (tty) process.stdout.write(`\r\x1b[K${line}`)
    else console.log(line)
    await sleep(token ? 20_000 : 45_000)
  }
  return verifyPublished(repo, tag, prevTag)
}

/** 线上的 latest.json 切到新版本后，按应用的方式校验，并算出老版本要下载多少。 */
async function verifyPublished(repo, tag, prevTag) {
  const version = tag.slice(1)
  const fetchJson = async (url) => {
    const res = await fetch(url, { redirect: 'follow', cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
    return res.json()
  }
  let latest = null
  for (let i = 0; i < 8; i++) {
    latest = await fetchJson(`https://github.com/${repo}/releases/latest/download/latest.json`).catch(() => null)
    if (latest?.version === version) break
    await sleep(10_000)
  }
  if (latest?.version !== version) {
    console.error(red(`  ✗ 线上最新版本是 ${latest?.version ?? '读取失败'}，不是 ${version}`))
    return false
  }
  const r = spawnSync(process.execPath, [join(root, 'scripts/verify-github-feed.mjs'), repo], { cwd: root, stdio: 'inherit' })
  if (r.status !== 0) return false

  if (prevTag) {
    try {
      const prev = await fetchJson(`https://github.com/${repo}/releases/download/${prevTag}/latest.json`)
      const known = new Set(prev.files.map((f) => `${f.path}:${f.sha256}`))
      const changed = latest.files.filter((f) => !known.has(`${f.path}:${f.sha256}`))
      const kb = Math.round(changed.reduce((n, f) => n + f.gzSize, 0) / 1024)
      console.log(
        prev.electron === latest.electron
          ? `  已安装 ${prevTag.slice(1)} 的应用将增量更新：下载 ${changed.length} 个文件，约 ${kb} KB`
          : `  Electron 版本变了（${prev.electron} → ${latest.electron}）：已安装的应用需要下载完整安装包并在重启时安装`
      )
    } catch {
      // 只是附加信息
    }
  }
  return true
}

// ---------------------------------------------------------------- 主流程

async function confirm(question) {
  if (!process.stdin.isTTY) fail('不是交互式终端，需要确认的话请加 --yes')
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    return /^y(es)?$/i.test((await rl.question(question)).trim())
  } finally {
    rl.close()
  }
}

async function main() {
  const o = parseArgs(process.argv.slice(2))
  const pkg = readPkg()
  const repo = pkg.markflow?.github
  if (!repo) fail('package.json 的 markflow.github 没有设置（owner/repo）')

  if (o.watchTag) {
    const tag = o.watchTag.replace(/^(?!v)/, 'v')
    const sha = git(['rev-list', '-n', '1', tag], { allowFail: true }).out
    const tags = git(['tag', '-l', 'v*']).out.split('\n').filter((t) => parse(t))
    const prev = tags.filter((t) => cmp(parse(t), parse(tag) ?? [0, 0, 0]) < 0).sort((a, b) => cmp(parse(a), parse(b))).at(-1) ?? ''
    console.log(bold(`等待 ${tag} 发布`))
    process.exit((await watchRelease(repo, tag, sha, prev)) ? 0 : 1)
  }

  const info = preflight(o, pkg)
  const notes = buildNotes(o, info)
  const bumped = !versionsMatch(info.version)

  console.log(bold(`\n发布 MarkFlow ${info.version}`) + dim(`（当前 ${info.current}，上一个发布 ${info.lastTag || '无'}）`))
  if (info.note) console.log(dim(`  ${info.note}`))
  if (info.ahead) console.log(yellow(`  本地有 ${info.ahead} 个未推送的提交，会一并推送`))
  console.log(`\n${notes.split('\n').map((l) => `    ${l}`).join('\n')}\n`)
  console.log(dim(`  步骤：${[o.skipChecks ? '' : '检查', bumped ? '改版本号并提交' : '', `打标签 ${info.tag}`, '推送', o.watch ? '等待 CI' : ''].filter(Boolean).join(' → ')}\n`))

  if (o.dryRun) {
    console.log(green('  检查通过。这是 --dry-run，没有改动任何东西。'))
    return
  }
  if (!o.yes && !(await confirm(`  确认发布 ${info.tag}？[y/N] `))) fail('已取消，没有改动任何东西')

  if (o.skipChecks) console.log(yellow('  已跳过类型检查、单元测试和构建'))
  else runChecks(pkg)
  if (git(['status', '--porcelain']).out) fail('检查之后工作区出现了改动，已中止：\n' + git(['status', '--porcelain']).out)

  let committed = false
  const undo = () => {
    git(['tag', '-d', info.tag], { allowFail: true })
    if (committed) git(['reset', '--hard', info.startSha], { allowFail: true })
  }
  try {
    if (bumped) {
      writeVersion(info.version)
      git(['add', 'package.json', 'package-lock.json'], { allowFail: false })
      git(['commit', '-q', '-m', `Release ${info.version}`])
      committed = true
    }
    const dir = mkdtempSync(join(tmpdir(), 'markflow-release-'))
    writeFileSync(join(dir, 'MSG'), notes + '\n')
    try {
      git(['tag', '-a', info.tag, '-F', join(dir, 'MSG')])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
    console.log(`  ${green('✓')} ${bumped ? `Release ${info.version}` : '使用当前提交'}，标签 ${info.tag}`)
    const pushed = git(['push', '--atomic', 'origin', 'main', info.tag], { allowFail: true })
    if (!pushed.ok) fail(`推送失败：\n${pushed.err}`)
  } catch (err) {
    undo()
    if (err instanceof Abort) throw new Abort(`${err.message}\n\n已撤销本地的版本提交和标签，仓库回到发版前的状态。`)
    throw err
  }
  const sha = git(['rev-parse', 'HEAD']).out
  console.log(`  ${green('✓')} 已推送 main 和 ${info.tag}`)

  if (!o.watch) {
    console.log(`\n  CI 正在构建：https://github.com/${repo}/actions\n  稍后可用 pnpm release --watch ${info.tag} 等待并校验`)
    return
  }
  console.log()
  const ok = await watchRelease(repo, info.tag, sha, info.lastTag)
  if (ok) console.log(green(bold(`\n${info.tag} 发布完成：`)) + ` https://github.com/${repo}/releases/tag/${info.tag}`)
  process.exitCode = ok ? 0 : 1
}

main().catch((err) => {
  if (err instanceof Abort) console.error(`\n${red('✗')} ${err.message}`)
  else console.error(err)
  process.exit(1)
})
