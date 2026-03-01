import React, { useState, useCallback, useEffect, useRef } from 'react';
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
import { gatewayClient, type ConnectionState } from '../protocol/client';
import { commandRouter } from '../router/commandRouter';
import { getGatewayHost } from '../protocol/storage';
import { getKeypair } from '../protocol/storage';
import {
  startNetworkMonitoring,
  stopNetworkMonitoring,
  onConnectivityChange,
} from '../services/network';
import { DEFAULT_GATEWAY_PORT } from '../config/constants';

const STATE_LABELS: Record<ConnectionState, string> = {
  disconnected: 'Desconectado',
  connecting: 'Conectando',
  connected: 'Conectado',
  error: 'Erro',
};

const STATE_COLORS: Record<ConnectionState, string> = {
  connected: '#4caf50',
  connecting: '#ff9800',
  disconnected: '#f44336',
  error: '#f44336',
};

export default function StatusScreen(): React.JSX.Element {
  const [connState, setConnState] = useState<ConnectionState>('disconnected');
  const [serviceRunning, setServiceRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const networkUnsub = useRef<(() => void) | null>(null);

  const addLog = useCallback((msg: string) => {
    const ts = new Date().toLocaleTimeString();
    setLogs(prev => [`[${ts}] ${msg}`, ...prev].slice(0, 200));
  }, []);

  useEffect(() => {
    const unsub1 = gatewayClient.onStateChange(setConnState);
    const unsub2 = gatewayClient.onLog(addLog);

    // Wire up command router to gateway client
    gatewayClient.onInvoke((command, params) =>
      commandRouter.dispatch(command, params),
    );

    return () => {
      unsub1();
      unsub2();
    };
  }, [addLog]);

  const toggleService = async () => {
    try {
      if (serviceRunning) {
        stopNetworkMonitoring();
        if (networkUnsub.current) {
          networkUnsub.current();
          networkUnsub.current = null;
        }
        gatewayClient.disconnect();
        await stopForegroundService();
        setServiceRunning(false);
        addLog('Serviço parado');
      } else {
        await startForegroundService();
        setServiceRunning(true);
        addLog('Serviço iniciado');

        // Start network monitoring
        startNetworkMonitoring();
        networkUnsub.current = onConnectivityChange((state) => {
          addLog(`Rede: ${state}`);
          if (state !== 'none' && gatewayClient.state === 'disconnected') {
            addLog('Rede restaurada, reconectando...');
            gatewayClient.reconnect();
          }
        });

        // Connect to gateway
        const savedHost = await getGatewayHost();
        const host = savedHost && savedHost.trim() ? savedHost.trim() : `localhost:${DEFAULT_GATEWAY_PORT}`;
        addLog(`Gateway: ${host}`);
        if (!host || !host.includes(':')) {
          addLog(`Erro: host inválido "${host}". Volte e configure o endereço.`);
          return;
        }
        await gatewayClient.connect(host);

        // Show public key
        const kp = await getKeypair();
        if (kp) {
          setPublicKey(kp.publicKey.slice(0, 16) + '...');
        }
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      addLog(`Erro: ${msg}`);
    }
  };

  const statusColor = STATE_COLORS[connState];
  const statusLabel = STATE_LABELS[connState];

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: statusColor }]} />
        <Text style={[styles.statusText, { color: statusColor }]}>
          {statusLabel}
        </Text>
      </View>

      {publicKey && (
        <Text style={styles.infoText}>🔑 {publicKey}</Text>
      )}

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
    marginBottom: 12,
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
  infoText: {
    color: '#8b949e',
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
    marginBottom: 16,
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
