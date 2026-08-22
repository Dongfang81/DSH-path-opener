param(
  [Parameter(Mandatory = $true)][string]$Tarball,
  [string]$Profile = 'web'
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $Tarball -PathType Leaf)) {
  throw "Tarball not found: $Tarball"
}
$resolved = (Resolve-Path -LiteralPath $Tarball).Path
if (-not (Get-Command dsh -ErrorAction SilentlyContinue)) {
  throw 'dsh command not found'
}
& dsh plugin --profile $Profile add "file:$resolved"
if ($LASTEXITCODE -ne 0) { throw "dsh plugin add failed with exit code $LASTEXITCODE" }
Write-Host "Installed dsh-path-opener into profile $Profile. Restart DSH and hard-refresh the page."
