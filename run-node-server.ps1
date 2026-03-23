param(
  [int]$Port = 3000,
  [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $rootDir

$secretFile = Join-Path $rootDir "portfolio-secrets.local.json"

function Convert-EncryptedToPlainText {
  param([string]$EncryptedValue)

  if (-not $EncryptedValue) {
    return ""
  }

  $secure = ConvertTo-SecureString $EncryptedValue
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

function Get-NodeExecutable {
  $machineNode = "C:\\Program Files\\nodejs\\node.exe"
  if (Test-Path $machineNode) {
    return $machineNode
  }

  $command = Get-Command node.exe -ErrorAction SilentlyContinue
  if ($command) {
    return $command.Source
  }

  return $null
}

if (-not (Test-Path $secretFile)) {
  throw "Encrypted secret file not found. Run Setup_Portfolio_Secrets.cmd first."
}

$secretConfig = Get-Content -Path $secretFile -Raw | ConvertFrom-Json
$env:OPENAI_API_KEY = Convert-EncryptedToPlainText ([string]$secretConfig.OPENAI_API_KEY)
$env:OPENAI_MODEL = [string]$secretConfig.OPENAI_MODEL
$env:GEMINI_API_KEY = Convert-EncryptedToPlainText ([string]$secretConfig.GEMINI_API_KEY)
$env:GEMINI_MODEL = [string]$secretConfig.GEMINI_MODEL
$env:GEMINI_IMAGE_MODEL = [string]$secretConfig.GEMINI_IMAGE_MODEL
$env:PORT = [string]$Port

$nodePath = Get-NodeExecutable
if (-not $nodePath) {
  throw "Node.js was not found. Open a new terminal after installation or install Node LTS."
}

Write-Host "Starting Node server with encrypted local secrets..." -ForegroundColor Cyan
Write-Host "Using: $nodePath" -ForegroundColor DarkCyan

if (-not $NoBrowser) {
  Start-Job -ScriptBlock {
    param($LaunchPort)
    Start-Sleep -Seconds 2
    Start-Process "http://localhost:$LaunchPort/"
  } -ArgumentList $Port | Out-Null
}

& $nodePath (Join-Path $rootDir "server.js")
