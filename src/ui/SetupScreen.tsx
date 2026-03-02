import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from './App';
import { STORAGE_KEYS, DEFAULT_GATEWAY_PORT } from '../config/constants';
import { usePermissions } from '../hooks/usePermissions';

type Props = NativeStackScreenProps<RootStackParamList, 'Setup'>;

export default function SetupScreen({ navigation }: Props): React.JSX.Element {
  const [host, setHost] = useState('');
  const { status, denied, requestPermissions, openSettings } = usePermissions();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.GATEWAY_HOST).then(saved => {
      if (saved) {
        setHost(saved);
      }
    });
  }, []);

  const handleConnect = async () => {
    if (status !== 'granted') {
      if (status === 'blocked') {
        openSettings();
      } else {
        await requestPermissions();
      }
      return;
    }

    let value = host.trim();
    if (!value) {
      value = `localhost:${DEFAULT_GATEWAY_PORT}`;
    } else if (!value.includes(':')) {
      // Se o usuário digitou só o IP/host sem porta, adiciona a porta padrão
      value = `${value}:${DEFAULT_GATEWAY_PORT}`;
    }
    setHost(value);
    await AsyncStorage.setItem(STORAGE_KEYS.GATEWAY_HOST, value);
    navigation.navigate('Status');
  };

  const allGranted = status === 'granted';

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'android' ? 'height' : 'padding'}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>🛰️ Quasar Node</Text>

      {/* Permission status */}
      <View style={styles.permBox}>
        {status === 'checking' ? (
          <View style={styles.permRow}>
            <ActivityIndicator color="#888" size="small" />
            <Text style={styles.permText}>Verificando permissões...</Text>
          </View>
        ) : allGranted ? (
          <View style={styles.permRow}>
            <Text style={styles.permIcon}>✅</Text>
            <Text style={[styles.permText, { color: '#4caf50' }]}>
              Todas as permissões concedidas
            </Text>
          </View>
        ) : (
          <View>
            <View style={styles.permRow}>
              <Text style={styles.permIcon}>⚠️</Text>
              <Text style={[styles.permText, { color: '#ff9800' }]}>
                Permissões pendentes:
              </Text>
            </View>
            <Text style={styles.permDenied}>{denied.join(', ')}</Text>
            <TouchableOpacity
              style={styles.permButton}
              onPress={status === 'blocked' ? openSettings : requestPermissions}>
              <Text style={styles.permButtonText}>
                {status === 'blocked' ? 'Abrir Configurações' : 'Conceder Permissões'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Gateway config */}
      <Text style={styles.label}>Gateway</Text>
      <TextInput
        style={styles.input}
        placeholder={`host:port (default: localhost:${DEFAULT_GATEWAY_PORT})`}
        placeholderTextColor="#666"
        value={host}
        onChangeText={setHost}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TouchableOpacity
        style={[styles.button, !allGranted && styles.buttonDisabled]}
        onPress={handleConnect}>
        <Text style={styles.buttonText}>
          {allGranted ? 'Conectar' : 'Conceder permissões para continuar'}
        </Text>
      </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  container: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#e0e0e0',
    marginBottom: 32,
    textAlign: 'center',
  },
  permBox: {
    backgroundColor: '#16213e',
    borderRadius: 10,
    padding: 16,
    marginBottom: 24,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  permIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  permText: {
    color: '#ccc',
    fontSize: 15,
  },
  permDenied: {
    color: '#ff9800',
    fontSize: 13,
    marginTop: 8,
    marginLeft: 28,
  },
  permButton: {
    marginTop: 12,
    backgroundColor: '#0f3460',
    padding: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  permButtonText: {
    color: '#e94560',
    fontSize: 14,
    fontWeight: '600',
  },
  label: {
    color: '#888',
    fontSize: 13,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    color: '#e0e0e0',
    backgroundColor: '#16213e',
    marginBottom: 16,
  },
  button: {
    backgroundColor: '#0f3460',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#e94560',
    fontSize: 18,
    fontWeight: '600',
  },
});
