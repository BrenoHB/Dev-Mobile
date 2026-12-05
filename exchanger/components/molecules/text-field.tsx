import { Ref } from 'react'
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native'
import { AppText } from '@/components/atoms/app-text'
import { colors, radius, spacing } from '@/theme'

type TextFieldProps = TextInputProps & {
  label: string
  error?: string
  ref?: Ref<TextInput>
}

export function TextField({ label, error, style, ...props }: TextFieldProps) {
  return (
    <View style={styles.field}>
      <AppText variant="caption">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.gold}
        {...props}
        style={[styles.input, error ? styles.inputError : null, style]}
      />
      {error ? (
        <AppText color={colors.negative} style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.sm,
  },
  input: {
    height: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
  inputError: {
    borderColor: colors.negative,
  },
  error: {
    fontSize: 13,
  },
})
