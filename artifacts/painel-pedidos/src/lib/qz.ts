export type PaperWidth = '58mm' | '80mm';

export type PrinterSettings = {
  printerName: string;
  paperWidth: PaperWidth;
  autoPrint: boolean;
  copies: number;
};

const SETTINGS_KEY = 'thermal_printer_settings';

export function loadSettings(): PrinterSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PrinterSettings>;
      return {
        printerName: parsed.printerName ?? '',
        paperWidth: parsed.paperWidth ?? '80mm',
        autoPrint: parsed.autoPrint ?? false,
        copies: parsed.copies ?? 2,
      };
    }
  } catch (_) {}
  return { printerName: '', paperWidth: '80mm', autoPrint: false, copies: 2 };
}

export function saveSettings(settings: PrinterSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

interface QzWebsocket {
  connect(opts?: object): Promise<void>;
  disconnect(): Promise<void>;
  isActive(): boolean;
}

interface QzPrinters {
  find(name?: string): Promise<string | string[]>;
}

interface QzConfig {
  [key: string]: unknown;
}

interface QzData {
  type: string;
  format?: string;
  data: string;
  options?: object;
}

interface QzSecurity {
  setCertificatePromise(fn: (resolve: (cert: string) => void, reject: (err: Error) => void) => void): void;
  setSignatureAlgorithm(alg: string): void;
  setSignaturePromise(fn: (toSign: string) => (resolve: (sig: string) => void, reject: (err: Error) => void) => void): void;
}

interface QzTray {
  websocket: QzWebsocket;
  printers: QzPrinters;
  security: QzSecurity;
  configs: {
    create(printer: string, opts?: object): QzConfig;
  };
  print(config: QzConfig, data: QzData[]): Promise<void>;
}

declare global {
  interface Window {
    qz?: QzTray;
  }
}

function getQz(): QzTray | null {
  return window.qz ?? null;
}

function setupSecurity(qz: QzTray) {
  // Unsigned mode: resolve with empty string so QZ Tray prompts the user to allow
  qz.security.setCertificatePromise((resolve) => {
    resolve('');
  });
  qz.security.setSignatureAlgorithm('SHA512');
  qz.security.setSignaturePromise(() => (resolve) => {
    resolve('');
  });
}

class QzManager {
  private _connected = false;

  isAvailable(): boolean {
    return !!getQz();
  }

  isConnected(): boolean {
    const qz = getQz();
    if (!qz) return false;
    try {
      return qz.websocket.isActive();
    } catch (_) {
      return false;
    }
  }

  async connect(): Promise<void> {
    const qz = getQz();
    if (!qz) throw new Error('QZ Tray não está disponível. Verifique se o script foi carregado.');
    if (qz.websocket.isActive()) return;

    try {
      setupSecurity(qz);
    } catch (_) {}

    // Always connect via insecure WebSocket (ws://localhost:8182).
    // Chrome and Firefox both exempt localhost from mixed-content restrictions,
    // so ws://localhost works even when the page is served over HTTPS.
    // This avoids TLS/certificate issues with QZ Tray's self-signed cert on port 8181.
    // When connected with an unsigned cert (empty string), QZ Tray shows an
    // authorization prompt in the SYSTEM TRAY (not the browser) — user must click Allow there.
    await qz.websocket.connect({
      host: 'localhost',
      port: { secure: [8181, 8282], insecure: [8182, 8283] },
      usingSecure: false,
    });
    this._connected = true;
  }

  async disconnect(): Promise<void> {
    const qz = getQz();
    if (!qz || !qz.websocket.isActive()) return;
    await qz.websocket.disconnect();
    this._connected = false;
  }

  async getPrinters(): Promise<string[]> {
    const qz = getQz();
    if (!qz || !qz.websocket.isActive()) return [];
    const result = await qz.printers.find();
    if (Array.isArray(result)) return result;
    if (typeof result === 'string') return [result];
    return [];
  }

  async print(printerName: string, escposData: string): Promise<void> {
    const qz = getQz();
    if (!qz) throw new Error('QZ Tray não disponível');
    if (!qz.websocket.isActive()) throw new Error('QZ Tray não conectado');

    const config = qz.configs.create(printerName, { encoding: 'ISO-8859-1' });
    await qz.print(config, [{ type: 'raw', format: 'command', data: escposData }]);
  }
}

export const qzManager = new QzManager();
