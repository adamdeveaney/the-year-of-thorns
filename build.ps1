# Builds BOTH standalone index.html (PC Edition) AND mobile.html (Zero-Scroll Mobile Landscape Edition)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$templatePath = Join-Path $root 'src\template.html'
$cssPath = Join-Path $root 'src\styles\main.css'
$mobileCssPath = Join-Path $root 'src\styles\mobile.css'
$jsDir = Join-Path $root 'src\js'

$template  = [System.IO.File]::ReadAllText($templatePath, [System.Text.Encoding]::UTF8)
$css       = [System.IO.File]::ReadAllText($cssPath, [System.Text.Encoding]::UTF8)
$mobileCss = [System.IO.File]::ReadAllText($mobileCssPath, [System.Text.Encoding]::UTF8)

$jsFiles = Get-ChildItem -Path $jsDir -Filter '*.js' | Sort-Object Name
$jsParts = foreach ($f in $jsFiles) {
    "// >>> SOURCE: src/js/$($f.Name)" + "`n" + [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
}
$jsBundle = $jsParts -join "`n`n"

# 1. PC Edition (index.html — untouched classic desktop layout, auto-routes phones to mobile.html unless ?pc=1)
$mobRedirect = '<meta charset="UTF-8">' + "`n" + '<script>(function(){try{if(/[?&]pc=1(?:&|$)/i.test(location.search))return;var ua=navigator.userAgent||"";var isMob=/Android|iPhone|iPod|IEMobile|Opera Mini|Mobile/i.test(ua)||(window.matchMedia&&window.matchMedia("(pointer: coarse)").matches&&Math.min(screen.width,screen.height)<=520);if(isMob)location.replace("mobile.html"+location.search+location.hash);}catch(_){}})();</script>'
$pcHtml = $template.
  Replace('<meta charset="UTF-8">', $mobRedirect).
  Replace('/* __INLINE_CSS__ */', $css).
  Replace('/* __MOBILE_CSS__ */', '').
  Replace('/* __INLINE_JS__ */', $jsBundle).
  Replace('__MANIFEST_HREF__', 'manifest.webmanifest').
  Replace('__ALT_EDITION_HREF__', 'mobile.html').
  Replace('__ALT_EDITION_LABEL__', '📱 Mobile')

$pcOut = Join-Path $root 'index.html'
[System.IO.File]::WriteAllText($pcOut, $pcHtml, [System.Text.Encoding]::UTF8)
Write-Output "Built index.html (PC Edition) cleanly from $($jsFiles.Count) JS modules + main.css ($((Get-Item $pcOut).Length) bytes)."

# 2. Mobile Landscape Edition (mobile.html — zero-scroll full-bleed landscape layout, touch-only copy)
$mobTemplate = $template.
  Replace('🍺 HOLD TO SERVE [SPACE]', '🍺 HOLD TO POUR').
  Replace('then click <b>Open Tavern</b>.', 'then tap <b>Open Bar</b>.').
  Replace('<span>Keys: <b>1/2/3</b> Rooms • <b>M</b> Chalkboard • <b>G</b> Guild • <b>U</b> Upgrades • <b>P</b> Pause • <b>SPACE</b> Serve • Click characters to inspect</span>', '<span>Tap any guest to target • Press &amp; hold Pour or a guest to serve • Tap characters to inspect</span>').
  Replace(' [M]"', '"').
  Replace(' [P]"', '"').
  Replace(' [G]"', '"').
  Replace(' [K]"', '"').
  Replace(' [S]"', '"').
  Replace(' [U]"', '"')

$mobHtml = $mobTemplate.
  Replace('<html lang="en">', '<html lang="en" class="mobile-edition">').
  Replace('/* __INLINE_CSS__ */', $css).
  Replace('/* __MOBILE_CSS__ */', $mobileCss).
  Replace('/* __INLINE_JS__ */', $jsBundle).
  Replace('__MANIFEST_HREF__', 'mobile.webmanifest').
  Replace('__ALT_EDITION_HREF__', 'index.html?pc=1').
  Replace('__ALT_EDITION_LABEL__', '🖥️ PC')

$mobOut = Join-Path $root 'mobile.html'
[System.IO.File]::WriteAllText($mobOut, $mobHtml, [System.Text.Encoding]::UTF8)
Write-Output "Built mobile.html (Mobile Landscape Edition) cleanly ($((Get-Item $mobOut).Length) bytes)."
