import { AppText } from '@/components/atoms/app-text'
import { CurrencySelectModal } from '@/components/molecules/currency-select-modal'
import { FavoriteChip } from '@/components/molecules/favorite-chip'
import { AppShell } from '@/components/organisms/app-shell'
import { ConverterCard } from '@/components/organisms/converter-card'
import { RateCard } from '@/components/organisms/rate-card'
import { RatesGate } from '@/components/organisms/rates-gate'
import { ScreenHeader } from '@/components/organisms/screen-header'
import { WalletBar } from '@/components/organisms/wallet-bar'
import { WalletCard } from '@/components/organisms/wallet-card'
import { useCurrency } from '@/context/currency-context'
import { convert, pairRate } from '@/data/currencies'
import { formatNumber, parseNumber } from '@/lib/format'
import { colors, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native'

export default function Converter() {
  return (
    <RatesGate>
      <ConverterScreen />
    </RatesGate>
  )
}

function ConverterScreen() {
  const { from, to, setFrom, setTo, swap, favorites, getCurrency } = useCurrency()
  const [amount, setAmount] = useState('1.000,00')
  const [picker, setPicker] = useState<'from' | 'to' | null>(null)
  const numericAmount = parseNumber(amount)
  const convertedAmount = convert(numericAmount, from, to)
  const rate = pairRate(from, to)

  const selectCurrency = (code: string) => {
    if (picker === 'from') setFrom(code)
    if (picker === 'to') setTo(code)
    setPicker(null)
  }

  const shareConversion = async () => {
    await Share.share({
      message: `${formatNumber(numericAmount)} ${from.code} = ${formatNumber(convertedAmount)} ${to.code}\nCotação: 1 ${to.code} = ${formatNumber(rate, 4)} ${from.code}`,
    })
  }

  return (
    <AppShell>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <ScreenHeader caption="Exchanger · Câmbio" title="Converter" />

        <WalletBar />

        <ConverterCard
          from={from}
          to={to}
          amount={amount}
          onChangeAmount={setAmount}
          onSwap={swap}
          onSelectFrom={() => setPicker('from')}
          onSelectTo={() => setPicker('to')}
          onClear={() => setAmount('')}
          onShare={shareConversion}
        />

        <View style={styles.quickSection}>
          <View style={styles.sectionHeader}>
            <View>
              <AppText variant="caption">Valores rápidos</AppText>
              <AppText color={colors.textMuted} style={styles.helperText}>
                Toque para testar outro valor
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Criar alerta para este par"
              onPress={() => router.push('/alerts')}
              style={({ pressed }) => [styles.alertLink, pressed && styles.pressed]}>
              <Feather name="bell" size={15} color={colors.gold} />
              <AppText style={styles.alertLinkText}>Criar alerta</AppText>
            </Pressable>
          </View>
          <View style={styles.quickValues}>
            {[100, 250, 500, 1000].map(value => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityLabel={`Converter ${value} ${from.code}`}
                onPress={() => setAmount(formatNumber(value))}
                style={({ pressed }) => [styles.quickValue, pressed && styles.pressed]}>
                <AppText variant="label">{formatNumber(value)}</AppText>
                <AppText variant="caption">{from.code}</AppText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.breakdown}>
          <View style={styles.breakdownRow}>
            <AppText color={colors.textMuted}>Valor convertido</AppText>
            <AppText variant="label">{formatNumber(convertedAmount)} {to.code}</AppText>
          </View>
          <View style={styles.breakdownRow}>
            <AppText color={colors.textMuted}>Taxa aplicada</AppText>
            <AppText variant="label">1 {to.code} = {formatNumber(rate, 4)} {from.code}</AppText>
          </View>
        </View>

        <WalletCard from={from} to={to} amount={numericAmount} />

        <RateCard from={from} to={to} />

        <View>
          <AppText variant="caption" style={styles.sectionTitle}>
            Favoritas
          </AppText>
          {favorites.length > 0 ? (
            <View style={styles.favorites}>
              {favorites
                .filter(code => getCurrency(code))
                .map(code => (
                  <FavoriteChip
                    key={code}
                    code={code}
                    active={to.code === code}
                    onPress={() => setTo(code)}
                  />
                ))}
            </View>
          ) : (
            <AppText color={colors.textMuted} style={styles.helperText}>
              Toque na estrela ao escolher uma moeda para fixá-la aqui.
            </AppText>
          )}
        </View>
      </ScrollView>

      <CurrencySelectModal
        visible={picker !== null}
        selected={picker === 'from' ? from.code : to.code}
        onSelect={selectCurrency}
        onClose={() => setPicker(null)}
      />
    </AppShell>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  quickSection: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  helperText: {
    marginTop: spacing.sm,
    fontSize: 12,
  },
  alertLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.md,
    backgroundColor: colors.surface,
  },
  alertLinkText: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '600',
  },
  quickValues: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickValue: {
    flex: 1,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: spacing.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
  },
  breakdown: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  favorites: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.65,
  },
})
