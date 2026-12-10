import { AppText } from '@/components/atoms/app-text'
import { AppCard } from '@/components/molecules/app-card'
import { AppShell } from '@/components/organisms/app-shell'
import { RatesGate } from '@/components/organisms/rates-gate'
import { useCurrency } from '@/context/currency-context'
import { ExpenseInput, Trip, useTrip } from '@/hooks/use-trips'
import { describeError } from '@/lib/api'
import { confirmRemove } from '@/lib/confirm'
import { formatNumber, parseNumber } from '@/lib/format'
import { colors, radius, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native'

const categories = ['Estadia', 'Alimentação', 'Locomoção', 'Compras']

export default function TripPage() {
  return (
    <RatesGate>
      <TripScreen />
    </RatesGate>
  )
}

function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { trip, status, reload, addExpense, removeExpense } = useTrip(Number(id))

  return (
    <AppShell>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/trip'))}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <Feather name="arrow-left" size={20} color={colors.text} />
          </Pressable>
          <View>
            <AppText variant="caption" color={colors.gold}>Exchanger · Viagem</AppText>
            <AppText variant="title">Meu orçamento</AppText>
          </View>
        </View>

        {status === 'ready' && trip ? (
          <TripDetails trip={trip} addExpense={addExpense} removeExpense={removeExpense} />
        ) : (
          <AppCard style={styles.statusCard}>
            {status === 'error' ? (
              <>
                <AppText color={colors.textMuted}>Não foi possível carregar a viagem.</AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={reload}
                  style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
                  <AppText color={colors.gold}>Tentar de novo</AppText>
                </Pressable>
              </>
            ) : (
              <ActivityIndicator color={colors.gold} />
            )}
          </AppCard>
        )}
      </ScrollView>
    </AppShell>
  )
}

type TripDetailsProps = {
  trip: Trip
  addExpense: (input: ExpenseInput) => Promise<void>
  removeExpense: (expenseId: number) => Promise<void>
}

