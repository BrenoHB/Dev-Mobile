import { AppText } from '@/components/atoms/app-text'
import { AddBalanceModal } from '@/components/organisms/add-balance-modal'
import { useWallet } from '@/context/wallet-context'
import { formatNumber } from '@/lib/format'
import { colors, fonts, radius, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

export function WalletBar() {
  const { wallet, status, reload } = useWallet()
  const [modalVisible, setModalVisible] = useState(false)

  return (
    <View style={styles.bar}>
      <View style={styles.copy}>
        <AppText color={colors.textMuted} style={styles.label}>Saldo disponível</AppText>
        {status === 'error' ? (
          <Pressable accessibilityRole="button" onPress={reload} style={({ pressed }) => pressed && styles.pressed}>
            <AppText color={colors.gold} style={styles.retry}>Tentar de novo</AppText>
          </Pressable>
        ) : (
          <AppText style={styles.balance} numberOfLines={1}>
            {status === 'loading' ? '...' : `R$ ${formatNumber(wallet.balance)}`}
          </AppText>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Adicionar saldo"
        onPress={() => setModalVisible(true)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Feather name="plus" size={15} color={colors.gold} />
        <AppText color={colors.gold} style={styles.buttonText}>Adicionar saldo</AppText>
      </Pressable>

      <AddBalanceModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
  },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  label: { fontSize: 12 },
  balance: { fontFamily: fonts.mono, fontSize: 18, fontWeight: '600', color: colors.text },
  retry: { fontSize: 13, fontWeight: '600' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  buttonText: { fontSize: 13, fontWeight: '600' },
  pressed: { opacity: 0.65 },
})
