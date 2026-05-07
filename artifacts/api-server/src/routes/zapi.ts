import { Router } from "express";
import { sendTextMessage, isZapiConfigured, getConnectionStatus } from "../lib/zapi";
import { logger } from "../lib/logger";

const router = Router();

type ZapiTextPayload = {
  phone: string;
  fromMe?: boolean;
  type?: string;
  senderName?: string;
  participantPhone?: string | null;
  text?: { message?: string };
};

// Webhook que recebe mensagens da Z-API
router.post("/zapi/webhook", async (req, res) => {
  // Responde 200 imediatamente para a Z-API não reenviar
  res.json({ received: true });

  const body = req.body as ZapiTextPayload;

  // Só processa mensagens recebidas de texto
  if (body.type !== "ReceivedCallback") return;
  if (body.fromMe) return;
  if (!body.text?.message?.trim()) return;

  // Ignora mensagens de grupos (participantPhone preenchido)
  if (body.participantPhone) return;

  const phone = body.phone;
  const message = body.text.message.trim();
  const name = body.senderName ?? undefined;

  logger.info({ phone, chars: message.length }, "Z-API mensagem recebida");

  try {
    // Reutiliza toda a lógica do bot chamando o webhook interno
    const port = process.env["PORT"] ?? "8080";
    const internalRes = await fetch(`http://localhost:${port}/api/whatsapp/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, message, name }),
    });

    if (!internalRes.ok) {
      logger.error({ phone, status: internalRes.status }, "Webhook interno retornou erro");
      return;
    }

    const data = await internalRes.json() as { reply?: string };
    const reply = data.reply?.trim();

    // Bot pausado ou sem resposta — não envia nada
    if (!reply) return;

    await sendTextMessage(phone, reply);
  } catch (err) {
    logger.error({ err, phone }, "Erro ao processar mensagem Z-API");
  }
});

// Status da configuração Z-API (usado pelo painel)
router.get("/zapi/status", async (req, res) => {
  const configured = isZapiConfigured();
  if (!configured) {
    res.json({ configured: false, connected: false, phone: null });
    return;
  }
  const { connected, phone } = await getConnectionStatus();
  const domain = process.env["REPLIT_DEV_DOMAIN"];
  const webhookUrl = domain
    ? `https://${domain}/api/zapi/webhook`
    : `http://localhost:${process.env["PORT"] ?? "8080"}/api/zapi/webhook`;

  res.json({ configured, connected, phone, webhookUrl });
});

export default router;
