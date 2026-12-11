# Generates the favicon set, the square logo mark and the 1200x630 Open Graph
# card from the square Shi Boss logo. Run from the project root:
#   powershell -ExecutionPolicy Bypass -File scripts/generate-brand-assets.ps1
# The script is intentionally ASCII-only: Windows PowerShell 5.1 reads BOM-less
# UTF-8 as ANSI and would mangle characters like the middle dot.
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'public\assets'
$source = Join-Path $assets 'logo-shiboss-2026.jpg'
if (-not (Test-Path $source)) { throw "Logo not found: $source" }

$dot = [char]0x00B7

function New-RoundedPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Save-Scaled([System.Drawing.Image]$image, [int]$size, [string]$path) {
  $bitmap = New-Object System.Drawing.Bitmap($size, $size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $graphics.Clear([System.Drawing.Color]::White)
  $graphics.DrawImage($image, 0, 0, $size, $size)
  $graphics.Dispose()
  $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}

# --- square mark: full lockup (cow + wordmark plate), tight 15px margin ------
$logo = [System.Drawing.Image]::FromFile($source)
$crop = New-Object System.Drawing.Rectangle(148, 92, 724, 724)
$mark = New-Object System.Drawing.Bitmap(724, 724)
$markGraphics = [System.Drawing.Graphics]::FromImage($mark)
$markGraphics.Clear([System.Drawing.Color]::White)
$markGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$markGraphics.DrawImage($logo, (New-Object System.Drawing.Rectangle(0, 0, 724, 724)), $crop, [System.Drawing.GraphicsUnit]::Pixel)
$markGraphics.Dispose()

Save-Scaled $mark 256 (Join-Path $assets 'logo-shiboss-mark.png')
foreach ($size in 32, 180, 192, 512) {
  Save-Scaled $mark $size (Join-Path $assets "favicon-$size.png")
}

# --- Open Graph card 1200x630 ----------------------------------------------
$width = 1200
$height = 630
$og = New-Object System.Drawing.Bitmap($width, $height)
$canvas = [System.Drawing.Graphics]::FromImage($og)
$canvas.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$canvas.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

$cream = [System.Drawing.Color]::FromArgb(247, 245, 255)
$navy = [System.Drawing.Color]::FromArgb(0, 61, 155)
$red = [System.Drawing.Color]::FromArgb(187, 0, 22)
$ink = [System.Drawing.Color]::FromArgb(7, 23, 71)
$muted = [System.Drawing.Color]::FromArgb(67, 70, 84)

$canvas.Clear($cream)

$wash = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(18, 187, 0, 22))
$canvas.FillEllipse($wash, 860, -190, 520, 520)
$wash.Dispose()
$washBlue = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(16, 0, 61, 155))
$canvas.FillEllipse($washBlue, -160, 430, 460, 460)
$washBlue.Dispose()

# logo card with a soft shadow
$shadow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(22, 7, 23, 71))
$shadowPath = New-RoundedPath 70 78 460 460 34
$canvas.FillPath($shadow, $shadowPath)
$shadow.Dispose()
$shadowPath.Dispose()

$card = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$cardPath = New-RoundedPath 62 70 460 460 34
$canvas.FillPath($card, $cardPath)
$card.Dispose()
$cardPath.Dispose()

$canvas.DrawImage($logo, (New-Object System.Drawing.Rectangle(102, 110, 380, 380)))

$eyebrowFont = New-Object System.Drawing.Font('Segoe UI', 24, [System.Drawing.FontStyle]::Bold)
$titleFont = New-Object System.Drawing.Font('Segoe UI', 62, [System.Drawing.FontStyle]::Bold)
$taglineFont = New-Object System.Drawing.Font('Segoe UI', 27, [System.Drawing.FontStyle]::Bold)
$bodyFont = New-Object System.Drawing.Font('Segoe UI', 20, [System.Drawing.FontStyle]::Regular)
$smallFont = New-Object System.Drawing.Font('Segoe UI', 20, [System.Drawing.FontStyle]::Regular)

$eyebrowBrush = New-Object System.Drawing.SolidBrush($red)
$canvas.DrawString("KEDAI SUSU SEGAR $dot CONDONGCATUR", $eyebrowFont, $eyebrowBrush, 574, 96)
$eyebrowBrush.Dispose()

$titleBrush = New-Object System.Drawing.SolidBrush($navy)
$canvas.DrawString("Susu Segar,`nRasa Juara!", $titleFont, $titleBrush, 568, 136)
$titleBrush.Dispose()

$taglineBrush = New-Object System.Drawing.SolidBrush($ink)
$canvas.DrawString('Special susu, milkshake, roti & camilan hangat.', $bodyFont, $taglineBrush, 574, 356)
$taglineBrush.Dispose()

$mutedBrush = New-Object System.Drawing.SolidBrush($muted)
$canvas.DrawString('Cepit Baru No. 401, Condongcatur, Sleman', $smallFont, $mutedBrush, 574, 398)
$canvas.DrawString("4,6 / 5  $dot  188 ulasan Google", $taglineFont, $mutedBrush, 574, 436)
$mutedBrush.Dispose()

# Auto-fit the opening-hours pill so the label can never overflow its pill.
$pillLabel = "Buka 17.00 - 01.30 WIB $dot Dine-in & Bawa Pulang"
$pillSize = 19
do {
  $pillFont = New-Object System.Drawing.Font('Segoe UI', $pillSize, [System.Drawing.FontStyle]::Bold)
  $measured = $canvas.MeasureString($pillLabel, $pillFont)
  if ($measured.Width -gt 530) { $pillFont.Dispose(); $pillSize -= 1 }
} while (($measured.Width -gt 530) -and $pillSize -gt 12)

$pillWidth = [single]([Math]::Ceiling($measured.Width) + 52)
$pill = New-RoundedPath 574 500 $pillWidth 64 32
$pillBrush = New-Object System.Drawing.SolidBrush($navy)
$canvas.FillPath($pillBrush, $pill)
$pillBrush.Dispose()
$pill.Dispose()
$pillText = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$textX = [single](574 + (($pillWidth - $measured.Width) / 2))
$textY = [single](500 + ((64 - $measured.Height) / 2))
$canvas.DrawString($pillLabel, $pillFont, $pillText, $textX, $textY)
$pillText.Dispose()

$og.Save((Join-Path $assets 'og-shiboss.jpg'), [System.Drawing.Imaging.ImageFormat]::Jpeg)

$pillFont.Dispose(); $smallFont.Dispose(); $bodyFont.Dispose(); $taglineFont.Dispose(); $titleFont.Dispose(); $eyebrowFont.Dispose()
$canvas.Dispose(); $og.Dispose(); $mark.Dispose(); $logo.Dispose()

Write-Output 'Brand assets written to public/assets'
Get-ChildItem $assets -Filter '*favicon*' | Select-Object Name, Length
Get-ChildItem $assets -Filter 'og-shiboss*' | Select-Object Name, Length
Get-ChildItem $assets -Filter 'logo-shiboss*' | Select-Object Name, Length
