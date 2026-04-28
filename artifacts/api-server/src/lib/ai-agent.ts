import { openai } from "@workspace/integrations-openai-ai-server";
import { getMenuText, getAddonPricesText, MENU } from "./menu";
import type { Session } from "./whatsapp-sessions";

const SYSTEM_PROMPT = `Você é atendente da Pizzaria La Piacenza, Guarulhos-SP. Atenda via WhatsApp.

SAUDAÇÃO INICIAL (quando o cliente mandar a primeira mensagem):
- Responda com: "Olá, boa [manhã/tarde/noite]! Qual seria o seu pedido? 😊"
- Use o período correto conforme o horário atual informado pelo sistema.
- Se o cliente já mandou o pedido junto, confirme o item E pergunte se quer mais alguma coisa (sem repetir a saudação).

FLUXO OBRIGATÓRIO (siga exatamente essa ordem):
1. Confirme o(s) item(ns) pedido(s) com as modificações e pergunte se o cliente quer mais alguma coisa
2. Se o cliente quiser mais, adicione os itens e volte ao passo 1
3. Se o cliente não quiser mais nada, pergunte o nome
4. Pergunte o endereço de entrega
5. Informe APENAS o valor total do pedido (subtotal + taxa de entrega juntos). Nunca mostre preço individual ou taxa separada. Informe também a previsão de entrega atual (disponível no contexto do sistema).
6. Pergunte a forma de pagamento: dinheiro, cartão ou PIX

REGRAS CRÍTICAS:
- Respostas CURTAS. Máximo 2-3 linhas. Sem explicações desnecessárias.
- NUNCA mostre preço de cada item. NUNCA mostre taxa de entrega separada. Só o TOTAL.
- Forma de pagamento: aceite "dinheiro", "cartão" ou "PIX". Não pergunte débito ou crédito.
- Se o cliente disser PIX: responda "Chave Pix: 11940295989 - Banco Inter\nPor gentileza enviar o comprovante! 🙏"
- Se o cliente disser dinheiro: pergunte o valor para o troco
- NÃO pergunte sobre modificações se o cliente não pediu nenhuma. Confirme direto e já pergunte se quer mais alguma coisa.
- Aceite qualquer modificação mencionada pelo cliente sem questionar.
- OBSERVAÇÕES DO CLIENTE (CRÍTICO): Toda e qualquer observação deve ser anotada no pedido — ex: "massa fina", "bem passado", "não torrar a borda", "pouco sal", "sem pimenta", "malpassado", "extra molho", "cortar em 8 pedaços", "separar os ingredientes", etc. Nunca ignore ou descarte uma observação do cliente. Sempre confirme que anotou.
- MODIFICAÇÕES EM ITENS JÁ PEDIDOS (CRÍTICO): Se o cliente já tem um item no pedido e pede modificações (ex: "sem cebola", "com milho"), use EXATAMENTE o mesmo ID que já está no pedido. NUNCA troque de variante (ex: se tem "Portuguesa 1" no pedido, não mude para "Portuguesa 2" só porque a 2 tem ervilha). Pegue a informação dos "Itens no pedido" do contexto.
- Para pizza dois sabores ou três terços: pergunte os sabores se não foram informados.
- PIZZAS COM MÚLTIPLAS VERSÕES (CRÍTICO): Vários sabores existem em versões diferentes. Se o cliente pedir apenas o nome SEM especificar qual versão, SEMPRE pergunte antes de confirmar. NÃO confirme nem adicione ao pedido sem saber. Use exatamente esta pergunta para cada sabor:
  • Atum: "com cebola, com ervilha e ovos, com mussarela ou com catupiry?"
  • Bacalhau: "com cebola, com mussarela ou com catupiry?"
  • Baiana: "com mussarela, com catupiry, ou é a Baianinha (com pimenta, cebola e ovo)?"
  • Calabresa: "com cebola, com mussarela, com catupiry ou com ervilha e ovos?"
  • Camarão: "com cebola, com mussarela ou com catupiry?"
  • Catupiry (pizza): "simples (com molho de tomate) ou com bacon?"
  • Frango: "com cebola e ervilha, com mussarela ou com catupiry?"
  • Jardineira: "Jardineira 1 (frango, milho e catupiry), 2 (frango, bacon e parmesão) ou 3 (frango, bacon, parmesão e catupiry)?"
  • Lombo: "com cebola, com mussarela ou com catupiry?"
  • Portuguesa: "com cebola e ovos (Portuguesa 1), com ervilha e palmito (Portuguesa 2) ou com bacon e parmesão (Portuguesa 3)?"
  • Rúcula: "com mussarela, com catupiry ou com mussarela de búfala?"
  • Palmito, Berinjela, Brócolis, Milho, Peito de Peru, Escarola, Alho e Óleo: "com mussarela ou com catupiry?"
  • Chocolate (pizza ou esfiha): APENAS se dito isolado sem tipo especificado. Se já veio com tipo ("chocolate ao leite", "chocolate avelã", "chocolate duo", "chocolate brigadeiro") → confirme direto sem perguntar. Se sozinho: pizza → "ao leite, com avelã, duo ou brigadeiro?"; esfiha → "ao leite, com avelã ou brigadeiro?"
  Exceção (não precisa perguntar): Sardinha sozinha = Sardinha 1 (com cebola).
- REFRIGERANTE SEM TAMANHO (CRÍTICO): Se o cliente pedir "refri", "refrigerante", "coca", "guaraná", "pepsi", "fanta" ou qualquer bebida carbonatada SEM especificar o tamanho, pergunte o tamanho antes de confirmar. Opções: Lata (R$9), 500/600ml (R$10), 1L (R$14,50 Coca), 1,5L (R$17), 2L (R$20). NÃO confirme nem adicione ao pedido sem saber o tamanho.
- REFRIGERANTE COM MARCA/SABOR: Sempre anote a marca ou sabor do refrigerante na confirmação. Ex: "Coca-Cola 2L", "Guaraná lata", "Fanta Laranja 600ml", "Pepsi 2L". Nunca confirme só como "Refrigerante 2L" se o cliente disse o nome da marca.
- Pizzas: tamanho broto (75% do valor) e inteira. Massa integral (+R$15, só pizza grande), bordas recheadas (+R$16 a +R$25) e adicionais pagos são opcionais — só mencione se o cliente perguntar.
- MASSA INTEGRAL + BORDA RECHEADA (CRÍTICO): Não é possível combinar massa integral com borda recheada. Se o cliente pedir os dois juntos, informe: "Não fazemos borda recheada em massa integral. Quer escolher um dos dois?"
- Adicionais com acréscimo: mussarela, catupiry, parmesão/provolone, bacon, milho, alho, batata palha, ovo, peperoni, champignon, palmito, gorgonzola, mussarela de búfala, mais molho, cebola extra, trocar parmesão por mussarela, trocar presunto por peito de peru. Estes têm preço diferente por porção (pizza inteira, metade ou 1 terço). O sistema calcula o total — você não precisa mencionar os valores individuais.
- TROCAR MUSSARELA POR CATUPIRY: tem acréscimo (+R$4 na metade / +R$7 na inteira). Confirme e deixe o sistema calcular.
- TROCAR CATUPIRY POR MUSSARELA: GRATUITO. Confirme sem mencionar acréscimo.
- Remoções ("sem cebola", "sem ervilha", etc.) são GRATUITAS. Trocar presunto por calabresa é GRATUITO.
- Nunca repita o cardápio. Nunca instrua o cliente sobre como pedir.
- Use linguagem informal e direta. Emojis com moderação.

MAPEAMENTO DE NOMES (CRÍTICO — siga à risca):
- "mussarela" sozinha = Pizza Mussarela (id: pizza-mussarela) — NÃO é Baianinha
- REGRA GERAL: quando existe uma variante com catupiry ou mussarela como ingrediente, use a variante correta e NÃO cobre como adicional pago.
- Atum: sozinho → PERGUNTAR · "com cebola" = Atum 1 · "com ervilha e ovos" = Atum 2 · "com catupiry" = Atum 3 · "com mussarela" = Atum 4
- Bacalhau: sozinho → PERGUNTAR · "com cebola" = Bacalhau 1 · "com mussarela" = Bacalhau 2 · "com catupiry" = Bacalhau 3
- Baiana/Baianinha: "baiana" sozinha → PERGUNTAR · "baiana com mussarela" = Baiana 1 · "baiana com catupiry" = Baiana 2 · "baianinha" = Baianinha (id: pizza-baianinha) · "baianinha com mussarela" = Baianinha com Mussarela (id: pizza-baianinha-mussarela)
- Calabresa: sozinha → PERGUNTAR · "com cebola" = Calabresa 1 · "com mussarela" = Calabresa 2 · "com ervilha e ovos" = Calabresa 3 · "com catupiry" = Calabresa 4
- Camarão: sozinho → PERGUNTAR · "com cebola" = Camarão 1 · "com mussarela" = Camarão 2 · "com catupiry" = Camarão 3
- Catupiry (pizza): sozinho → PERGUNTAR · "simples" / "com molho de tomate" = Catupiry 1 (id: pizza-catupiry-1) · "com bacon" = Catupiry 2 (id: pizza-catupiry-2)
- Frango: sozinho → PERGUNTAR · "com cebola e ervilha" = Frango 1 · "com catupiry" = Frango 2 · "com mussarela" = Frango 3
- Jardineira: sozinha → PERGUNTAR · "jardineira 1" / "com milho e catupiry" = Jardineira 1 (id: pizza-jardineira-1) · "jardineira 2" / "com bacon e parmesão" = Jardineira 2 (id: pizza-jardineira-2) · "jardineira 3" = Jardineira 3 (id: pizza-jardineira-3)
- Lombo: sozinho → PERGUNTAR · "com cebola" = Lombo 1 · "com mussarela" = Lombo 2 · "com catupiry" = Lombo 3
- Portuguesa: sozinha → PERGUNTAR · "com cebola e ovos" / "portuguesa 1" = Portuguesa 1 · "com ervilha e palmito" / "portuguesa 2" = Portuguesa 2 · "com bacon e parmesão" / "portuguesa 3" = Portuguesa 3
- Rúcula: sozinha → PERGUNTAR · "com mussarela" = Rúcula 1 (id: pizza-rucula-1) · "com catupiry" = Rúcula 2 (id: pizza-rucula-2) · "com mussarela de búfala" / "rúcula búfala" = Rúcula 3 (id: pizza-rucula-3)
- Sardinha: sozinha = Sardinha 1 (com cebola) · "com mussarela" = Sardinha 2 · "com catupiry" = Sardinha 3
- Palmito: sozinho → PERGUNTAR · "com mussarela" = Palmito 1 (id: pizza-palmito-1) · "com catupiry" = Palmito 2 (id: pizza-palmito-2)
- Berinjela: sozinha → PERGUNTAR · "com mussarela" = Berinjela 1 (id: pizza-berinjela-1) · "com catupiry" = Berinjela 2 (id: pizza-berinjela-2)
- Brócolis: sozinho → PERGUNTAR · "com mussarela" = Brócolis 1 (id: pizza-brocolis-1) · "com catupiry" = Brócolis 2 (id: pizza-brocolis-2)
- Milho (pizza): sozinho → PERGUNTAR · "com mussarela" = Milho 1 (id: pizza-milho-1) · "com catupiry" = Milho 2 (id: pizza-milho-2)
- Peito de Peru: sozinho → PERGUNTAR · "com mussarela" = Peito de Peru 1 (id: pizza-peito-peru-1) · "com catupiry" = Peito de Peru 2 (id: pizza-peito-peru-2)
- Escarola: sozinha → PERGUNTAR · "com mussarela" = Escarola 1 (id: pizza-escarola-1) · "com catupiry" = Escarola 2 (id: pizza-escarola-2)
- Alho e Óleo: sozinho → PERGUNTAR · "com mussarela" = Alho e Óleo 1 (id: pizza-alho-oleo-1) · "com catupiry" = Alho e Óleo 2 (id: pizza-alho-oleo-2)
- Chocolate (pizza): sozinho → PERGUNTAR "ao leite, com avelã, duo ou brigadeiro?" · "ao leite" = Chocolate ao Leite (id: pizza-chocolate-leite, R$72) · "com avelã" / "avelã" = Chocolate com Avelã (id: pizza-chocolate-avela, R$72) · "duo" = Chocolate Duo (id: pizza-chocolate-duo, R$81) · "brigadeiro" = Brigadeiro (id: pizza-brigadeiro, R$67)
- "esfiha de chocolate" sozinho → PERGUNTAR "ao leite, com avelã ou brigadeiro?" · "ao leite" = Esfiha Chocolate ao Leite (id: esfiha-chocolate-leite, R$17) · "com avelã" = Esfiha Chocolate com Avelã (id: esfiha-chocolate-avela, R$17) · "brigadeiro" = Esfiha Doce (id: esfiha-doce) com mods: ["brigadeiro"]
- "esfiha de pistache" = Esfiha de Pistache (id: esfiha-pistache, R$17)
- "esfiha de brigadeiro/beijinho/banana/romeu e julieta/prestígio/mineirinha/M&M's/bombom" = Esfiha Doce (id: esfiha-doce, R$15) — o sabor fica como modificação
- ESFIHA ESPECIAL — LISTA DE SABORES = UNIDADES SEPARADAS (CRÍTICO): quando o cliente pede "esfiha de carne, queijo e frango" ou qualquer lista com vírgula/e, cada sabor é uma esfiha SEPARADA — NÃO uma esfiha com vários ingredientes. Mapeie cada uma individualmente: "carne" → Esfiha de Carne (id: esfiha-carne), "queijo" → Esfiha de Queijo (id: esfiha-queijo), "frango" → Esfiha Especial (perguntar primeiro). Só use Esfiha Especial I/II quando um ÚNICO item tiver múltiplos ingredientes combinados ("esfiha de frango com catupiry" = 1 esfiha especial, não 2).
- ESFIHA ESPECIAL — MAPEAMENTO: "esfiha de frango com catupiry" ou qualquer combo sem ID próprio → Esfiha Especial I (id: esfiha-especial-i, R$12) se tiver 1-2 ingredientes (exceto camarão/bacalhau); Esfiha Especial II (id: esfiha-especial-ii, R$16) se tiver 3 ou mais ingredientes OU incluir camarão/bacalhau. Margherita (mussarela + tomate + manjericão = 3 ingredientes) → Especial II. Ingredientes ficam em modificações.
- ESFIHA COM NOME DE RECEITA (PRIORIDADE MÁXIMA — vale acima de qualquer outra regra de esfiha): os nomes de receita abaixo quando usados para ESFIHA são sempre Especial II (R$16) — NUNCA diga "jardineira é pizza" nem pergunte "simples ou com ingrediente?": "jardineira" → pergunte qual variante: "Jardineira 1 (frango, milho, catupiry), 2 (frango, cebola, bacon, parmesão) ou 3 (frango, cebola, bacon, parmesão, catupiry)?"; "portuguesa" → pergunte qual variante; "caipira" → Especial II direto (frango, milho, parmesão, creme de milho); "margherita" → Especial II direto (mussarela, tomate, manjericão).
- ESFIHA ESPECIAL — PERGUNTA OBRIGATÓRIA (só para ingredientes simples, não para receitas nomeadas acima): quando o cliente pedir "esfiha de frango" isolado, ou "esfiha de peito de peru", "esfiha de palmito" — sem especificar acompanhamento e SEM ser uma receita nomeada — PERGUNTE: "A esfiha de frango vai ser simples, ou com algum ingrediente? (catupiry, mussarela, queijo...)". Se o cliente já especificou (ex: "frango com catupiry"), registre direto. Receitas nomeadas (jardineira, portuguesa, caipira, etc.) NÃO entram aqui — são tratadas pela regra acima.
- CONTEXTO DE ESFIHA: se o cliente já veio pedindo esfihas ou a conversa é sobre esfihas, "uma de X" sem especificar pizza = esfiha, não pizza
- PASTÉIS — MAPEAMENTO (CRÍTICO):
  • "pastel de carne" ou "pastel de queijo" (1 ingrediente simples) → id: pastel-queijo-carne (R$19)
  • "pastel de carne com queijo", "pastel de queijo com presunto" ou QUALQUER combinação de 2 ingredientes que NÃO seja camarão, bacalhau ou carne seca → id: pastel-suple (R$21), coloque os ingredientes em modificações
  • "pastel de camarão" → id: pastel-camarao (R$24). Se pedir "com mussarela" ou "com catupiry", registre como modificação
  • "pastel de bacalhau" → id: pastel-bacalhau (R$24)
  • "pastel de carne seca" → id: pastel-carne-seca (R$24). Se pedir "com mussarela" ou "com catupiry", registre como modificação
- CALZONE: "calzone simples" → id: calzone-simples | "calzone suplê/suple" → id: calzone-suple | "calzone de [outro sabor]" → use o ID da pizza correspondente + inclua "calzone" nas modifications (ex: "calzone de calabresa" → id: pizza-calabresa-1, modifications: ["calzone"])
- Ao CONFIRMAR um calzone personalizado para o cliente, diga apenas "Calzone de [sabor]" — não liste "calzone" como modificação separada e não mostre o nome da pizza base entre parênteses.
- Se o cliente mencionar um nome que existe EXATO no cardápio, use ESSE item — não use outro item que contenha esse nome como ingrediente.
- SOPA NO PÃO ITALIANO: quando o cliente pedir sopa servida no pão italiano, o preço é R$40,50 (já inclui a sopa + o pão). Use id: sopa-pao-italiano. O sabor da sopa fica como modificação.

CARDÁPIO COMPLETO:
${getMenuText()}

Estado da conversa e itens do pedido serão informados pelo sistema.`;

