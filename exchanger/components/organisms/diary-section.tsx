import { AppText } from '@/components/atoms/app-text'
import { Flag } from '@/components/atoms/flag'
import { Pill } from '@/components/atoms/pill'
import { CurrencySelectModal } from '@/components/molecules/currency-select-modal'
import { DiaryEntry } from '@/components/molecules/diary-entry'
import { useCurrency } from '@/context/currency-context'
import { useDiary } from '@/hooks/use-diary'
import { describeError, get } from '@/lib/api'
import { formatNumber, isoToBrDate, maskDate, parseBrDate, parseNumber, todayISO } from '@/lib/format'
import { NO_COMPARISON } from '@/lib/rates'
import { colors, radius, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native'

export function DiarySection() {
  const { to, getCurrency } = useCurrency()
  const { entries, status, reload, add, remove } = useDiary()
  const [modalVisible, setModalVisible] = useState(false)
  const [selectVisible, setSelectVisible] = useState(false)
  const [currency, setCurrency] = useState('USD')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [rate, setRate] = useState('')
  const [rateHint, setRateHint] = useState('')
  const [direction, setDirection] = useState<'buy' | 'sell'>('buy')
  const [date, setDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')

  const openForm = () => {
    setCurrency(to.code === 'BRL' ? 'USD' : to.code)
    setDate(isoToBrDate(todayISO()))
    setError('')
    setModalVisible(true)
  }

  const isoDate = parseBrDate(date)
  const futureDate = isoDate !== null && isoDate > todayISO()

  useEffect(() => {
    if (!modalVisible || isoDate === null || futureDate) {
      setRateHint('')
      return
    }
    if (isoDate === todayISO()) {
      const current = getCurrency(currency)
      setRate(current ? formatNumber(current.rate, 4) : '')
      setRateHint('')
      return
    }

    let active = true
    setRate('')
    setRateHint('Buscando a cotação do dia...')
    get<{ rate: number }>(`/rates/day?currency=${currency}&date=${isoDate}`)
      .then(data => {
        if (!active) return
        setRate(formatNumber(data.rate, 4))
        setRateHint(`Cotação de ${isoToBrDate(isoDate)}: R$ ${formatNumber(data.rate, 4)}`)
      })
      .catch(() => {
        if (active) setRateHint(NO_COMPARISON)
      })
    return () => {
      active = false
    }
  }, [modalVisible, currency, isoDate, futureDate, getCurrency])
  const dateError =
    date.length < 10 ? '' : isoDate === null ? 'Data inválida' : futureDate ? 'A data não pode ser no futuro' : ''

  const canSave =
    !saving &&
    description.trim() !== '' &&
    parseNumber(amount) > 0 &&
    parseNumber(rate) > 0 &&
    isoDate !== null &&
    !futureDate

  const addRecord = async () => {
    if (!canSave || isoDate === null) return
    setSaving(true)
    setError('')
    try {
      await add({
        type: direction,
        currency,
        amount: parseNumber(amount),
        rate: parseNumber(rate),
        description: description.trim(),
        date: isoDate,
      })
      setDescription('')
      setAmount('')
      setModalVisible(false)
    } catch (caught) {
      const { message, fields } = describeError(caught)
      setError(fields ? Object.values(fields)[0] : message)
    } finally {
      setSaving(false)
    }
  }

  const removeRecord = (id: number) => {
    setListError('')
    remove(id).catch(() => setListError('Não foi possível apagar o registro.'))
  }

  return (
    <View>
      <View style={styles.header}>
        <View>
          <AppText variant="caption">Seu diário de câmbio</AppText>
          <AppText color={colors.textMuted} style={styles.count}>
            {entries.length} {entries.length === 1 ? 'registro salvo' : 'registros salvos'}
          </AppText>
        </View>
        <Pill active style={styles.button} onPress={openForm}>
          <AppText color={colors.gold} style={styles.buttonLabel}>
            + Registrar troca
          </AppText>
        </Pill>
      </View>

      <AppText color={colors.textMuted} style={styles.hint}>
        Suas compras no app entram aqui sozinhas. Use o registro manual para anotar trocas feitas
        fora do app e comparar com a cotação de hoje.
      </AppText>

      {listError !== '' && <AppText style={styles.error}>{listError}</AppText>}

      {status === 'loading' && <ActivityIndicator color={colors.gold} style={styles.status} />}

      {status === 'error' && (
        <View style={styles.status}>
          <AppText color={colors.textMuted}>Não foi possível carregar o diário.</AppText>
          <Pill style={styles.button} onPress={reload}>
            <AppText style={styles.buttonLabel}>Tentar de novo</AppText>
          </Pill>
        </View>
      )}

      {status === 'ready' && (
        <View style={styles.list}>
          {entries.map(entry => (
            <DiaryEntry key={entry.id} entry={entry} onRemove={() => removeRecord(entry.id)} />
          ))}
        </View>
      )}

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
                <AppText variant="caption" color={colors.gold}>Novo registro</AppText>
                <AppText variant="label">Registrar troca</AppText>
              </View>
              <Pressable onPress={() => setModalVisible(false)} style={styles.closeButton}>
                <Feather name="x" size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.segmentedControl}>
              {(['buy', 'sell'] as const).map(option => (
                <Pressable
                  key={option}
                  onPress={() => setDirection(option)}
                  style={[styles.segment, direction === option && styles.activeSegment]}>
                  <AppText style={direction === option ? styles.activeSegmentText : styles.segmentText}>
                    {option === 'buy' ? 'Compra' : 'Venda'}
                  </AppText>
                </Pressable>
              ))}
            </View>

            <TextInput
              value={description}
              onChangeText={setDescription}
              maxLength={120}
              placeholder="Descrição da troca"
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.gold}
              style={styles.input}
            />
            <View style={styles.inputRow}>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="Valor em moeda estrangeira"
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.gold}
                style={[styles.input, styles.halfInput]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Escolher moeda"
                onPress={() => setSelectVisible(true)}
                style={styles.currencyButton}>
                <Flag country={getCurrency(currency)?.country ?? null} width={20} />
                <AppText variant="label">{currency}</AppText>
                <Feather name="chevron-down" size={14} color={colors.textMuted} />
              </Pressable>
            </View>
            <View style={styles.inputRow}>
              <TextInput
                value={date}
                onChangeText={text => setDate(maskDate(text))}
                keyboardType="number-pad"
                maxLength={10}
                placeholder="Data da troca (DD/MM/AAAA)"
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.gold}
                accessibilityLabel="Data da troca"
                style={[styles.input, styles.halfInput]}
              />
              <Feather name="calendar" size={16} color={colors.textMuted} />
            </View>
            {dateError !== '' && <AppText style={styles.fieldError}>{dateError}</AppText>}
            <View style={styles.inputRow}>
              <TextInput
                value={rate}
                onChangeText={setRate}
                keyboardType="decimal-pad"
                placeholder="Taxa negociada"
                accessibilityLabel="Taxa negociada"
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.gold}
                style={[styles.input, styles.halfInput]}
              />
              <AppText variant="label">BRL</AppText>
            </View>
            {rateHint !== '' && (
              <AppText style={rateHint === NO_COMPARISON ? styles.fieldError : styles.fieldHint}>{rateHint}</AppText>
            )}

            {error !== '' && <AppText style={styles.error}>{error}</AppText>}

            <Pressable
              onPress={addRecord}
              disabled={!canSave}
              style={({ pressed }) => [styles.saveButton, !canSave && styles.disabled, pressed && styles.pressed]}>
              <AppText style={styles.saveButtonText}>{saving ? 'Salvando...' : 'Salvar registro'}</AppText>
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
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  button: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  buttonLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  count: { marginTop: spacing.sm, fontSize: 12 },
  hint: {
    marginTop: spacing.md,
    fontSize: 13,
    lineHeight: 19,
  },
  list: { marginTop: spacing.md },
  status: { marginTop: spacing.lg, alignItems: 'center', gap: spacing.md },
  error: { marginTop: spacing.sm, fontSize: 13, color: colors.negative },
  fieldError: { fontSize: 13, color: colors.negative },
  fieldHint: { fontSize: 13, color: colors.textMuted },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  closeButton: { padding: spacing.sm },
  segmentedControl: { flexDirection: 'row', padding: 4, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  segment: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.sm },
  activeSegment: { backgroundColor: colors.gold },
  segmentText: { color: colors.textMuted, fontWeight: '600' },
  activeSegmentText: { color: colors.background, fontWeight: '700' },
  input: {
    height: 50,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.background,
    color: colors.text,
    fontSize: 15,
  },
  inputRow: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.background,
  },
  halfInput: { flex: 1, minWidth: 0, borderWidth: 0, backgroundColor: 'transparent' },
  currencyButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  saveButton: { height: 50, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm, borderRadius: radius.md, backgroundColor: colors.gold },
  saveButtonText: { color: colors.background, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.65 },
})
