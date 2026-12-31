# Installs both apps the way a user would and checks that they can really scan.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
function Assert($ok, $what) { if (-not $ok) { throw "FAILED: $what" }; Write-Host "ok: $what" }

$programs = "$env:LOCALAPPDATA\Programs"
Start-Process (Get-Item "$root\dist\*Setup*.exe").FullName '/S' -Wait
$app = "$programs\warroom-scanner\Threat-Op.exe"
Assert (Test-Path $app) 'app installed'
Assert (Test-Path "$programs\warroom-scanner\resources\clamav-bin\clamscan.exe") 'app includes ClamAV'

Start-Process (Get-Item "$root\threatop-screensaver\dist\*Setup*.exe").FullName '/S' -Wait
$scr = (Get-ItemProperty 'HKCU:\Control Panel\Desktop').'SCRNSAVE.EXE'
Assert ($scr -and (Test-Path $scr)) "screensaver registered at $scr"
Assert (Test-Path "$programs\threatop-screensaver\resources\clamav-bin\clamscan.exe") 'screensaver includes ClamAV'

# First launch should set up ClamAV and download the virus definitions by itself.
$proc = Start-Process $app -PassThru
$db = 'C:\ClamAV\database'
$deadline = (Get-Date).AddMinutes(8)
do {
  Start-Sleep 5
  $ready = (Test-Path "$db\main.c?d") -and (Test-Path "$db\daily.c?d")
} until ($ready -or (Get-Date) -gt $deadline)
Assert (-not $proc.HasExited) 'app keeps running'
Assert $ready 'app downloaded virus definitions'

# EICAR is the standard harmless antivirus test file. Split so this script isn't flagged.
$sample = Join-Path $env:RUNNER_TEMP 'eicar.txt'
[IO.File]::WriteAllText($sample, 'X5O!P%@AP[4\PZX54(P^)7CC)7}$' + 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*')
$result = (& C:\ClamAV\clamscan.exe --no-summary $sample) -join "`n"
Assert ($LASTEXITCODE -eq 1 -and $result -match 'FOUND') "ClamAV detects the test file ($result)"
Stop-Process -Name 'Threat-Op' -Force -ErrorAction SilentlyContinue
exit 0
