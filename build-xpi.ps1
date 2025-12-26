param(
  [string]$OutputPath
)

$repo = $PSScriptRoot
$pluginPath = Join-Path $repo 'zotero-plugin'

if (-not (Test-Path $pluginPath)) {
  throw "Plugin path not found: $pluginPath"
}

if (-not $OutputPath) {
  $OutputPath = Join-Path $repo 'dist\\zotero-bridge.xpi'
}

$distDir = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

if (Test-Path $OutputPath) {
  Remove-Item -Force $OutputPath
}

Compress-Archive -Path (Join-Path $pluginPath '*') -DestinationPath $OutputPath
Write-Host "XPI created: $OutputPath"