function TripDetails({ trip, addExpense, removeExpense }: TripDetailsProps) {
  const { getCurrency } = useCurrency()
  const [modalVisible, setModalVisible] = useState(false)
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(categories[0])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')

  const rate = getCurrency(trip.currency)?.rate ?? 0
  const spent = trip.expenses.reduce((total, expense) => total + expense.amount, 0)
  const remaining = Math.max(trip.budget - spent, 0)
  const progress = Math.min(spent / trip.budget, 1)
  const canSave = !saving && title.trim() !== '' && parseNumber(amount) > 0

  const openForm = () => {
    setError('')
    setModalVisible(true)
  }

  const saveExpense = async () => {
    if (!canSave) return
    setSaving(true)
    setError('')
    try {
      await addExpense({ title: title.trim(), category, amount: parseNumber(amount) })
      setTitle('')
      setAmount('')
      setModalVisible(false)
    } catch (caught) {
      const { message, fields } = describeError(caught)
      setError(fields ? Object.values(fields)[0] : message)
    } finally {
      setSaving(false)
    }
  }

  const deleteExpense = (expenseId: number) => {
    setListError('')
    removeExpense(expenseId).catch(() => setListError('Não foi possível apagar a despesa.'))
  }

  return (
    <>
      <AppCard style={styles.budgetCard}>
        <View style={styles.cardTopline}>
          <View style={styles.tripCopy}>
            <AppText variant="caption">Viagem internacional</AppText>
            <AppText variant="label" style={styles.tripName}>{trip.name}</AppText>
          </View>
          <View style={styles.currencyBadge}>
            <AppText style={styles.currencyBadgeText}>{trip.currency}</AppText>
          </View>
        </View>
        <View style={styles.budgetValues}>
          <View>
            <AppText color={colors.textMuted}>Disponível</AppText>
            <AppText variant="amount">{formatNumber(remaining)}</AppText>
            <AppText color={colors.textMuted}>{trip.currency}</AppText>
          </View>
          <View style={styles.budgetTotal}>
            <AppText color={colors.textMuted}>Orçamento</AppText>
            <AppText variant="label">{formatNumber(trip.budget)} {trip.currency}</AppText>
          </View>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
        </View>
        <View style={styles.progressFooter}>
          <AppText color={colors.textMuted}>{Math.round(progress * 100)}% utilizado</AppText>
          <AppText color={colors.textMuted}>≈ R$ {formatNumber(spent * rate)}</AppText>
        </View>
      </AppCard>

      <View style={styles.statsRow}>
        <Stat label="Gasto" value={`${formatNumber(spent)} ${trip.currency}`} color={colors.negative} />
        <Stat label="Lançamentos" value={String(trip.expenses.length)} color={colors.gold} />
        <Stat label="Taxa usada" value={`R$ ${formatNumber(rate, 4)}`} color={colors.positive} />
      </View>

      <View style={styles.sectionHeader}>
        <View>
          <AppText variant="caption">Despesas da viagem</AppText>
          <AppText color={colors.textMuted} style={styles.sectionHint}>Acompanhe seus gastos em tempo real</AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Adicionar despesa"
          onPress={openForm}
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
          <Feather name="plus" size={18} color={colors.background} />
        </Pressable>
      </View>

      <View style={styles.expenseList}>
        {listError !== '' && <AppText style={styles.error}>{listError}</AppText>}
        {trip.expenses.length === 0 && (
          <AppCard style={styles.statusCard}>
            <Feather name="shopping-bag" size={22} color={colors.textMuted} />
            <AppText color={colors.textMuted}>Nenhuma despesa lançada ainda</AppText>
          </AppCard>
        )}
        {trip.expenses.map(expense => (
          <AppCard key={expense.id} style={styles.expenseCard}>
            <View style={styles.expenseIcon}>
              <Feather name={expense.category === 'Alimentação' ? 'coffee' : expense.category === 'Estadia' ? 'home' : 'navigation'} size={17} color={colors.gold} />
            </View>
            <View style={styles.expenseCopy}>
              <AppText variant="label">{expense.title}</AppText>
              <AppText color={colors.textMuted}>{expense.category}</AppText>
            </View>
            <AppText variant="label">{formatNumber(expense.amount)} {trip.currency}</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Apagar despesa ${expense.title}`}
              onPress={() => confirmRemove('Apagar despesa?', 'Essa despesa sai da viagem.', () => deleteExpense(expense.id))}
              style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
              <Feather name="trash-2" size={17} color={colors.negative} />
            </Pressable>
          </AppCard>
        ))}
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="caption" color={colors.gold}>Novo lançamento</AppText>
                <AppText variant="label">Adicionar despesa</AppText>
              </View>
              <Pressable onPress={() => setModalVisible(false)} style={styles.closeButton}>
                <Feather name="x" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
            <TextInput
              value={title}
              onChangeText={setTitle}
              maxLength={60}
              placeholder="Nome da despesa"
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.gold}
              style={styles.input}
            />
            <View style={styles.amountInput}>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="Valor"
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.gold}
                style={[styles.input, styles.amountField]}
              />
              <AppText variant="label">{trip.currency}</AppText>
            </View>
            <AppText variant="caption">Categoria</AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
              {categories.map(option => (
                <Pressable
                  key={option}
                  onPress={() => setCategory(option)}
                  style={[styles.categoryChip, category === option && styles.categoryChipActive]}>
                  <AppText style={category === option ? styles.categoryTextActive : styles.categoryText}>{option}</AppText>
                </Pressable>
              ))}
            </ScrollView>
            {error !== '' && <AppText style={styles.error}>{error}</AppText>}
            <Pressable
              onPress={saveExpense}
              disabled={!canSave}
              style={({ pressed }) => [styles.saveButton, !canSave && styles.disabled, pressed && styles.pressed]}>
              <AppText style={styles.saveButtonText}>{saving ? 'Salvando...' : 'Adicionar despesa'}</AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  )
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statDot, { backgroundColor: color }]} />
      <AppText variant="caption">{label}</AppText>
      <AppText variant="label" style={styles.statValue}>{value}</AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder },
  budgetCard: { padding: spacing.lg },
  cardTopline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.md },
  tripCopy: { flex: 1 },
  tripName: { marginTop: spacing.sm },
  currencyBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  currencyBadgeText: { color: colors.gold, fontWeight: '700' },
  budgetValues: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: spacing.xl },
  budgetTotal: { alignItems: 'flex-end', gap: spacing.sm },
  progressTrack: { height: 8, marginTop: spacing.lg, overflow: 'hidden', borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  progressBar: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.gold },
  progressFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, minHeight: 84, padding: spacing.md, justifyContent: 'space-between', borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder },
  statDot: { width: 7, height: 7, borderRadius: 4 },
  statValue: { fontSize: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionHint: { marginTop: spacing.sm, fontSize: 12 },
  addButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: colors.gold },
  expenseList: { gap: spacing.md },
  expenseCard: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: spacing.md },
  expenseIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  expenseCopy: { flex: 1, gap: 4 },
  deleteButton: { padding: spacing.xs },
  statusCard: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  retryButton: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  modalSheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  closeButton: { padding: spacing.sm },
  input: { height: 50, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.surfaceBorder, backgroundColor: colors.background, color: colors.text, fontSize: 15 },
  amountInput: { height: 50, flexDirection: 'row', alignItems: 'center', paddingRight: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.surfaceBorder, backgroundColor: colors.background },
  amountField: { flex: 1, minWidth: 0, borderWidth: 0, backgroundColor: 'transparent' },
  categoryList: { gap: spacing.sm },
  categoryChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  categoryChipActive: { backgroundColor: colors.gold },
  categoryText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  categoryTextActive: { color: colors.background, fontSize: 12, fontWeight: '700' },
  error: { fontSize: 13, color: colors.negative },
  saveButton: { height: 50, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm, borderRadius: radius.md, backgroundColor: colors.gold },
  saveButtonText: { color: colors.background, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.65 },
})
