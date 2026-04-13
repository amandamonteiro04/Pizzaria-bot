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
- Cardápio extenso com modificações de ingredientes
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

| Distância | Taxa |
|-----------|------|
| Até 2 km  | R$ 3,00 |
| Até 4 km  | R$ 5,00 |
| Até 6 km  | R$ 7,00 |
| Até 8 km  | R$ 9,00 |
| Até 10 km | R$ 12,00 |
| Até 15 km | R$ 15,00 |
| Até 20 km | R$ 20,00 |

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
