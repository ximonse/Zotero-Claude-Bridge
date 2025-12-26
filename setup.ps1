param(
  [string]$Token,
  [string]$ZoteroDataDir
)

$repo = Split-Path -Parent $PSScriptRoot
$pluginPath = Join-Path $repo 'zotero-plugin'
$tokenFile = Join-Path $pluginPath 'token.txt'

if (-not $Token) {
  $chars = @()
  $chars += 48..57
  $chars += 65..90
  $chars += 97..122
  $Token = -join (Get-Random -Count 32 -InputObject $chars | ForEach-Object { [char]$_ })
}

Set-Content -Path $tokenFile -Value $Token -Encoding ASCII

if (-not $ZoteroDataDir) {
  $defaultDir = Join-Path $env:USERPROFILE 'Zotero'
  if (Test-Path (Join-Path $defaultDir 'zotero.sqlite')) {
    $ZoteroDataDir = $defaultDir
  }
}

if (-not $ZoteroDataDir) {
  Write-Host 'Enter Zotero data directory path (example: C:\Users\ximon\Zotero):'
  $ZoteroDataDir = Read-Host
}

if (-not (Test-Path $ZoteroDataDir)) {
  throw "Zotero data directory not found: $ZoteroDataDir"
}

$extensionsDir = Join-Path $ZoteroDataDir 'extensions'
New-Item -ItemType Directory -Force -Path $extensionsDir | Out-Null

$proxyFile = Join-Path $extensionsDir 'zotero-bridge@local'
Set-Content -Path $proxyFile -Value $pluginPath -Encoding ASCII

setx ZOTERO_BRIDGE_TOKEN $Token | Out-Null

Write-Host "Setup complete. Token saved to $tokenFile"
Write-Host "Extension proxy created: $proxyFile"
Write-Host "Environment variable set: ZOTERO_BRIDGE_TOKEN"
Write-Host "Restart Zotero to load the plugin."
