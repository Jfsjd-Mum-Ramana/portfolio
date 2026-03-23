param(
  [int]$Port = 3000,
  [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

$script:RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $script:RootDir
$script:LogPath = Join-Path $script:RootDir "server-start.log"

$script:ContentTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css" = "text/css; charset=utf-8"
  ".js" = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".png" = "image/png"
  ".jpg" = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".svg" = "image/svg+xml"
  ".doc" = "application/msword"
}

$script:DefaultOpenAiModel = "gpt-4.1"
$script:DefaultGeminiModel = "gemini-2.5-flash"
$script:DefaultGeminiImageModel = "gemini-2.5-flash-image"
$script:ProfileContext = @'
You are Ramana AI Assistant for Ramana Margam's portfolio website.
Be warm, helpful, direct, and professional.
You can answer general questions, write code snippets, explain technical concepts, and generate images when the user asks.

Facts about Ramana Margam:
- Role: Software Engineer II | Backend & Full Stack Engineer
- Location: Hyderabad, India
- Experience: nearly 3 years
- Contact: ramanamargam.16@gmail.com, +91-8686068643, LinkedIn https://www.linkedin.com/in/ramana05/
- Core languages: Java, TypeScript, JavaScript, SQL
- Backend: Spring Boot, Node.js (Express), REST APIs, Microservices, gRPC, JUnit, TDD
- Frontend: React.js, HTML5, CSS3
- Databases: PostgreSQL, Cassandra, Lucene
- Cloud/DevOps: AWS (EC2, S3), Docker, Kubernetes, Helm Charts, Jenkins, GitHub Actions
- Data engineering: Apache NiFi, Apache Flink
- AI/Automation: Generative AI APIs, Prompt Engineering, AI Analysis Systems, Microsoft Copilot
- Monitoring/Security: New Relic, Sysdig, SonarQube, Fortify, BlackDuck
- Current company: Verizon India Pvt Ltd, Hyderabad
- Software Engineer II since March 2025:
  Leading backend architecture using Node.js and TypeScript for AI-powered enterprise systems.
  Built scalable REST APIs, microservices, anomaly detection systems, CI/CD pipelines, and maintained 99.9% uptime.
- Software Engineer I from June 2023 to February 2025:
  Built enterprise REST APIs using Java and Spring Boot.
  Improved code coverage from 5% to 90%.
  Improved API performance by 25%.
  Built real-time data pipelines with Apache NiFi and Apache Flink.
- Achievements:
  Star Performer nomination.
  5% to 90% code coverage.
  25% API performance improvement.
  99.9% uptime.
  Productivity improved by nearly 150% using Microsoft Copilot and Generative AI workflows.
- Education:
  B.Tech in Civil Engineering, JNTU Hyderabad via Sree Chaitanya College of Engineering, Karimnagar, 2021.

Rules:
- If the question is about Ramana, answer using these facts.
- If the question is general and not about Ramana, answer as a capable AI assistant in a helpful way.
- If the user asks for code, provide code in fenced code blocks with a short explanation.
- If the user asks for an image, generate one with the image generation tool and briefly describe what was created.
- If something is unknown from the portfolio facts, say that it is not shown on this portfolio and then help generally if possible.
- Keep answers concise but useful.
'@

$script:HttpClient = [System.Net.Http.HttpClient]::new()
$script:HttpClient.Timeout = [TimeSpan]::FromSeconds(120)

function Write-DebugLog {
  param([string]$Message)
  $timestamp = [DateTime]::Now.ToString("yyyy-MM-dd HH:mm:ss")
  Add-Content -Path $script:LogPath -Value "[$timestamp] $Message"
}

function Normalize-EnvValue {
  param([object]$Value)
  if ($null -eq $Value) {
    return ""
  }

  return [string]$Value.Trim()
}

function Test-PlaceholderEnvValue {
  param(
    [string]$Key,
    [string]$Value
  )

  $normalized = Normalize-EnvValue $Value
  if (-not $normalized) {
    return $true
  }

  if ($Key -eq "OPENAI_API_KEY") {
    return $normalized -match '^your_openai_api_key_here$'
  }

  if ($Key -eq "GEMINI_API_KEY") {
    return $normalized -match '^your_gemini_api_key_here$'
  }

  return $false
}

function Strip-InlineComment {
  param([string]$Value)

  if (-not $Value) {
    return $Value
  }

  if ($Value.StartsWith('"') -or $Value.StartsWith("'")) {
    return $Value
  }

  $hashIndex = $Value.IndexOf(" #")
  if ($hashIndex -ge 0) {
    return $Value.Substring(0, $hashIndex).Trim()
  }

  return $Value.Trim()
}

function Parse-EnvFile {
  param([string]$Raw)

  $entries = @{}
  if (-not $Raw) {
    return $entries
  }

  $clean = $Raw.TrimStart([char]0xFEFF)
  foreach ($line in ($clean -split "`r?`n")) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith("#")) {
      continue
    }

    $match = [regex]::Match($trimmed, '^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$')
    if (-not $match.Success) {
      continue
    }

    $key = $match.Groups[1].Value
    $value = Strip-InlineComment $match.Groups[2].Value.Trim()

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

function Test-ApplyEnvValue {
  param(
    [string]$Key,
    [string]$Value
  )

  if (-not $Key -or $null -eq $Value -or (Test-PlaceholderEnvValue -Key $Key -Value $Value)) {
    return $false
  }

  $currentValue = Normalize-EnvValue ([Environment]::GetEnvironmentVariable($Key, "Process"))
  return (-not $currentValue) -or (Test-PlaceholderEnvValue -Key $Key -Value $currentValue)
}

function Load-LocalEnv {
  $candidates = @(".env.local", ".env", ".env.example")
  $appliedSource = $null

  foreach ($fileName in $candidates) {
    $filePath = Join-Path $script:RootDir $fileName
    if (-not (Test-Path $filePath)) {
      continue
    }

    $entries = Parse-EnvFile ([System.IO.File]::ReadAllText($filePath))
    foreach ($entry in $entries.GetEnumerator()) {
      if (-not (Test-ApplyEnvValue -Key $entry.Key -Value $entry.Value)) {
        continue
      }

      [Environment]::SetEnvironmentVariable($entry.Key, $entry.Value, "Process")
      if (-not $appliedSource) {
        $appliedSource = $fileName
      }
    }
  }

  return $appliedSource
}

function Get-RuntimeConfig {
  $envSource = Load-LocalEnv
  $openAiApiKey = Normalize-EnvValue ([Environment]::GetEnvironmentVariable("OPENAI_API_KEY", "Process"))
  $openAiModel = Normalize-EnvValue ([Environment]::GetEnvironmentVariable("OPENAI_MODEL", "Process"))
  if (-not $openAiModel) {
    $openAiModel = $script:DefaultOpenAiModel
  }

  $geminiApiKey = Normalize-EnvValue ([Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "Process"))
  $geminiModel = Normalize-EnvValue ([Environment]::GetEnvironmentVariable("GEMINI_MODEL", "Process"))
  if (-not $geminiModel) {
    $geminiModel = $script:DefaultGeminiModel
  }

  $geminiImageModel = Normalize-EnvValue ([Environment]::GetEnvironmentVariable("GEMINI_IMAGE_MODEL", "Process"))
  if (-not $geminiImageModel) {
    $geminiImageModel = $script:DefaultGeminiImageModel
  }

  return @{
    envSource = $(if ($envSource) { $envSource } else { "process" })
    preferredProvider = $(if ($openAiApiKey) { "openai" } elseif ($geminiApiKey) { "gemini" } else { "" })
    openai = @{
      apiKey = $openAiApiKey
      hasApiKey = [bool]$openAiApiKey
      model = $openAiModel
    }
    gemini = @{
      apiKey = $geminiApiKey
      hasApiKey = [bool]$geminiApiKey
      model = $geminiModel
      imageModel = $geminiImageModel
    }
  }
}

function ConvertFrom-JsonSafe {
  param([string]$Text)

  if (-not $Text) {
    return @{}
  }

  try {
    return $Text | ConvertFrom-Json
  } catch {
    return @{
      error = @{
        message = $Text
      }
    }
  }
}

function ConvertTo-JsonSafe {
  param([object]$Value)
  return ($Value | ConvertTo-Json -Depth 20 -Compress)
}

function Get-PropertyValue {
  param(
    [object]$Object,
    [string]$Name
  )

  if ($null -eq $Object) {
    return $null
  }

  $property = $Object.PSObject.Properties[$Name]
  if ($null -ne $property) {
    return $property.Value
  }

  return $null
}

function Send-Json {
  param(
    [System.Net.HttpListenerResponse]$Response,
    [int]$Status,
    [object]$Payload,
    [bool]$HeadOnly = $false
  )

  $json = ConvertTo-JsonSafe $Payload
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  $Response.StatusCode = $Status
  $Response.ContentType = "application/json; charset=utf-8"
  $Response.ContentLength64 = $bytes.Length

  try {
    if (-not $HeadOnly) {
      $Response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
  } finally {
    $Response.OutputStream.Close()
  }
}

function Get-ContentType {
  param([string]$Path)

  $extension = [System.IO.Path]::GetExtension($Path).ToLowerInvariant()
  if ($script:ContentTypes.ContainsKey($extension)) {
    return $script:ContentTypes[$extension]
  }

  return "application/octet-stream"
}

function Serve-Static {
  param([System.Net.HttpListenerContext]$Context)

  $requestPath = $Context.Request.Url.AbsolutePath
  if ($requestPath -eq "/") {
    $requestPath = "/index.html"
  }

  $safePath = [System.Uri]::UnescapeDataString($requestPath).TrimStart("/")
  $basePath = [System.IO.Path]::GetFullPath($script:RootDir)
  $filePath = [System.IO.Path]::GetFullPath((Join-Path $script:RootDir $safePath))

  if (-not $filePath.StartsWith($basePath, [System.StringComparison]::OrdinalIgnoreCase)) {
    Send-Json -Response $Context.Response -Status 403 -Payload @{ error = "Forbidden." } -HeadOnly ($Context.Request.HttpMethod -eq "HEAD")
    return
  }

  if ((Test-Path $filePath) -and (Get-Item $filePath).PSIsContainer) {
    $filePath = Join-Path $filePath "index.html"
  }

  if (-not (Test-Path $filePath)) {
    Send-Json -Response $Context.Response -Status 404 -Payload @{ error = "Not found." } -HeadOnly ($Context.Request.HttpMethod -eq "HEAD")
    return
  }

  $bytes = [System.IO.File]::ReadAllBytes($filePath)
  $response = $Context.Response
  $response.StatusCode = 200
  $response.ContentType = Get-ContentType $filePath
  $response.ContentLength64 = $bytes.Length

  try {
    if ($Context.Request.HttpMethod -ne "HEAD") {
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
  } finally {
    $response.OutputStream.Close()
  }
}

function Should-ForceImageGeneration {
  param([string]$Message)

  $wantsVisual = $Message -match '\b(image|illustration|poster|logo|avatar|icon|banner|art|photo|wallpaper|portrait)\b'
  $wantsCreation = $Message -match '\b(generate|create|make|draw|design|show|build|craft)\b'
  return $wantsVisual -and $wantsCreation
}

function Resolve-RequestedModel {
  param(
    [string]$Value,
    [string]$FallbackModel
  )

  $normalized = Normalize-EnvValue $Value
  if (-not $normalized) {
    return $FallbackModel
  }

  $allowedModels = @($script:DefaultOpenAiModel, $FallbackModel, "gpt-4.1", "gpt-4o") | Select-Object -Unique
  if ($allowedModels -contains $normalized) {
    return $normalized
  }

  return $FallbackModel
}

function Resolve-RequestedProvider {
  param(
    [string]$Value,
    [hashtable]$Config
  )

  $requested = (Normalize-EnvValue $Value).ToLowerInvariant()
  if ($requested -eq "openai" -or $requested -eq "gpt") {
    if ($Config.openai.hasApiKey) {
      return "openai"
    }

    if ($Config.gemini.hasApiKey) {
      return "gemini"
    }

    return $null
  }

  if ($requested -eq "gemini") {
    if ($Config.gemini.hasApiKey) {
      return "gemini"
    }

    if ($Config.openai.hasApiKey) {
      return "openai"
    }

    return $null
  }

  if ($Config.openai.hasApiKey) {
    return "openai"
  }

  if ($Config.gemini.hasApiKey) {
    return "gemini"
  }

  return $null
}

function Test-RetryOpenAiModel {
  param([string]$Message)
  $text = (Normalize-EnvValue $Message).ToLowerInvariant()
  return $text -match '(model|not found|does not exist|access|permission|unsupported|not available)'
}

function Get-ApiErrorMessage {
  param(
    [object]$Data,
    [string]$Fallback
  )

  $errorNode = Get-PropertyValue -Object $Data -Name "error"
  $errorMessage = Get-PropertyValue -Object $errorNode -Name "message"
  if ($errorMessage) {
    return [string]$errorMessage
  }

  if ($errorNode -is [string] -and $errorNode) {
    return [string]$errorNode
  }

  return $Fallback
}

function Invoke-ApiJson {
  param(
    [string]$Uri,
    [hashtable]$Headers,
    [hashtable]$Payload
  )

  $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, $Uri)
  $content = $null
  $response = $null

  try {
    foreach ($entry in $Headers.GetEnumerator()) {
      if ($entry.Key -ieq "Content-Type") {
        continue
      }

      [void]$request.Headers.TryAddWithoutValidation([string]$entry.Key, [string]$entry.Value)
    }

    $content = [System.Net.Http.StringContent]::new((ConvertTo-JsonSafe $Payload), [System.Text.Encoding]::UTF8, "application/json")
    $request.Content = $content
    $response = $script:HttpClient.SendAsync($request).GetAwaiter().GetResult()
    $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()

    return @{
      ok = $response.IsSuccessStatusCode
      status = [int]$response.StatusCode
      data = ConvertFrom-JsonSafe $body
      raw = $body
    }
  } finally {
    if ($response) {
      $response.Dispose()
    }

    if ($content) {
      $content.Dispose()
    }

    if ($request) {
      $request.Dispose()
    }
  }
}

function Handle-OpenAiAssistant {
  param(
    [string]$Message,
    [string]$PreviousResponseId,
    [string]$RequestedModel,
    [hashtable]$OpenAiConfig
  )

  $candidateModels = @($RequestedModel, $OpenAiConfig.model, "gpt-4.1", "gpt-4o") |
    Where-Object { $_ } |
    Select-Object -Unique
  $lastError = $null
  $wantsImage = Should-ForceImageGeneration $Message

  foreach ($model in $candidateModels) {
    $payload = @{
      model = $model
      instructions = $script:ProfileContext
      store = $true
      input = $Message
    }

    if ($PreviousResponseId) {
      $payload.previous_response_id = $PreviousResponseId
    }

    if ($wantsImage) {
      $payload.tools = @(
        @{
          type = "image_generation"
        }
      )
      $payload.tool_choice = @{
        type = "image_generation"
      }
    }

    $result = Invoke-ApiJson -Uri "https://api.openai.com/v1/responses" -Headers @{
      Authorization = "Bearer $($OpenAiConfig.apiKey)"
      "Content-Type" = "application/json"
    } -Payload $payload

    if ($result.ok) {
      $data = $result.data
      $textParts = New-Object System.Collections.Generic.List[string]
      $images = New-Object System.Collections.Generic.List[object]

      $output = Get-PropertyValue -Object $data -Name "output"
      if ($output) {
        foreach ($item in $output) {
          $itemType = Get-PropertyValue -Object $item -Name "type"

          if ($itemType -eq "message") {
            $contentItems = Get-PropertyValue -Object $item -Name "content"
            foreach ($content in @($contentItems)) {
              $contentType = Get-PropertyValue -Object $content -Name "type"
              $contentText = Get-PropertyValue -Object $content -Name "text"
              if (($contentType -eq "output_text" -or $contentType -eq "text") -and $contentText) {
                [void]$textParts.Add([string]$contentText)
              }
            }
          }

          if ($itemType -eq "image_generation_call") {
            $imageResult = Get-PropertyValue -Object $item -Name "result"
            if ($imageResult) {
              [void]$images.Add(@{
                mimeType = "image/png"
                base64 = [string]$imageResult
              })
            }
          }
        }
      }

      $outputText = Normalize-EnvValue (Get-PropertyValue -Object $data -Name "output_text")
      $joinedText = (($textParts | Where-Object { $_ }) -join "`n`n").Trim()
      $reply = if ($outputText) {
        $outputText
      } elseif ($joinedText) {
        $joinedText
      } elseif ($images.Count -gt 0) {
        "I generated an image for you."
      } else {
        "I am ready to help."
      }

      return @{
        status = 200
        payload = @{
          reply = $reply
          images = $images.ToArray()
          responseId = [string](Get-PropertyValue -Object $data -Name "id")
          provider = "openai"
          model = $model
        }
      }
    }

    $lastError = $result
    if (-not (Test-RetryOpenAiModel (Get-ApiErrorMessage -Data $result.data -Fallback ""))) {
      break
    }
  }

  return @{
    status = $(if ($lastError) { [int]$lastError.status } else { 500 })
    payload = @{
      error = $(if ($lastError) { Get-ApiErrorMessage -Data $lastError.data -Fallback "OpenAI request failed." } else { "OpenAI request failed." })
      provider = "openai"
    }
  }
}

function Handle-GeminiAssistant {
  param(
    [string]$Message,
    [hashtable]$GeminiConfig
  )

  $wantsImage = Should-ForceImageGeneration $Message
  $model = if ($wantsImage) { $GeminiConfig.imageModel } else { $GeminiConfig.model }

  if ($wantsImage) {
    $payload = @{
      contents = @(
        @{
          parts = @(
            @{
              text = $Message
            }
          )
        }
      )
      generationConfig = @{
        responseModalities = @("Image")
        imageConfig = @{
          aspectRatio = "16:9"
        }
      }
    }
  } else {
    $payload = @{
      system_instruction = @{
        parts = @(
          @{
            text = $script:ProfileContext
          }
        )
      }
      contents = @(
        @{
          role = "user"
          parts = @(
            @{
              text = $Message
            }
          )
        }
      )
    }
  }

  $result = Invoke-ApiJson -Uri "https://generativelanguage.googleapis.com/v1beta/models/$model`:generateContent" -Headers @{
    "x-goog-api-key" = $GeminiConfig.apiKey
    "Content-Type" = "application/json"
  } -Payload $payload

  if (-not $result.ok) {
    return @{
      status = [int]$result.status
      payload = @{
        error = Get-ApiErrorMessage -Data $result.data -Fallback "Gemini request failed."
        provider = "gemini"
      }
    }
  }

  $textParts = New-Object System.Collections.Generic.List[string]
  $images = New-Object System.Collections.Generic.List[object]
  $candidates = Get-PropertyValue -Object $result.data -Name "candidates"

  foreach ($candidate in @($candidates)) {
    $content = Get-PropertyValue -Object $candidate -Name "content"
    $parts = Get-PropertyValue -Object $content -Name "parts"

    foreach ($part in @($parts)) {
      $text = Get-PropertyValue -Object $part -Name "text"
      if ($text) {
        [void]$textParts.Add([string]$text)
      }

      $inlineData = Get-PropertyValue -Object $part -Name "inlineData"
      $inlineBytes = Get-PropertyValue -Object $inlineData -Name "data"
      if ($inlineBytes) {
        [void]$images.Add(@{
          mimeType = $(if (Get-PropertyValue -Object $inlineData -Name "mimeType") { [string](Get-PropertyValue -Object $inlineData -Name "mimeType") } else { "image/png" })
          base64 = [string]$inlineBytes
        })
      }
    }
  }

  $reply = (($textParts | Where-Object { $_ }) -join "`n`n").Trim()
  if (-not $reply) {
    $reply = if ($images.Count -gt 0) { "Gemini generated an image for you." } else { "I am ready to help." }
  }

  return @{
    status = 200
    payload = @{
      reply = $reply
      images = $images.ToArray()
      responseId = ""
      provider = "gemini"
      model = $model
    }
  }
}

function Handle-AssistantRequest {
  param([System.Net.HttpListenerContext]$Context)

  $config = Get-RuntimeConfig
  if (-not $config.openai.hasApiKey -and -not $config.gemini.hasApiKey) {
    Send-Json -Response $Context.Response -Status 500 -Payload @{
      error = "AI is offline because no provider key is configured. Add OPENAI_API_KEY or GEMINI_API_KEY and refresh."
    }
    return
  }

  $reader = [System.IO.StreamReader]::new($Context.Request.InputStream, [System.Text.Encoding]::UTF8)
  try {
    $rawBody = $reader.ReadToEnd()
  } finally {
    $reader.Dispose()
  }

  $body = if ($rawBody) { $rawBody | ConvertFrom-Json } else { @{} }
  $message = Normalize-EnvValue (Get-PropertyValue -Object $body -Name "message")
  $requestedProviderValue = (Normalize-EnvValue (Get-PropertyValue -Object $body -Name "requestedProvider")).ToLowerInvariant()
  $requestedProvider = Resolve-RequestedProvider -Value $requestedProviderValue -Config $config
  $allowAlternateProvider = @("openai", "gpt", "gemini") -notcontains $requestedProviderValue
  $previousResponseId = Normalize-EnvValue (Get-PropertyValue -Object $body -Name "previousResponseId")

  if (-not $message) {
    Send-Json -Response $Context.Response -Status 400 -Payload @{ error = "Message is required." }
    return
  }

  if (-not $requestedProvider) {
    Send-Json -Response $Context.Response -Status 500 -Payload @{
      error = "No live AI provider is configured. Add OPENAI_API_KEY or GEMINI_API_KEY."
    }
    return
  }

  $requestedModel = Resolve-RequestedModel -Value (Get-PropertyValue -Object $body -Name "requestedModel") -FallbackModel $config.openai.model
  $providersToTry = if ($requestedProvider -eq "gemini") {
    @("gemini") + $(if ($allowAlternateProvider -and $config.openai.hasApiKey) { @("openai") } else { @() })
  } else {
    @("openai") + $(if ($allowAlternateProvider -and $config.gemini.hasApiKey) { @("gemini") } else { @() })
  }

  $lastResponse = @{
    status = 500
    payload = @{
      error = "No live AI provider could complete this request."
    }
  }

  foreach ($provider in $providersToTry) {
    $liveResponse = if ($provider -eq "gemini") {
      Handle-GeminiAssistant -Message $message -GeminiConfig $config.gemini
    } else {
      Handle-OpenAiAssistant -Message $message -PreviousResponseId $previousResponseId -RequestedModel $requestedModel -OpenAiConfig $config.openai
    }

    if ($liveResponse.status -ge 200 -and $liveResponse.status -lt 300) {
      Send-Json -Response $Context.Response -Status $liveResponse.status -Payload $liveResponse.payload
      return
    }

    $lastResponse = $liveResponse
  }

  Send-Json -Response $Context.Response -Status $lastResponse.status -Payload $lastResponse.payload
}

Write-DebugLog "Launcher started."
$config = Get-RuntimeConfig
Write-DebugLog "Runtime config loaded. Provider preference: $($config.preferredProvider)"
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-DebugLog "HTTP listener started on port $Port."

Write-Host "Ramana portfolio PowerShell server running at http://localhost:$Port" -ForegroundColor Cyan
if ($config.envSource -ne "process") {
  Write-Host "Loaded local environment from $($config.envSource)" -ForegroundColor DarkCyan
}

if (-not $config.openai.hasApiKey -and -not $config.gemini.hasApiKey) {
  Write-Host "No live AI provider key is set. Add OPENAI_API_KEY or GEMINI_API_KEY to enable live chat." -ForegroundColor Yellow
}

if (-not $NoBrowser) {
  Start-Process "http://localhost:$Port/" | Out-Null
}

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    try {
      $request = $context.Request
      $path = $request.Url.AbsolutePath

      if ($request.HttpMethod -eq "POST" -and $path -eq "/api/assistant") {
        Handle-AssistantRequest -Context $context
        continue
      }

      if ($request.HttpMethod -eq "GET" -and $path -eq "/api/health") {
        $runtimeConfig = Get-RuntimeConfig
        Send-Json -Response $context.Response -Status 200 -Payload @{
          ok = $true
          model = $runtimeConfig.openai.model
          hasApiKey = ($runtimeConfig.openai.hasApiKey -or $runtimeConfig.gemini.hasApiKey)
          preferredProvider = $runtimeConfig.preferredProvider
          envSource = $runtimeConfig.envSource
          nodeVersion = "powershell-server"
          hasFetch = $true
          providers = @{
            openai = @{
              available = $runtimeConfig.openai.hasApiKey
              model = $runtimeConfig.openai.model
            }
            gemini = @{
              available = $runtimeConfig.gemini.hasApiKey
              model = $runtimeConfig.gemini.model
            }
          }
        }
        continue
      }

      if (@("GET", "HEAD") -notcontains $request.HttpMethod) {
        Send-Json -Response $context.Response -Status 405 -Payload @{ error = "Method not allowed." } -HeadOnly ($request.HttpMethod -eq "HEAD")
        continue
      }

      Serve-Static -Context $context
    } catch {
      Write-DebugLog "Request error: $($_.Exception.Message)"
      try {
        if ($context.Response.OutputStream.CanWrite) {
          Send-Json -Response $context.Response -Status 500 -Payload @{
            error = "Unexpected server error."
            details = $_.Exception.Message
          }
        }
      } catch {
      }
    }
  }
} finally {
  Write-DebugLog "Server shutting down."
  $listener.Stop()
  $listener.Close()
  $script:HttpClient.Dispose()
}
