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

$distDir = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

if (Test-Path $OutputPath) {
  Remove-Item -Force $OutputPath
}

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($OutputPath, [System.IO.Compression.ZipArchiveMode]::Create)

try {
  $files = @(
    @{ Path = (Join-Path $pluginPath 'bootstrap.js'); Entry = 'bootstrap.js' },
    @{ Path = (Join-Path $pluginPath 'manifest.json'); Entry = 'manifest.json' },
    @{ Path = (Join-Path $pluginPath 'README.md'); Entry = 'README.md' }
  )

  $srcRoot = Join-Path $pluginPath 'src'
  if (-not (Test-Path $srcRoot)) {
    throw "Source folder not found: $srcRoot"
  }

  Get-ChildItem -Path $srcRoot -Recurse -File | ForEach-Object {
    $relative = $_.FullName.Substring($srcRoot.Length).TrimStart('\','/')
    $entry = ('src/' + ($relative -replace '\\', '/'))
    $files += @{ Path = $_.FullName; Entry = $entry }
  }

  foreach ($file in $files) {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $zip,
      $file.Path,
      $file.Entry,
      [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
  }
} finally {
  $zip.Dispose()
}

Write-Host "XPI created: $OutputPath"
