import { AppText } from '@/components/atoms/app-text'
import { useCurrency } from '@/context/currency-context'
import { DiaryEntry as Entry } from '@/hooks/use-diary'
import { confirmRemove } from '@/lib/confirm'
import { formatNumber, isoToBrDate } from '@/lib/format'
import { NO_COMPARISON, diaryResult } from '@/lib/rates'
import { colors, fonts, radius, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { Pressable, StyleSheet, View } from 'react-native'

type DiaryEntryProps = {
  entry: Entry
  onRemove: () => void
}

export function DiaryEntry({ entry, onRemove }: DiaryEntryProps) {
  const { getCurrency, status } = useCurrency()
  const isBuy = entry.type === 'buy'
  const current = getCurrency(entry.currency)
  const result = current ? Math.round(diaryResult(entry, current.rate) * 100) / 100 : null

  return (
    <View style={styles.row}>
      <View style={[styles.directionIcon, isBuy ? styles.buyIcon : styles.sellIcon]}>
        <Feather name={isBuy ? 'arrow-down-left' : 'arrow-up-right'} size={16} color={isBuy ? colors.positive : colors.negative} />
      </View>
      <View style={styles.copy}>
        <AppText variant="label">{entry.description}</AppText>
        <AppText color={colors.textMuted} style={styles.meta}>
          {isoToBrDate(entry.date)} · {isBuy ? 'Compra' : 'Venda'}
        </AppText>
        {result === null && status === 'ready' && (
          <AppText color={colors.textMuted} style={styles.meta}>
            {NO_COMPARISON}
          </AppText>
        )}
      </View>
      <View style={styles.values}>
        <AppText variant="label" style={styles.amount}>
          {formatNumber(entry.amount)} {entry.currency}
        </AppText>
        <AppText style={styles.rate}>R$ {formatNumber(entry.rate, 4)}</AppText>
        {result !== null && (
          <AppText style={[styles.result, { color: result >= 0 ? colors.positive : colors.negative }]}>
            {result >= 0 ? '+' : '−'}R$ {formatNumber(Math.abs(result))}
          </AppText>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Apagar registro ${entry.description}`}
        onPress={() => confirmRemove('Apagar registro?', 'Essa troca sai do seu diário.', onRemove)}
        style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
        <Feather name="trash-2" size={17} color={colors.negative} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },
  directionIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  buyIcon: { backgroundColor: 'rgba(78, 203, 142, 0.12)' },
  sellIcon: { backgroundColor: 'rgba(228, 104, 93, 0.12)' },
  copy: { flex: 1, gap: 4 },
  meta: { fontSize: 12 },
  values: { alignItems: 'flex-end', gap: 4 },
  amount: { fontSize: 13 },
  rate: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.textMuted,
  },
  result: {
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: { padding: spacing.xs },
  pressed: { opacity: 0.65 },
})
