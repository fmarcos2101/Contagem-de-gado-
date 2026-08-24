import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Colors, Spacing } from '@/constants/theme';
import { listarLevantamentos } from '@/db/levantamentos';
import type { LevantamentoResumo } from '@/domain/types';
import { formatarData } from '@/utils/dates';

export default function HistoricoScreen() {
  const router = useRouter();
  const [items, setItems] = useState<LevantamentoResumo[]>([]);

  useFocusEffect(
    useCallback(() => {
      listarLevantamentos().then(setItems).catch(console.warn);
    }, [])
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {items.length === 0 ? (
          <Card>
            <EmptyState
              title="Nenhum levantamento"
              subtitle="Os levantamentos salvos neste aparelho aparecem aqui."
            />
          </Card>
        ) : (
          items.map((item) => (
            <Pressable key={item.id} onPress={() => router.push(`/levantamento/${item.id}`)}>
              <Card style={styles.item}>
                <Text style={styles.name}>{item.propriedade_nome}</Text>
                <Text style={styles.meta}>Piquete: {item.piquete}</Text>
                <Text style={styles.meta}>Data: {formatarData(item.data)}</Text>
                <Text style={styles.count}>{item.quantidade_animais} animais</Text>
                <Text style={styles.meta}>
                  {item.total_imagens} imagem(ns) analisada(s)
                </Text>
              </Card>
            </Pressable>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: 40 },
  item: { gap: 4 },
  name: { fontSize: 17, fontWeight: '700', color: Colors.text },
  meta: { color: Colors.muted },
  count: { marginTop: 6, fontWeight: '800', color: Colors.primaryDark, fontSize: 16 },
});
