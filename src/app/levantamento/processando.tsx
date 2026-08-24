import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Spacing } from '@/constants/theme';
import { detectorAvailable } from '@/ml/detector';
import { processarLevantamento } from '@/services/surveyProcessor';

export default function ProcessandoScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(0);
  const [offlineHint, setOfflineHint] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const levantamentoId = Number(id);
      if (!levantamentoId) {
        Alert.alert('Erro', 'Levantamento inválido.');
        router.replace('/');
        return;
      }

      const native = await detectorAvailable();
      if (!native) {
        setOfflineHint(
          'Modelo ONNX nativo indisponível neste ambiente. As imagens serão registradas para correção manual.'
        );
      }

      try {
        await processarLevantamento(levantamentoId, (step, count) => {
          if (!cancelled) {
            setCurrent(step);
            setTotal(count);
          }
        });
        if (!cancelled) {
          router.replace(`/levantamento/${levantamentoId}`);
        }
      } catch (error) {
        console.warn(error);
        Alert.alert(
          'Falha no processamento',
          'Não foi possível concluir a detecção. Você ainda pode abrir o levantamento e contar manualmente.'
        );
        router.replace(`/levantamento/${levantamentoId}`);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [id, router]);

  const progress = total > 0 ? current / total : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.center}>
        <Text style={styles.title}>Analisando imagens</Text>
        <Text style={styles.counter}>
          {total === 0 ? 'Preparando…' : `Imagem ${current} de ${total}`}
        </Text>
        <View style={styles.bar}>
          <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
        <Text style={styles.hint}>
          A visão computacional roda no aparelho. Nenhuma imagem é enviada para servidor.
        </Text>
        {offlineHint ? <Text style={styles.warn}>{offlineHint}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  title: { fontSize: 24, fontWeight: '800', color: Colors.text, textAlign: 'center' },
  counter: { fontSize: 18, color: Colors.primaryDark, textAlign: 'center', fontWeight: '700' },
  bar: {
    height: 12,
    backgroundColor: Colors.primarySoft,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  hint: { color: Colors.muted, textAlign: 'center', lineHeight: 20 },
  warn: { color: Colors.accent, textAlign: 'center', lineHeight: 20 },
});
