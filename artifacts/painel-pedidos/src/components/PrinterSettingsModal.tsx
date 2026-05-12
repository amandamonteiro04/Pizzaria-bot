import { useState, useEffect } from "react";
import { qzManager, loadSettings, saveSettings, type PrinterSettings, type PaperWidth } from "../lib/qz";

type Props = {
  open: boolean;
  onClose: () => void;
  settings: PrinterSettings;
  onSettingsChange: (s: PrinterSettings) => void;
};

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export function PrinterSettingsModal({ open, onClose, settings, onSettingsChange }: Props) {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [statusMsg, setStatusMsg] = useState('');
  const [printers, setPrinters] = useState<string[]>([]);
  const [loadingPrinters, setLoadingPrinters] = useState(false);
  const [local, setLocal] = useState<PrinterSettings>(settings);
  const [testMsg, setTestMsg] = useState('');

  useEffect(() => {
    setLocal(settings);
  }, [settings]);

  useEffect(() => {
    if (!open) return;
    setStatus(qzManager.isConnected() ? 'connected' : 'disconnected');
    if (qzManager.isConnected()) loadPrinters();
  }, [open]);

  const loadPrinters = async () => {
    setLoadingPrinters(true);
    try {
      const list = await qzManager.getPrinters();
      setPrinters(list);
    } catch (_) {
      setPrinters([]);
    } finally {
      setLoadingPrinters(false);
    }
  };

  const handleConnect = async () => {
    if (!qzManager.isAvailable()) {
      setStatus('error');
      setStatusMsg('QZ Tray não encontrado. Certifique-se de que o QZ Tray está instalado e rodando.');
      return;
    }
    setStatus('connecting');
    setStatusMsg('');
    try {
      await qzManager.connect();
      setStatus('connected');
      setStatusMsg('');
      await loadPrinters();
    } catch (e) {
      setStatus('error');
      setStatusMsg(e instanceof Error ? e.message : 'Falha ao conectar com QZ Tray');
    }
  };

  const handleDisconnect = async () => {
    await qzManager.disconnect();
    setStatus('disconnected');
    setPrinters([]);
  };

  const update = (patch: Partial<PrinterSettings>) => {
    setLocal(prev => ({ ...prev, ...patch }));
  };

  const handleSave = () => {
    saveSettings(local);
    onSettingsChange(local);
    onClose();
  };

  const handleTestPrint = async () => {
    if (!local.printerName) { setTestMsg('Selecione uma impressora primeiro.'); return; }
    setTestMsg('Imprimindo teste...');
    try {
      const { buildReceipt, WIDTH_58MM, WIDTH_80MM } = await import('../lib/escpos');
      const width = local.paperWidth === '58mm' ? WIDTH_58MM : WIDTH_80MM;
      const testOrder = {
        id: 999,
        customerName: 'Teste Impressora',
        customerPhone: '(11) 99999-8888',
        address: 'Rua das Flores, 100 - Guarulhos SP',
        items: [
          {
            name: 'Pizza Calabresa Grande',
            quantity: 1,
            unitPrice: 5200,
            modifications: ['Sem cebola', 'Com catupiry extra'],
            notes: 'Bem assada',
          },
          {
            name: 'Coca-Cola 2L',
            quantity: 2,
            unitPrice: 1000,
          },
        ],
        subtotal: 7200,
        deliveryFee: 500,
        total: 7700,
        paymentMethod: 'Pix',
        notes: null,
        createdAt: new Date().toISOString(),
      };
      const receipt = buildReceipt(testOrder, width);
      for (let i = 0; i < local.copies; i++) {
        await qzManager.print(local.printerName, receipt);
      }
      setTestMsg(`✓ Teste enviado (${local.copies} via${local.copies > 1 ? 's' : ''})`);
    } catch (e) {
      setTestMsg('Erro: ' + (e instanceof Error ? e.message : String(e)));
    }
    setTimeout(() => setTestMsg(''), 5000);
  };

  if (!open) return null;

  const statusDot: Record<ConnectionStatus, string> = {
    disconnected: 'bg-gray-400',
    connecting: 'bg-yellow-400 animate-pulse',
    connected: 'bg-green-500',
    error: 'bg-red-500',
  };

  const statusLabel: Record<ConnectionStatus, string> = {
    disconnected: 'Desconectado',
    connecting: 'Conectando...',
    connected: 'Conectado',
    error: 'Erro',
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="bg-orange-500 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <span className="text-xl">🖨️</span>
            <div>
              <div className="font-bold text-lg leading-none">Configuração de Impressão</div>
              <div className="text-orange-100 text-xs mt-0.5">QZ Tray · ESC/POS</div>
            </div>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white text-2xl leading-none">×</button>
        </div>

        <div className="p-6 space-y-5">
          {/* QZ Tray status */}
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Status do QZ Tray</div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 flex-1">
                <div className={`w-3 h-3 rounded-full shrink-0 ${statusDot[status]}`} />
                <span className="text-sm font-medium text-gray-700">{statusLabel[status]}</span>
              </div>
              {status !== 'connected' ? (
                <button
                  onClick={handleConnect}
                  disabled={status === 'connecting'}
                  className="text-sm px-4 py-1.5 rounded-lg bg-orange-500 text-white font-medium hover:bg-orange-600 disabled:opacity-50 transition-colors"
                >
                  {status === 'connecting' ? 'Conectando...' : 'Conectar'}
                </button>
              ) : (
                <button
                  onClick={handleDisconnect}
                  className="text-sm px-4 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Desconectar
                </button>
              )}
            </div>
            {statusMsg && (
              <div className="mt-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {statusMsg}
              </div>
            )}
            {status === 'error' && (
              <div className="mt-2 text-xs bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 space-y-2">
                <div className="font-semibold text-amber-800">Verifique os seguintes pontos:</div>
                <ol className="space-y-1.5 text-amber-700 list-none">
                  <li className="flex gap-1.5"><span className="font-bold shrink-0">1.</span>O QZ Tray está rodando? Procure o ícone <strong>QZ</strong> na bandeja do sistema (perto do relógio).</li>
                  <li className="flex gap-1.5"><span className="font-bold shrink-0">2.</span>Após clicar Conectar, <strong>olhe a bandeja do sistema</strong> — o QZ Tray mostra uma notificação pedindo autorização. Clique em <strong>"Allow"</strong> (Permitir) lá.</li>
                  <li className="flex gap-1.5"><span className="font-bold shrink-0">3.</span>Se o ícone do QZ Tray estiver na bandeja, clique com botão direito → <strong>Allow All Requests</strong> ou <strong>Site Manager</strong> → adicione este site.</li>
                </ol>
              </div>
            )}
            {status === 'connecting' && (
              <div className="mt-2 text-xs bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                Aguarde... Se o QZ Tray mostrar um popup de autorização na bandeja do sistema (perto do relógio), clique em <strong>Allow</strong>.
              </div>
            )}
            {status === 'disconnected' && !statusMsg && (
              <div className="mt-2 text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                Certifique-se de que o QZ Tray está aberto e rodando na bandeja do sistema antes de conectar.
              </div>
            )}
          </div>

          {/* Printer selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Impressora</div>
              {status === 'connected' && (
                <button
                  onClick={loadPrinters}
                  disabled={loadingPrinters}
                  className="text-xs text-orange-600 hover:text-orange-700 font-medium"
                >
                  {loadingPrinters ? 'Carregando...' : '🔄 Atualizar'}
                </button>
              )}
            </div>
            {status === 'connected' && printers.length > 0 ? (
              <select
                value={local.printerName}
                onChange={e => update({ printerName: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-300"
              >
                <option value="">— Selecione a impressora —</option>
                {printers.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            ) : (
              <input
                value={local.printerName}
                onChange={e => update({ printerName: e.target.value })}
                placeholder={status === 'connected' ? 'Nenhuma impressora encontrada' : 'Conecte o QZ Tray para listar'}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-300"
              />
            )}
          </div>

          {/* Paper width */}
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Largura do papel</div>
            <div className="flex gap-2">
              {(['58mm', '80mm'] as PaperWidth[]).map(w => (
                <button
                  key={w}
                  onClick={() => update({ paperWidth: w })}
                  className={`flex-1 py-2 rounded-xl border-2 text-sm font-semibold transition-colors ${
                    local.paperWidth === w
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Copies */}
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Cópias por pedido</div>
            <div className="flex gap-2">
              {[1, 2, 3].map(n => (
                <button
                  key={n}
                  onClick={() => update({ copies: n })}
                  className={`w-12 py-2 rounded-xl border-2 text-sm font-bold transition-colors ${
                    local.copies === n
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Auto print */}
          <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 border border-gray-200">
            <div>
              <div className="text-sm font-semibold text-gray-800">Auto-imprimir novos pedidos</div>
              <div className="text-xs text-gray-500 mt-0.5">Imprime automaticamente ao chegar novo pedido</div>
            </div>
            <button
              onClick={() => update({ autoPrint: !local.autoPrint })}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${local.autoPrint ? 'bg-orange-500' : 'bg-gray-300'}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${local.autoPrint ? 'translate-x-5' : ''}`}
              />
            </button>
          </div>

          {/* Test print */}
          {testMsg && (
            <div className={`text-sm rounded-lg px-3 py-2 border ${testMsg.startsWith('✓') ? 'bg-green-50 text-green-700 border-green-200' : testMsg.startsWith('Erro') ? 'bg-red-50 text-red-700 border-red-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
              {testMsg}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleTestPrint}
              disabled={!qzManager.isConnected() || !local.printerName}
              className="flex-1 py-2.5 rounded-xl border border-orange-300 text-orange-600 font-semibold text-sm hover:bg-orange-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              🖨 Imprimir teste
            </button>
            <button
              onClick={handleSave}
              className="flex-1 py-2.5 rounded-xl bg-orange-500 text-white font-semibold text-sm hover:bg-orange-600 transition-colors"
            >
              Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
