param(
  [string]$Token,
  [string]$ZoteroProfileDir
)

$repo = $PSScriptRoot
$pluginPath = Join-Path $repo 'zotero-plugin'
$tokenFile = Join-Path $pluginPath 'token.txt'

if (-not (Test-Path $pluginPath)) {
  throw "Plugin path not found: $pluginPath"
}

if (-not $Token) {
  $chars = @()
  $chars += 48..57
  $chars += 65..90
  $chars += 97..122
  $Token = -join (Get-Random -Count 32 -InputObject $chars | ForEach-Object { [char]$_ })
}

Set-Content -Path $tokenFile -Value $Token -Encoding ASCII

function Get-ProfilePathFromIni($iniPath) {
  $profiles = @()
  $current = @{}
  foreach ($line in Get-Content $iniPath) {
    if ($line -match '^\[Profile') {
      if ($current.Count -gt 0) { $profiles += ,$current }
      $current = @{}
      continue
    }
    if ($line -match '^(\w+)=(.*)$') {
      $current[$matches[1]] = $matches[2]
    }
  }
  if ($current.Count -gt 0) { $profiles += ,$current }

  if ($profiles.Count -eq 0) { return $null }
  $selected = $profiles | Where-Object { $_.Default -eq '1' } | Select-Object -First 1
  if (-not $selected) { $selected = $profiles | Select-Object -First 1 }

  $path = $selected.Path
  if (-not $path) { return $null }
  $base = Split-Path -Parent $iniPath
  if ($selected.IsRelative -eq '1') {
    return Join-Path $base $path
  }
  return $path
}

if (-not $ZoteroProfileDir) {
  $profilesIni = Join-Path $env:APPDATA 'Zotero\profiles.ini'
  if (Test-Path $profilesIni) {
    $ZoteroProfileDir = Get-ProfilePathFromIni $profilesIni
  }
}

if (-not $ZoteroProfileDir) {
  $profilesRoot = Join-Path $env:APPDATA 'Zotero\Profiles'
  if (Test-Path $profilesRoot) {
    $profile = Get-ChildItem $profilesRoot -Directory | Select-Object -First 1
    if ($profile) { $ZoteroProfileDir = $profile.FullName }
  }
}

if (-not $ZoteroProfileDir) {
  Write-Host 'Enter Zotero profile directory path (folder that contains prefs.js):'
  $ZoteroProfileDir = Read-Host
}

if (-not (Test-Path $ZoteroProfileDir)) {
  throw "Zotero profile directory not found: $ZoteroProfileDir"
}

if (-not (Test-Path (Join-Path $ZoteroProfileDir 'prefs.js'))) {
  throw "prefs.js not found in $ZoteroProfileDir (this should be the profile directory)."
}

$extensionsDir = Join-Path $ZoteroProfileDir 'extensions'
New-Item -ItemType Directory -Force -Path $extensionsDir | Out-Null

$proxyFile = Join-Path $extensionsDir 'zotero-bridge@local'
Set-Content -Path $proxyFile -Value $pluginPath -Encoding ASCII

setx ZOTERO_BRIDGE_TOKEN $Token | Out-Null

Write-Host "Setup complete. Token saved to $tokenFile"
Write-Host "Extension proxy created: $proxyFile"
Write-Host "Environment variable set: ZOTERO_BRIDGE_TOKEN"
Write-Host "Restart Zotero to load the plugin."
