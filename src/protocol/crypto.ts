import nacl from 'tweetnacl';
import {
  encodeBase64,
  decodeBase64,
  decodeUTF8,
} from 'tweetnacl-util';

export interface Keypair {
  publicKey: string; // base64
  secretKey: string; // base64
}

export function generateKeypair(): Keypair {
  const kp = nacl.sign.keyPair();
  return {
    publicKey: encodeBase64(kp.publicKey),
    secretKey: encodeBase64(kp.secretKey),
  };
}

export function signPayload(payload: string, secretKeyBase64: string): string {
  const secretKey = decodeBase64(secretKeyBase64);
  const message = decodeUTF8(payload);
  const signature = nacl.sign.detached(message, secretKey);
  return encodeBase64(signature);
}

/**
 * Build the structured auth payload that the Gateway expects.
 * Format: v2|deviceId|clientId|clientMode|role|scopes|signedAtMs|token|nonce
 */
export function buildAuthPayload(params: {
  deviceId: string;
  clientId: string;
  clientMode: string;
  role: string;
  scopes: string[];
  signedAtMs: number;
  token?: string;
  nonce?: string;
}): string {
  const version = params.nonce ? 'v2' : 'v1';
  const scopes = params.scopes.join(',');
  const token = params.token ?? '';
  const base = [
    version,
    params.deviceId,
    params.clientId,
    params.clientMode,
    params.role,
    scopes,
    String(params.signedAtMs),
    token,
  ];
  if (version === 'v2') {
    base.push(params.nonce ?? '');
  }
  return base.join('|');
}
