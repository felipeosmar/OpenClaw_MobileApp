import { v4 as uuidv4 } from 'uuid';

export interface OcRequest {
  type: 'req';
  id: string;
  method: string;
  params?: Record<string, unknown>;
}

export interface OcResponse {
  type: 'res';
  id: string;
  ok: boolean;
  payload?: unknown;
  error?: { code: string; message: string };
}

export interface OcEvent {
  type: 'event';
  id?: string;
  event?: string;   // Gateway uses "event" field
  method?: string;   // Alias
  payload?: Record<string, unknown>;  // Gateway uses "payload"
  params?: Record<string, unknown>;   // Alias
}

export type OcFrame = OcRequest | OcResponse | OcEvent;

export function createRequest(
  method: string,
  params?: Record<string, unknown>,
): OcRequest {
  return { type: 'req', id: uuidv4(), method, params };
}

export function createResponse(
  id: string,
  ok: true,
  payload?: unknown,
): OcResponse;
export function createResponse(
  id: string,
  ok: false,
  error: { code: string; message: string },
): OcResponse;
export function createResponse(
  id: string,
  ok: boolean,
  data?: unknown,
): OcResponse {
  if (ok) {
    return { type: 'res', id, ok: true, payload: data };
  }
  return {
    type: 'res',
    id,
    ok: false,
    error: data as { code: string; message: string },
  };
}

export function parseFrame(data: string): OcFrame {
  const obj = JSON.parse(data);
  if (!obj || typeof obj !== 'object' || !obj.type) {
    throw new Error('Invalid frame: missing type');
  }
  if (!['req', 'res', 'event'].includes(obj.type)) {
    throw new Error(`Invalid frame type: ${obj.type}`);
  }
  return obj as OcFrame;
}

export function serializeFrame(frame: OcFrame): string {
  return JSON.stringify(frame);
}
