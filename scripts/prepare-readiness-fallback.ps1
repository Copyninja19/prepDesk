param([string]$DestinationName = 'readiness-fallback')
$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if ($DestinationName -notmatch '^[a-zA-Z0-9-]+$') { throw 'Use a simple destination folder name.' }
$archive = Join-Path $projectRoot '.sites-release/readiness-baseline/source.zip'
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne '701C1BD2CD0C5481744980697D6D4505F18D84A5B95815148303653D652070CA') { throw 'Frozen foundation checksum mismatch.' }
$releaseRoot = [IO.Path]::GetFullPath((Join-Path $projectRoot '.sites-release'))
$destination = [IO.Path]::GetFullPath((Join-Path $releaseRoot $DestinationName))
if (-not $destination.StartsWith($releaseRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Destination leaves release workspace.' }
if (Test-Path -LiteralPath $destination) { throw 'Destination exists; use another name to preserve existing artifacts.' }
Expand-Archive -LiteralPath $archive -DestinationPath $destination
# Retain the compatible Focus implementation and metadata validator while
# restoring the previous navigation/Goals/preferences composition. No database
# snapshots, browser records, credentials or production state are copied.
foreach ($relative in 'web/app.js','web/experience.js','web/growth-focus.css','web/planning.js','web/today.js','worker/validate.mjs','tests/premium-focus.mjs','tests/focus-rollback.mjs','tests/focus-projections.mjs','tests/experience.mjs') {
    Copy-Item -LiteralPath (Join-Path $projectRoot $relative) -Destination (Join-Path $destination $relative)
}
foreach ($relative in '.sites-release/baseline-v8/prepdesk-v8-workspace.zip','.sites-release/baseline-v8/prepdesk-v8-source.zip','.sites-release/grove-baseline/source.zip','.sites-release/readiness-baseline/source.zip') {
    $target = Join-Path $destination $relative
    New-Item -ItemType Directory -Path (Split-Path $target -Parent) -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $projectRoot $relative) -Destination $target
}
Push-Location -LiteralPath $destination
try { node scripts/build.mjs; if ($LASTEXITCODE -ne 0) { throw 'Fallback build failed.' } } finally { Pop-Location }
Write-Output "Compatible fallback prepared at $destination. Test it before any authorized deployment."
