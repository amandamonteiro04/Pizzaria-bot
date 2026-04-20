# Delivery Express - Sistema de Automação WhatsApp

## Overview

Sistema completo de automação de pedidos via WhatsApp com IA, cálculo de taxa de entrega por quilometragem, e impressão térmica automática.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: OpenAI gpt-5.2 via Replit AI Integrations
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **Frontend**: React + Vite (Painel de Pedidos)

## Artifacts

- `artifacts/api-server` — Backend principal (Express 5)
- `artifacts/painel-pedidos` — Painel web de pedidos em tempo real

## Key Features

- Bot de WhatsApp com IA que entende linguagem natural
- Cardápio extenso com modificações de ingredientes (remoções gratuitas)
- Adicionais pagos com tabela de preços por porção (inteira / metade / terço / broto)
- Tamanho broto = 75% do preço da pizza inteira (arredondado pra cima)
- Pizza meio a meio usa o preço do sabor mais caro
- Cálculo de taxa de entrega via geocoding (Nominatim/OpenStreetMap)
- Impressão na impressora térmica (ESC/POS via lp/lpr)
- Painel web em tempo real com simulador de WhatsApp
- Persistência de pedidos em PostgreSQL

## Store Info

- **Endereço**: Rua Maria Zintl, 207 - Guarulhos - SP
- **Coordenadas base**: lat -23.4628, lng -46.5332

## Key Endpoints

- `POST /api/whatsapp/webhook` — Recebe mensagens WhatsApp `{ phone, message, name? }` → `{ reply }`
- `GET /api/dashboard/orders` — Lista pedidos
- `GET /api/dashboard/stats` — Estatísticas do dia
- `PATCH /api/dashboard/orders/:id/status` — Atualiza status do pedido
- `POST /api/whatsapp/orders/:id/print` — Reimprimir pedido

## Delivery Rates

Taxa calculada por faixa de distância a partir da pizzaria (coordenadas: -23.4475706, -46.5244237).
Faixas de 0,5 km: 1 km=R$5, 1,5 km=R$6, 2 km=R$7, ..., 5 km=R$13 (teto).

## Addon Pricing (adicionais pagos)

Calculados em `artifacts/api-server/src/lib/menu.ts` → `calculateAddonPrice()`.
A IA extrai addons no campo `addons: [{ingredient, portion}]`.
O servidor calcula o preço conforme porção e se é broto (broto usa preço de "metade"):

| Ingrediente            | Inteira | Metade | Terço |
|------------------------|---------|--------|-------|
| Mussarela              | R$11    | R$6    | R$4   |
| Catupiry               | R$12    | R$6    | R$5   |
| Parmesão / Provolone   | R$8     | R$5    | R$4   |
| Bacon                  | R$11    | R$6    | R$4   |
| Milho / Alho / Batata / Ovo | R$9 | R$5   | R$3   |
| Peperoni / Gorgonzola  | R$14    | R$8    | R$6   |
| Champignon             | R$9     | R$5    | R$4   |
| Palmito                | R$11    | R$6    | R$4   |
| Mussarela de Búfala    | R$20    | R$12   | R$8   |
| Mais molho             | R$1     | R$1    | R$1   |
| Cebola extra           | R$2     | R$1    | R$1   |
| Trocar parmesão→mussarela | R$8  | R$5    | R$4   |
| Trocar presunto→peito de peru | R$10 | R$6 | R$6  |

Adicionais fixos (não variam por porção):
- Massa integral: +R$15 (só pizza grande, não combina com borda recheada)
- Borda recheada (catupiry/cream cheese/cheddar): +R$16
- Borda Vulcão (catupiry/cream cheese/cheddar): +R$22
- Borda Vulcão mussarela: +R$25

## WhatsApp Integration

O sistema expõe um webhook REST. Compatível com:
- WhatsApp Business API (Meta)
- Evolution API
- Baileys
- WPPConnect
- Z-API, UltraMsg, etc.

## Commands

- `pnpm run typecheck` — typecheck completo
- `pnpm run build` — build todos os packages
- `pnpm --filter @workspace/db run push` — push DB schema
- `pnpm --filter @workspace/api-server run dev` — servidor API local

## Printer Config

Defina a variável de ambiente `PRINTER_NAME` com o nome da impressora térmica (ex: `ThermalPrinter`).
Se não configurada, o comprovante é salvo em `/tmp/order_<id>_<ts>.txt`.
