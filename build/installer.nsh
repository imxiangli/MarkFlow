; SHCTX follows the install mode chosen by the user (current user / all users).

!macro registerMarkFlowType EXT
  WriteRegStr SHCTX "Software\MarkFlow\Capabilities\FileAssociations" ".${EXT}" "MarkFlow.${EXT}"
  WriteRegNone SHCTX "Software\Classes\.${EXT}\OpenWithProgids" "MarkFlow.${EXT}"
  WriteRegStr SHCTX "Software\Classes\MarkFlow.${EXT}" "" "MarkFlow .${EXT} document"
  WriteRegStr SHCTX "Software\Classes\MarkFlow.${EXT}\DefaultIcon" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}",0'
  WriteRegStr SHCTX "Software\Classes\MarkFlow.${EXT}\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
!macroend

!macro unregisterMarkFlowType EXT
  DeleteRegValue SHCTX "Software\Classes\.${EXT}\OpenWithProgids" "MarkFlow.${EXT}"
  DeleteRegKey SHCTX "Software\Classes\MarkFlow.${EXT}"
!macroend

!macro markFlowTypes ACTION
  !insertmacro ${ACTION} md
  !insertmacro ${ACTION} markdown
  !insertmacro ${ACTION} mdown
  !insertmacro ${ACTION} mkd
  !insertmacro ${ACTION} mkdn
  !insertmacro ${ACTION} mdwn
  !insertmacro ${ACTION} mdtxt
  !insertmacro ${ACTION} mdtext
  !insertmacro ${ACTION} mdx
  !insertmacro ${ACTION} rmd
  !insertmacro ${ACTION} qmd
  !insertmacro ${ACTION} txt
  !insertmacro ${ACTION} text
  !insertmacro ${ACTION} log
  !insertmacro ${ACTION} csv
  !insertmacro ${ACTION} tsv
  !insertmacro ${ACTION} ini
  !insertmacro ${ACTION} conf
  !insertmacro ${ACTION} cfg
  !insertmacro ${ACTION} toml
  !insertmacro ${ACTION} json
  !insertmacro ${ACTION} jsonc
  !insertmacro ${ACTION} yaml
  !insertmacro ${ACTION} yml
  !insertmacro ${ACTION} xml
  !insertmacro ${ACTION} html
  !insertmacro ${ACTION} htm
  !insertmacro ${ACTION} css
  !insertmacro ${ACTION} scss
  !insertmacro ${ACTION} js
  !insertmacro ${ACTION} mjs
  !insertmacro ${ACTION} cjs
  !insertmacro ${ACTION} jsx
  !insertmacro ${ACTION} ts
  !insertmacro ${ACTION} tsx
  !insertmacro ${ACTION} vue
  !insertmacro ${ACTION} py
  !insertmacro ${ACTION} pyw
  !insertmacro ${ACTION} rb
  !insertmacro ${ACTION} php
  !insertmacro ${ACTION} sh
  !insertmacro ${ACTION} bash
  !insertmacro ${ACTION} zsh
  !insertmacro ${ACTION} fish
  !insertmacro ${ACTION} ps1
  !insertmacro ${ACTION} c
  !insertmacro ${ACTION} h
  !insertmacro ${ACTION} cpp
  !insertmacro ${ACTION} hpp
  !insertmacro ${ACTION} cc
  !insertmacro ${ACTION} cs
  !insertmacro ${ACTION} java
  !insertmacro ${ACTION} kt
  !insertmacro ${ACTION} go
  !insertmacro ${ACTION} rs
  !insertmacro ${ACTION} swift
  !insertmacro ${ACTION} sql
  !insertmacro ${ACTION} lua
  !insertmacro ${ACTION} pl
!macroend

!macro customInstall
  WriteRegStr SHCTX "Software\RegisteredApplications" "MarkFlow" "Software\MarkFlow\Capabilities"
  WriteRegStr SHCTX "Software\MarkFlow\Capabilities" "ApplicationName" "MarkFlow"
  WriteRegStr SHCTX "Software\MarkFlow\Capabilities" "ApplicationDescription" "Markdown, text and source code editor"
  !insertmacro markFlowTypes registerMarkFlowType

  WriteRegStr SHCTX "Software\Classes\Directory\shell\MarkFlow" "" "Open with MarkFlow"
  WriteRegStr SHCTX "Software\Classes\Directory\shell\MarkFlow" "Icon" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}",0'
  WriteRegStr SHCTX "Software\Classes\Directory\shell\MarkFlow\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%V"'
  WriteRegStr SHCTX "Software\Classes\Directory\Background\shell\MarkFlow" "" "Open with MarkFlow"
  WriteRegStr SHCTX "Software\Classes\Directory\Background\shell\MarkFlow" "Icon" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}",0'
  WriteRegStr SHCTX "Software\Classes\Directory\Background\shell\MarkFlow\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%V"'
  WriteRegStr SHCTX "Software\Classes\*\shell\MarkFlow" "" "Open with MarkFlow"
  WriteRegStr SHCTX "Software\Classes\*\shell\MarkFlow" "Icon" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}",0'
  WriteRegStr SHCTX "Software\Classes\*\shell\MarkFlow\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  System::Call 'shell32::SHChangeNotify(i, i, p, p) v (0x08000000, 0, 0, 0)'
!macroend

!macro customUnInstall
  DeleteRegValue SHCTX "Software\RegisteredApplications" "MarkFlow"
  DeleteRegKey SHCTX "Software\MarkFlow\Capabilities"
  !insertmacro markFlowTypes unregisterMarkFlowType
  DeleteRegKey SHCTX "Software\Classes\Directory\shell\MarkFlow"
  DeleteRegKey SHCTX "Software\Classes\Directory\Background\shell\MarkFlow"
  DeleteRegKey SHCTX "Software\Classes\*\shell\MarkFlow"
!macroend
