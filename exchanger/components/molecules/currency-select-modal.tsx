import { AppText } from '@/components/atoms/app-text'
import { Flag } from '@/components/atoms/flag'
import { useCurrency } from '@/context/currency-context'
import { colors, radius, spacing } from '@/theme'
import { Feather, Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native'

type CurrencySelectModalProps = {
  visible: boolean
  selected: string
  onSelect: (code: string) => void
  onClose: () => void
  exclude?: string[]
}

function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

export function CurrencySelectModal({
  visible,
  selected,
  onSelect,
  onClose,
  exclude = [],
}: CurrencySelectModalProps) {
  const { currencies, getCurrency, favorites, toggleFavorite } = useCurrency()
  const [search, setSearch] = useState('')

  const ordered = [
    ...favorites.map(code => getCurrency(code)).filter(currency => currency !== undefined),
    ...currencies.filter(currency => !favorites.includes(currency.code)),
  ]
  const query = normalize(search.trim())
  const list = ordered.filter(
    currency =>
      !exclude.includes(currency.code) &&
      (normalize(currency.code).includes(query) || normalize(currency.name).includes(query)),
  )

  const close = () => {
    setSearch('')
    onClose()
  }

  const choose = (code: string) => {
    setSearch('')
    onSelect(code)
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <AppText variant="caption" color={colors.gold}>
                Moedas
              </AppText>
              <AppText variant="label">Escolha a moeda</AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar seleção de moeda"
              onPress={close}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Feather name="x" size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={styles.search}>
            <Feather name="search" size={16} color={colors.textMuted} />
            <TextInput
              accessibilityLabel="Buscar moeda"
              placeholder="Buscar por código ou nome"
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.gold}
              autoCorrect={false}
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>

          <FlatList
            data={list}
            keyExtractor={currency => currency.code}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <AppText color={colors.textMuted} style={styles.empty}>
                Nenhuma moeda encontrada.
              </AppText>
            }
            renderItem={({ item: currency }) => {
              const isSelected = currency.code === selected
              const isFavorite = favorites.includes(currency.code)

              return (
                <View style={[styles.option, isSelected && styles.selectedOption]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Selecionar ${currency.name}`}
                    onPress={() => choose(currency.code)}
                    style={({ pressed }) => [styles.optionMain, pressed && styles.pressed]}>
                    <Flag country={currency.country} />
                    <View style={styles.optionCopy}>
                      <AppText variant="label">{currency.name}</AppText>
                      <AppText variant="caption">{currency.code}</AppText>
                    </View>
                    {isSelected && <Feather name="check" size={18} color={colors.gold} />}
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      isFavorite
                        ? `Remover ${currency.code} das favoritas`
                        : `Adicionar ${currency.code} às favoritas`
                    }
                    hitSlop={8}
                    onPress={() => toggleFavorite(currency.code)}
                    style={({ pressed }) => [styles.star, pressed && styles.pressed]}>
                    <Ionicons
                      name={isFavorite ? 'star' : 'star-outline'}
                      size={20}
                      color={isFavorite ? colors.gold : colors.textMuted}
                    />
                  </Pressable>
                </View>
              )
            }}
          />
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: {
    height: '78%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: spacing.lg,
    borderTopRightRadius: spacing.lg,
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  closeButton: {
    padding: spacing.sm,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 44,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.background,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    color: colors.text,
    fontSize: 15,
  },
  empty: {
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  selectedOption: {
    backgroundColor: colors.surfaceRaised,
  },
  optionMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
    paddingHorizontal: spacing.sm,
    gap: spacing.md,
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  star: {
    padding: spacing.md,
  },
  pressed: {
    opacity: 0.65,
  },
})
