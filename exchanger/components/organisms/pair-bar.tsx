import { AppText } from '@/components/atoms/app-text'
import { IconButton } from '@/components/atoms/icon-button'
import { CurrencyPicker } from '@/components/molecules/currency-picker'
import { CurrencySelectModal } from '@/components/molecules/currency-select-modal'
import { useCurrency } from '@/context/currency-context'
import { colors, radius, spacing } from '@/theme'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

export function PairBar() {
  const { from, to, setFrom, setTo, swap } = useCurrency()
  const [picker, setPicker] = useState<'from' | 'to' | null>(null)

  const select = (code: string) => {
    if (picker === 'from') setFrom(code)
    if (picker === 'to') setTo(code)
    setPicker(null)
  }

  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        <AppText variant="caption">De</AppText>
        <CurrencyPicker currency={from} onPress={() => setPicker('from')} />
      </View>

      <IconButton
        accessibilityRole="button"
        accessibilityLabel="Inverter moedas"
        onPress={swap}
        style={styles.swap}>
        <MaterialCommunityIcons name="swap-horizontal" size={17} color={colors.gold} />
      </IconButton>

      <View style={[styles.side, styles.right]}>
        <AppText variant="caption">Para</AppText>
        <CurrencyPicker currency={to} reverse onPress={() => setPicker('to')} />
      </View>

      <CurrencySelectModal
        visible={picker !== null}
        selected={picker === 'from' ? from.code : to.code}
        onSelect={select}
        onClose={() => setPicker(null)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
  },
  side: {
    gap: spacing.xs,
  },
  right: {
    alignItems: 'flex-end',
  },
  swap: {
    width: 34,
    height: 34,
  },
})
