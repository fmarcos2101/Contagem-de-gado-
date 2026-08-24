import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Colors, Spacing } from '@/constants/theme';
import { criarPropriedade } from '@/db/propriedades';

export default function NovaPropriedadeScreen() {
  const router = useRouter();
  const [nome, setNome] = useState('');
  const [saving, setSaving] = useState(false);

  const salvar = async () => {
    if (!nome.trim()) {
      Alert.alert('Nome obrigatório', 'Informe o nome da propriedade.');
      return;
    }
    setSaving(true);
    try {
      await criarPropriedade(nome);
      router.back();
    } catch (error) {
      console.warn(error);
      Alert.alert('Erro', 'Não foi possível salvar a propriedade.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.content}>
        <Field
          label="Nome da propriedade"
          placeholder="Ex.: Fazenda Santa Rita"
          value={nome}
          onChangeText={setNome}
        />
        <Button title="Salvar" onPress={salvar} loading={saving} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.md, gap: Spacing.md },
});
