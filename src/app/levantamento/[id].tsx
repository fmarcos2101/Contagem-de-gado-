import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { DetectionImage } from '@/components/DetectionImage';
import { Colors, Spacing } from '@/constants/theme';
import { adicionarDeteccao, listarDeteccoes, removerDeteccao } from '@/db/deteccoes';
import { listarImagens } from '@/db/imagens';
import { buscarLevantamento } from '@/db/levantamentos';
import type { Deteccao, Imagem, LevantamentoResumo } from '@/domain/types';
import { formatarData } from '@/utils/dates';
import { notify } from '@/utils/dialogs';

type ImagemComDeteccoes = Imagem & { deteccoes: Deteccao[] };

export default function ResultadoScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const levantamentoId = Number(id);
  const [survey, setSurvey] = useState<LevantamentoResumo | null>(null);
  const [imagens, setImagens] = useState<ImagemComDeteccoes[]>([]);
  const [addMode, setAddMode] = useState(true);

  const carregar = useCallback(async () => {
    if (!levantamentoId) return;
    const [item, photos] = await Promise.all([
      buscarLevantamento(levantamentoId),
      listarImagens(levantamentoId),
    ]);
    const withDetections = await Promise.all(
      photos.map(async (photo) => ({
        ...photo,
        deteccoes: await listarDeteccoes(photo.id),
      }))
    );
    setSurvey(item);
    setImagens(withDetections);
  }, [levantamentoId]);

  useEffect(() => {
    carregar().catch(console.warn);
  }, [carregar]);

  const total = imagens.reduce((sum, item) => sum + item.deteccoes.length, 0);

  const confirmar = () => {
    notify('Contagem confirmada', `${total} animais salvos neste levantamento.`, () => {
      router.replace('/');
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.totalLabel}>Animais detectados</Text>
        <Text style={styles.total}>{total}</Text>
        {survey ? (
          <Text style={styles.meta}>
            {survey.propriedade_nome} • {survey.piquete} • {formatarData(survey.data)}
          </Text>
        ) : null}

        <View style={styles.actions}>
          <Button
            title={addMode ? 'Toque na imagem para marcar' : 'Adicionar animal'}
            variant={addMode ? 'secondary' : 'ghost'}
            onPress={() => setAddMode((value) => !value)}
          />
          <Text style={styles.help}>
            Toque na foto para adicionar um animal. Toque em um retângulo para remover.
          </Text>
        </View>

        {imagens.map((imagem, index) => (
          <View key={imagem.id} style={styles.block}>
            <Text style={styles.imageTitle}>
              Imagem {index + 1} de {imagens.length}
            </Text>
            <DetectionImage
              uri={imagem.caminho_arquivo}
              detections={imagem.deteccoes}
              addMode={addMode}
              editable
              onRemove={async (det) => {
                await removerDeteccao(det.id, imagem.id, levantamentoId);
                await carregar();
              }}
              onAdd={async (box) => {
                await adicionarDeteccao(imagem.id, box, levantamentoId);
                await carregar();
              }}
            />
          </View>
        ))}

        <Button title="Confirmar a contagem" onPress={confirmar} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: 48 },
  totalLabel: { textAlign: 'center', color: Colors.muted, fontWeight: '600' },
  total: { textAlign: 'center', fontSize: 52, fontWeight: '800', color: Colors.primaryDark },
  meta: { textAlign: 'center', color: Colors.muted },
  actions: { gap: Spacing.sm },
  help: { color: Colors.muted, textAlign: 'center' },
  block: { gap: Spacing.sm },
  imageTitle: { fontWeight: '700', color: Colors.text },
});
