param()

$ErrorActionPreference = "Stop"

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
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

if (-not (Test-Path $secretFile)) {
  "{}"
  exit 0
}

$secretConfig = Get-Content -Path $secretFile -Raw | ConvertFrom-Json
$payload = [ordered]@{
  OPENAI_API_KEY = Convert-EncryptedToPlainText ([string]$secretConfig.OPENAI_API_KEY)
  OPENAI_MODEL = [string]$secretConfig.OPENAI_MODEL
  GEMINI_API_KEY = Convert-EncryptedToPlainText ([string]$secretConfig.GEMINI_API_KEY)
  GEMINI_MODEL = [string]$secretConfig.GEMINI_MODEL
  GEMINI_IMAGE_MODEL = [string]$secretConfig.GEMINI_IMAGE_MODEL
}

$payload | ConvertTo-Json -Depth 3 -Compress
