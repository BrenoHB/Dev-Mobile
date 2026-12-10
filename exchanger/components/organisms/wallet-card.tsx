import { AppText } from '@/components/atoms/app-text'
import { Flag } from '@/components/atoms/flag'
import { AppCard } from '@/components/molecules/app-card'
import { useCurrency } from '@/context/currency-context'
import { useWallet } from '@/context/wallet-context'
import { Currency, convert } from '@/data/currencies'
import { describeError } from '@/lib/api'
import { formatNumber } from '@/lib/format'
import { colors, radius, spacing } from '@/theme'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

type WalletCardProps = {
  from: Currency
  to: Currency
  amount: number
}

export function WalletCard({ from, to, amount }: WalletCardProps) {
  const { getCurrency } = useCurrency()
  const { wallet, status, buy, exchange } = useWallet()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const value = Math.round(amount * 100) / 100
  const fromReal = from.code === 'BRL'
  const available = fromReal ? wallet.balance : (wallet.holdings.find(holding => holding.currency === from.code)?.amount ?? 0)
  const missingBalance = status === 'ready' && value > available
  const canSave = status === 'ready' && value > 0 && !missingBalance && !saving
  const converted = `${formatNumber(convert(value, from, to))} ${to.code}`

  const confirm = async () => {
    if (!canSave) return
    setSaving(true)
    setError('')
    try {
      if (fromReal) await buy(to.code, value)
      else await exchange(from.code, to.code, value)
    } catch (caught) {
      const { message, fields } = describeError(caught)
      setError(fields ? Object.values(fields)[0] : message)
    } finally {
      setSaving(false)
    }
  }

  if (status === 'error') return null

  const label = fromReal
    ? `Comprar ${converted} por R$ ${formatNumber(value)}`
    : `Trocar ${formatNumber(value)} ${from.code} por ${converted}`

  return (
    <>
      <View style={styles.purchase}>
        {!fromReal && available === 0 ? (
          status === 'ready' && (
            <AppText color={colors.textMuted}>Você não tem {from.code}. Compre com reais primeiro.</AppText>
          )
        ) : (
          <>
            <Pressable
              onPress={confirm}
              disabled={!canSave}
              style={({ pressed }) => [styles.buyButton, !canSave && styles.disabled, pressed && styles.pressed]}>
              <AppText style={styles.buyText}>{saving ? (fromReal ? 'Comprando...' : 'Trocando...') : label}</AppText>
            </Pressable>
            {!fromReal && (
              <AppText color={colors.textMuted} style={styles.small}>
                Você tem {formatNumber(available)} {from.code}
              </AppText>
            )}
            {missingBalance && (
              <AppText style={styles.error}>{fromReal ? 'Saldo insuficiente' : `Saldo insuficiente em ${from.code}`}</AppText>
            )}
          </>
        )}
        {error !== '' && <AppText style={styles.error}>{error}</AppText>}
      </View>

      {wallet.holdings.length > 0 && (
        <AppCard style={styles.holdings}>
          <AppText variant="caption">Suas moedas</AppText>
          {wallet.holdings.map(holding => {
            const currency = getCurrency(holding.currency)
            return (
              <View key={holding.currency} style={styles.holding}>
                <Flag country={currency?.country ?? null} width={28} />
                <View style={styles.holdingCopy}>
                  <AppText variant="label">{holding.currency}</AppText>
                  <AppText color={colors.textMuted} style={styles.small} numberOfLines={1}>
                    {currency?.name}
                  </AppText>
                </View>
                <View style={styles.holdingValues}>
                  <AppText variant="label">
                    {formatNumber(holding.amount)} {holding.currency}
                  </AppText>
                  {currency && (
                    <AppText color={colors.textMuted} style={styles.small}>
                      ≈ R$ {formatNumber(holding.amount * currency.rate)} hoje
                    </AppText>
                  )}
                </View>
              </View>
            )
          })}
        </AppCard>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  purchase: { gap: spacing.sm },
  buyButton: { minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.gold },
  buyText: { color: colors.background, fontWeight: '700', textAlign: 'center' },
  small: { fontSize: 12 },
  error: { fontSize: 13, color: colors.negative },
  holdings: { padding: spacing.lg, gap: spacing.md },
  holding: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.surfaceBorder },
  holdingCopy: { flex: 1, gap: 2 },
  holdingValues: { alignItems: 'flex-end', gap: 2 },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.65 },
})
