import nacl from 'tweetnacl';
import {
  encodeBase64,
  decodeBase64,
  decodeUTF8,
} from 'tweetnacl-util';
import { sha256 } from 'js-sha256';

export interface Keypair {
  publicKey: string; // base64url (raw 32 bytes)
  secretKey: string; // base64 (64 bytes)
}

/** Standard base64 → base64url */
function toBase64Url(b64: string): string {
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url → standard base64 */
function fromBase64Url(b64url: string): string {
  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) { b64 += '='; }
  return b64;
}

export function generateKeypair(): Keypair {
  const kp = nacl.sign.keyPair();
  return {
    publicKey: toBase64Url(encodeBase64(kp.publicKey)),
    secretKey: encodeBase64(kp.secretKey),  // secretKey stays standard base64
  };
}

/** Derive device ID from public key (SHA-256 hex of raw bytes) */
export function deriveDeviceId(publicKeyBase64Url: string): string {
  const raw = decodeBase64(fromBase64Url(publicKeyBase64Url));
  return sha256(raw);
}

export function signPayload(payload: string, secretKeyBase64: string): string {
  const secretKey = decodeBase64(secretKeyBase64);
  const message = decodeUTF8(payload);
  const signature = nacl.sign.detached(message, secretKey);
  return toBase64Url(encodeBase64(signature));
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
