import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';
import { getDb } from '@/db/client';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getDb()
      .then(() => setReady(true))
      .catch((error) => {
        console.warn(error);
        setReady(true);
      });
  }, []);

  if (!ready) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.primary },
          headerTintColor: Colors.white,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: Colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Contagem de Gado' }} />
        <Stack.Screen name="propriedade/nova" options={{ title: 'Nova propriedade' }} />
        <Stack.Screen name="levantamento/novo" options={{ title: 'Novo levantamento' }} />
        <Stack.Screen
          name="levantamento/processando"
          options={{ title: 'Processamento', headerBackVisible: false }}
        />
        <Stack.Screen name="levantamento/[id]" options={{ title: 'Resultado' }} />
        <Stack.Screen name="historico/index" options={{ title: 'Histórico' }} />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg,
  },
});
