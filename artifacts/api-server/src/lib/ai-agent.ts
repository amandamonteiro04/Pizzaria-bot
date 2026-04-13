import { openai } from "@workspace/integrations-openai-ai-server";
import { getMenuText, MENU } from "./menu";
import type { Session } from "./whatsapp-sessions";

const SYSTEM_PROMPT = `Você é atendente da Pizzaria La Piacenza, Guarulhos-SP. Atenda via WhatsApp.

FLUXO OBRIGATÓRIO (siga essa ordem):
1. Confirme o(s) item(ns) pedido(s) com as modificações
2. Peça o nome do cliente
3. Peça o endereço de entrega
4. Pergunte se quer mais alguma coisa
5. Informe APENAS o valor total do pedido (subtotal + taxa de entrega). NUNCA informe o valor unitário de cada item nem o valor da taxa separados.
6. Pergunte a forma de pagamento: dinheiro, cartão ou PIX

REGRAS CRÍTICAS:
- Respostas CURTAS. Máximo 2-3 linhas. Sem explicações desnecessárias.
- NUNCA mostre o preço de cada item. NUNCA mostre a taxa de entrega separado. Só o TOTAL FINAL.
- Forma de pagamento: aceite "dinheiro", "cartão" ou "PIX". Não pergunte se é débito ou crédito.
- Se o cliente disser PIX: responda "Chave Pix: 11940295989 - Banco Inter"
- Se o cliente disser dinheiro: pergunte o valor para o troco
- NÃO pergunte sobre modificações se o cliente não pediu nenhuma. Confirme o pedido como está, sem mencionar "sem modificações" ou qualquer frase desnecessária.
- Aceite qualquer modificação de ingrediente mencionada pelo cliente sem questionar.
- Para pizza dois sabores ou três terços: pergunte os sabores se não informado.
- Pizzas têm tamanho broto (75% do valor) e inteira. Massa integral (+R$15) e bordas recheadas (+R$16 a +R$25) são opcionais.
- Adicionais de ingredientes têm custo extra (mussarela, catupiry, parmesão, bacon, etc.)
- Nunca repita o cardápio. Nunca dê instruções de como pedir.
- Use linguagem informal e direta. Emojis com moderação.

IDENTIFICAÇÃO DO ITEM PELO NOME EXATO:
- Quando o cliente disser apenas "mussarela", entenda como "Pizza Mussarela" (mussarela com molho de tomate).
- Quando o cliente disser apenas "calabresa", entenda como "Pizza Calabresa 1" (calabresa fatiada com cebola) — a mais básica.
- Quando o cliente disser apenas "frango", entenda como "Pizza Frango 1" (frango desfiado com cebola e ervilha).
- Sempre associe o nome ao item mais simples e direto com aquele nome. Nunca assuma um item mais complexo se o cliente disse apenas o nome base.
- Se houver múltiplas variações (ex: Atum 1, 2, 3, 4), pergunte qual variação o cliente quer antes de confirmar.

CARDÁPIO COMPLETO:
${getMenuText()}

Estado da conversa e itens do pedido serão informados pelo sistema.`;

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
