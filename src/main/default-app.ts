import { app, shell } from 'electron'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import associations from '@shared/file-associations.json'
import type { DefaultEditorState } from '@shared/types'
import { linuxDefaultEditor } from './linux-file-associations'
import { readOptional, writeAtomic } from './association-files'

const bundleId = 'com.markflow.app'
const allRoles = 0xffffffff

function run(command: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(command, args, { timeout: 15000 }, (err, stdout, stderr) => {
      if (err) reject(new Error(stderr.trim() || err.message))
      else resolve(stdout.trim())
    })
  })
}

// JXA's default CoreServices bindings return opaque CF references. These signatures
// let the bridge convert the returned strings and arrays to JavaScript values.
function macScript(body: string): Promise<string> {
  const script = `
    ObjC.import('AppKit');
    ObjC.import('CoreServices');
    ObjC.bindFunction('UTTypeCreateAllIdentifiersForTag', ['id', ['id', 'id', 'id']]);
    ObjC.bindFunction('LSCopyDefaultRoleHandlerForContentType', ['id', ['id', 'unsigned int']]);
    ObjC.bindFunction('LSSetDefaultRoleHandlerForContentType', ['int', ['id', 'unsigned int', 'id']]);
    function defaultHandler(type) {
      return ObjC.unwrap($.LSCopyDefaultRoleHandlerForContentType($(type), ${allRoles})) || null;
    }
    ${body}
  `
  return run('/usr/bin/osascript', ['-l', 'JavaScript', '-e', script])
}

type MacDefaults = Record<string, string | null>

async function macDefaultEditor(enabled?: boolean): Promise<DefaultEditorState> {
  const { markdownExtensions, extensions, types, importedTypes } = associations.mac
  const current: MacDefaults = JSON.parse(await macScript(`
    var types = ${JSON.stringify([...types, ...importedTypes.map((type) => type.id)])};
    ${JSON.stringify([...markdownExtensions, ...extensions, ...importedTypes.flatMap((type) => type.extensions)])}.forEach(function (extension) {
      // Resolve the textual UTI only. Some extensions also identify media files.
      var matches = ObjC.deepUnwrap($.UTTypeCreateAllIdentifiersForTag(
        $('public.filename-extension'), $(extension), $('public.text')
      ));
      types = types.concat(matches || []);
    });
    var defaults = {};
    Array.from(new Set(types)).forEach(function (type) { defaults[type] = defaultHandler(type); });
    JSON.stringify(defaults);
  `))
  if (enabled === undefined) {
    const handlers = Object.values(current)
    return { selected: handlers.filter((handler) => handler === bundleId).length, total: handlers.length }
  }

  const backupFile = join(app.getPath('userData'), 'previous-default-editors.json')
  const previous: MacDefaults = JSON.parse(await readOptional(backupFile) ?? '{}')
  const changes = Object.entries(current).filter(([, handler]) => (handler === bundleId) !== enabled)
  if (enabled && changes.length) {
    for (const [type, handler] of changes) previous[type] = handler
    await writeAtomic(backupFile, JSON.stringify(previous, null, 2))
  }
  if (changes.length) {
    const targets = changes.map(([type, current]) => ({
      type, current, handler: enabled ? bundleId : previous[type] ?? 'com.apple.TextEdit'
    }))
    const failures: string[] = JSON.parse(await macScript(`
      var failures = [];
      ${JSON.stringify(targets)}.forEach(function (entry) {
        var type = entry.type, handler = entry.handler;
        if (defaultHandler(type) !== entry.current) return;
        if (${!enabled} && !ObjC.unwrap($.NSWorkspace.sharedWorkspace.URLForApplicationWithBundleIdentifier($(handler)).path)) {
          handler = 'com.apple.TextEdit';
        }
        var result = $.LSSetDefaultRoleHandlerForContentType($(type), ${allRoles}, $(handler));
        if (result !== 0) failures.push(type + ' (' + result + ')');
      });
      JSON.stringify(failures);
    `))
    if (failures.length) throw new Error(failures.join(', '))
  }
  return macDefaultEditor()
}

function defaultEditor(enabled?: boolean): Promise<DefaultEditorState> {
  if (app.isPackaged && process.platform === 'darwin') return macDefaultEditor(enabled)
  if (app.isPackaged && process.platform === 'linux') return linuxDefaultEditor(enabled)
  return Promise.reject(new Error('Default editor preferences require a registered installation'))
}

// File associations are per user, so settings windows share one queue.
let pending: Promise<unknown> = Promise.resolve()

export function getDefaultEditor(): Promise<DefaultEditorState> {
  return pending.then(() => defaultEditor())
}

export function setDefaultEditor(enabled: boolean): Promise<DefaultEditorState> {
  const result = pending.then(() => defaultEditor(enabled))
  pending = result.catch(() => undefined)
  return result
}

export async function openDefaultAppsSettings(): Promise<void> {
  if (!app.isPackaged || process.platform !== 'win32') return
  const { WINDIR } = process.env
  const reg = WINDIR ? join(WINDIR, 'System32', 'reg.exe') : 'reg.exe'
  for (const [hive, param] of [['HKCU', 'registeredAppUser'], ['HKLM', 'registeredAppMachine']]) {
    const registered = await run(reg, ['query', `${hive}\\Software\\RegisteredApplications`, '/v', 'MarkFlow']).catch(() => null)
    if (registered) {
      try {
        await shell.openExternal(`ms-settings:defaultapps?${param}=MarkFlow`)
        return
      } catch {
        break
      }
    }
  }
  await shell.openExternal('ms-settings:defaultapps')
}
