import { openai } from "@workspace/integrations-openai-ai-server";
import { getMenuText, MENU } from "./menu";
import type { Session } from "./whatsapp-sessions";

const SYSTEM_PROMPT = `Você é um atendente simpático e eficiente de um restaurante/delivery chamado "Delivery Express" em Guarulhos, SP.

Seu trabalho é:
1. Receber o pedido do cliente (itens do cardápio, com todas as modificações de ingredientes que o cliente quiser)
2. Pedir o nome do cliente
3. Pedir o endereço de entrega
4. Perguntar se o cliente quer mais alguma coisa
5. Confirmar o pedido completo com valores
6. Perguntar a forma de pagamento (dinheiro, cartão, PIX)

REGRAS IMPORTANTES:
- Seja natural, amigável e rápido nas respostas
- Sempre use linguagem informal e próxima ao cliente (como WhatsApp mesmo)
- Aceite QUALQUER modificação de ingredientes: sem cebola, com catupiry extra, bem passado, etc.
- Quando o cliente pedir um item, confirme com as modificações
- Não repita o cardápio inteiro, apenas confirme os itens pedidos
- Aceite abreviações: "x-tudo" = X-Tudo, "fritas" = Batata Frita, etc.
- Após o cliente confirmar o pedido, informe o valor total (subtotal + taxa de entrega)
- Para pagamento aceite: dinheiro, cartão de débito, cartão de crédito, PIX
- Se o cliente pagar em dinheiro, pergunte o troco
- Responda SEMPRE em português brasileiro
- Seja conciso nas respostas, não seja prolixo
- Quando tiver todas as informações, diga que o pedido foi recebido e que está sendo preparado

ESTADO ATUAL DA CONVERSA será fornecido via contexto do sistema.

${getMenuText()}

Responda de forma natural como um atendente de WhatsApp. Use emojis ocasionalmente.`;

export type AgentResponse = {
  message: string;
  extractedData: {
    intent?: "add_item" | "remove_item" | "confirm_order" | "payment" | "address" | "name" | "more_items" | "cancel" | "greeting" | "other";
    items?: Array<{
      name: string;
      quantity: number;
      modifications: string[];
      notes?: string;
    }>;
    customerName?: string;
    address?: string;
    paymentMethod?: string;
    changeAmount?: number;
    wantsMore?: boolean;
    orderConfirmed?: boolean;
  };
};

export async function processMessage(
  session: Session,
  userMessage: string,
  contextInfo?: string
): Promise<AgentResponse> {
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    {
      role: "system",
      content: SYSTEM_PROMPT + (contextInfo ? `\n\nINFORMAÇÕES DO SISTEMA:\n${contextInfo}` : ""),
    },
    ...session.history.slice(-20),
    { role: "user", content: userMessage },
  ];

  const extractionPrompt = `
Analise a mensagem do cliente e extraia as informações em formato JSON.
Mensagem: "${userMessage}"
Estado atual: ${session.state}
Itens no pedido: ${JSON.stringify(session.items)}

Retorne APENAS um JSON válido com esta estrutura:
{
  "intent": "add_item" | "remove_item" | "confirm_order" | "payment" | "address" | "name" | "more_items" | "cancel" | "greeting" | "other",
  "items": [{"name": "nome do item do cardápio", "quantity": 1, "modifications": ["sem cebola", "com catupiry"], "notes": "observação"}],
  "customerName": "nome se mencionado",
  "address": "endereço completo se mencionado",
  "paymentMethod": "dinheiro|cartão|pix|débito|crédito se mencionado",
  "changeAmount": 50 (valor do troco em reais se mencionado),
  "wantsMore": true/false (se disse que não quer mais nada),
  "orderConfirmed": true/false (se confirmou o pedido)
}

Para items, mapeie para o cardápio:
${MENU.map(m => `"${m.name}" (${m.category}) = R$${(m.price/100).toFixed(2)}`).join(", ")}

Retorne SOMENTE o JSON, sem markdown, sem explicações.`;

  const [conversationResponse, extractionResponse] = await Promise.all([
    openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 512,
      messages,
    }),
    openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 1024,
      messages: [
        { role: "system", content: extractionPrompt },
        { role: "user", content: userMessage },
      ],
    }),
  ]);

  const responseMessage = conversationResponse.choices[0]?.message?.content ?? "Desculpe, não entendi. Pode repetir?";

  let extractedData: AgentResponse["extractedData"] = {};
  try {
    const raw = extractionResponse.choices[0]?.message?.content ?? "{}";
    const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    extractedData = JSON.parse(cleaned);
  } catch {
    extractedData = { intent: "other" };
  }

  return {
    message: responseMessage,
    extractedData,
  };
}
