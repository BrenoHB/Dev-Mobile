import { StyleSheet, View } from 'react-native'
import { AppText } from '@/components/atoms/app-text'
import { AppCard } from '@/components/molecules/app-card'
import { RateChart } from '@/components/molecules/rate-chart'
import { Currency, pairDate, pairRate } from '@/data/currencies'
import { useRateHistory } from '@/hooks/use-rate-history'
import { formatDayMonth, formatNumber } from '@/lib/format'
import { colors, spacing } from '@/theme'

type RateCardProps = {
  from: Currency
  to: Currency
}

export function RateCard({ from, to }: RateCardProps) {
  const { points, status } = useRateHistory(from.code, to.code, '30D')

  return (
    <AppCard>
      <View style={styles.header}>
        <AppText variant="caption">{`Cotação de ${formatDayMonth(pairDate(from, to))}`}</AppText>
        <AppText variant="caption" color={colors.gold}>{`${to.code}/${from.code}`}</AppText>
      </View>

      <AppText variant="rate" style={styles.value}>
        {formatNumber(pairRate(from, to), 4)}
      </AppText>

      {status === 'ready' && <RateChart points={points} height={150} />}
    </AppCard>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  value: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
})
