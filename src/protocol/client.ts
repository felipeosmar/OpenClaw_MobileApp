import {
  parseFrame,
  createResponse,
  serializeFrame,
  type OcFrame,
  type OcRequest,
} from './framing';
import { generateKeypair, type Keypair } from './crypto';
import { getKeypair, setKeypair } from './storage';
import { performHandshake } from './handshake';
import { RECONNECT_MIN_MS, RECONNECT_MAX_MS } from '../config/constants';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';
export type StateListener = (state: ConnectionState) => void;
export type InvokeHandler = (
  command: string,
  params: Record<string, unknown>,
) => Promise<{ ok: true; payload: unknown } | { ok: false; error: { code: string; message: string } }>;
export type LogListener = (msg: string) => void;

export class GatewayClient {
  private ws: WebSocket | null = null;
  private _state: ConnectionState = 'disconnected';
  private stateListeners: StateListener[] = [];
  private logListeners: LogListener[] = [];
  private invokeHandler: InvokeHandler | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private backoff = RECONNECT_MIN_MS;
  private host = '';
  private intentionalClose = false;
  private keypair: Keypair | null = null;

  get state(): ConnectionState {
    return this._state;
  }

  onStateChange(listener: StateListener): () => void {
    this.stateListeners.push(listener);
    return () => {
      this.stateListeners = this.stateListeners.filter((l) => l !== listener);
    };
  }

  onLog(listener: LogListener): () => void {
    this.logListeners.push(listener);
    return () => {
      this.logListeners = this.logListeners.filter((l) => l !== listener);
    };
  }

  onInvoke(handler: InvokeHandler): void {
    this.invokeHandler = handler;
  }

  private setState(state: ConnectionState): void {
    this._state = state;
    for (const l of this.stateListeners) {
      try { l(state); } catch {}
    }
  }

  private log(msg: string): void {
    for (const l of this.logListeners) {
      try { l(msg); } catch {}
    }
  }

  async connect(host: string): Promise<void> {
    this.host = host;
    this.intentionalClose = false;

    // Ensure keypair
    if (!this.keypair) {
      this.keypair = await getKeypair();
      if (!this.keypair) {
        this.keypair = generateKeypair();
        await setKeypair(this.keypair);
        this.log('Keypair gerado');
      }
    }

    this.doConnect();
  }

  private doConnect(): void {
    if (this.intentionalClose) { return; }

    if (!this.host || this.host.trim() === '') {
      this.log('Erro: host do Gateway está vazio. Configure na tela de Setup.');
      this.setState('error');
      return;
    }

    const url = `ws://${this.host}`;
    this.setState('connecting');
    this.log(`Conectando a ${url}...`);

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.log('WebSocket aberto, aguardando challenge...');
        this.doHandshake(ws);
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ws.onclose = () => {
        if (this._state === 'connected') {
          this.log('Conexão perdida');
        }
        this.setState('disconnected');
        if (!this.intentionalClose) {
          this.scheduleReconnect();
        }
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ws.onerror = (e: any) => {
        const msg = e?.message || 'WebSocket error';
        this.log(`Erro: ${msg}`);
        this.setState('error');
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ws.onmessage = (event: any) => {
        this.handleMessage(
          typeof event.data === 'string' ? event.data : String(event.data),
        );
      };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      this.log(`Erro ao conectar: ${msg}`);
      this.setState('error');
      this.scheduleReconnect();
    }
  }

  private async doHandshake(ws: WebSocket): Promise<void> {
    // Handshake installs its own temporary message listener via waitForFrame.
    // We need to temporarily remove our onmessage to avoid conflicts.
    // Actually, handshake uses addEventListener, so it's fine - both can coexist.
    // But we need to NOT process handshake frames in handleMessage.
    // Simple approach: set a flag.
    const result = await performHandshake(ws, this.keypair!);
    if (result.success) {
      this.log(`Handshake OK${result.deviceToken ? ` (token: ${result.deviceToken.slice(0, 8)}...)` : ''}`);
      this.setState('connected');
      this.backoff = RECONNECT_MIN_MS;
    } else {
      this.log(`Handshake falhou: ${result.error}`);
      this.setState('error');
      ws.close();
    }
  }

  private handleMessage(data: string): void {
    try {
      const frame = parseFrame(data);

      // Handle node.invoke requests
      if (frame.type === 'req') {
        const req = frame as OcRequest;
        if (req.method === 'node.invoke' && this.invokeHandler) {
          const { command, params } = (req.params || {}) as {
            command: string;
            params: Record<string, unknown>;
          };
          this.log(`Invoke: ${command}`);
          this.invokeHandler(command, params || {}).then((result) => {
            if (result.ok) {
              this.sendResponse(req.id, true, result.payload);
            } else {
              this.sendResponse(req.id, false, result.error);
            }
          }).catch((e: unknown) => {
            const msg = e instanceof Error ? e.message : String(e);
            this.sendResponse(req.id, false, { code: 'INTERNAL_ERROR', message: msg });
          });
        } else if (req.method === 'ping') {
          // Respond to heartbeat pings
          this.sendResponse(req.id, true, { pong: true });
        }
      }
    } catch {
      // Ignore frames we can't parse (could be handshake frames)
    }
  }

  sendResponse(id: string, ok: boolean, data?: unknown): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) { return; }
    const frame = ok
      ? createResponse(id, true, data)
      : createResponse(id, false, data as { code: string; message: string });
    this.ws.send(serializeFrame(frame));
  }

  private scheduleReconnect(): void {
    if (this.intentionalClose || this.reconnectTimer) { return; }
    this.log(`Reconectando em ${this.backoff / 1000}s...`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.doConnect();
    }, this.backoff);
    this.backoff = Math.min(this.backoff * 2, RECONNECT_MAX_MS);
  }

  reconnect(): void {
    if (this._state === 'connected' || this._state === 'connecting') { return; }
    this.backoff = RECONNECT_MIN_MS;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.doConnect();
  }

  disconnect(): void {
    this.intentionalClose = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.setState('disconnected');
    this.log('Desconectado');
  }
}

// Singleton
export const gatewayClient = new GatewayClient();
