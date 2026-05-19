# VoxFlow - Icon Generator Script using .NET System.Drawing
Add-Type -AssemblyName System.Drawing

function GenerateIcon($size, $path) {
    # Create Bitmap and Graphics context
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    
    # Set high quality rendering configurations
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    
    # Clear with transparency
    $g.Clear([System.Drawing.Color]::Transparent)
    
    # Define Dimensions
    $padding = $size * 0.05
    $w_rect = $size - (2 * $padding)
    
    # 1. Draw Deep Cyberpunk Dark Gray Circle Background (#0b0c10)
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(235, 11, 12, 16))
    $g.FillEllipse($bgBrush, $padding, $padding, $w_rect, $w_rect)
    
    # 2. Draw Vibrant Neon Red Accent Border Ring (#f5253b)
    $accentColor = [System.Drawing.Color]::FromArgb(255, 245, 37, 59)
    $ringThickness = $size * 0.065
    $ringPen = New-Object System.Drawing.Pen($accentColor, $ringThickness)
    
    # Inner border to keep the ring inside the background circle boundaries
    $borderOffset = $size * 0.05
    $g.DrawEllipse($ringPen, $padding + $borderOffset, $padding + $borderOffset, $w_rect - (2 * $borderOffset), $w_rect - (2 * $borderOffset))
    
    # 3. Draw Soundwave/Audio bars in the center
    # Set up drawing parameters for 3 futuristic vertical bars
    $barColor = [System.Drawing.Color]::White
    $barBrush = New-Object System.Drawing.SolidBrush($barColor)
    
    $cx = $size / 2
    $cy = $size / 2
    $barWidth = $size * 0.09
    $spacing = $size * 0.12
    
    # Left Bar
    $lh = $size * 0.28
    $g.FillRectangle($barBrush, $cx - $spacing - ($barWidth/2), $cy - ($lh/2), $barWidth, $lh)
    
    # Center Bar (taller, represents speech peak)
    $ch = $size * 0.46
    $g.FillRectangle($barBrush, $cx - ($barWidth/2), $cy - ($ch/2), $barWidth, $ch)
    
    # Right Bar
    $rh = $size * 0.34
    $g.FillRectangle($barBrush, $cx + $spacing - ($barWidth/2), $cy - ($rh/2), $barWidth, $rh)
    
    # Clean up native resources
    $g.Dispose()
    $bgBrush.Dispose()
    $ringPen.Dispose()
    $barBrush.Dispose()
    
    # Save image as PNG
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

# Ensure icons directory exists
$dir = "c:\Users\matti\source\repos\opera-textspeech\icons"
if (-not (Test-Path $dir)) {
    New-Item -ItemType Directory -Path $dir | Out-Null
}

# Run generation for required sizes
GenerateIcon 16 "$dir\icon16.png"
GenerateIcon 48 "$dir\icon48.png"
GenerateIcon 128 "$dir\icon128.png"

Write-Host "VoxFlow icons created successfully!"
