; Threat-Op Screensaver: register it as the Windows screensaver for this user.

!macro customInstall
  CopyFiles /SILENT "$INSTDIR\ThreatOp Screensaver.exe" "$INSTDIR\ThreatOp.scr"
  ; Windows needs a path without spaces here
  GetFullPathName /SHORT $0 "$INSTDIR\ThreatOp.scr"
  WriteRegStr HKCU "Control Panel\Desktop" "SCRNSAVE.EXE" "$0"
  WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveActive" "1"
  WriteRegStr HKCU "Control Panel\Desktop" "ScreenSaveTimeOut" "300"
!macroend

!macro customUnInstall
  ; Leave the setting alone if the user has since picked another screensaver
  ReadRegStr $0 HKCU "Control Panel\Desktop" "SCRNSAVE.EXE"
  StrCpy $1 $0 "" -12
  StrCmp $1 "ThreatOp.scr" 0 +2
    DeleteRegValue HKCU "Control Panel\Desktop" "SCRNSAVE.EXE"
!macroend
