# Design Document — OpenClaw MobileApp (Quasar Node)

**Data:** 2026-02-19
**Autor:** Felipe Osmar de Aviz + Quasar (brainstorm colaborativo)

---

## 1. Resumo do Entendimento

- **O que:** App React Native que transforma qualquer celular Android num node completo do OpenClaw
- **Por que:** Controle total do código, sem dependência de apps de terceiros, expondo todos os recursos do celular pro agente
- **Pra quem:** Felipe e qualquer pessoa de confiança que instalar
- **Protocolo:** Compatível com OpenClaw Gateway — conecta via WebSocket, aparece no `openclaw nodes status`, responde a `node.invoke`
- **Recursos:** Câmera, microfone, alto-falante, GPS, Bluetooth, sensores, NFC, SMS, filesystem, sistema
- **Permissões:** Tudo ou nada — pareou, tá liberado
- **Background:** Obrigatório — foreground service persistente, node always-on
- **Multi-device:** Qualquer celular Android

## 2. Premissas

- O protocolo WebSocket do OpenClaw Gateway é documentado e estável (protocol version 3)
- React Native tem acesso nativo a todos os recursos necessários (via libs ou bridges)
- Bluetooth e NFC podem precisar de código nativo Kotlin com bridge
- O público-alvo (família/confiança) não requer controle granular de permissões

## 3. Abordagens Consideradas

### Abordagem 1 (Escolhida): React Native + Libs Existentes
- Core em TypeScript, libs RN para hardware
- **Prós:** Ecossistema maduro, desenvolvimento rápido, 90% coberto
- **Contras:** Dependência de libs de terceiros (mas código do app é controlado)

### Abordagem 2: React Native com Expo
- Expo framework em cima do RN
- **Prós:** DX melhor, OTA updates
- **Contras:** Bluetooth/NFC forçam dev client, limitações de foreground service

### Abordagem 3: React Native Bare + Bridges Kotlin
- Mínimo de libs, todo acesso via bridges próprias
- **Prós:** Zero dependência externa
- **Contras:** 3-5x mais trabalho

### Abordagem 4 (Descartada): C/C++ via NDK
- Core em C/C++ com JNI
- **Prós:** Performance máxima
- **Contras:** APIs Android são Java/Kotlin, JNI extremamente verboso, 5x+ mais trabalho

## 4. Decision Log

| # | Decisão | Alternativas | Motivo |
|---|---------|-------------|--------|
| 1 | React Native | Flutter, Kotlin puro, C/C++ | Preferência do dev, ecossistema JS/TS |
| 2 | Protocolo OpenClaw nativo | API própria | Integração real com Gateway |
| 3 | Libs existentes + bridges pontuais | Expo, tudo nativo | Equilíbrio esforço/controle |
| 4 | Permissões tudo-ou-nada | Granular | Simplicidade, público confiável |
| 5 | Background obrigatório | Foreground only | Node always-on é requisito |
| 6 | Android only | Cross-platform | Reduz escopo, devices disponíveis |
| 7 | UI mínima (2 telas) | Elaborada, zero UI | Necessário e suficiente |

## 5. Riscos

- **Android 12+ restrições:** Câmera e microfone em background têm limitações. Foreground service com tipo adequado mitiga parcialmente.
- **OEMs agressivos:** Xiaomi, Samsung, Huawei matam serviços. Mitigação: documentar configuração por OEM, solicitar desativação de otimização.
- **Libs abandonadas:** Algumas libs RN podem perder manutenção. Mitigação: escolher as mais ativas, estar preparado pra fork ou bridge nativa.
- **Protocolo OpenClaw:** Pode mudar entre versões. Mitigação: implementar version negotiation, acompanhar releases.
