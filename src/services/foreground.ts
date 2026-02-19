import { NativeModules } from 'react-native';

const { NativeBridge } = NativeModules;

export async function startForegroundService(): Promise<boolean> {
  return NativeBridge.startService();
}

export async function stopForegroundService(): Promise<boolean> {
  return NativeBridge.stopService();
}

export async function updateNotification(text: string): Promise<boolean> {
  return NativeBridge.updateNotification(text);
}
