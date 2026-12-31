# Downloads the official ClamAV build for Windows, checks it, and puts it where
# both installers expect it. Update the version and hash together.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$version = '1.5.4'
$sha256  = '0D9E0228B2674137EA1A2853566C98A0278AD52AB2582C3D6DBD75373848C395'

$root = Split-Path $PSScriptRoot
$zip  = Join-Path ([IO.Path]::GetTempPath()) "clamav-$version.zip"
$out  = Join-Path ([IO.Path]::GetTempPath()) "clamav-$version"
Invoke-WebRequest "https://github.com/Cisco-Talos/clamav/releases/download/clamav-$version/clamav-$version.win.x64.zip" -OutFile $zip

$actual = (Get-FileHash $zip -Algorithm SHA256).Hash
if ($actual -ne $sha256) { throw "ClamAV download has SHA-256 $actual, expected $sha256" }

if (Test-Path $out) { Remove-Item $out -Recurse -Force }
Expand-Archive $zip $out
$clamscan = Get-ChildItem $out -Recurse -Filter clamscan.exe | Select-Object -First 1
if (-not $clamscan) { throw 'clamscan.exe is missing from the ClamAV download' }

foreach ($target in "$root\clamav-bin", "$root\threatop-screensaver\clamav-bin") {
  if (Test-Path $target) { Remove-Item $target -Recurse -Force }
  Copy-Item $clamscan.Directory.FullName $target -Recurse
  # Debug symbols and developer files aren't needed to run scans.
  Get-ChildItem $target -Recurse -Include *.pdb, *.lib | Remove-Item -Force
  Remove-Item "$target\include" -Recurse -Force -ErrorAction SilentlyContinue
}
