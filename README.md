# Contagem de Gado

MVP Android (React Native / Expo) para contar gado em imagens de drone, **100% offline**.

Fluxo: abrir o app → criar/selecionar propriedade → novo levantamento → importar fotos → detectar animais no aparelho (YOLO ONNX) → corrigir a contagem → salvar no SQLite local.

Nenhuma imagem é enviada a servidor.

## O que este MVP faz

- Cadastro local de propriedades
- Levantamentos por piquete/área, com data e observação
- Importação de uma ou várias imagens (galeria ou arquivos)
- Detecção on-device com YOLO em ONNX + ONNX Runtime
- Partição automática de fotos grandes em blocos com sobreposição
- NMS para não contar duas vezes o mesmo animal na borda dos blocos
- Marcação visual (retângulos), remoção e inclusão manual
- Histórico local

## O que não entra nesta versão

Reconhecimento individual, brinco, rastreio entre voos, mapas, GPS, integração com o drone, nuvem, multi-usuário, assinaturas, pagamentos e painel web.

A pasta `src/sync` existe só como gancho para uma sincronização futura.

## Estrutura

```
src/app/                 Telas (Expo Router)
src/db/                  SQLite local (propriedades, levantamentos, imagens, deteccoes)
src/ml/                  Fachada JS da detecção + tiling/NMS testáveis
src/services/            Importação de imagens e processamento do levantamento
modules/cattle-detector  Módulo nativo Android (ONNX Runtime + YOLO)
assets/models/           yolov8n.onnx (baixado pelo script)
```

O modelo padrão é o **YOLOv8n COCO**, filtrando a classe `cow` (id 19). Se você trocar por um ONNX de 1 classe (gado), o nativo usa automaticamente a classe 0.

## Pré-requisitos

- Node 20+
- Android Studio / SDK (para gerar o APK)
- JDK 17+

## Setup

```bash
npm install
npm run download-model
npm test
```

O script copia `yolov8n.onnx` para:

- `assets/models/yolov8n.onnx`
- `modules/cattle-detector/android/src/main/assets/models/yolov8n.onnx`

Para usar um modelo fino-tunado de gado aéreo, substitua esses arquivos (mesmo formato YOLOv8 ONNX) e gere o APK de novo.

## Gerar o APK

Development build local:

```bash
npx expo prebuild --platform android
npx expo run:android
```

APK release:

```bash
npm run apk
```

O arquivo sai em `android/app/build/outputs/apk/release/`.

Ou, com EAS:

```bash
npx eas build -p android --profile preview
```

O app **não roda no Expo Go**: o módulo ONNX é nativo e exige development build / APK.

No navegador (`npm run web`) as telas funcionam com armazenamento local para desenvolvimento. A detecção YOLO só roda no APK Android.

## Banco local

- `propriedades(id, nome, criado_em)`
- `levantamentos(id, propriedade_id, piquete, data, quantidade_animais, observacao)`
- `imagens(id, levantamento_id, caminho_arquivo, quantidade_detectada)`
- `deteccoes(id, imagem_id, x, y, largura, altura, confianca)`

## Processamento

Fotos maiores que 960 px são fatiadas em tiles de 960×960 com 240 px de sobreposição. Cada tile é letterbox para 640 (entrada do YOLO). As caixas voltam para a coordenada da foto original e passam por NMS (IoU 0,45 + fusão por centro próximo) para evitar contagem dupla na sobreposição.
