import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Colors, Spacing } from '@/constants/theme';
import { listarPropriedades } from '@/db/propriedades';
import type { Propriedade } from '@/domain/types';
import { criarLevantamentoComImagens } from '@/services/surveyProcessor';
import { hojeISODate } from '@/utils/dates';

export default function NovoLevantamentoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ propriedadeId?: string }>();
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [propriedadeId, setPropriedadeId] = useState<number | null>(
    params.propriedadeId ? Number(params.propriedadeId) : null
  );
  const [piquete, setPiquete] = useState('');
  const [data, setData] = useState(hojeISODate());
  const [observacao, setObservacao] = useState('');
  const [uris, setUris] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listarPropriedades().then((items) => {
      setPropriedades(items);
      if (!params.propriedadeId && items.length === 1) {
        setPropriedadeId(items[0].id);
      }
    });
  }, [params.propriedadeId]);

  const importarGaleria = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permissão necessária', 'Autorize o acesso às imagens do drone.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 1,
      selectionLimit: 40,
    });
    if (!result.canceled) {
      setUris((current) => [...current, ...result.assets.map((asset) => asset.uri)]);
    }
  };

  const importarArquivos = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'image/*',
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (!result.canceled) {
      setUris((current) => [...current, ...result.assets.map((asset) => asset.uri)]);
    }
  };

  const iniciar = async () => {
    if (!propriedadeId) {
      Alert.alert('Propriedade', 'Cadastre ou selecione uma propriedade na tela inicial.');
      return;
    }
    if (!piquete.trim()) {
      Alert.alert('Piquete', 'Informe o nome do piquete ou área.');
      return;
    }
    if (!data.trim()) {
      Alert.alert('Data', 'Informe a data do levantamento.');
      return;
    }
    if (uris.length === 0) {
      Alert.alert('Imagens', 'Importe ao menos uma imagem do drone.');
      return;
    }

    setSaving(true);
    try {
      const id = await criarLevantamentoComImagens({
        propriedadeId,
        piquete,
        data,
        observacao,
        imageUris: uris,
      });
      router.replace({ pathname: '/levantamento/processando', params: { id: String(id) } });
    } catch (error) {
      console.warn(error);
      Alert.alert('Erro', 'Não foi possível preparar o levantamento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={styles.sectionLabel}>Nome da propriedade</Text>
          {propriedades.length === 0 ? (
            <Text style={styles.importMeta}>Cadastre uma propriedade na tela inicial.</Text>
          ) : (
            propriedades.map((item) => (
              <Pressable key={item.id} onPress={() => setPropriedadeId(item.id)}>
                <Card style={[styles.propertyCard, item.id === propriedadeId && styles.selectedCard]}>
                  <Text style={styles.propertyName}>{item.nome}</Text>
                </Card>
              </Pressable>
            ))
          )}
        </View>
        <Field
          label="Nome do piquete ou área"
          placeholder="Ex.: Piquete 3"
          value={piquete}
          onChangeText={setPiquete}
        />
        <Field label="Data" placeholder="AAAA-MM-DD" value={data} onChangeText={setData} />
        <Field
          label="Observação (opcional)"
          placeholder="Condição do pasto, clima, etc."
          value={observacao}
          onChangeText={setObservacao}
          multiline
        />

        <Card>
          <Text style={styles.importTitle}>Imagens do drone</Text>
          <Text style={styles.importMeta}>
            {uris.length === 0
              ? 'Nenhuma imagem importada.'
              : `${uris.length} imagem(ns) selecionada(s).`}
          </Text>
          <View style={styles.row}>
            <Button title="Importar imagens do drone" onPress={importarGaleria} />
          </View>
          <Button title="Escolher arquivos" variant="ghost" onPress={importarArquivos} />
        </Card>

        <Button title="Iniciar análise" onPress={iniciar} loading={saving} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: 40 },
  importTitle: { fontWeight: '700', fontSize: 16, color: Colors.text, marginBottom: 4 },
  importMeta: { color: Colors.muted, marginBottom: Spacing.sm },
  row: { marginBottom: Spacing.sm },
  sectionLabel: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8 },
  selectedCard: { borderColor: Colors.primary, borderWidth: 2 },
  propertyCard: { marginBottom: 8 },
  propertyName: { fontWeight: '700', color: Colors.text },
});
