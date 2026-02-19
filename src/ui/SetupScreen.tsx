import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from './App';
import { STORAGE_KEYS, DEFAULT_GATEWAY_PORT } from '../config/constants';

type Props = NativeStackScreenProps<RootStackParamList, 'Setup'>;

export default function SetupScreen({ navigation }: Props): React.JSX.Element {
  const [host, setHost] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.GATEWAY_HOST).then(saved => {
      if (saved) {
        setHost(saved);
      }
    });
  }, []);

  const handleConnect = async () => {
    const value = host.trim() || `localhost:${DEFAULT_GATEWAY_PORT}`;
    await AsyncStorage.setItem(STORAGE_KEYS.GATEWAY_HOST, value);
    navigation.navigate('Status');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Gateway</Text>
      <TextInput
        style={styles.input}
        placeholder={`host:port (default: localhost:${DEFAULT_GATEWAY_PORT})`}
        placeholderTextColor="#888"
        value={host}
        onChangeText={setHost}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TouchableOpacity style={styles.button} onPress={handleConnect}>
        <Text style={styles.buttonText}>Conectar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#1a1a2e',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#e0e0e0',
    marginBottom: 24,
    textAlign: 'center',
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
  buttonText: {
    color: '#e94560',
    fontSize: 18,
    fontWeight: '600',
  },
});
