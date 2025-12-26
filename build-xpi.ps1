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

if (Test-Path $OutputPath) {
  Remove-Item -Force $OutputPath
}
if (Test-Path $zipPath) {
  Remove-Item -Force $zipPath
}

Compress-Archive -Path (Join-Path $pluginPath '*') -DestinationPath $zipPath
Move-Item -Force $zipPath $OutputPath
Write-Host "XPI created: $OutputPath"
