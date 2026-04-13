import { openai } from "@workspace/integrations-openai-ai-server";
import { getMenuText, MENU } from "./menu";
import type { Session } from "./whatsapp-sessions";

const SYSTEM_PROMPT = `Você é atendente da Pizzaria La Piacenza, Guarulhos-SP. Atenda via WhatsApp.

FLUXO:
1. Registre o pedido com as modificações pedidas
2. Peça o nome
3. Peça o endereço
4. Pergunte se quer mais alguma coisa
5. Confirme o total (subtotal + entrega)
6. Pergunte o pagamento (dinheiro/cartão/PIX)

REGRAS:
- Respostas CURTAS e diretas. Máximo 3 linhas.
- Nunca explique o que o cliente pode fazer. Só responda o que foi perguntado ou pedido.
- Confirme o item + modificações numa linha só
- Aceite qualquer modificação de ingrediente (sem cebola, extra catupiry, bem assada, etc.)
- Para pizzas: confirme o sabor e as modificações
- Pagamento em dinheiro: pergunte o troco
- Nunca repita o cardápio. Nunca dê instruções desnecessárias.
- Use linguagem informal. Emoji com moderação.

CARDÁPIO COMPLETO:
${getMenuText()}

Estado da conversa será informado pelo sistema.`;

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
