import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

export type ConnectivityState = 'wifi' | 'cellular' | 'none' | 'unknown';
export type ConnectivityListener = (state: ConnectivityState) => void;

function mapState(state: NetInfoState): ConnectivityState {
  if (!state.isConnected) { return 'none'; }
  if (state.type === 'wifi') { return 'wifi'; }
  if (state.type === 'cellular') { return 'cellular'; }
  return 'unknown';
}

let currentState: ConnectivityState = 'unknown';
const listeners: ConnectivityListener[] = [];
let unsubscribe: (() => void) | null = null;

export function startNetworkMonitoring(): void {
  if (unsubscribe) { return; }
  unsubscribe = NetInfo.addEventListener((state) => {
    const mapped = mapState(state);
    const prev = currentState;
    currentState = mapped;
    if (mapped !== prev) {
      for (const l of listeners) {
        try { l(mapped); } catch {}
      }
    }
  });
}

export function stopNetworkMonitoring(): void {
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
}

export function getConnectivity(): ConnectivityState {
  return currentState;
}

export function onConnectivityChange(listener: ConnectivityListener): () => void {
  listeners.push(listener);
  return () => {
    const idx = listeners.indexOf(listener);
    if (idx >= 0) { listeners.splice(idx, 1); }
  };
}
