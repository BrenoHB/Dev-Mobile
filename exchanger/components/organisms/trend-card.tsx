import { AppText } from '@/components/atoms/app-text'
import { AppCard } from '@/components/molecules/app-card'
import { formatNumber } from '@/lib/format'
import { trendDirection } from '@/lib/rates'
import { colors, fonts, radius, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { StyleSheet, View } from 'react-native'

type TrendCardProps = {
  currencyName: string
  change: number
  periodLabel: string
}

const LOOKS = {
  up: { color: colors.positive, icon: 'trending-up', title: 'Tendência de alta', movement: 'em movimento de subida' },
  down: { color: colors.negative, icon: 'trending-down', title: 'Tendência de baixa', movement: 'em movimento de queda' },
  flat: { color: colors.gold, icon: 'minus', title: 'Tendência estável', movement: 'sem direção clara' },
} as const

export function TrendCard({ currencyName, change, periodLabel }: TrendCardProps) {
  const look = LOOKS[trendDirection(change)]

  return (
    <AppCard style={styles.card}>
      <View style={[styles.badge, { backgroundColor: `${look.color}1F` }]}>
        <Feather name={look.icon} size={26} color={look.color} />
      </View>

      <AppText variant="title" color={look.color} style={styles.title}>
        {look.title}
      </AppText>

      <AppText color={colors.textMuted} style={styles.description}>
        {`${currencyName} ${look.movement} nos últimos ${periodLabel}`}
      </AppText>

      <AppText color={look.color} style={styles.value}>
        {`${change >= 0 ? '+' : ''}${formatNumber(change, 1)}%`}
      </AppText>

      <AppText color={colors.textMuted} style={styles.legend}>
        na linha de tendência do período
      </AppText>
    </AppCard>
  )
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    marginTop: spacing.xl,
  },
  description: {
    marginTop: spacing.sm,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  value: {
    fontFamily: fonts.mono,
    fontSize: 30,
    letterSpacing: 1,
    marginTop: spacing.xl,
  },
  legend: {
    marginTop: spacing.xs,
    fontSize: 12,
  },
})
