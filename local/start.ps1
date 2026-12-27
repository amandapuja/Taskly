$ErrorActionPreference = 'Stop'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install Node.js 22+' }
$secret = Read-Host 'API key Vexa lokal (Enter jika hanya Ollama)' -AsSecureString
try {
 if ($secret.Length) { $env:VEXA_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password }
 node (Join-Path $PSScriptRoot 'bridge.mjs')
} finally {
 $secret.Dispose()
 Remove-Item Env:VEXA_API_KEY -ErrorAction SilentlyContinue
}
