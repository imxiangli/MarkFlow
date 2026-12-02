const { mac, linux } = require('../src/shared/file-associations.json')
const extensions = [...mac.markdownExtensions, ...mac.extensions, ...mac.importedTypes.flatMap((type) => type.extensions)]
const types = [...mac.types, ...mac.importedTypes.map((type) => type.id)]

module.exports = {
  mac: {
    fileAssociations: [{ ext: extensions, name: 'Text and Source Files', role: 'Editor', rank: 'Alternate' }],
    extendInfo: {
      CFBundleDocumentTypes: [
        {
          CFBundleTypeName: 'Text and Source Documents',
          CFBundleTypeRole: 'Editor',
          LSHandlerRank: 'Alternate',
          LSItemContentTypes: [...types, 'public.text', 'public.source-code', 'public.script']
        },
        {
          CFBundleTypeName: 'Folder',
          CFBundleTypeRole: 'Viewer',
          LSHandlerRank: 'Alternate',
          LSItemContentTypes: ['public.folder']
        }
      ],
      UTImportedTypeDeclarations: [{
        UTTypeIdentifier: 'net.daringfireball.markdown',
        UTTypeDescription: 'Markdown Document',
        UTTypeConformsTo: ['public.plain-text'],
        UTTypeIconFile: 'icon.icns',
        UTTypeReferenceURL: 'https://daringfireball.net/projects/markdown/',
        UTTypeTagSpecification: {
          'public.filename-extension': mac.markdownExtensions,
          'public.mime-type': ['text/markdown', 'text/x-markdown']
        }
      }, ...mac.importedTypes.map(({ id, name, extensions, conformsTo }) => ({
        UTTypeIdentifier: id,
        UTTypeDescription: name,
        UTTypeConformsTo: [conformsTo],
        UTTypeTagSpecification: { 'public.filename-extension': extensions }
      }))]
    }
  },
  linux: {
    mimeTypes: linux
  }
}
