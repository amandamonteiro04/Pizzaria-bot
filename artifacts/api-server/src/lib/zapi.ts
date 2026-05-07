import { logger } from "./logger";

export function isZapiConfigured(): boolean {
  return !!(process.env["ZAPI_INSTANCE_ID"] && process.env["ZAPI_TOKEN"]);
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

export async function sendTextMessage(phone: string, message: string): Promise<void> {
  if (!isZapiConfigured()) {
    throw new Error("Z-API não configurado. Defina ZAPI_INSTANCE_ID e ZAPI_TOKEN.");
  }

  const url = `${getBaseUrl()}/send-text`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...clientTokenHeader(),
    },
    body: JSON.stringify({ phone, message }),
  });

  if (!res.ok) {
    const body = await res.text();
    logger.error({ phone, status: res.status, body }, "Z-API send-text falhou");
    throw new Error(`Z-API erro ${res.status}: ${body}`);
  }

  logger.info({ phone, chars: message.length }, "Z-API mensagem enviada");
}

export async function getConnectionStatus(): Promise<{ connected: boolean; phone?: string }> {
  if (!isZapiConfigured()) return { connected: false };
  try {
    const url = `${getBaseUrl()}/status`;
    const res = await fetch(url, {
      headers: { ...clientTokenHeader() },
    });
    if (!res.ok) return { connected: false };
    const data = await res.json() as { connected?: boolean; phone?: string };
    return { connected: data.connected ?? false, phone: data.phone };
  } catch {
    return { connected: false };
  }
}
