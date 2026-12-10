import { AppText } from '@/components/atoms/app-text'
import { AppShell } from '@/components/organisms/app-shell'
import { useCurrency } from '@/context/currency-context'
import { colors, radius, spacing } from '@/theme'
import { ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native'

export function RatesGate({ children }: { children: ReactNode }) {
  const { status, reload } = useCurrency()

  if (status === 'ready') return <>{children}</>

  return (
    <AppShell style={styles.center}>
      {status === 'loading' ? (
        <ActivityIndicator size="large" color={colors.gold} />
      ) : (
        <>
          <AppText style={styles.message}>Não foi possível carregar as cotações.</AppText>
          <Pressable accessibilityRole="button" onPress={reload} style={styles.button}>
            <AppText style={styles.buttonText}>Tentar de novo</AppText>
          </Pressable>
        </>
      )}
    </AppShell>
  )
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  message: {
    textAlign: 'center',
  },
  button: {
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  buttonText: {
    color: colors.gold,
    fontWeight: '600',
  },
})
