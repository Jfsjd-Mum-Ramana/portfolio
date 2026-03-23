import { createReadStream, existsSync, promises as fs, readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_OPENAI_MODEL = "gpt-4.1";
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const DEFAULT_GEMINI_IMAGE_MODEL = "gemini-2.5-flash-image";
const encryptedSecretState = {
  mtimeMs: 0,
  loaded: false,
};

const profileContext = `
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
- Data engineering: Apache NiFi, Apache Flink, Kafka exposure
- AI/Automation: Generative AI APIs, Prompt Engineering, AI Analysis Systems, Microsoft Copilot
- Monitoring/Security: New Relic, Sysdig, SonarQube, Fortify, BlackDuck
- Additional exposure: Apache Pulsar, Gherkin, Stored Procedures, Jenkins pipelines, S3 API integrations
- Current company: Verizon India Pvt Ltd, Hyderabad
- Growth journey:
  Joined as Engineer I and grew into Engineer II through strong delivery, quick learning, and domain ramp-up.
  Learned SPACE, UCS, and Airwave DP domain areas while contributing across backend delivery and automation.
- Software Engineer II since March 2025:
  Leading backend architecture using Node.js and TypeScript for AI-powered enterprise systems.
  Built scalable REST APIs, microservices, anomaly detection systems, CI/CD pipelines, and maintained 99.9% uptime.
- Software Engineer I from June 2023 to February 2025:
  Built enterprise REST APIs using Java and Spring Boot.
  Improved code coverage from 5% to 90%.
  Improved API performance by 25%.
  Built real-time data pipelines with Apache NiFi and Apache Flink.
- Delivered SSH collector service for SPACE / SevOne stats collection and contributed to SPACE data collection.
- Major 2024-2025 work highlights:
  OnePipeline integration, Jenkins pipeline builds, New Relic usage, LOV notifications, scheduled DB transactions with stored procedures, S3 API implementation, and closer onshore coordination.
- Airwave DP:
  Joined Airwave DP in late 2025, contributed to SPOG deliverables, and explored AI-driven unit test automation.
- Achievements:
  Star Performer nomination.
  5% to 90% code coverage.
  25% API performance improvement.
  99.9% uptime.
  Productivity improved by nearly 150% using Microsoft Copilot and Generative AI workflows.
- Manager feedback themes:
  Quick learner, reliable teammate, strong communication, helpful to peers, open to feedback, active in team meetings, and trusted to grow ownership.
- Education:
  B.Tech in Civil Engineering, JNTU Hyderabad via Sree Chaitanya College of Engineering, Karimnagar, 2021.

Rules:
- If the question is about Ramana, answer using these facts.
- If the question is general and not about Ramana, answer as a capable AI assistant in a helpful way.
- If the user asks for code, provide code in fenced code blocks with a short explanation.
- If the user asks for an image, generate one with the image generation tool and briefly describe what was created.
- If something is unknown from the portfolio facts, say that it is not shown on this portfolio and then help generally if possible.
- Keep answers concise but useful.
`.trim();

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".doc": "application/msword",
};

const server = http.createServer(async (req, res) => {
  try {
    if (!req.url) {
      sendJson(res, 400, { error: "Bad request." });
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "POST" && url.pathname === "/api/assistant") {
      await handleAssistant(req, res);
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/health") {
      const config = getRuntimeConfig();
      sendJson(res, 200, {
        ok: true,
        model: config.openai.model,
        hasApiKey: config.openai.hasApiKey || config.gemini.hasApiKey,
        preferredProvider: config.preferredProvider,
        envSource: config.envSource,
        nodeVersion: process.version,
        hasFetch: typeof fetch === "function",
        providers: {
          openai: {
            available: config.openai.hasApiKey,
            model: config.openai.model,
          },
          gemini: {
            available: config.gemini.hasApiKey,
            model: config.gemini.model,
          },
        },
      });
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      sendJson(res, 405, { error: "Method not allowed." });
      return;
    }

    await serveStatic(url.pathname, res, req.method === "HEAD");
  } catch (error) {
    sendJson(res, 500, {
      error: "Unexpected server error.",
      details: error instanceof Error ? error.message : String(error),
    });
  }
});

server.listen(PORT, () => {
  const config = getRuntimeConfig();
  console.log(`Ramana portfolio server running at http://localhost:${PORT}`);
  if (config.envSource !== "process") {
    console.log(`Loaded local environment from ${config.envSource}`);
  }
  if (!config.openai.hasApiKey && !config.gemini.hasApiKey) {
    console.log("No live AI provider key is set. Add OPENAI_API_KEY or GEMINI_API_KEY to enable live chat.");
  }
});

