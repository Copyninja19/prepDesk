param([string]$DestinationName='focus-first-fallback')
$ErrorActionPreference='Stop'
$projectRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if($DestinationName -notmatch '^[a-zA-Z0-9-]+$'){throw 'Use a simple destination name.'}
$baseline=Join-Path $projectRoot '.sites-release/focus-first-baseline/source.zip'
if((Get-FileHash -LiteralPath $baseline -Algorithm SHA256).Hash -ne 'AFAD3BE5359E0FB29B74CFC08F0F17C7056D80A48F64CF5D4DA8C26074A665FB'){throw 'Baseline checksum mismatch.'}
$releaseRoot=[IO.Path]::GetFullPath((Join-Path $projectRoot '.sites-release'))
$destination=[IO.Path]::GetFullPath((Join-Path $releaseRoot $DestinationName))
if(-not $destination.StartsWith($releaseRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Destination leaves workspace.'}
if(Test-Path -LiteralPath $destination){throw 'Destination already exists. Preserve it and choose another name.'}
New-Item -ItemType Directory -Path $destination | Out-Null
foreach($folder in 'web','worker','scripts','tests','drizzle','.openai'){Copy-Item -LiteralPath (Join-Path $projectRoot $folder) -Destination (Join-Path $destination $folder) -Recurse}
Copy-Item -LiteralPath (Join-Path $projectRoot 'README.md') -Destination $destination
$baselineExtract=Join-Path $destination '.baseline-source'
Expand-Archive -LiteralPath $baseline -DestinationPath $baselineExtract
# Restore only the conservative navigation and daily composition. Keep the
# extension-aware server, model, loader, goal detail and timer evidence intact.
Copy-Item -LiteralPath (Join-Path $baselineExtract 'web/shell.js') -Destination (Join-Path $destination 'web/shell.js') -Force
'// Compatibility fallback: planning.js retains the original daily composition.' | Set-Content -LiteralPath (Join-Path $destination 'web/focus-first-today.js')
foreach($relative in '.sites-release/focus-first-baseline/source.zip','.sites-release/readiness-baseline/source.zip','.sites-release/baseline-v8/prepdesk-v8-workspace.zip','.sites-release/baseline-v8/prepdesk-v8-source.zip'){$target=Join-Path $destination $relative;New-Item -ItemType Directory -Path (Split-Path $target -Parent) -Force|Out-Null;Copy-Item -LiteralPath (Join-Path $projectRoot $relative) -Destination $target}
Push-Location -LiteralPath $destination
try{node scripts/build.mjs;if($LASTEXITCODE -ne 0){throw 'Fallback build failed.'}}finally{Pop-Location}
Write-Output "Compatible conservative-shell fallback: $destination"
