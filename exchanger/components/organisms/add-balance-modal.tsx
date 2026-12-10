import { AppText } from '@/components/atoms/app-text'
import { useWallet } from '@/context/wallet-context'
import { describeError } from '@/lib/api'
import { formatNumber, parseNumber } from '@/lib/format'
import { colors, radius, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { useState } from 'react'
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native'

type AddBalanceModalProps = {
  visible: boolean
  onClose: () => void
}

export function AddBalanceModal({ visible, onClose }: AddBalanceModalProps) {
  const { wallet, deposit } = useWallet()
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const value = parseNumber(amount)
  const canSave = !saving && value > 0

  const close = () => {
    setAmount('')
    setError('')
    onClose()
  }

  const save = async () => {
    if (!canSave) return
    setSaving(true)
    setError('')
    try {
      await deposit(value)
      close()
    } catch (caught) {
      const { message, fields } = describeError(caught)
      setError(fields ? Object.values(fields)[0] : message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <AppText variant="caption" color={colors.gold}>Saldo fictício</AppText>
              <AppText variant="label">Adicionar saldo</AppText>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={close} style={styles.closeButton}>
              <Feather name="x" size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <AppText color={colors.textMuted}>Saldo atual: R$ {formatNumber(wallet.balance)}</AppText>

          <View style={styles.amountInput}>
            <AppText variant="label">R$</AppText>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="1.000,00"
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.gold}
              style={styles.amountField}
            />
          </View>

          {error !== '' && <AppText style={styles.error}>{error}</AppText>}

          <Pressable
            onPress={save}
            disabled={!canSave}
            style={({ pressed }) => [styles.saveButton, !canSave && styles.disabled, pressed && styles.pressed]}>
            <AppText style={styles.saveButtonText}>{saving ? 'Salvando...' : 'Adicionar'}</AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  closeButton: { padding: spacing.sm },
  amountInput: { height: 50, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.surfaceBorder, backgroundColor: colors.background },
  amountField: { flex: 1, minWidth: 0, height: '100%', color: colors.text, fontSize: 15 },
  error: { fontSize: 13, color: colors.negative },
  saveButton: { height: 50, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm, borderRadius: radius.md, backgroundColor: colors.gold },
  saveButtonText: { color: colors.background, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.65 },
})
