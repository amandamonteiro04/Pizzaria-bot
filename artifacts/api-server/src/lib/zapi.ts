import { logger } from "./logger";
import { openai } from "@workspace/integrations-openai-ai-server";

// ─── Config ──────────────────────────────────────────────────────────────────

export function isZapiConfigured(): boolean {
  return !!(process.env["ZAPI_INSTANCE_ID"] && process.env["ZAPI_TOKEN"]);
}

export function isClientTokenSet(): boolean {
  return !!process.env["ZAPI_CLIENT_TOKEN"];
}

function getBaseUrl(): string {
  const instanceId = process.env["ZAPI_INSTANCE_ID"]!;
  const token = process.env["ZAPI_TOKEN"]!;
  return `https://api.z-api.io/instances/${instanceId}/token/${token}`;
}

function clientTokenHeader(): Record<string, string> {
  const ct = process.env["ZAPI_CLIENT_TOKEN"];
  return ct ? { "Client-Token": ct } : {};
}

// ─── In-memory connection state (updated via webhook events) ─────────────────

interface ConnectionState {
  connected: boolean;
  phone?: string;
  lastDisconnectedAt?: Date;
  lastConnectedAt?: Date;
}

let connectionState: ConnectionState = { connected: false };

export function setConnectionState(state: Partial<ConnectionState>): void {
  connectionState = { ...connectionState, ...state };
}

export function getConnectionStateLocal(): ConnectionState {
  return connectionState;
}

// ─── Anti-duplication queue ───────────────────────────────────────────────────

// Map<messageId, timestampMs> — entries older than 60s are pruned
const processedIds = new Map<string, number>();
const DEDUP_TTL_MS = 60_000;

function pruneDedup(): void {
  const cutoff = Date.now() - DEDUP_TTL_MS;
  for (const [id, ts] of processedIds.entries()) {
    if (ts < cutoff) processedIds.delete(id);
  }
}

export function isDuplicate(messageId: string): boolean {
  pruneDedup();
  if (processedIds.has(messageId)) return true;
  processedIds.set(messageId, Date.now());
  return false;
}

// ─── Send message ─────────────────────────────────────────────────────────────

export async function sendTextMessage(phone: string, message: string): Promise<void> {
  if (!isZapiConfigured()) {
    throw new Error("Z-API não configurado. Defina ZAPI_INSTANCE_ID e ZAPI_TOKEN.");
  }

  const url = `${getBaseUrl()}/send-text`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...clientTokenHeader() },
    body: JSON.stringify({ phone, message }),
  });

  if (!res.ok) {
    const body = await res.text();
    logger.error({ phone, status: res.status, body }, "Z-API send-text falhou");
    throw new Error(`Z-API erro ${res.status}: ${body}`);
  }

  logger.info({ phone, chars: message.length }, "Z-API mensagem enviada");
}

// ─── Audio transcription via Whisper ─────────────────────────────────────────

export async function transcribeAudioFromUrl(audioUrl: string): Promise<string> {
  // Download the audio file
  const audioRes = await fetch(audioUrl);
  if (!audioRes.ok) throw new Error(`Falha ao baixar áudio: ${audioRes.status}`);

  const contentType = audioRes.headers.get("content-type") ?? "audio/ogg";
  const buffer = await audioRes.arrayBuffer();

  // Determine file extension from content-type
  let ext = "ogg";
  if (contentType.includes("mpeg") || contentType.includes("mp3")) ext = "mp3";
  else if (contentType.includes("mp4")) ext = "mp4";
  else if (contentType.includes("webm")) ext = "webm";
  else if (contentType.includes("wav")) ext = "wav";

  const file = new File([buffer], `audio.${ext}`, { type: contentType });

  const result = await openai.audio.transcriptions.create({
    file,
    model: "whisper-1",
    language: "pt",
  });

  logger.info({ chars: result.text.length }, "Áudio transcrito via Whisper");
  return result.text;
}

// ─── Connection status (API polling fallback) ─────────────────────────────────

export async function fetchConnectionStatus(): Promise<{ connected: boolean; phone?: string }> {
  if (!isZapiConfigured()) return { connected: false };
  try {
    const url = `${getBaseUrl()}/status`;
    const res = await fetch(url, { headers: { ...clientTokenHeader() } });
    if (!res.ok) return { connected: false };
    const data = await res.json() as { connected?: boolean; phone?: string };
    return { connected: data.connected ?? false, phone: data.phone };
  } catch {
    return { connected: false };
  }
}
