import { HistoryStatus } from '@/components/molecules/history-status'
import { PeriodSelector } from '@/components/molecules/period-selector'
import { AppShell } from '@/components/organisms/app-shell'
import { PairBar } from '@/components/organisms/pair-bar'
import { CompareCard } from '@/components/organisms/compare-card'
import { DiarySection } from '@/components/organisms/diary-section'
import { RangeCard } from '@/components/organisms/range-card'
import { RatesGate } from '@/components/organisms/rates-gate'
import { ScreenHeader } from '@/components/organisms/screen-header'
import { WalletBar } from '@/components/organisms/wallet-bar'
import { useCurrency } from '@/context/currency-context'
import { Period } from '@/data/history'
import { useRateHistory } from '@/hooks/use-rate-history'
import { firstLastChange } from '@/lib/rates'
import { spacing } from '@/theme'
import { useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'

export default function Historico() {
  return (
    <RatesGate>
      <HistoricoScreen />
    </RatesGate>
  )
}

function HistoricoScreen() {
  const { from, to } = useCurrency()
  const [period, setPeriod] = useState<Period>('30D')
  const { points, status, reload } = useRateHistory(from.code, to.code, period)
  const change = firstLastChange(points.map(point => point.rate))

  return (
    <AppShell>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <ScreenHeader caption="Exchanger · Histórico" title={`Histórico ${to.code}/${from.code}`} />

        <WalletBar />

        <PairBar />

        <PeriodSelector value={period} onChange={setPeriod} />

        {status === 'ready' && change !== null ? (
          <>
            <RangeCard points={points} />
            <CompareCard start={points[0].date} end={points[points.length - 1].date} change={change} />
          </>
        ) : (
          <HistoryStatus status={status} reload={reload} />
        )}

        <DiarySection />
      </ScrollView>
    </AppShell>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
})
