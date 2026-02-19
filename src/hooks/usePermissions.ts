import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  PermissionsAndroid,
  Platform,
} from 'react-native';

/** All runtime permissions the app needs (Android 12+). */
const REQUIRED_PERMISSIONS: Array<{
  permission: string;
  label: string;
}> = [
  { permission: PermissionsAndroid.PERMISSIONS.CAMERA, label: 'Câmera' },
  { permission: PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, label: 'Microfone' },
  { permission: PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION, label: 'Localização' },
  { permission: PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, label: 'Bluetooth Scan' },
  { permission: PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT, label: 'Bluetooth Connect' },
  { permission: PermissionsAndroid.PERMISSIONS.SEND_SMS, label: 'SMS' },
];

// Android < 13 needs READ_EXTERNAL_STORAGE
if (Platform.OS === 'android' && (Platform.Version as number) < 33) {
  REQUIRED_PERMISSIONS.push({
    permission: PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
    label: 'Armazenamento',
  });
}

export type PermissionStatus = 'checking' | 'granted' | 'denied' | 'blocked';

export function usePermissions() {
  const [status, setStatus] = useState<PermissionStatus>('checking');
  const [denied, setDenied] = useState<string[]>([]);

  const check = useCallback(async () => {
    if (Platform.OS !== 'android') {
      setStatus('granted');
      return;
    }

    setStatus('checking');

    const results = await PermissionsAndroid.requestMultiple(
      REQUIRED_PERMISSIONS.map(p => p.permission as any),
    );

    const deniedLabels: string[] = [];
    let hasBlocked = false;

    for (const entry of REQUIRED_PERMISSIONS) {
      const result = results[entry.permission as keyof typeof results];
      if (result === PermissionsAndroid.RESULTS.DENIED) {
        deniedLabels.push(entry.label);
      } else if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
        deniedLabels.push(entry.label);
        hasBlocked = true;
      }
    }

    if (deniedLabels.length === 0) {
      setStatus('granted');
      setDenied([]);
    } else if (hasBlocked) {
      setStatus('blocked');
      setDenied(deniedLabels);
    } else {
      setStatus('denied');
      setDenied(deniedLabels);
    }
  }, []);

  const openSettings = useCallback(() => {
    Alert.alert(
      'Permissões necessárias',
      `As seguintes permissões foram bloqueadas e precisam ser concedidas manualmente nas configurações:\n\n${denied.join(', ')}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Abrir Configurações', onPress: () => Linking.openSettings() },
      ],
    );
  }, [denied]);

  useEffect(() => {
    check();
  }, [check]);

  return { status, denied, requestPermissions: check, openSettings };
}
