$ErrorActionPreference = 'Stop'
$base = 'D:\TasklyLocal'
$exe = Join-Path $base 'ollama\ollama.exe'
if (-not (Test-Path $exe)) { throw 'Extract ollama-windows-amd64.zip to D:\TasklyLocal\ollama first.' }
if (Get-Process -Name ollama -ErrorAction SilentlyContinue) { throw 'Close the running Ollama server before using this launcher.' }
$env:OLLAMA_MODELS = Join-Path $base 'models'
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_NO_CLOUD = '1'
$env:TEMP = Join-Path $base 'temp'
$env:TMP = $env:TEMP
New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
$server = Start-Process -FilePath $exe -ArgumentList 'serve' -WindowStyle Hidden -PassThru
try {
 Start-Sleep -Seconds 4
 if ($server.HasExited) { throw 'Ollama failed to start.' }
 & $exe pull qwen2.5:3b
 if ($LASTEXITCODE -ne 0) { throw 'Model download failed.' }
 Read-Host 'Ollama ready. Enter to stop'
} finally {
 if (-not $server.HasExited) { Stop-Process -InputObject $server }
}
