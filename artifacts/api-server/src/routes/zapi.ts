import { Router } from "express";
import {
  sendTextMessage,
  isZapiConfigured,
  isClientTokenSet,
  fetchConnectionStatus,
  isDuplicate,
  transcribeAudioFromUrl,
  setConnectionState,
  getConnectionStateLocal,
} from "../lib/zapi";
import { logger } from "../lib/logger";

const router = Router();

// ─── Types ────────────────────────────────────────────────────────────────────

type ZapiPayload = {
  // Common
  messageId?: string;
  phone?: string;
  fromMe?: boolean;
  type?: string;
  senderName?: string;
  participantPhone?: string | null;
  // Text
  text?: { message?: string };
  // Audio
  audio?: { audioUrl?: string; mimeType?: string; seconds?: number };
  // Image
  image?: { imageUrl?: string; caption?: string };
  // Document
  document?: { documentUrl?: string; caption?: string; fileName?: string };
  // Video
  video?: { videoUrl?: string; caption?: string };
  // Sticker
  sticker?: { stickerUrl?: string };
  // Connection events
  isConnected?: boolean;
};

// ─── Internal bot call ────────────────────────────────────────────────────────

async function callInternalBot(
  phone: string,
  message: string,
  name?: string,
): Promise<string | null> {
  const port = process.env["PORT"] ?? "8080";
  const res = await fetch(`http://localhost:${port}/api/whatsapp/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Source": "internal" },
    body: JSON.stringify({ phone, message, name }),
  });

  if (!res.ok) {
    logger.error({ phone, status: res.status }, "Webhook interno retornou erro");
    return null;
  }

  const data = await res.json() as { reply?: string };
  return data.reply?.trim() ?? null;
}

// ─── Webhook ──────────────────────────────────────────────────────────────────

router.post("/zapi/webhook", async (req, res) => {
  // Respond 200 immediately so Z-API won't retry
  res.json({ received: true });

  const body = req.body as ZapiPayload;

  // ── Connection / disconnection events ──────────────────────────────────────
  if (body.type === "ConnectedCallback") {
    setConnectionState({ connected: true, phone: body.phone, lastConnectedAt: new Date() });
    logger.info({ phone: body.phone }, "Z-API: WhatsApp conectado");
    return;
  }

  if (body.type === "DisconnectedCallback") {
    setConnectionState({ connected: false, lastDisconnectedAt: new Date() });
    logger.warn("Z-API: WhatsApp desconectado");
    return;
  }

  // ── Only process incoming messages ─────────────────────────────────────────
  if (body.type !== "ReceivedCallback") return;
  if (body.fromMe) return;

  // Ignore group messages (participantPhone is set for groups)
  if (body.participantPhone) return;

  const rawPhone = body.phone;
  if (!rawPhone) return;
  // Sanitize: strip @c.us / @s.whatsapp.net that some Z-API versions append
  const phone = rawPhone.replace(/@[a-z.]+$/i, "");

  // ── Anti-duplication ───────────────────────────────────────────────────────
  const messageId = body.messageId ?? `${phone}-${Date.now()}`;
  if (isDuplicate(messageId)) {
    logger.info({ phone, messageId }, "Z-API: mensagem duplicada ignorada");
    return;
  }

  const name = body.senderName ?? undefined;

  // ── Determine message content by type ──────────────────────────────────────
  let message: string | null = null;

  if (body.text?.message?.trim()) {
    // Plain text
    message = body.text.message.trim();
    logger.info({ phone, chars: message.length }, "Z-API: mensagem de texto recebida");

  } else if (body.audio?.audioUrl) {
    // Audio — transcribe with Whisper
    logger.info({ phone, seconds: body.audio.seconds }, "Z-API: áudio recebido, transcrevendo...");
    try {
      const transcription = await transcribeAudioFromUrl(body.audio.audioUrl);
      if (!transcription.trim()) {
        await sendTextMessage(phone, "Desculpe, não consegui entender o áudio. Pode escrever seu pedido? 😊");
        return;
      }
      message = `[Áudio transcrito]: ${transcription}`;
      logger.info({ phone, transcription }, "Z-API: áudio transcrito");
    } catch (err) {
      logger.error({ err, phone }, "Z-API: falha ao transcrever áudio");
      await sendTextMessage(phone, "Desculpe, não consegui processar o áudio. Pode escrever seu pedido? 😊").catch(() => {});
      return;
    }

  } else if (body.image?.imageUrl) {
    // Image — use caption if available, otherwise ask for text
    if (body.image.caption?.trim()) {
      message = body.image.caption.trim();
      logger.info({ phone }, "Z-API: imagem recebida com legenda");
    } else {
      logger.info({ phone }, "Z-API: imagem sem legenda ignorada");
      await sendTextMessage(phone, "Recebi sua foto! Para fazer seu pedido, pode escrever o que deseja? 😊").catch(() => {});
      return;
    }

  } else if (body.document?.caption?.trim()) {
    // Document with caption
    message = body.document.caption.trim();

  } else if (body.video?.caption?.trim()) {
    // Video with caption
    message = body.video.caption.trim();

  } else if (body.sticker) {
    // Sticker — friendly ignore
    await sendTextMessage(phone, "😄 Para fazer seu pedido, é só escrever o que deseja!").catch(() => {});
    return;

  } else {
    // Unknown/unsupported type — ignore silently
    logger.info({ phone, type: body.type }, "Z-API: tipo de mensagem não suportado, ignorando");
    return;
  }

  if (!message) return;

  // ── Call bot and send reply ─────────────────────────────────────────────────
  try {
    const reply = await callInternalBot(phone, message, name);

    // Empty reply means bot is paused or in "needs human" mode — don't send
    if (!reply) return;

    await sendTextMessage(phone, reply);
  } catch (err) {
    logger.error({ err, phone }, "Z-API: erro ao processar mensagem");
  }
});

// ─── Status endpoint ─────────────────────────────────────────────────────────

router.get("/zapi/status", async (req, res) => {
  const configured = isZapiConfigured();

  const domain = process.env["REPLIT_DEV_DOMAIN"];
  const webhookUrl = domain
    ? `https://${domain}/api/zapi/webhook`
    : `http://localhost:${process.env["PORT"] ?? "8080"}/api/zapi/webhook`;

  if (!configured) {
    res.json({ configured: false, connected: false, phone: null, webhookUrl });
    return;
  }

  // Use in-memory state (updated via webhook events) as primary source
  const local = getConnectionStateLocal();

  // If we never received a connection event, poll Z-API API once
  let connected = local.connected;
  let phone = local.phone;
  if (!local.lastConnectedAt && !local.lastDisconnectedAt) {
    const polled = await fetchConnectionStatus();
    connected = polled.connected;
    phone = polled.phone;
    if (connected) {
      setConnectionState({ connected, phone, lastConnectedAt: new Date() });
    }
  }

  res.json({
    configured,
    clientTokenSet: isClientTokenSet(),
    connected,
    phone: phone ?? null,
    webhookUrl,
    lastDisconnectedAt: local.lastDisconnectedAt?.toISOString() ?? null,
    lastConnectedAt: local.lastConnectedAt?.toISOString() ?? null,
    features: {
      audioTranscription: true,
      imageSupport: true,
      deduplication: true,
      reconnectionMonitoring: true,
    },
  });
});

