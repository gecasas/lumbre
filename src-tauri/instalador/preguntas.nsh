; Al actualizar no se pregunta nada: de la bienvenida se pasa a instalar encima. La página que Tauri pone en medio
; ofrece desinstalar antes la versión anterior, y ese desinstalador trae la casilla de borrar los datos.
; Los textos están en Spanish.nsh y English.nsh, junto a los de Tauri.
Var Actualiza
Var TextoInicio
Var VersionAnterior
; Lo primero que sale, antes de saber el idioma. Viene elegido el del sistema.
!define MUI_LANGDLL_WINDOWTITLE "Lumbre"
!define MUI_LANGDLL_INFO "Choose your language.$\r$\nElige tu idioma."
!define MUI_CUSTOMFUNCTION_GUIINIT MirarSiActualiza
!define MUI_WELCOMEPAGE_TEXT "$TextoInicio"
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE SaltarPreguntas

; Tauri lo pone justo antes de la última página, cuando ya existe todo lo que se usa aquí.
!macro NSIS_HOOK_PREFINISHPAGE
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW MirarEscritorio

  Function MirarSiActualiza
    StrCpy $Actualiza 0
    StrCpy $TextoInicio "$(MUI_TEXT_WELCOME_INFO_TEXT)"
    ReadRegStr $0 SHCTX "${UNINSTKEY}" "DisplayVersion"
    ${If} $0 != ""
      nsis_tauri_utils::SemverCompare "${VERSION}" $0
      Pop $1
      ${If} $1 = 1
        StrCpy $Actualiza 1
        StrCpy $VersionAnterior $0
        StrCpy $TextoInicio "$(lumbreActualiza)"
      ${EndIf}
    ${EndIf}
  FunctionEnd

  ; Cuatro páginas adelante: opciones, carpeta, menú Inicio e instalar.
  Function SaltarPreguntas
    ${If} $Actualiza = 1
      SendMessage $HWNDPARENT 0x408 4 0
      Abort
    ${EndIf}
  FunctionEnd

  ; Declara ya las variables de la última página; ella misma no lo repite.
  !insertmacro MUI_FINISHPAGE_INTERFACE
  ; A quien no tenía acceso en el escritorio no se le pone otro sin pedirlo.
  Function MirarEscritorio
    ${If} $Actualiza = 1
    ${AndIfNot} ${FileExists} "$DESKTOP\${PRODUCTNAME}.lnk"
      SendMessage $mui.FinishPage.ShowReadme ${BM_SETCHECK} ${BST_UNCHECKED} 0
    ${EndIf}
  FunctionEnd
!macroend

; Al desinstalar, los datos solo se borran si se marca la casilla y se confirma aquí. Lo normal es que se queden.
!macro NSIS_HOOK_PREUNINSTALL
  ${If} $DeleteAppDataCheckboxState = 1
  ${AndIf} $UpdateMode <> 1
    MessageBox MB_YESNO|MB_ICONEXCLAMATION|MB_DEFBUTTON2 "$(lumbreBorrarDatos)" /SD IDYES IDYES borrar_datos
      StrCpy $DeleteAppDataCheckboxState 0
    borrar_datos:
  ${EndIf}
!macroend