async function handleAssistant(req, res) {
  const config = getRuntimeConfig();

  if (!config.openai.hasApiKey && !config.gemini.hasApiKey) {
    sendJson(res, 500, {
      error: "AI is offline because no provider key is configured. Add OPENAI_API_KEY or GEMINI_API_KEY and refresh.",
    });
    return;
  }

  const body = await readJson(req);
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const requestedProviderValue = normalizeEnvValue(body.requestedProvider).toLowerCase();
  const requestedProvider = resolveRequestedProvider(body.requestedProvider, config);
  const allowAlternateProvider = !["openai", "gpt", "gemini"].includes(requestedProviderValue);
  const previousResponseId =
    typeof body.previousResponseId === "string" && body.previousResponseId.trim()
      ? body.previousResponseId.trim()
      : undefined;

  if (!message) {
    sendJson(res, 400, { error: "Message is required." });
    return;
  }

  if (!requestedProvider) {
    sendJson(res, 500, {
      error: "No live AI provider is configured. Add OPENAI_API_KEY or GEMINI_API_KEY.",
    });
    return;
  }

  const requestedModel = resolveRequestedModel(body.requestedModel, config.openai.model);
  const providersToTry =
    requestedProvider === "gemini"
      ? ["gemini", ...(allowAlternateProvider && config.openai.hasApiKey ? ["openai"] : [])]
      : ["openai", ...(allowAlternateProvider && config.gemini.hasApiKey ? ["gemini"] : [])];

  let lastResponse = {
    status: 500,
    payload: {
      error: "No live AI provider could complete this request.",
    },
  };

  for (const provider of providersToTry) {
    const liveResponse = provider === "gemini"
      ? await handleGeminiAssistant(message, config.gemini)
      : await handleOpenAiAssistant(message, previousResponseId, requestedModel, config.openai);

    if (liveResponse.status >= 200 && liveResponse.status < 300) {
      sendJson(res, liveResponse.status, liveResponse.payload);
      return;
    }

    lastResponse = liveResponse;
  }

  sendJson(res, lastResponse.status, lastResponse.payload);
}

function resolveRequestedModel(value, fallbackModel) {
  const normalized = normalizeEnvValue(value);
  if (!normalized) {
    return fallbackModel;
  }

  const allowedModels = new Set([DEFAULT_OPENAI_MODEL, fallbackModel, "gpt-4.1", "gpt-4o"]);
  return allowedModels.has(normalized) ? normalized : fallbackModel;
}

function resolveRequestedProvider(value, config) {
  const requested = normalizeEnvValue(value).toLowerCase();
  if (requested === "openai" || requested === "gpt") {
    return config.openai.hasApiKey ? "openai" : (config.gemini.hasApiKey ? "gemini" : null);
  }

  if (requested === "gemini") {
    return config.gemini.hasApiKey ? "gemini" : (config.openai.hasApiKey ? "openai" : null);
  }

  if (config.openai.hasApiKey) {
    return "openai";
  }

  if (config.gemini.hasApiKey) {
    return "gemini";
  }

  return null;
}

async function handleOpenAiAssistant(message, previousResponseId, requestedModel, openaiConfig) {
  const candidateModels = Array.from(new Set([requestedModel, openaiConfig.model, "gpt-4.1", "gpt-4o"].filter(Boolean)));
  let lastError = null;
  const wantsImage = shouldForceImageGeneration(message);

  for (const model of candidateModels) {
    const payload = {
      model,
      instructions: profileContext,
      store: true,
      previous_response_id: previousResponseId,
      input: message,
    };

    if (wantsImage) {
      payload.tools = [
        {
          type: "image_generation",
        },
      ];
      payload.tool_choice = {
        type: "image_generation",
      };
    }

    const response = await postJson("https://api.openai.com/v1/responses", payload, {
      Authorization: `Bearer ${openaiConfig.apiKey}`,
      "Content-Type": "application/json",
    });

    if (response.ok) {
      const data = response.data;
      const textParts = [];
      const images = [];

      for (const item of data.output || []) {
        if (item.type === "message" && Array.isArray(item.content)) {
          for (const content of item.content) {
            if ((content.type === "output_text" || content.type === "text") && content.text) {
              textParts.push(content.text);
            }
          }
        }

        if (item.type === "image_generation_call" && item.result) {
          images.push({
            mimeType: "image/png",
            base64: item.result,
          });
        }
      }

      const reply =
        (typeof data.output_text === "string" ? data.output_text.trim() : "") ||
        textParts.join("\n\n").trim() ||
        (images.length ? "I generated an image for you." : "I am ready to help.");

      return {
        status: 200,
        payload: {
          reply,
          images,
          responseId: data.id,
          provider: "openai",
          model,
        },
      };
    }

    lastError = response;
    if (!shouldRetryOpenAiModel(response.data?.error?.message)) {
      break;
    }
  }

  return {
    status: lastError?.status || 500,
    payload: {
      error: lastError?.data?.error?.message || "OpenAI request failed.",
      provider: "openai",
    },
  };
}

