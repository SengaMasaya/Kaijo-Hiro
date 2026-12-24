# Chrome Web Store 提出用の zip を dist/ に作成する
# 使い方: powershell -ExecutionPolicy Bypass -File scripts/package.ps1

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$manifest = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'manifest.json') | ConvertFrom-Json
$version = $manifest.version

# 拡張機能の実行に必要なファイルだけを同梱する（icon.png の元画像や store/ は含めない）
$files = @(
  'manifest.json',
  'background.js',
  'icons/icon16.png',
  'icons/icon48.png',
  'icons/icon128.png'
)

$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
$zipPath = Join-Path $dist "kaijo-hiro-v$version.zip"
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }

# Compress-Archive (PowerShell 5.1) はエントリ名に "\" を使うため、.NET API で "/" 区切りを明示する
$zip = [System.IO.Compression.ZipFile]::Open($zipPath, 'Create')
try {
  foreach ($f in $files) {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $root $f), $f, 'Optimal') | Out-Null
  }
} finally {
  $zip.Dispose()
}

Write-Host "作成しました: $zipPath"
