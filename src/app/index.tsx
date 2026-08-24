import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Colors, Spacing } from '@/constants/theme';
import { listarPropriedades } from '@/db/propriedades';
import type { Propriedade } from '@/domain/types';
import { formatarData } from '@/utils/dates';

export default function HomeScreen() {
  const router = useRouter();
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [selecionada, setSelecionada] = useState<number | null>(null);

  const carregar = useCallback(() => {
    listarPropriedades().then(setPropriedades).catch(console.warn);
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar])
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.kicker}>Offline • Android</Text>
        <Text style={styles.lead}>
          Importe fotos do drone, detecte o gado no aparelho e corrija a contagem antes de salvar.
        </Text>

        <View style={styles.actions}>
          <Button title="Nova propriedade" onPress={() => router.push('/propriedade/nova')} />
          <Button
            title="Novo levantamento"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/levantamento/novo',
                params: selecionada ? { propriedadeId: String(selecionada) } : {},
              })
            }
          />
          <Button title="Histórico" variant="ghost" onPress={() => router.push('/historico')} />
        </View>

        <Text style={styles.section}>Propriedades cadastradas</Text>
        {propriedades.length === 0 ? (
          <Card>
            <EmptyState
              title="Nenhuma propriedade ainda"
              subtitle="Cadastre uma fazenda ou sítio para começar os levantamentos."
            />
          </Card>
        ) : (
          propriedades.map((item) => {
            const active = item.id === selecionada;
            return (
              <Pressable key={item.id} onPress={() => setSelecionada(item.id)}>
                <Card style={[styles.property, active && styles.propertyActive]}>
                  <Text style={styles.propertyName}>{item.nome}</Text>
                  <Text style={styles.propertyMeta}>Criada em {formatarData(item.criado_em)}</Text>
                  {active ? <Text style={styles.selected}>Selecionada para o próximo levantamento</Text> : null}
                </Card>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: 40 },
  kicker: {
    color: Colors.primary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    fontSize: 12,
  },
  lead: { fontSize: 16, color: Colors.muted, lineHeight: 22 },
  actions: { gap: Spacing.sm },
  section: { fontSize: 18, fontWeight: '700', color: Colors.text, marginTop: Spacing.sm },
  property: { gap: 4 },
  propertyActive: { borderColor: Colors.primary, borderWidth: 2 },
  propertyName: { fontSize: 17, fontWeight: '700', color: Colors.text },
  propertyMeta: { color: Colors.muted, fontSize: 13 },
  selected: { color: Colors.primary, fontWeight: '600', marginTop: 4, fontSize: 13 },
});