async function handleGeminiAssistant(message, geminiConfig) {
  const wantsImage = shouldForceImageGeneration(message);
  const model = wantsImage ? geminiConfig.imageModel : geminiConfig.model;
  const payload = wantsImage
    ? {
        contents: [{ parts: [{ text: message }] }],
        generationConfig: {
          responseModalities: ["Image"],
          imageConfig: {
            aspectRatio: "16:9",
          },
        },
      }
    : {
        system_instruction: {
          parts: [
            {
              text: profileContext,
            },
          ],
        },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: message,
              },
            ],
          },
        ],
      };

  const response = await postJson(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    payload,
    {
      "x-goog-api-key": geminiConfig.apiKey,
      "Content-Type": "application/json",
    }
  );

  if (!response.ok) {
    return {
      status: response.status,
      payload: {
        error: response.data?.error?.message || "Gemini request failed.",
        provider: "gemini",
      },
    };
  }

  const textParts = [];
  const images = [];

  for (const candidate of response.data?.candidates || []) {
    for (const part of candidate?.content?.parts || []) {
      if (part.text) {
        textParts.push(part.text);
      }

      if (part.inlineData?.data) {
        images.push({
          mimeType: part.inlineData.mimeType || "image/png",
          base64: part.inlineData.data,
        });
      }
    }
  }

  return {
    status: 200,
    payload: {
      reply: textParts.join("\n\n").trim() || (images.length ? "Gemini generated an image for you." : "I am ready to help."),
      images,
      responseId: "",
      provider: "gemini",
      model,
    },
  };
}

function shouldRetryOpenAiModel(message) {
  const text = normalizeEnvValue(message).toLowerCase();
  return /(model|not found|does not exist|access|permission|unsupported|not available)/.test(text);
}

function shouldForceImageGeneration(message) {
  const wantsVisual = /\b(image|illustration|poster|logo|avatar|icon|banner|art|photo|wallpaper|portrait)\b/i.test(message);
  const wantsCreation = /\b(generate|create|make|draw|design|show|build|craft)\b/i.test(message);
  return wantsVisual && wantsCreation;
}

function getRuntimeConfig() {
  const envSource = loadEncryptedLocalSecrets() || loadLocalEnv() || "process";
  const openAiApiKey = normalizeEnvValue(process.env.OPENAI_API_KEY);
  const openAiModel = normalizeEnvValue(process.env.OPENAI_MODEL) || DEFAULT_OPENAI_MODEL;
  const geminiApiKey = normalizeEnvValue(process.env.GEMINI_API_KEY);
  const geminiModel = normalizeEnvValue(process.env.GEMINI_MODEL) || DEFAULT_GEMINI_MODEL;
  const geminiImageModel = normalizeEnvValue(process.env.GEMINI_IMAGE_MODEL) || DEFAULT_GEMINI_IMAGE_MODEL;

  return {
    envSource,
    preferredProvider: openAiApiKey ? "openai" : geminiApiKey ? "gemini" : "",
    openai: {
      apiKey: openAiApiKey,
      hasApiKey: Boolean(openAiApiKey),
      model: openAiModel,
    },
    gemini: {
      apiKey: geminiApiKey,
      hasApiKey: Boolean(geminiApiKey),
      model: geminiModel,
      imageModel: geminiImageModel,
    },
  };
}

function loadEncryptedLocalSecrets() {
  const filePath = path.join(__dirname, "portfolio-secrets.local.json");
  if (!existsSync(filePath)) {
    return null;
  }

  let fileStat;
  try {
    fileStat = statSync(filePath);
  } catch (error) {
    return null;
  }

  if (encryptedSecretState.loaded && encryptedSecretState.mtimeMs === fileStat.mtimeMs) {
    return "portfolio-secrets.local.json";
  }

  try {
    const raw = execFileSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        path.join(__dirname, "Read-Portfolio-Secrets.ps1"),
      ],
      {
        cwd: __dirname,
        encoding: "utf8",
        windowsHide: true,
      }
    );

    const payload = JSON.parse(raw || "{}");
    applyDecryptedSecretValue("OPENAI_API_KEY", payload.OPENAI_API_KEY);
    applyDecryptedSecretValue("OPENAI_MODEL", payload.OPENAI_MODEL);
    applyDecryptedSecretValue("GEMINI_API_KEY", payload.GEMINI_API_KEY);
    applyDecryptedSecretValue("GEMINI_MODEL", payload.GEMINI_MODEL);
    applyDecryptedSecretValue("GEMINI_IMAGE_MODEL", payload.GEMINI_IMAGE_MODEL);

    encryptedSecretState.mtimeMs = fileStat.mtimeMs;
    encryptedSecretState.loaded = true;
    return "portfolio-secrets.local.json";
  } catch (error) {
    return null;
  }
}

