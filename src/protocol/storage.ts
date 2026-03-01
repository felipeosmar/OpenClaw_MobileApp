import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../config/constants';
import type { Keypair } from './crypto';

export async function getDeviceToken(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.DEVICE_TOKEN);
}

export async function setDeviceToken(token: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_TOKEN, token);
}

export async function getKeypair(): Promise<Keypair | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.KEYPAIR);
  if (!raw) { return null; }
  return JSON.parse(raw) as Keypair;
}

export async function setKeypair(kp: Keypair): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.KEYPAIR, JSON.stringify(kp));
}

export async function getGatewayHost(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.GATEWAY_HOST);
}

export async function getDeviceId(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.DEVICE_ID);
}

export async function setDeviceId(id: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, id);
}

export async function clearAll(): Promise<void> {
  const keys = Object.values(STORAGE_KEYS);
  await AsyncStorage.multiRemove(keys);
}
