import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

function extensionFromUri(uri: string): string {
  const clean = uri.split('?')[0] ?? uri;
  const match = clean.match(/\.([a-zA-Z0-9]+)$/);
  const ext = match?.[1]?.toLowerCase();
  if (ext && ['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(ext)) {
    return ext === 'jpeg' ? 'jpg' : ext;
  }
  return 'jpg';
}

export async function copiarImagensDoDrone(
  levantamentoId: number,
  uris: string[]
): Promise<string[]> {
  if (Platform.OS === 'web' || !FileSystem.documentDirectory) {
    return uris;
  }

  const dir = `${FileSystem.documentDirectory}imagens/${levantamentoId}/`;
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });

  const destinos: string[] = [];
  for (let i = 0; i < uris.length; i += 1) {
    const dest = `${dir}img-${String(i + 1).padStart(3, '0')}.${extensionFromUri(uris[i])}`;
    await FileSystem.copyAsync({ from: uris[i], to: dest });
    destinos.push(dest);
  }
  return destinos;
}
