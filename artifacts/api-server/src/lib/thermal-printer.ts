import { logger } from "./logger";
import type { OrderItem } from "@workspace/db";

export type PrintOrder = {
  id: number;
  customerName: string | null;
  customerPhone: string | null;
  address: string | null;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string | null;
  notes: string | null;
  createdAt: Date | null;
};

function center(text: string, width = 32): string {
  const pad = Math.max(0, Math.floor((width - text.length) / 2));
  return " ".repeat(pad) + text;
}

function leftRight(left: string, right: string, width = 32): string {
  const gap = width - left.length - right.length;
  if (gap <= 0) return left + " " + right;
  return left + " ".repeat(gap) + right;
}

function divider(width = 32, char = "-"): string {
  return char.repeat(width);
}

export function formatReceiptText(order: PrintOrder): string {
  const lines: string[] = [];
  const now = order.createdAt ? new Date(order.createdAt) : new Date();
  const dateStr = now.toLocaleDateString("pt-BR");
  const timeStr = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  lines.push(divider(32, "="));
  lines.push(center("PEDIDO #" + order.id));
  lines.push(center(dateStr + "  " + timeStr));
  lines.push(divider(32, "="));
  lines.push("");

  if (order.customerName) {
    lines.push("CLIENTE: " + order.customerName);
  }
  if (order.customerPhone) {
    lines.push("FONE:    " + order.customerPhone);
  }
  if (order.address) {
    lines.push("END:     " + order.address);
  }

  lines.push("");
  lines.push(divider());
  lines.push("ITENS DO PEDIDO:");
  lines.push(divider());

  for (const item of order.items) {
    const unitPrice = `R$ ${(item.unitPrice / 100).toFixed(2).replace(".", ",")}`;
    const total = `R$ ${((item.unitPrice * item.quantity) / 100).toFixed(2).replace(".", ",")}`;
    lines.push(leftRight(`${item.quantity}x ${item.name}`, total));
    if (item.modifications && item.modifications.length > 0) {
      for (const mod of item.modifications) {
        lines.push(`   * ${mod}`);
      }
    }
    if (item.notes) {
      lines.push(`   Obs: ${item.notes}`);
    }
  }

  lines.push(divider());
  const subtotalStr = `R$ ${(order.subtotal / 100).toFixed(2).replace(".", ",")}`;
  const feeStr = `R$ ${(order.deliveryFee / 100).toFixed(2).replace(".", ",")}`;
  const totalStr = `R$ ${(order.total / 100).toFixed(2).replace(".", ",")}`;

  lines.push(leftRight("Subtotal:", subtotalStr));
  lines.push(leftRight("Entrega:", feeStr));
  lines.push(divider());
  lines.push(leftRight("TOTAL:", totalStr));
  lines.push(divider());

  if (order.paymentMethod) {
    lines.push("PAGAMENTO: " + order.paymentMethod.toUpperCase());
  }

  if (order.notes) {
    lines.push("");
    lines.push("OBSERVACOES:");
    lines.push(order.notes);
  }

  lines.push("");
  lines.push(divider(32, "="));
  lines.push(center("Obrigado pela preferencia!"));
  lines.push(divider(32, "="));
  lines.push("");
  lines.push("");
  lines.push("");

  return lines.join("\n");
}

export async function printOrder(order: PrintOrder): Promise<{ success: boolean; message: string; receiptText: string }> {
  const receiptText = formatReceiptText(order);

  try {
    const { exec } = await import("child_process");
    const { promisify } = await import("util");
    const execAsync = promisify(exec);

    const printerName = process.env["PRINTER_NAME"] ?? "ThermalPrinter";
    const escapedText = receiptText.replace(/'/g, "'\\''");

    let printed = false;

    if (process.platform === "linux" || process.platform === "darwin") {
      try {
        await execAsync(`echo '${escapedText}' | lp -d "${printerName}" -o raw`);
        printed = true;
        logger.info({ orderId: order.id, printer: printerName }, "Order printed via lp");
      } catch (e1) {
        try {
          await execAsync(`echo '${escapedText}' | lpr -P "${printerName}" -o raw`);
          printed = true;
          logger.info({ orderId: order.id, printer: printerName }, "Order printed via lpr");
        } catch (e2) {
          logger.warn({ orderId: order.id }, "Could not print to thermal printer, saving to file");
        }
      }
    }

    if (!printed) {
      const { writeFile } = await import("fs/promises");
      const { join } = await import("path");
      const filename = join("/tmp", `order_${order.id}_${Date.now()}.txt`);
      await writeFile(filename, receiptText, "utf-8");
      logger.info({ orderId: order.id, filename }, "Order saved to file (printer not available)");
      return {
        success: true,
        message: `Pedido salvo em ${filename} (impressora não disponível)`,
        receiptText,
      };
    }

    return {
      success: true,
      message: "Pedido enviado para impressão com sucesso!",
      receiptText,
    };
  } catch (err) {
    logger.error({ err, orderId: order.id }, "Error printing order");
    return {
      success: false,
      message: "Erro ao imprimir pedido",
      receiptText,
    };
  }
}
