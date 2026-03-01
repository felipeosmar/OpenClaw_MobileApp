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

export function signNonce(nonce: string, secretKeyBase64: string): string {
  const secretKey = decodeBase64(secretKeyBase64);
  const message = decodeUTF8(nonce);
  const signature = nacl.sign.detached(message, secretKey);
  return encodeBase64(signature);
}
