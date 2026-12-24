# store/assets/*.html から Chrome Web Store 用の画像を store/images/ に書き出す
# 使い方: powershell -ExecutionPolicy Bypass -File scripts/render-store-images.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$assets = Join-Path $root 'store\assets'
$out = Join-Path $root 'store\images'
New-Item -ItemType Directory -Force $out | Out-Null

$targets = @{
  'screenshot-1'  = '1280,800'
  'screenshot-2'  = '1280,800'
  'promo-small'   = '440,280'
  'promo-marquee' = '1400,560'
}

foreach ($name in $targets.Keys) {
  $src = 'file:///' + ((Join-Path $assets "$name.html") -replace '\\', '/')
  $png = Join-Path $out "$name.png"
  & $chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 `
    --allow-file-access-from-files "--window-size=$($targets[$name])" "--screenshot=$png" $src | Out-Null
  Write-Host "書き出しました: $png"
}
