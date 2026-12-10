import { CurrencyProvider } from '@/context/currency-context'
import { SessionProvider, useSession } from '@/context/session-context'
import { WalletProvider } from '@/context/wallet-context'
import { colors } from '@/theme'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

SystemUI.setBackgroundColorAsync(colors.background)
SplashScreen.preventAutoHideAsync()

function RootNavigator() {
  const { session, isLoading } = useSession()

  useEffect(() => {
    if (!isLoading) SplashScreen.hideAsync()
  }, [isLoading])

  // Só monta a navegação depois de ler a sessão salva; senão um link direto para uma tela
  // protegida (ou recarregar a página na web) seria desviado antes de saber se há login
  if (isLoading) return null

  // Telas protegidas: sem sessão, o Expo Router manda para o index, que redireciona ao login
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'none',
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="index" />

      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="alerts" />
        <Stack.Screen name="trips/[id]" />
      </Stack.Protected>

      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)/login" />
        <Stack.Screen name="(auth)/register" />
      </Stack.Protected>
    </Stack>
  )
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <CurrencyProvider>
          <WalletProvider>
            <StatusBar style="light" />
            <RootNavigator />
          </WalletProvider>
        </CurrencyProvider>
      </SessionProvider>
    </SafeAreaProvider>
  )
}
