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
  KEYPAIR: '@quasar/keypair',
  DEVICE_ID: '@quasar/device_id',
} as const;

export const NODE_CAPS = [
  'camera', 'location', 'audio', 'bluetooth',
  'nfc', 'sensors', 'sms', 'filesystem', 'system',
] as const;

export const NODE_COMMANDS = [
  'camera.snap', 'camera.clip',
  'location.get',
  'audio.record', 'audio.play', 'audio.tts',
  'bluetooth.scan', 'bluetooth.connect', 'bluetooth.send',
  'nfc.read', 'nfc.write',
  'sensors.read', 'sensors.subscribe',
  'sms.send',
  'fs.read', 'fs.write', 'fs.list',
  'system.run', 'system.info',
] as const;