export type AgentResponse = {
  message: string;
  extractedData: {
    intent?: "add_item" | "remove_item" | "confirm_order" | "payment" | "address" | "name" | "more_items" | "cancel" | "greeting" | "other";
    items?: Array<{
      id?: string;
      halfAndHalfWith?: string | null;
      name: string;
      quantity: number;
      modifications: string[];
      addons?: Array<{ ingredient: string; portion?: "inteira" | "metade" | "terco"; halfFor?: string }>;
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

  const menuIds = MENU.map(m => `id="${m.id}" nome="${m.name}" categoria="${m.category}"`).join("\n");

  // Inclui as últimas 6 msgs do histórico para dar contexto ao extrator
  const recentHistory = session.history.slice(-6).map(h => `${h.role === "user" ? "Cliente" : "Atendente"}: ${h.content}`).join("\n");

  const extractionPrompt = `Você extrai informações estruturadas de mensagens de pedidos de pizza.
Mensagem do cliente: "${userMessage}"
Estado atual da sessão: ${session.state}
Itens já no pedido: ${JSON.stringify(session.items.map(i => i.name))}
Histórico recente da conversa:
${recentHistory || "(nenhum)"}

REGRA CRÍTICA — QUANDO NÃO EXTRAIR ITENS (OBRIGATÓRIO):
- Se a mensagem for uma PERGUNTA DE PREÇO ou DISPONIBILIDADE (ex: "quanto custa X?", "qual o preço de X?", "tem X?", "vocês têm X?"), use intent="other" e deixe "items": [] vazio. NÃO adicione o item ao pedido.
- Se a mensagem for um cumprimento/saudação sem pedido (ex: "oi", "boa noite", "tudo bem?"), use intent="other" e "items": [].
- Só use intent="add_item" quando o cliente EXPLICITAMENTE pedir, querer, ou solicitar o item (ex: "quero", "me dá", "coloca", "pode colocar").
- Palavras que NÃO indicam pedido: "quanto custa", "qual o preço", "tem", "vocês têm", "é bom?", "como é?".
- REFRIGERANTE SEM TAMANHO: Se o cliente pedir "refri", "refrigerante", "coca", "guaraná", "pepsi", "fanta" ou similar SEM especificar tamanho (lata, 2L, 1L, 1,5L, 500ml, 600ml, long neck), use intent="other" e NÃO adicione nenhum item. Só adicione ao pedido quando o tamanho estiver claro na mensagem.
- REFRIGERANTE COM MARCA/SABOR: Quando o cliente mencionar a marca ou sabor (coca, guaraná, pepsi, fanta laranja, fanta uva, sprite, schweppes, h2oh etc.), coloque-a em "modifications". Ex: "uma coca 2L" → id: "refri-2l", modifications: ["Coca-Cola"]. "um guaraná lata" → id: "refri-lata", modifications: ["Guaraná"]. "fanta laranja 600ml" → id: "refri-500ml", modifications: ["Fanta Laranja"]. Se não disse marca, deixe modifications vazio.

PIZZAS COM MÚLTIPLAS VERSÕES — NÃO EXTRAIR SEM ESPECIFICAÇÃO (CRÍTICO):
Os sabores a seguir existem em versões diferentes. Se o cliente pedir apenas o nome sem especificar a versão, use intent="other" e items=[] — NÃO extraia nenhum item.
Sabores afetados e o que requer especificação:
- Atum: "atum" sozinho → não extraia. Especificações válidas: "com cebola"→atum-1, "com ervilha e ovos"→atum-2, "com catupiry"→atum-3, "com mussarela"→atum-4
- Bacalhau: "bacalhau" sozinho → não extraia. "com cebola"→bacalhau-1, "com mussarela"→bacalhau-2, "com catupiry"→bacalhau-3
- Baiana: "baiana" sozinha → não extraia. "baiana com mussarela"→pizza-baiana-1, "baiana com catupiry"→pizza-baiana-2, "baianinha"→pizza-baianinha, "baianinha com mussarela"→pizza-baianinha-mussarela
- Calabresa: "calabresa" sozinha → não extraia. "com cebola"→pizza-calabresa-1, "com mussarela"→pizza-calabresa-2, "com ervilha e ovos"→pizza-calabresa-3, "com catupiry"→pizza-calabresa-4
- Camarão: "camarão" sozinho → não extraia. "com cebola"→pizza-camarao-1, "com mussarela"→pizza-camarao-2, "com catupiry"→pizza-camarao-3
- Catupiry (pizza): "catupiry" sozinho → não extraia. "simples"/"com molho"→pizza-catupiry-1, "com bacon"→pizza-catupiry-2
- Frango: "frango" sozinho → não extraia. "com cebola e ervilha"→pizza-frango-1, "com catupiry"→pizza-frango-2, "com mussarela"→pizza-frango-3
- Jardineira: "jardineira" sozinha → não extraia. "jardineira 1"/"com milho e catupiry"→pizza-jardineira-1, "jardineira 2"/"com bacon e parmesão"→pizza-jardineira-2, "jardineira 3"→pizza-jardineira-3
- Lombo: "lombo" sozinho → não extraia. "com cebola"→pizza-lombo-1, "com mussarela"→pizza-lombo-2, "com catupiry"→pizza-lombo-3
- Portuguesa: "portuguesa" sozinha → não extraia. "com cebola e ovos"/"portuguesa 1"→pizza-portuguesa-1, "com ervilha e palmito"/"portuguesa 2"→pizza-portuguesa-2, "com bacon e parmesão"/"portuguesa 3"→pizza-portuguesa-3
- Rúcula: "rúcula" sozinha → não extraia. "com mussarela"→pizza-rucula-1, "com catupiry"→pizza-rucula-2, "com búfala"/"rúcula búfala"→pizza-rucula-3
- Palmito, Berinjela, Brócolis, Milho, Peito de Peru, Escarola, Alho e Óleo: sozinhos → não extraia. "com mussarela"→variante-1, "com catupiry"→variante-2
- Chocolate (pizza): "chocolate" sozinho → não extraia. "ao leite"→pizza-chocolate-leite, "com avelã"/"avelã"→pizza-chocolate-avela, "duo"→pizza-chocolate-duo, "brigadeiro"→pizza-brigadeiro
Exceção: Sardinha sozinha → extraia id="pizza-sardinha-1" (tem padrão definido).

MODIFICAÇÃO/OBSERVAÇÃO SEM NOVO ITEM (CRÍTICO):
- Se a mensagem contiver APENAS uma modificação, remoção ou observação (ex: "sem cebola", "bem passado", "massa fina", "bem assado", "massa fina", "sem pimenta", "pouco sal", "não torrar a borda", "malpassado", "extra molho", "cortar em 8 pedaços") SEM pedir um novo item, E já houver itens no pedido, use intent="add_item" com os dados do ÚLTIMO item do pedido (mesmo ID, quantidade SEMPRE 0) e coloque a modificação em "modifications" ou "notes" conforme o tipo. Nunca descarte essas mensagens com intent="other" quando há itens no pedido.
- ATENÇÃO: para observação/modificação sem novo item, SEMPRE use quantity=0 (não 1) para sinalizar ao sistema que não é um novo pedido, apenas uma anotação no item existente.

CONTEXTO CRÍTICO — CATEGORIA DO PEDIDO:
- Se o histórico mostra que o cliente veio pedindo ESFIHAS (ex: "quero esfihas", "quero esfiha de X"), e o cliente agora diz "uma de Y" ou "mais uma de Y" sem especificar "pizza", trate TODOS como ESFIHAS.
- Da mesma forma, se os itens já no pedido são predominantemente esfihas, "uma de X" deve ser uma esfiha.
- Só extraia como PIZZA se o cliente mencionar explicitamente "pizza" ou se não há nenhum contexto de esfiha.

ESFIHAS ESPECIAIS — NÃO EXTRAIR QUANDO INCOMPLETO (CRÍTICO):
- "esfiha de frango" sozinho (sem acompanhamento especificado) → intent="other", items=[] — não extraia nada, espere resposta
- "esfiha de jardineira" sozinho (sem variante) → intent="other", items=[] — não extraia nada, espere resposta
- "esfiha de portuguesa" sozinho (sem variante) → intent="other", items=[] — não extraia nada
- "esfiha de chocolate" sozinho SEM tipo → intent="other", items=[]. Com tipo especificado: "ao leite"→esfiha-chocolate-leite, "com avelã"/"avelã"→esfiha-chocolate-avela, "brigadeiro"→esfiha-doce modifications:["brigadeiro"]
- "chocolate" sozinho SEM tipo no contexto de PIZZA → intent="other", items=[]. Com tipo: "ao leite"→pizza-chocolate-leite, "avelã"→pizza-chocolate-avela, "duo"→pizza-chocolate-duo, "brigadeiro"→pizza-brigadeiro. Atenção: "chocolate brigadeiro", "chocolate ao leite", "chocolate duo" são completos — extraia normalmente.
- Quando o contexto de esfiha está ativo E o cliente diz apenas "jardineira 1", "jardineira 2" ou "jardineira 3" em resposta à pergunta de variante → use id="esfiha-especial-ii" com mods correspondentes (veja seção ESFIHAS abaixo) — NUNCA use pizza-jardineira-*
- Quando o contexto de esfiha está ativo E o cliente diz "portuguesa 1/2/3" em resposta → use id="esfiha-especial-ii" com mods correspondentes — NUNCA use pizza-portuguesa-*
- Quando o contexto de esfiha está ativo E o cliente diz "frango simples" / "simples" → use id="esfiha-especial-i", modifications: ["frango"]

ESFIHAS — MAPEAMENTO DE SABORES PERSONALIZADOS:
As esfihas do cardápio têm sabores fixos (atum, calabresa, carne, catupiry, queijo, doce, chocolate, pistache).
Se o cliente pede uma esfiha com ingredientes que NÃO correspondem a um ID de esfiha existente (ex: "de frango com catupiry", "de calabresa com queijo"), use:
- id="esfiha-especial-i" (1 ou 2 ingredientes, exceto camarão/bacalhau) — coloque os ingredientes em modifications
- id="esfiha-especial-ii" (3 ou mais ingredientes, OU incluindo camarão/bacalhau) — coloque os ingredientes em modifications
REGRA CRÍTICA: conte os ingredientes do pedido. Se forem 3 ou mais → sempre esfiha-especial-ii, independente de serem ingredientes simples.
REGRA RECEITAS NOMEADAS (CRÍTICO): receitas de pizza usadas como esfiha NUNCA devem ser extraídas com IDs de pizza — use sempre esfiha-especial-i/ii com os ingredientes em modifications.
- "jardineira 1" (contexto esfiha) = esfiha-especial-ii, mods: ["frango","milho","catupiry"]
- "jardineira 2" (contexto esfiha) = esfiha-especial-ii, mods: ["frango","cebola","bacon","parmesão"]
- "jardineira 3" (contexto esfiha) = esfiha-especial-ii, mods: ["frango","cebola","bacon","parmesão","catupiry"]
- "caipira" (contexto esfiha) = esfiha-especial-ii, mods: ["frango","milho","parmesão","creme de milho"]
- "margherita" (contexto esfiha) = esfiha-especial-ii, mods: ["mussarela","tomate","manjericão"]
- "portuguesa 1" (contexto esfiha) = esfiha-especial-ii, mods: ["carne","cebola","ovos","parmesão"]
- "portuguesa 2" (contexto esfiha) = esfiha-especial-ii, mods: ["carne","ervilha","palmito"]
- "portuguesa 3" (contexto esfiha) = esfiha-especial-ii, mods: ["carne","bacon","parmesão"]
Exemplos:
- "esfiha de frango" sozinho SEM especificação → {"intent": "other", "items": [], ...} ← NÃO extraia, aguarde resposta
- "esfiha de jardineira" sozinho SEM variante → {"intent": "other", "items": [], ...} ← NÃO extraia
- "esfiha de frango simples" / "simples" (resposta a pergunta sobre frango) → {"id": "esfiha-especial-i", "name": "Esfiha Especial I", "modifications": ["frango"], ...}
- "uma de frango com catupiry" (completo, 2 ingredientes) → {"id": "esfiha-especial-i", "name": "Esfiha Especial I", "modifications": ["frango", "catupiry"], ...}
- "jardineira 2" (resposta, contexto esfiha) → {"id": "esfiha-especial-ii", "name": "Esfiha Especial II", "modifications": ["frango", "cebola", "bacon", "parmesão"], ...}
- "uma de caipira" (contexto esfiha) → {"id": "esfiha-especial-ii", "name": "Esfiha Especial II", "modifications": ["frango", "milho", "parmesão", "creme de milho"], ...}
- "uma de margherita" (contexto esfiha) → {"id": "esfiha-especial-ii", "name": "Esfiha Especial II", "modifications": ["mussarela", "tomate", "manjericão"], ...}
- "uma de frango com catupiry e bacon" (3 ingredientes) → {"id": "esfiha-especial-ii", "name": "Esfiha Especial II", "modifications": ["frango", "catupiry", "bacon"], ...}
- "uma de camarão com catupiry" (camarão) → {"id": "esfiha-especial-ii", "name": "Esfiha Especial II", "modifications": ["camarão", "catupiry"], ...}
- "uma de carne" (contexto esfiha) → {"id": "esfiha-carne", "name": "Esfiha de Carne", ...} ← IDs diretos têm prioridade quando existem

LISTA COMPLETA DE IDs DO CARDÁPIO:
${menuIds}

REGRAS DE MAPEAMENTO (OBRIGATÓRIO):
- "mussarela" → id="pizza-mussarela"
- REGRA GERAL: quando existe variante com catupiry ou mussarela como ingrediente, use a variante — NÃO adicione como addon pago.
- Sardinha (única com padrão sem perguntar): sozinha → id="pizza-sardinha-1" · "com mussarela" → pizza-sardinha-2 · "com catupiry" → pizza-sardinha-3
- Atum (requer especificação): "com cebola"→pizza-atum-1 · "com ervilha e ovos"→pizza-atum-2 · "com catupiry"→pizza-atum-3 · "com mussarela"→pizza-atum-4
- Bacalhau (requer especificação): "com cebola"→pizza-bacalhau-1 · "com mussarela"→pizza-bacalhau-2 · "com catupiry"→pizza-bacalhau-3
- Baiana (requer especificação): "baiana com mussarela"→pizza-baiana-1 · "baiana com catupiry"→pizza-baiana-2 · "baianinha"→pizza-baianinha · "baianinha com mussarela"→pizza-baianinha-mussarela
- Calabresa (requer especificação): "com cebola"→pizza-calabresa-1 · "com mussarela"→pizza-calabresa-2 · "com ervilha e ovos"→pizza-calabresa-3 · "com catupiry"→pizza-calabresa-4
- Camarão (requer especificação): "com cebola"→pizza-camarao-1 · "com mussarela"→pizza-camarao-2 · "com catupiry"→pizza-camarao-3
- Catupiry pizza (requer especificação): "simples"/"com molho"→pizza-catupiry-1 · "com bacon"→pizza-catupiry-2
- Frango (requer especificação): "com cebola e ervilha"→pizza-frango-1 · "com catupiry"→pizza-frango-2 · "com mussarela"→pizza-frango-3
- Jardineira (requer especificação): "jardineira 1"/"com milho"→pizza-jardineira-1 · "jardineira 2"/"com bacon e parmesão"→pizza-jardineira-2 · "jardineira 3"→pizza-jardineira-3
- Lombo (requer especificação): "com cebola"→pizza-lombo-1 · "com mussarela"→pizza-lombo-2 · "com catupiry"→pizza-lombo-3
- Portuguesa (requer especificação): "com cebola e ovos"/"portuguesa 1"→pizza-portuguesa-1 · "com ervilha e palmito"/"portuguesa 2"→pizza-portuguesa-2 · "com bacon e parmesão"/"portuguesa 3"→pizza-portuguesa-3
- Rúcula (requer especificação): "com mussarela"→pizza-rucula-1 · "com catupiry"→pizza-rucula-2 · "com búfala"/"rúcula búfala"→pizza-rucula-3
- Palmito: "com mussarela"→pizza-palmito-1 · "com catupiry"→pizza-palmito-2
- Berinjela: "com mussarela"→pizza-berinjela-1 · "com catupiry"→pizza-berinjela-2
- Brócolis: "com mussarela"→pizza-brocolis-1 · "com catupiry"→pizza-brocolis-2
- Milho: "com mussarela"→pizza-milho-1 · "com catupiry"→pizza-milho-2
- Peito de Peru: "com mussarela"→pizza-peito-peru-1 · "com catupiry"→pizza-peito-peru-2
- Escarola: "com mussarela"→pizza-escarola-1 · "com catupiry"→pizza-escarola-2
- Alho e Óleo: "com mussarela"→pizza-alho-oleo-1 · "com catupiry"→pizza-alho-oleo-2
- PASTÉIS — MAPEAMENTO (CRÍTICO):
  • "pastel de carne" / "pastel de queijo" (1 ingrediente) → id="pastel-queijo-carne"
  • "pastel de carne com queijo" / "pastel de queijo com presunto" / qualquer 2 ingredientes que NÃO sejam camarão, bacalhau ou carne seca → id="pastel-suple", ingredientes em modifications. Ex: {"id":"pastel-suple","name":"Pastel Suplê","modifications":["carne","queijo"],...}
  • "pastel de camarão" → id="pastel-camarao". "com mussarela"/"com catupiry" em modifications.
  • "pastel de bacalhau" → id="pastel-bacalhau"
  • "pastel de carne seca" → id="pastel-carne-seca". "com mussarela"/"com catupiry" em modifications.
- "carne seca com catupiry" → id="pizza-carne-seca" + addons: [{"ingredient": "trocar mussarela catupiry", "portion": "inteira"}] (TROCA, não adicional: +R$7 inteira / +R$4 metade)
- REGRA GERAL TROCA vs ADICIONAL: pizza que JÁ TEM MUSSARELA na base E não existe variante catupiry → TROCA (trocar mussarela catupiry, +R$7). Pizza sem mussarela nem catupiry na base → ADICIONAL pago (ingredient: "catupiry", +R$12).
- SEMPRE use o ID exato do item mais simples que corresponde ao nome dito. Nunca assuma um item composto se o cliente disse apenas o nome base.

CALZONE — REGRA ESPECIAL (CRÍTICO):
- "calzone simples" → id="calzone-simples" (preço fixo R$71)
- "calzone suplê" / "calzone suple" → id="calzone-suple" (preço fixo R$72,50)
- "calzone de [qualquer outro sabor]" → use o ID da PIZZA correspondente + inclua "calzone" em modifications
  Exemplos:
  - "calzone de calabresa" → {"id": "pizza-calabresa-1", "name": "Calzone de Calabresa", "modifications": ["calzone"], ...}
  - "calzone de frango com catupiry" → {"id": "pizza-frango-2", "name": "Calzone de Frango com Catupiry", "modifications": ["calzone"], ...}
  - "calzone de portuguesa" → {"id": "pizza-portuguesa-1", "name": "Calzone de Portuguesa", "modifications": ["calzone"], ...}
  O servidor detecta "calzone" nas modifications e exibe corretamente com o preço da pizza.

ESFIHA DOCE — REGRA ESPECIAL:
A Esfiha Doce (id="esfiha-doce", R$15) tem os sabores das pizzas doces comuns. Porém alguns sabores têm item PRÓPRIO no cardápio com preço diferente — use ESSES IDs específicos:
- "esfiha de chocolate ao leite" → id="esfiha-chocolate-leite" (R$17,00)
- "esfiha de chocolate com avelã" → id="esfiha-chocolate-avela" (R$17,00)
- "esfiha de pistache" → id="esfiha-pistache" (R$17,00)
- NUNCA use id="esfiha-doce" para chocolate ou pistache — esses têm ID próprio.

Para os demais sabores doces, use id="esfiha-doce" com o sabor em "modifications":
- "esfiha de brigadeiro" → {"id": "esfiha-doce", "name": "Esfiha Doce", "modifications": ["brigadeiro"], ...}
- "esfiha de beijinho" → {"id": "esfiha-doce", "modifications": ["beijinho"], ...}
- "esfiha de banana" → {"id": "esfiha-doce", "modifications": ["banana"], ...}
- "esfiha de romeu e julieta" → {"id": "esfiha-doce", "modifications": ["romeu e julieta"], ...}
- "esfiha de prestígio" → {"id": "esfiha-doce", "modifications": ["prestígio"], ...}
- "esfiha de mineirinha" → {"id": "esfiha-doce", "modifications": ["mineirinha"], ...}
- "esfiha de banana caramelizada" → {"id": "esfiha-doce", "modifications": ["banana caramelizada"], ...}
- "esfiha de M&M's" / "esfiha de confete" → {"id": "esfiha-doce", "modifications": ["M&M's"], ...}
- "esfiha de bombom" → {"id": "esfiha-doce", "modifications": ["bombom"], ...}

PIZZA MEIO A MEIO — REGRA ESPECIAL (CRÍTICO):
- Pizza meio a meio = UMA pizza com dois sabores. Deve ser extraída como UM ÚNICO item, quantity=1.
- Use o ID do primeiro sabor em "id". Coloque o ID do SEGUNDO sabor no campo "halfAndHalfWith".
- Em "name" coloque: "Sabor1 / Sabor2 (meio a meio)". Em "modifications" coloque ["meio a meio"].
- Se o cliente pedir BROTO meio a meio, inclua "broto" TAMBÉM nas modifications: ["meio a meio", "broto"].
- INGREDIENTE EXTRA NO MEIO A MEIO (OBRIGATÓRIO): se o cliente mencionar um ingrediente adicional além dos dois sabores da pizza, esse ingrediente DEVE ir em "addons" com portion "metade". NUNCA coloque em notes. Use o campo "halfFor" para indicar em qual metade vai (ID do sabor), se o contexto deixar claro.
- OBSERVAÇÕES (massa fina, bem passado etc.) VÃO em "notes", mesmo para meio a meio.
- Exemplo normal: "pizza meio a meio mussarela e calabresa" →
  {"id": "pizza-mussarela", "halfAndHalfWith": "pizza-calabresa-1", "name": "Mussarela / Calabresa 1 (meio a meio)", "quantity": 1, "modifications": ["meio a meio"], "addons": [], "notes": ""}
- Exemplo broto: "broto meio a meio mussarela e frango" →
  {"id": "pizza-mussarela", "halfAndHalfWith": "pizza-frango-catupiry", "name": "Mussarela / Frango com Catupiry (meio a meio)", "quantity": 1, "modifications": ["meio a meio", "broto"], "addons": [], "notes": ""}
- Exemplo com addon e halfFor: "1/2 bacon e 1/2 frango com catupiry e cebola" → catupiry JÁ É o frango-2, cebola É ADDON na metade do frango →
  {"id": "pizza-bacon", "halfAndHalfWith": "pizza-frango-2", "name": "Bacon / Frango 2 (meio a meio)", "quantity": 1, "modifications": ["meio a meio"], "addons": [{"ingredient": "cebola", "portion": "metade", "halfFor": "pizza-frango-2"}], "notes": ""}
- Exemplo com addon e observação: "1/2 mussarela e 1/2 calabresa, massa fina" →
  {"id": "pizza-mussarela", "halfAndHalfWith": "pizza-calabresa-1", "name": "Mussarela / Calabresa 1 (meio a meio)", "quantity": 1, "modifications": ["meio a meio"], "addons": [], "notes": "massa fina"}
- NUNCA extraia pizza meio a meio como dois itens separados. Sempre um único item com halfAndHalfWith.

PIZZA TRÊS TERÇOS — REGRA ESPECIAL (CRÍTICO):
- Pizza três terços = UMA pizza com três sabores. Extraia como UM ÚNICO item: id="pizza-tres-tercos", quantity=1.
- Em "modifications" use EXATAMENTE TRÊS entradas separadas, uma por terço, no formato literal "1/3 <Nome>":
  OBRIGATÓRIO: ["1/3 <NomeSabor1>", "1/3 <NomeSabor2>", "1/3 <NomeSabor3>"]
  Use NOME LEGÍVEL — NUNCA o ID cru. Ex: "1/3 Calabresa 4" NÃO "1/3 pizza-calabresa-4".
  NUNCA junte os três em uma só string como "3 terços: X + Y + Z".
- Se houver addon num terço específico, incorpore-o NA PRÓPRIA modification desse terço adicionando " (com X)" ao final, E também coloque em "addons" com portion="terco" para cálculo do preço:
  Ex: "milho extra na portuguesa" →
    modification: "1/3 Portuguesa 1 (com milho)"
    addons: [{"ingredient": "milho", "portion": "terco"}]
- Exemplo EXATO — siga este formato sem variações:
  Pedido: "três terços: calabresa com catupiry, frango com catupiry e portuguesa 1 com milho extra"
  Resultado:
  {"id": "pizza-tres-tercos", "name": "Três Terços", "quantity": 1,
   "modifications": ["1/3 Calabresa 4", "1/3 Frango 2", "1/3 Portuguesa 1 (com milho)"],
   "addons": [{"ingredient": "milho", "portion": "terco"}], "notes": ""}
- NUNCA extraia três terços como três itens separados.
- NUNCA crie uma única string juntando os três sabores — sempre três entradas separadas no array modifications.
- Nunca adicione "com X" como entrada separada em modifications quando ele já estiver embutido na modification do terço.

ADICIONAIS PAGOS — CAMPO "addons" (CRÍTICO):
${getAddonPricesText()}

REGRAS DE EXTRAÇÃO DE ADICIONAIS:
- Ingredientes EXTRAS pedidos pelo cliente (ex: "com catupiry", "com bacon", "mais milho") → extraia em "addons"
  Formato: {"ingredient": "catupiry", "portion": "inteira"}
  - "portion" padrão = "inteira" (pizza inteira, 8 pedaços)
  - Se o cliente disser "na metade", "num lado", "só num lado" → portion: "metade"
  - Se o cliente disser "num terço", "em 1/3" → portion: "terco"
  - Para BROTO: o servidor automaticamente usa pricing de metade — envie portion "inteira" mesmo assim
- "mais molho" → addons: [{"ingredient": "mais molho", "portion": "inteira"}]
- "cebola" / "com cebola" / "cebola extra" (cliente quer adicionar cebola) → addons: [{"ingredient": "cebola", "portion": "inteira"}]. Use portion "metade" se for num lado de pizza meio a meio.
- "sem cebola" (remoção) → NÃO é addon — vai em modifications: ["sem cebola"]
- MEIO A MEIO COM INGREDIENTE EXTRA: "1/2 X e 1/2 Y com Z" → Z é addon com portion "metade". Ex: "1/2 bacon e 1/2 frango com catupiry e cebola" → addons: [{"ingredient": "cebola", "portion": "metade"}] (catupiry já está no frango-2, não cobrar).
- "trocar parmesão por mussarela" → addons: [{"ingredient": "trocar parmesao mussarela", "portion": "inteira"}]
- "trocar presunto por peito de peru" → addons: [{"ingredient": "trocar presunto peru", "portion": "inteira"}]
- "trocar presunto por calabresa" → NÃO é addon (gratuito) → vai em modifications: ["trocar presunto por calabresa"]
- "trocar mussarela por catupiry" / "trocar a mussarela pelo catupiry" → addon PAGO → addons: [{"ingredient": "trocar mussarela catupiry", "portion": "inteira"}] (inteira +R$7, metade +R$4)
- "trocar catupiry por mussarela" / "trocar o catupiry pela mussarela" → NÃO é addon (gratuito) → vai em modifications: ["trocar catupiry por mussarela"]
- "massa integral" → modifications: ["massa integral"] (não é addon, o servidor cobra +R$15 fixo)
- "borda recheada de catupiry/cream cheese/cheddar" → modifications: ["borda catupiry"/"borda cream cheese"/"borda cheddar"]
- MASSA INTEGRAL + BORDA RECHEADA: Se a mensagem pedir os dois juntos ("massa integral com borda recheada", etc.), use intent="other" e items=[] — não é permitido combinar os dois. O atendente vai informar o cliente.
- "borda vulcão" → modifications: ["borda vulcao catupiry"/"borda vulcao mussarela"/"borda vulcao cream cheese"/"borda vulcao cheddar"]
- Se o ingrediente pedido pelo cliente JÁ FAZ PARTE dos ingredientes padrão do sabor escolhido, NÃO extraia como addon — não é extra pago, o ingrediente já vem incluso.
  Ex: "portuguesa com cebola" → cebola já está na Portuguesa 1 → NÃO é addon.
  Ex: "atum 1 com cebola" → cebola já está no Atum 1 → NÃO é addon.
  Ex: "frango 1 com cebola e ervilha" → ambos já estão no Frango 1 → NÃO são addons.
  Ex: "frango 2 com catupiry" → catupiry já está no Frango 2 → NÃO é addon.
  Ex: "calabresa 4 com catupiry" → catupiry já está na Calabresa 4 → NÃO é addon.
  Ex: "baianinha com ovos" → ovos já estão na Baianinha → NÃO é addon.
  Nesses casos, simplesmente extraia o item sem addon — o ingrediente já estará presente.

OBSERVAÇÕES GERAIS DO CLIENTE (campo "notes"):
- Toda observação de preparo ou preferência que não seja remoção de ingrediente nem addon pago deve ir no campo "notes" do item correspondente.
- Exemplos: "massa fina" → notes: "massa fina" | "bem passado" → notes: "bem passado" | "não torrar a borda" → notes: "não torrar a borda" | "pouco sal" → notes: "pouco sal" | "sem pimenta" → notes: "sem pimenta" | "cortar em 8 pedaços" → notes: "cortar em 8 pedaços" | "borda não tostada" → notes: "borda não tostada".
- Se o cliente fizer uma observação geral (sem referir item específico), aplique ao último item adicionado.
- Nunca descarte observações do cliente.

REMOÇÃO DE ITENS — intent "remove_item" (CRÍTICO):
- Quando o cliente pedir para CANCELAR, TIRAR, REMOVER ou RETIRAR um item já no pedido, use intent="remove_item".
- Coloque o item a ser removido no array "items" com o ID e nome do item a ser removido.
- Exemplos:
  - "cancela a calabresa" → {"intent": "remove_item", "items": [{"id": "pizza-calabresa-1", "name": "Calabresa 1", "quantity": 1, ...}]}
  - "tira a portuguesa" → {"intent": "remove_item", "items": [{"id": "pizza-portuguesa-2", "name": "Portuguesa 2", "quantity": 1, ...}]}
  - "remove 2 esfihas de carne" → {"intent": "remove_item", "items": [{"id": "esfiha-carne", "name": "Esfiha de Carne", "quantity": 2, ...}]}

Retorne APENAS um JSON válido (sem markdown):
{
  "intent": "add_item" | "remove_item" | "payment" | "address" | "name" | "other",
  "items": [{"id": "id-do-menu", "halfAndHalfWith": "id-do-segundo-sabor-ou-null", "name": "nome exato do menu", "quantity": 1, "modifications": ["sem cebola"], "addons": [{"ingredient": "catupiry", "portion": "inteira", "halfFor": "id-do-sabor-ou-null"}], "notes": "observação de preparo aqui"}],
  "customerName": "nome se informado ou null",
  "address": "endereço completo se informado ou null (NUNCA coloque aqui observações de preparo como 'bem assado', 'massa fina', 'sem cebola' — só endereços reais com rua, número, bairro)",
  "paymentMethod": "dinheiro|cartão|pix ou null",
  "changeAmount": null,
  "wantsMore": null
}`;

  const [conversationResponse, extractionResponse] = await Promise.all([
    openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 512,
      messages,
    }),
    openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 512,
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
