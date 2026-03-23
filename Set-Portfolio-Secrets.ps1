param(
  [switch]$FromEnvFile,
  [switch]$Quiet,
  [string]$OpenAIApiKey = "",
  [string]$GeminiApiKey = "",
  [string]$OpenAIModel = "gpt-4.1",
  [string]$GeminiModel = "gemini-2.5-flash",
  [string]$GeminiImageModel = "gemini-2.5-flash-image"
)

$ErrorActionPreference = "Stop"

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $rootDir

$secretFile = Join-Path $rootDir "portfolio-secrets.local.json"
$plainEnvFile = Join-Path $rootDir ".env.local"

function Convert-SecureToPlainText {
  param([System.Security.SecureString]$SecureValue)

  if ($null -eq $SecureValue) {
    return ""
  }

  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureValue)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

function Parse-EnvFile {
  param([string]$Path)

  $entries = @{}
  if (-not (Test-Path $Path)) {
    return $entries
  }

  foreach ($line in (Get-Content -Path $Path)) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith("#")) {
      continue
    }

    $match = [regex]::Match($trimmed, '^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$')
    if (-not $match.Success) {
      continue
    }

    $key = $match.Groups[1].Value
    $value = $match.Groups[2].Value.Trim()
    if (
      ($value.StartsWith('"') -and $value.EndsWith('"')) -or
      ($value.StartsWith("'") -and $value.EndsWith("'"))
    ) {
      $value = $value.Substring(1, $value.Length - 2)
    }

    $entries[$key] = $value
  }

  return $entries
}

function Read-OptionalSecureString {
  param([string]$Prompt)

  $secure = Read-Host -AsSecureString $Prompt
  $plain = Convert-SecureToPlainText $secure
  if (-not $plain) {
    return @{
      secure = $null
      plain = ""
    }
  }

  return @{
    secure = $secure
    plain = $plain
  }
}

$openAiPlain = [string]$OpenAIApiKey
$geminiPlain = [string]$GeminiApiKey
$openAiModel = [string]$OpenAIModel
$geminiModel = [string]$GeminiModel
$geminiImageModel = [string]$GeminiImageModel

if (($openAiPlain -or $geminiPlain) -and $FromEnvFile) {
  throw "Use either direct key parameters or -FromEnvFile, not both."
}

if ($FromEnvFile -and (Test-Path $plainEnvFile)) {
  $envEntries = Parse-EnvFile $plainEnvFile
  $openAiPlain = [string]($envEntries["OPENAI_API_KEY"])
  $geminiPlain = [string]($envEntries["GEMINI_API_KEY"])
  if ($envEntries["OPENAI_MODEL"]) {
    $openAiModel = [string]$envEntries["OPENAI_MODEL"]
  }
  if ($envEntries["GEMINI_MODEL"]) {
    $geminiModel = [string]$envEntries["GEMINI_MODEL"]
  }
  if ($envEntries["GEMINI_IMAGE_MODEL"]) {
    $geminiImageModel = [string]$envEntries["GEMINI_IMAGE_MODEL"]
  }
} elseif (-not $openAiPlain -and -not $geminiPlain) {
  $openAiPrompt = Read-OptionalSecureString "Paste OpenAI API key (or press Enter to skip)"
  $geminiPrompt = Read-OptionalSecureString "Paste Gemini API key (or press Enter to skip)"
  $openAiPlain = $openAiPrompt.plain
  $geminiPlain = $geminiPrompt.plain
}

if (-not $openAiPlain -and -not $geminiPlain) {
  throw "No API keys were provided. Add at least one key and run the setup again."
}

$payload = [ordered]@{
  OPENAI_API_KEY = $(if ($openAiPlain) { ConvertFrom-SecureString -SecureString (ConvertTo-SecureString $openAiPlain -AsPlainText -Force) } else { "" })
  OPENAI_MODEL = $openAiModel
  GEMINI_API_KEY = $(if ($geminiPlain) { ConvertFrom-SecureString -SecureString (ConvertTo-SecureString $geminiPlain -AsPlainText -Force) } else { "" })
  GEMINI_MODEL = $geminiModel
  GEMINI_IMAGE_MODEL = $geminiImageModel
}

$payload | ConvertTo-Json -Depth 5 | Set-Content -Path $secretFile -Encoding UTF8

if ($FromEnvFile -and (Test-Path $plainEnvFile)) {
  Remove-Item -Path $plainEnvFile -Force
}

if (-not $Quiet) {
  Write-Host "Encrypted secrets saved to $secretFile" -ForegroundColor Green
  Write-Host "Plain .env.local file is no longer needed." -ForegroundColor DarkGreen
  Write-Host "Next: run Start_Portfolio_Server.cmd or powershell -ExecutionPolicy Bypass -File .\\run-node-server.ps1" -ForegroundColor Cyan
}
