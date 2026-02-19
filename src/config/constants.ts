export const APP_VERSION = '0.1.0';
export const APP_ID = 'quasar-node-android';
export const PROTOCOL_VERSION = 3;

export const DEFAULT_GATEWAY_PORT = 18789;
export const RECONNECT_MIN_MS = 1000;
export const RECONNECT_MAX_MS = 30000;
export const HEARTBEAT_INTERVAL_MS = 15000;

export const STORAGE_KEYS = {
  GATEWAY_HOST: '@quasar/gateway_host',
  DEVICE_TOKEN: '@quasar/device_token',
} as const;
