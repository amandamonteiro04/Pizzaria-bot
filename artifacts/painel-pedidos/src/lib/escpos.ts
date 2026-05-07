const ESC = '\x1b';
const GS = '\x1d';

export const CMD_INIT = ESC + '@';
export const CMD_BOLD_ON = ESC + 'E\x01';
export const CMD_BOLD_OFF = ESC + 'E\x00';
export const CMD_ALIGN_LEFT = ESC + 'a\x00';
export const CMD_ALIGN_CENTER = ESC + 'a\x01';
export const CMD_SIZE_NORMAL = GS + '!\x00';
export const CMD_SIZE_2H = GS + '!\x01';
export const CMD_SIZE_2X = GS + '!\x11';
export const CMD_FEED_4 = ESC + 'd\x05';
export const CMD_CUT = GS + 'V\x41\x00';

export const WIDTH_58MM = 32;
export const WIDTH_80MM = 48;

function stripAccents(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x00-\x7F]/g, '?');
}

function divider(width: number, char = '-'): string {
  return char.repeat(width);
}

function centerPad(text: string, width: number): string {
  const t = stripAccents(text).slice(0, width);
  const pad = Math.max(0, Math.floor((width - t.length) / 2));
  return ' '.repeat(pad) + t;
}

function leftRight(left: string, right: string, width: number): string {
  const l = stripAccents(left);
  const r = stripAccents(right);
  const gap = width - l.length - r.length;
  if (gap <= 0) return l.slice(0, width - r.length - 1) + ' ' + r;
  return l + ' '.repeat(gap) + r;
}

function wrapLine(text: string, maxWidth: number): string[] {
  const norm = stripAccents(text);
  if (norm.length <= maxWidth) return [norm];
  const lines: string[] = [];
  let remaining = norm;
  while (remaining.length > 0) {
    if (remaining.length <= maxWidth) { lines.push(remaining); break; }
    let cut = remaining.lastIndexOf(' ', maxWidth);
    if (cut <= 0) cut = maxWidth;
    lines.push(remaining.slice(0, cut));
    remaining = remaining.slice(cut).trimStart();
  }
  return lines;
}

function fmtMoney(cents: number): string {
  return 'R$ ' + (cents / 100).toFixed(2).replace('.', ',');
}

export type ReceiptOrder = {
  id: number;
  customerName: string | null;
  customerPhone: string | null;
  address: string | null;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    modifications?: string[];
    notes?: string;
  }>;
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string | null;
  notes: string | null;
  createdAt: string | null;
};

export function buildReceipt(order: ReceiptOrder, width: number = WIDTH_58MM): string {
  const parts: string[] = [];
  const add = (s: string) => parts.push(s);
  const nl = '\n';

  const d = order.createdAt ? new Date(order.createdAt) : new Date();
  const dateStr = d.toLocaleDateString('pt-BR');
  const timeStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  add(CMD_INIT);
  add(CMD_ALIGN_CENTER);

  add(divider(width, '=') + nl);
  add(CMD_BOLD_ON + CMD_SIZE_2H);
  add('PEDIDO #' + order.id + nl);
  add(CMD_SIZE_NORMAL + CMD_BOLD_OFF);
  add(dateStr + '  ' + timeStr + nl);
  add(divider(width, '=') + nl);
  add(nl);

  add(CMD_ALIGN_LEFT);

  if (order.customerName) {
    const label = 'CLIENTE: ';
    const nameLines = wrapLine(label + order.customerName, width);
    nameLines.forEach((l, i) => add((i > 0 ? ' '.repeat(label.length) : '') + l + nl));
  }
  if (order.customerPhone) {
    add('FONE:    ' + stripAccents(order.customerPhone).slice(0, width - 9) + nl);
  }
  if (order.address) {
    const label = 'END:     ';
    const indent = ' '.repeat(label.length);
    const firstWidth = width;
    const contWidth = width - label.length;
    const addrNorm = stripAccents(order.address);
    const firstLine = label + addrNorm.slice(0, firstWidth - label.length);
    let remaining = addrNorm.slice(firstWidth - label.length).trimStart();
    add(firstLine + nl);
    while (remaining.length > 0) {
      const chunk = remaining.slice(0, contWidth);
      add(indent + chunk + nl);
      remaining = remaining.slice(contWidth).trimStart();
    }
  }

  add(nl);
  add(divider(width) + nl);
  add(CMD_BOLD_ON + 'ITENS DO PEDIDO:' + nl + CMD_BOLD_OFF);
  add(divider(width) + nl);

  for (const item of order.items) {
    const total = fmtMoney(item.unitPrice * item.quantity);
    const nameStr = stripAccents(item.quantity + 'x ' + item.name);
    const gap = width - nameStr.length - total.length;
    const itemLine = gap > 0
      ? nameStr + ' '.repeat(gap) + total
      : nameStr.slice(0, width - total.length - 1) + ' ' + total;
    add(CMD_BOLD_ON + itemLine + CMD_BOLD_OFF + nl);

    if (item.modifications && item.modifications.length > 0) {
      for (const mod of item.modifications) {
        const modLines = wrapLine(mod, width - 4);
        modLines.forEach((l, i) => {
          add('  ' + (i === 0 ? '* ' : '  ') + l + nl);
        });
      }
    }

    if (item.notes) {
      const noteLines = wrapLine('Obs: ' + item.notes, width - 2);
      noteLines.forEach((l, i) => {
        add('  ' + (i === 0 ? '' : '     ') + l + nl);
      });
    }
  }

  add(divider(width) + nl);
  add(leftRight('Subtotal:', fmtMoney(order.subtotal), width) + nl);
  add(leftRight('Entrega:', fmtMoney(order.deliveryFee), width) + nl);
  add(divider(width) + nl);
  add(CMD_BOLD_ON + leftRight('** TOTAL:', fmtMoney(order.total) + ' **', width) + CMD_BOLD_OFF + nl);
  add(divider(width) + nl);

  if (order.paymentMethod) {
    add(CMD_BOLD_ON + 'PAGAMENTO: ' + stripAccents(order.paymentMethod).toUpperCase() + CMD_BOLD_OFF + nl);
  }

  if (order.notes) {
    add(nl + 'OBSERVACOES:' + nl);
    wrapLine(order.notes, width).forEach(l => add(l + nl));
  }

  add(nl);
  add(CMD_ALIGN_CENTER);
  add(divider(width, '=') + nl);
  add('Obrigado pela preferencia!' + nl);
  add(divider(width, '=') + nl);

  add(CMD_FEED_4);
  add(CMD_CUT);

  return parts.join('');
}
