const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const DESTINATIONS = [
  path.join(__dirname, '..', 'assets', 'models', 'yolov8n.onnx'),
  path.join(
    __dirname,
    '..',
    'modules',
    'cattle-detector',
    'android',
    'src',
    'main',
    'assets',
    'models',
    'yolov8n.onnx'
  ),
];

const URLS = [
  'https://huggingface.co/cabelo/yolov8/resolve/main/yolov8n.onnx?download=true',
  'https://huggingface.co/Xuban/yolo_weights_database/resolve/main/yolov8n.onnx?download=true',
  'https://huggingface.co/Kalray/yolov8/resolve/main/yolov8n.onnx?download=true',
];

function download(url, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  execFileSync('curl', ['-L', '--fail', '--retry', '3', '-o', dest, url], { stdio: 'inherit' });
}

function main() {
  const primary = DESTINATIONS[0];
  if (fs.existsSync(primary) && fs.statSync(primary).size > 1_000_000) {
    console.log('Modelo já existe em', primary);
  } else {
    let lastError;
    for (const url of URLS) {
      try {
        console.log('Baixando', url);
        download(url, primary);
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (lastError) {
      throw lastError;
    }
  }

  for (const dest of DESTINATIONS.slice(1)) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(primary, dest);
    console.log('Copiado para', dest);
  }
}

main();
