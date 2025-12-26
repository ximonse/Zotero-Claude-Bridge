param(
  [string]$OutputPath
)

$ErrorActionPreference = "Stop"

$repo = $PSScriptRoot
$pluginPath = Join-Path $repo 'zotero-plugin'

if (-not (Test-Path $pluginPath)) {
  throw "Plugin path not found: $pluginPath"
}

if (-not $OutputPath) {
  $OutputPath = Join-Path $repo 'dist\\zotero-bridge.xpi'
}

$zipPath = [IO.Path]::ChangeExtension($OutputPath, ".zip")

$distDir = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

$stagingDir = Join-Path $distDir 'xpi-staging'

if (Test-Path $OutputPath) {
  Remove-Item -Force $OutputPath
}
if (Test-Path $zipPath) {
  Remove-Item -Force $zipPath
}

if (Test-Path $stagingDir) {
  Remove-Item -Recurse -Force $stagingDir
}
New-Item -ItemType Directory -Force -Path $stagingDir | Out-Null

Copy-Item -Path (Join-Path $pluginPath 'bootstrap.js') -Destination $stagingDir
Copy-Item -Path (Join-Path $pluginPath 'manifest.json') -Destination $stagingDir
Copy-Item -Path (Join-Path $pluginPath 'background.js') -Destination $stagingDir
Copy-Item -Path (Join-Path $pluginPath 'README.md') -Destination $stagingDir
Copy-Item -Path (Join-Path $pluginPath 'src') -Destination $stagingDir -Recurse

Compress-Archive -Path (Join-Path $stagingDir '*') -DestinationPath $zipPath
Remove-Item -Recurse -Force $stagingDir
Move-Item -Force $zipPath $OutputPath
Write-Host "XPI created: $OutputPath"
