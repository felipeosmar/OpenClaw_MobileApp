// TODO: WebSocket client with auto-reconnect
// - Connect to ws://<gateway>:<port>
// - Exponential backoff: 1s → 2s → 4s → ... → 30s max
// - Heartbeat/ping every 15s
// - Event emitter for connection state changes