function loadLocalEnv() {
  const candidates = [".env.local", ".env"];
  let appliedSource = null;

  for (const fileName of candidates) {
    const filePath = path.join(__dirname, fileName);
    if (!existsSync(filePath)) {
      continue;
    }
    const entries = parseEnvFile(readFileSync(filePath, "utf8"));

    for (const [key, value] of Object.entries(entries)) {
      if (!shouldApplyEnvValue(key, value)) {
        continue;
      }

      process.env[key] = value;
      if (!appliedSource) {
        appliedSource = fileName;
      }
    }
  }

  return appliedSource;
}

function applyDecryptedSecretValue(key, value) {
  const normalized = normalizeEnvValue(value);
  if (!normalized || isPlaceholderEnvValue(key, normalized)) {
    return;
  }

  const currentValue = normalizeEnvValue(process.env[key]);
  if (!currentValue || isPlaceholderEnvValue(key, currentValue)) {
    process.env[key] = normalized;
  }
}

function parseEnvFile(raw) {
  const entries = {};

  raw.replace(/^\uFEFF/, "").split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      return;
    }

    const match = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) {
      return;
    }

    let value = stripInlineComment(match[2].trim());
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    entries[match[1]] = value;
  });

  return entries;
}

function shouldApplyEnvValue(key, value) {
  if (!key || value === undefined || isPlaceholderEnvValue(key, value)) {
    return false;
  }

  const currentValue = normalizeEnvValue(process.env[key]);
  return !currentValue || isPlaceholderEnvValue(key, currentValue);
}

function normalizeEnvValue(value) {
  return typeof value === "string" ? value.trim() : "";
}

function stripInlineComment(value) {
  if (!value || value.startsWith('"') || value.startsWith("'")) {
    return value;
  }

  const hashIndex = value.indexOf(" #");
  if (hashIndex >= 0) {
    return value.slice(0, hashIndex).trim();
  }

  return value.trim();
}

function isPlaceholderEnvValue(key, value) {
  const normalized = normalizeEnvValue(value);
  if (!normalized) {
    return true;
  }

  if (key === "OPENAI_API_KEY") {
    return /^(your_openai_api_key_here|sk-your-openai-key-here)$/i.test(normalized);
  }

  if (key === "GEMINI_API_KEY") {
    return /^your_gemini_api_key_here$/i.test(normalized);
  }

  return /^your_.+_here$/i.test(normalized);
}

async function postJson(url, payload, headers) {
  if (typeof fetch === "function") {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      data: parseJsonResponse(text),
    };
  }

  return postJsonViaHttps(url, payload, headers);
}

function postJsonViaHttps(url, payload, headers) {
  return new Promise((resolve, reject) => {
    const targetUrl = new URL(url);
    const body = JSON.stringify(payload);

    const request = https.request(
      {
        protocol: targetUrl.protocol,
        hostname: targetUrl.hostname,
        port: targetUrl.port || 443,
        path: `${targetUrl.pathname}${targetUrl.search}`,
        method: "POST",
        headers: {
          ...headers,
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (response) => {
        let raw = "";

        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          raw += chunk;
        });
        response.on("end", () => {
          resolve({
            ok: (response.statusCode || 500) >= 200 && (response.statusCode || 500) < 300,
            status: response.statusCode || 500,
            data: parseJsonResponse(raw),
          });
        });
      }
    );

    request.on("error", reject);
    request.write(body);
    request.end();
  });
}

function parseJsonResponse(text) {
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      error: {
        message: text,
      },
    };
  }
}

async function serveStatic(requestPath, res, headOnly) {
  let safePath = requestPath === "/" ? "/index.html" : decodeURIComponent(requestPath);
  safePath = safePath.replace(/^\/+/, "");

  const filePath = path.join(__dirname, safePath);
  const normalized = path.normalize(filePath);

  if (!normalized.startsWith(__dirname)) {
    sendJson(res, 403, { error: "Forbidden." });
    return;
  }

  try {
    const stat = await fs.stat(normalized);
    if (stat.isDirectory()) {
      return serveStatic(path.join(requestPath, "index.html"), res, headOnly);
    }

    const ext = path.extname(normalized).toLowerCase();
    const contentType = contentTypes[ext] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": stat.size,
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=3600",
    });

    if (headOnly) {
      res.end();
      return;
    }

    createReadStream(normalized).pipe(res);
  } catch {
    sendJson(res, 404, { error: "Not found." });
  }
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 1024 * 1024) {
      throw new Error("Request body too large.");
    }
  }

  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}
