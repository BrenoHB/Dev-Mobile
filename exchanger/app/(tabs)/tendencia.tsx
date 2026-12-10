import { AppText } from '@/components/atoms/app-text'
import { AppCard } from '@/components/molecules/app-card'
import { HistoryStatus } from '@/components/molecules/history-status'
import { Notice } from '@/components/molecules/notice'
import { PeriodSelector } from '@/components/molecules/period-selector'
import { RateChart } from '@/components/molecules/rate-chart'
import { AppShell } from '@/components/organisms/app-shell'
import { PairBar } from '@/components/organisms/pair-bar'
import { ScreenHeader } from '@/components/organisms/screen-header'
import { TrendCard } from '@/components/organisms/trend-card'
import { RatesGate } from '@/components/organisms/rates-gate'
import { WalletBar } from '@/components/organisms/wallet-bar'
import { useCurrency } from '@/context/currency-context'
import { pairRate } from '@/data/currencies'
import { Period, periodLabels } from '@/data/history'
import { useRateHistory } from '@/hooks/use-rate-history'
import { formatNumber } from '@/lib/format'
import { trendChange } from '@/lib/rates'
import { colors, radius, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

export default function Tendencia() {
  return (
    <RatesGate>
      <TendenciaScreen />
    </RatesGate>
  )
}

function TendenciaScreen() {
  const { from, to } = useCurrency()
  const [period, setPeriod] = useState<Period>('7D')
  const { points, status, reload } = useRateHistory(from.code, to.code, period)
  const rates = points.map(point => point.rate)
  const change = trendChange(rates)
  const rate = pairRate(from, to)

  return (
    <AppShell>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <ScreenHeader caption="Exchanger · Leitura do momento" title="Tendência" />

        <WalletBar />

        <PairBar />

        <PeriodSelector value={period} onChange={setPeriod} />

        {status === 'ready' && change !== null ? (
          <>
            <TrendCard currencyName={to.name} change={change} periodLabel={periodLabels[period]} />

            <AppCard style={styles.chartCard}>
              <View style={styles.chartHeader}>
                <View>
                  <AppText variant="caption">Histórico do par</AppText>
                  <AppText variant="label" style={styles.pairLabel}>{to.code} / {from.code}</AppText>
                </View>
                <AppText color={colors.textMuted}>{`${from.symbol} ${formatNumber(rate, 4)}`}</AppText>
              </View>
              <RateChart points={points} height={190} />
              <View style={styles.rangeRow}>
                <Metric label="Mínima" value={formatNumber(Math.min(...rates), 4)} />
                <Metric label="Máxima" value={formatNumber(Math.max(...rates), 4)} />
                <Metric label="Atual" value={formatNumber(rate, 4)} accent />
              </View>
            </AppCard>
          </>
        ) : (
          <HistoryStatus status={status} reload={reload} />
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Criar alerta para este par"
          onPress={() => router.push('/alerts')}
          style={({ pressed }) => [styles.alertButton, pressed && styles.pressed]}>
          <View style={styles.alertButtonIcon}>
            <Feather name="bell" size={17} color={colors.gold} />
          </View>
          <View style={styles.alertButtonCopy}>
            <AppText variant="label">Acompanhar {from.code}/{to.code}</AppText>
            <AppText color={colors.textMuted}>Crie um alerta para esta cotação</AppText>
          </View>
          <Feather name="arrow-up-right" size={18} color={colors.gold} />
        </Pressable>

        <AppCard style={styles.methodCard}>
          <View style={styles.methodHeader}>
            <View style={styles.methodIcon}>
              <Feather name="activity" size={18} color={colors.gold} />
            </View>
            <View style={styles.methodHeading}>
              <AppText variant="caption">Leitura do momento</AppText>
              <AppText variant="label" style={styles.methodTitle}>Como calculamos</AppText>
            </View>
            <View style={styles.periodBadge}>
              <AppText style={styles.periodBadgeText}>{period}</AppText>
            </View>
          </View>

          <AppText style={styles.explanation}>
            A tendência traça a linha reta que melhor passa pelas cotações do período para mostrar a direção do par.
          </AppText>

          <View style={styles.methodSteps}>
            <MethodStep number="01" title="Observamos" description={`as cotações dos últimos ${periodLabels[period]}`} />
            <MethodStep number="02" title="Traçamos" description="a linha reta que melhor passa por elas" />
            <MethodStep number="03" title="Medimos" description="quanto ela subiu ou desceu (até ±0,5% é estável)" />
          </View>

          <View style={styles.methodFooter}>
            <Feather name="shield" size={14} color={colors.textMuted} />
            <AppText color={colors.textMuted} style={styles.footerText}>
              É uma leitura estatística, não uma previsão financeira.
            </AppText>
          </View>
        </AppCard>

        <Notice>
          Isto é uma leitura estatística do histórico, não uma previsão nem recomendação financeira.
          Câmbio pode mudar de direção a qualquer momento.
        </Notice>
      </ScrollView>
    </AppShell>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  methodCard: { padding: spacing.lg },
  methodHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  methodIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: `${colors.gold}1A` },
  methodHeading: { flex: 1, gap: spacing.xs },
  methodTitle: { fontSize: 17 },
  periodBadge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  periodBadgeText: { color: colors.gold, fontSize: 11, fontWeight: '700' },
  explanation: { marginTop: spacing.lg, fontSize: 14, lineHeight: 21, color: colors.textMuted },
  methodSteps: { marginTop: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.surfaceBorder },
  methodStep: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  stepNumber: { width: 28, color: colors.gold, fontFamily: 'monospace', fontSize: 11, fontWeight: '700' },
  stepCopy: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xs, rowGap: 2 },
  stepTitle: { fontSize: 13 },
  stepDescription: { fontSize: 13 },
  methodFooter: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.surfaceBorder },
  footerText: { flex: 1, fontSize: 11, lineHeight: 16 },
  chartCard: { padding: spacing.lg },
  chartHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: spacing.lg },
  pairLabel: { marginTop: spacing.sm },
  rangeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  metric: { gap: spacing.xs },
  alertButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder },
  alertButtonIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.surfaceRaised },
  alertButtonCopy: { flex: 1, gap: 4 },
  pressed: { opacity: 0.65 },
})

function Metric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={styles.metric}>
      <AppText variant="caption">{label}</AppText>
      <AppText variant="label" color={accent ? colors.gold : colors.text}>{value}</AppText>
    </View>
  )
}

function MethodStep({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <View style={styles.methodStep}>
      <AppText style={styles.stepNumber}>{number}</AppText>
      <View style={styles.stepCopy}>
        <AppText variant="label" style={styles.stepTitle}>{title}</AppText>
        <AppText color={colors.textMuted} style={styles.stepDescription}>{description}</AppText>
      </View>
    </View>
  )
}
