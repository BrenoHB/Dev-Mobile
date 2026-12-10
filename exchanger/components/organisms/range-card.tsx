import { StyleSheet, View } from 'react-native'
import { AppCard } from '@/components/molecules/app-card'
import { RateChart } from '@/components/molecules/rate-chart'
import { Stat } from '@/components/molecules/stat'
import { RatePoint } from '@/hooks/use-rate-history'
import { formatNumber } from '@/lib/format'
import { colors, spacing } from '@/theme'

type RangeCardProps = {
  points: RatePoint[]
}

export function RangeCard({ points }: RangeCardProps) {
  const rates = points.map(point => point.rate)

  return (
    <AppCard>
      <View style={styles.header}>
        <Stat label="Máxima" value={formatNumber(Math.max(...rates), 4)} color={colors.positive} />
        <Stat
          label="Mínima"
          value={formatNumber(Math.min(...rates), 4)}
          color={colors.negative}
          align="right"
        />
      </View>
      <RateChart points={points} height={190} />
    </AppCard>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
})
