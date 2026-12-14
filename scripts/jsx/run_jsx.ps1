# Run a JSX in the open After Effects and wait for its log.
# Usage: powershell -File run_jsx.ps1 -Script "I:\...\x.jsx" -Log "I:\...\x_log.txt" [-TimeoutSec 180]
# The JSX must write -Log and end with a line containing "saved", "DONE" or "ERR".
param(
    [Parameter(Mandatory = $true)][string]$Script,
    [Parameter(Mandatory = $true)][string]$Log,
    [int]$TimeoutSec = 180,
    [string]$AfterFX = "C:\Program Files\Adobe\Adobe After Effects 2026\Support Files\AfterFX.com"
)
if (Test-Path -LiteralPath $Log) { Remove-Item -LiteralPath $Log -Force }
& $AfterFX -r $Script | Out-Null
$deadline = (Get-Date).AddSeconds($TimeoutSec)
while ((Get-Date) -lt $deadline) {
    if (Test-Path -LiteralPath $Log) {
        $txt = Get-Content -LiteralPath $Log -Raw -ErrorAction SilentlyContinue
        if ($txt -cmatch "saved |DONE|ERR at|ERR ") { $txt; exit 0 }   # case-sensitive: "expression errors: 0" must not end the wait
    }
    Start-Sleep -Seconds 2
}
"TIMEOUT: no final log line. AE may be busy or showing an alert; check the screen and re-run."
exit 1
