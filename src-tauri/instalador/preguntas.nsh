; Al desinstalar, los datos solo se borran si se marca la casilla y se confirma aquí. Lo normal es que se queden.
!macro NSIS_HOOK_PREUNINSTALL
  ${If} $DeleteAppDataCheckboxState = 1
  ${AndIf} $UpdateMode <> 1
    MessageBox MB_YESNO|MB_ICONEXCLAMATION|MB_DEFBUTTON2 "Has marcado borrar tus datos. Se perderán para siempre todo lo que has apuntado en Lumbre y sus copias de seguridad.$\n$\n¿Borrarlos?" /SD IDYES IDYES borrar_datos
      StrCpy $DeleteAppDataCheckboxState 0
    borrar_datos:
  ${EndIf}
!macroend
