import { AppText } from '@/components/atoms/app-text'
import { AppCard } from '@/components/molecules/app-card'
import { LoadStatus } from '@/context/currency-context'
import { colors, radius, spacing } from '@/theme'
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native'

type HistoryStatusProps = {
  status: LoadStatus
  reload: () => void
}

export function HistoryStatus({ status, reload }: HistoryStatusProps) {
  return (
    <AppCard style={styles.card}>
      {status === 'loading' && <ActivityIndicator color={colors.gold} />}
      {status === 'error' && (
        <>
          <AppText color={colors.textMuted}>Não foi possível carregar o histórico.</AppText>
          <Pressable accessibilityRole="button" onPress={reload} style={styles.button}>
            <AppText style={styles.buttonText}>Tentar de novo</AppText>
          </Pressable>
        </>
      )}
      {status === 'ready' && <AppText color={colors.textMuted}>Sem cotações neste período.</AppText>}
    </AppCard>
  )
}

const styles = StyleSheet.create({
  card: {
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  button: {
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  buttonText: {
    color: colors.gold,
    fontWeight: '600',
  },
})