// ─── Test send endpoint (diagnóstico) ────────────────────────────────────────

router.post("/zapi/test-send", async (req, res) => {
  const { phone, message } = req.body as { phone?: string; message?: string };

  if (!phone || !message) {
    res.status(400).json({ error: "phone e message são obrigatórios" });
    return;
  }

  if (!isZapiConfigured()) {
    res.status(503).json({ error: "Z-API não configurado (ZAPI_INSTANCE_ID ou ZAPI_TOKEN ausentes)" });
    return;
  }

  const instanceId = process.env["ZAPI_INSTANCE_ID"];
  const token = process.env["ZAPI_TOKEN"];
  const clientToken = process.env["ZAPI_CLIENT_TOKEN"];
  const url = `https://api.z-api.io/instances/${instanceId}/token/${token}/send-text`;
  const cleanPhone = phone.replace(/@[a-z.]+$/i, "");

  try {
    const zapiRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(clientToken ? { "Client-Token": clientToken } : {}),
      },
      body: JSON.stringify({ phone: cleanPhone, message }),
    });

    const bodyText = await zapiRes.text();
    let bodyJson: unknown;
    try { bodyJson = JSON.parse(bodyText); } catch { bodyJson = bodyText; }

    req.log.info({ phone: cleanPhone, status: zapiRes.status, body: bodyJson }, "Z-API test-send");

    res.json({
      ok: zapiRes.ok,
      status: zapiRes.status,
      response: bodyJson,
      debug: {
        url,
        phone: cleanPhone,
        hasClientToken: !!clientToken,
        instanceId,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.error({ err, phone: cleanPhone }, "Z-API test-send falhou");
    res.status(500).json({ error: msg });
  }
});

export default router;
