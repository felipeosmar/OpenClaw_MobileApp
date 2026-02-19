import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {
  startForegroundService,
  stopForegroundService,
} from '../services/foreground';

type ConnectionState = 'Desconectado' | 'Conectando' | 'Conectado';

export default function StatusScreen(): React.JSX.Element {
  const [status, setStatus] = useState<ConnectionState>('Desconectado');
  const [serviceRunning, setServiceRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = useCallback((msg: string) => {
    const ts = new Date().toLocaleTimeString();
    setLogs(prev => [`[${ts}] ${msg}`, ...prev].slice(0, 100));
  }, []);

  const toggleService = async () => {
    try {
      if (serviceRunning) {
        await stopForegroundService();
        setServiceRunning(false);
        setStatus('Desconectado');
        addLog('Serviço parado');
      } else {
        await startForegroundService();
        setServiceRunning(true);
        setStatus('Conectando');
        addLog('Serviço iniciado');
        // TODO: Actually connect to gateway here
        setTimeout(() => {
          setStatus('Conectado');
          addLog('Conectado ao Gateway');
        }, 1000);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      addLog(`Erro: ${msg}`);
    }
  };

  const statusColor =
    status === 'Conectado'
      ? '#4caf50'
      : status === 'Conectando'
        ? '#ff9800'
        : '#f44336';

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: statusColor }]} />
        <Text style={[styles.statusText, { color: statusColor }]}>
          {status}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.button,
          { backgroundColor: serviceRunning ? '#b71c1c' : '#1b5e20' },
        ]}
        onPress={toggleService}>
        <Text style={styles.buttonText}>
          {serviceRunning ? 'Parar Serviço' : 'Iniciar Serviço'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.logTitle}>Eventos</Text>
      <ScrollView style={styles.logContainer}>
        {logs.map((log, i) => (
          <Text key={i} style={styles.logLine}>
            {log}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: '#1a1a2e',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 10,
  },
  statusText: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  button: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 24,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  logTitle: {
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  logContainer: {
    flex: 1,
    backgroundColor: '#0d1117',
    borderRadius: 8,
    padding: 12,
  },
  logLine: {
    color: '#8b949e',
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
});
