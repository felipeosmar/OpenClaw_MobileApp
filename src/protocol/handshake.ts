import {
  parseFrame,
  createRequest,
  serializeFrame,
  type OcFrame,
  type OcEvent,
  type OcResponse,
} from './framing';
import { signPayload, buildAuthPayload, type Keypair } from './crypto';
import { getDeviceToken, setDeviceToken, getDeviceId, setDeviceId } from './storage';
import {
  APP_VERSION,
  APP_ID,
  PROTOCOL_VERSION,
  NODE_CAPS,
  NODE_COMMANDS,
} from '../config/constants';
import { v4 as uuidv4 } from 'uuid';

export interface HandshakeResult {
  success: boolean;
  deviceToken?: string;
  error?: string;
}

async function ensureDeviceId(): Promise<string> {
  let id = await getDeviceId();
  if (!id) {
    id = uuidv4();
    await setDeviceId(id);
  }
  return id;
}

/**
 * Wait for a specific frame from the WebSocket.
 * Returns a cleanup function if needed.
 */
function waitForFrame(
  ws: WebSocket,
  predicate: (frame: OcFrame) => boolean,
  timeoutMs: number = 10000,
): Promise<OcFrame> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.removeEventListener('message', handler);
      reject(new Error('Handshake timeout'));
    }, timeoutMs);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    function handler(event: any) {
      try {
        const raw = typeof event.data === 'string' ? event.data : String(event.data);
        const frame = parseFrame(raw);
        if (predicate(frame)) {
          clearTimeout(timer);
          ws.removeEventListener('message', handler);
          resolve(frame);
        }
      } catch {
        // ignore parse errors for non-matching frames
      }
    }

    ws.addEventListener('message', handler);
  });
}

export async function performHandshake(
  ws: WebSocket,
  keypair: Keypair,
): Promise<HandshakeResult> {
  try {
    // 1. Wait for connect.challenge event
    const challengeFrame = (await waitForFrame(
      ws,
      (f) => {
        if (f.type !== 'event') { return false; }
        const ev = f as OcEvent;
        return ev.event === 'connect.challenge' || ev.method === 'connect.challenge';
      },
    )) as OcEvent;

    const data = (challengeFrame.payload || challengeFrame.params) as { nonce: string; ts: number };
    const { nonce, ts } = data;

    // 2. Build structured auth payload and sign it
    const deviceId = await ensureDeviceId();
    const existingToken = await getDeviceToken();
    const role = 'node';
    const scopes: string[] = [];

    const authPayload = buildAuthPayload({
      deviceId,
      clientId: APP_ID,
      clientMode: 'node',
      role,
      scopes,
      signedAtMs: ts,
      token: existingToken || undefined,
      nonce,
    });
    const signature = signPayload(authPayload, keypair.secretKey);

    // 3. Send connect request
    const connectParams: Record<string, unknown> = {
      minProtocol: PROTOCOL_VERSION,
      maxProtocol: PROTOCOL_VERSION,
      client: {
        id: APP_ID,
        version: APP_VERSION,
        platform: 'android',
        mode: 'node',
      },
      role,
      caps: [...NODE_CAPS],
      commands: [...NODE_COMMANDS],
      device: {
        id: deviceId,
        publicKey: keypair.publicKey,
        signature,
        signedAt: ts,
        nonce,
      },
    };

    if (existingToken) {
      connectParams.auth = { token: existingToken };
    }

    const connectReq = createRequest('connect', connectParams);
    ws.send(serializeFrame(connectReq));

    // 4. Wait for hello-ok response
    const helloFrame = (await waitForFrame(
      ws,
      (f) => f.type === 'res' && f.id === connectReq.id,
    )) as OcResponse;

    if (!helloFrame.ok) {
      const errMsg = helloFrame.error?.message || 'Handshake rejected';
      return { success: false, error: errMsg };
    }

    // 5. Persist deviceToken
    const payload = helloFrame.payload as Record<string, unknown> | undefined;
    const deviceToken = payload?.deviceToken as string | undefined;
    if (deviceToken) {
      await setDeviceToken(deviceToken);
    }

    return { success: true, deviceToken: deviceToken || existingToken || undefined };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, error: msg };
  }
}
