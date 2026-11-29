param([string]$OutputName = 'PrepDesk-focus-first-candidate.zip')
$ErrorActionPreference = 'Stop'
if ([IO.Path]::GetFileName($OutputName) -ne $OutputName -or $OutputName -notmatch '\.zip$') { throw 'OutputName must be a ZIP filename inside the project folder.' }
if ($OutputName -in @('PrepDesk-release.zip','PrepDesk-readiness-candidate.zip')) { throw 'Preserved releases must not be overwritten. Choose a new candidate filename.' }
Add-Type -AssemblyName System.IO.Compression
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$zipPath = Join-Path $projectRoot $OutputName
$temporaryZip = Join-Path $projectRoot ($OutputName + '.tmp.zip')
$releaseFiles = [Collections.Generic.List[string]]::new()
$extensions = '.html','.css','.js','.mjs','.json','.webmanifest','.png','.jpg','.svg','.woff2','.ttf','.txt','.sql','.md','.cmd','.ps1','.py','.ts','.tsx'
foreach ($folder in 'web','worker','scripts','tests','drizzle','docs') {
    foreach ($file in Get-ChildItem -LiteralPath (Join-Path $projectRoot $folder) -Recurse -File -Force) {
        $relative = $file.FullName.Substring($projectRoot.Length + 1).Replace('\','/')
        if ($file.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
        if ($relative -match '(^|/)(node_modules|dist|\.git|\.env[^/]*|restored|remote-baseline)(/|$)') { continue }
        if ($extensions -contains $file.Extension) { $releaseFiles.Add($relative) }
    }
}
foreach ($file in 'README.md','Preview Prep Desk.cmd','.gitignore','.openai/hosting.json',
    '.sites-release/grove-baseline/source.zip',
    '.sites-release/focus-first-baseline/source.zip',
    '.sites-release/readiness-baseline/source.zip',
    '.sites-release/baseline-v8/prepdesk-v8-workspace.zip',
    '.sites-release/baseline-v8/prepdesk-v8-source.zip') {
    if (-not (Test-Path -LiteralPath (Join-Path $projectRoot $file) -PathType Leaf)) { throw "Missing release input: $file" }
    $releaseFiles.Add($file)
}
if (Test-Path -LiteralPath $zipPath) {
    $previous = Join-Path $projectRoot '.sites-release/pre-grove-handoff.zip'
    if (-not (Test-Path -LiteralPath $previous)) { Copy-Item -LiteralPath $zipPath -Destination $previous }
}
$stream = [IO.File]::Open($temporaryZip, [IO.FileMode]::Create)
$archive = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create)
$manifest = @()
try {
    foreach ($relative in ($releaseFiles | Sort-Object -Unique)) {
        $absolute = Join-Path $projectRoot $relative
        $entry = $archive.CreateEntry($relative, [IO.Compression.CompressionLevel]::Optimal)
        $output = $entry.Open()
        $inputFile = [IO.File]::OpenRead($absolute)
        try { $inputFile.CopyTo($output) } finally { $inputFile.Dispose(); $output.Dispose() }
        $manifest += @{ path = $relative; sha256 = (Get-FileHash -LiteralPath $absolute -Algorithm SHA256).Hash.ToLowerInvariant() }
    }
    $entry = $archive.CreateEntry('RELEASE-MANIFEST.json')
    $writer = [IO.StreamWriter]::new($entry.Open())
    try { $writer.Write((ConvertTo-Json -InputObject $manifest -Depth 4)) } finally { $writer.Dispose() }
} finally { $archive.Dispose(); $stream.Dispose() }
Move-Item -LiteralPath $temporaryZip -Destination $zipPath -Force
Get-Item -LiteralPath $zipPath | Select-Object FullName,Length
Get-FileHash -LiteralPath $zipPath -Algorithm SHA256
