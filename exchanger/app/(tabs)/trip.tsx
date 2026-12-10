import { AppText } from '@/components/atoms/app-text'
import { Flag } from '@/components/atoms/flag'
import { Pill } from '@/components/atoms/pill'
import { AppCard } from '@/components/molecules/app-card'
import { CurrencySelectModal } from '@/components/molecules/currency-select-modal'
import { AppShell } from '@/components/organisms/app-shell'
import { RatesGate } from '@/components/organisms/rates-gate'
import { ScreenHeader } from '@/components/organisms/screen-header'
import { WalletBar } from '@/components/organisms/wallet-bar'
import { useCurrency } from '@/context/currency-context'
import { TripSummary, useTrips } from '@/hooks/use-trips'
import { describeError } from '@/lib/api'
import { confirmRemove } from '@/lib/confirm'
import { formatNumber, parseNumber } from '@/lib/format'
import { colors, radius, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native'

export default function Trips() {
  return (
    <RatesGate>
      <TripsScreen />
    </RatesGate>
  )
}

function TripsScreen() {
  const { to, getCurrency } = useCurrency()
  const { trips, status, reload, add, remove } = useTrips()
  const [formVisible, setFormVisible] = useState(false)
  const [selectVisible, setSelectVisible] = useState(false)
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [budget, setBudget] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')

  const canSave = !saving && name.trim() !== '' && parseNumber(budget) > 0

  const openForm = () => {
    setName('')
    setBudget('')
    setCurrency(to.code !== 'BRL' ? to.code : 'USD')
    setError('')
    setFormVisible(true)
  }

  const createTrip = async () => {
    if (!canSave) return
    setSaving(true)
    setError('')
    try {
      await add({ name: name.trim(), currency, budget: parseNumber(budget) })
      setFormVisible(false)
    } catch (caught) {
      const { message, fields } = describeError(caught)
      setError(fields ? Object.values(fields)[0] : message)
    } finally {
      setSaving(false)
    }
  }

  const removeTrip = (trip: TripSummary) => {
    confirmRemove('Apagar viagem?', 'As despesas dela também serão apagadas.', () => {
      setListError('')
      remove(trip.id).catch(() => setListError('Não foi possível apagar a viagem.'))
    })
  }

  return (
    <AppShell>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <ScreenHeader caption="Exchanger · Viagem" title="Minhas viagens" style={styles.header} />

        <WalletBar />

        <View style={styles.sectionHeader}>
          <AppText variant="caption">
            Suas viagens {trips.length > 0 ? `· ${trips.length}` : ''}
          </AppText>
          <Pill active style={styles.newButton} onPress={openForm}>
            <AppText color={colors.gold} style={styles.newButtonLabel}>+ Nova viagem</AppText>
          </Pill>
        </View>

        {listError !== '' && <AppText style={styles.error}>{listError}</AppText>}

        {status === 'loading' && (
          <AppCard style={styles.statusCard}>
            <ActivityIndicator color={colors.gold} />
          </AppCard>
        )}

        {status === 'error' && (
          <AppCard style={styles.statusCard}>
            <AppText color={colors.textMuted}>Não foi possível carregar as viagens.</AppText>
            <Pressable
              accessibilityRole="button"
              onPress={reload}
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
              <AppText color={colors.gold}>Tentar de novo</AppText>
            </Pressable>
          </AppCard>
        )}

        {status === 'ready' && trips.length === 0 && (
          <AppCard style={styles.statusCard}>
            <Feather name="map" size={22} color={colors.textMuted} />
            <AppText color={colors.textMuted}>Nenhuma viagem ainda</AppText>
          </AppCard>
        )}

        {status === 'ready' &&
          trips.map(trip => {
            const progress = Math.min(trip.spent / trip.budget, 1)

            return (
              <Pressable
                key={trip.id}
                accessibilityRole="button"
                accessibilityLabel={`Abrir viagem ${trip.name}`}
                onPress={() => router.push(`/trips/${trip.id}`)}
                style={({ pressed }) => pressed && styles.pressed}>
                <AppCard style={styles.tripCard}>
                  <View style={styles.tripTop}>
                    <Flag country={getCurrency(trip.currency)?.country ?? null} width={28} />
                    <View style={styles.tripCopy}>
                      <AppText variant="label">{trip.name}</AppText>
                      <AppText color={colors.textMuted} style={styles.tripMeta}>
                        {formatNumber(trip.spent)} de {formatNumber(trip.budget)} {trip.currency} · {Math.round(progress * 100)}%
                      </AppText>
                    </View>
                    <View style={styles.currencyBadge}>
                      <AppText style={styles.currencyBadgeText}>{trip.currency}</AppText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Apagar viagem ${trip.name}`}
                      onPress={() => removeTrip(trip)}
                      style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                      <Feather name="trash-2" size={17} color={colors.negative} />
                    </Pressable>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
                  </View>
                </AppCard>
              </Pressable>
            )
          })}
      </ScrollView>

      <Modal
        visible={formVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFormVisible(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setFormVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="caption" color={colors.gold}>Nova viagem</AppText>
                <AppText variant="label">Planejar viagem</AppText>
              </View>
              <Pressable onPress={() => setFormVisible(false)} style={styles.closeButton}>
                <Feather name="x" size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <TextInput
              value={name}
              onChangeText={setName}
              maxLength={60}
              placeholder="Nome da viagem (ex.: Lisboa 2027)"
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.gold}
              style={styles.input}
            />

            <AppText variant="caption">Moeda do destino</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Escolher moeda do destino"
              onPress={() => setSelectVisible(true)}
              style={({ pressed }) => [styles.currencyButton, pressed && styles.pressed]}>
              <Flag country={getCurrency(currency)?.country ?? null} width={24} />
              <AppText variant="label">{currency}</AppText>
              <AppText color={colors.textMuted} style={styles.currencyName} numberOfLines={1}>
                {getCurrency(currency)?.name}
              </AppText>
              <Feather name="chevron-down" size={16} color={colors.textMuted} />
            </Pressable>

            <AppText variant="caption">Orçamento</AppText>
            <View style={styles.amountInput}>
              <TextInput
                value={budget}
                onChangeText={setBudget}
                keyboardType="decimal-pad"
                placeholder="1.200,00"
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.gold}
                style={[styles.input, styles.amountField]}
              />
              <AppText variant="label">{currency}</AppText>
            </View>

            {error !== '' && <AppText style={styles.error}>{error}</AppText>}

            <Pressable
              onPress={createTrip}
              disabled={!canSave}
              style={({ pressed }) => [styles.saveButton, !canSave && styles.disabled, pressed && styles.pressed]}>
              <AppText style={styles.saveButtonText}>{saving ? 'Salvando...' : 'Criar viagem'}</AppText>
            </Pressable>
          </View>
        </View>

        <CurrencySelectModal
          visible={selectVisible}
          selected={currency}
          exclude={['BRL']}
          onSelect={code => {
            setCurrency(code)
            setSelectVisible(false)
          }}
          onClose={() => setSelectVisible(false)}
        />
      </Modal>
    </AppShell>
  )
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  header: { gap: spacing.sm, marginBottom: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  newButton: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  newButtonLabel: { fontSize: 13, fontWeight: '600' },
  statusCard: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  retryButton: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  tripCard: { padding: spacing.lg, gap: spacing.md },
  tripTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  tripCopy: { flex: 1, gap: 4 },
  tripMeta: { fontSize: 12 },
  currencyBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  currencyBadgeText: { color: colors.gold, fontWeight: '700', fontSize: 12 },
  deleteButton: { padding: spacing.xs },
  progressTrack: { height: 6, overflow: 'hidden', borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  progressBar: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.gold },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  modalSheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  closeButton: { padding: spacing.sm },
  input: { height: 50, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.surfaceBorder, backgroundColor: colors.background, color: colors.text, fontSize: 15 },
  currencyButton: { height: 50, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.surfaceBorder, backgroundColor: colors.background },
  currencyName: { flex: 1, fontSize: 13 },
  amountInput: { height: 50, flexDirection: 'row', alignItems: 'center', paddingRight: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.surfaceBorder, backgroundColor: colors.background },
  amountField: { flex: 1, minWidth: 0, borderWidth: 0, backgroundColor: 'transparent' },
  error: { fontSize: 13, color: colors.negative },
  saveButton: { height: 50, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm, borderRadius: radius.md, backgroundColor: colors.gold },
  saveButtonText: { color: colors.background, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.65 },
})
