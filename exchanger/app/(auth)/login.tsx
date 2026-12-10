import { useRef, useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { AppText } from '@/components/atoms/app-text'
import { TextField } from '@/components/molecules/text-field'
import { AppShell } from '@/components/organisms/app-shell'
import { useSession } from '@/context/session-context'
import { describeError } from '@/lib/api'
import { colors, radius, spacing } from '@/theme'

type Field = 'email' | 'password'
type Errors = Partial<Record<Field, string>>

export default function Login() {
  const { signIn } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const passwordRef = useRef<TextInput>(null)

  function clearError(field: Field) {
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFormError(null)
  }

  async function handleSubmit() {
    if (submitting) return

    const nextErrors: Errors = {}
    if (!email.trim()) nextErrors.email = 'Informe seu e-mail'
    if (!password) nextErrors.password = 'Informe sua senha'
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await signIn(email.trim(), password)
      router.replace('/')
    } catch (error) {
      const { message, fields } = describeError(error)
      if (fields) setErrors(fields as Errors)
      else setFormError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell style={styles.shell}>
      <View style={styles.header}>
        <AppText variant="caption" color={colors.gold}>
          Exchanger · Câmbio
        </AppText>
        <AppText variant="title">Entrar</AppText>
      </View>

      <View style={styles.form}>
        <TextField
          label="E-mail"
          value={email}
          onChangeText={(value) => {
            setEmail(value)
            clearError('email')
          }}
          error={errors.email}
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          keyboardType="email-address"
          placeholder="voce@email.com"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />

        <TextField
          ref={passwordRef}
          label="Senha"
          value={password}
          onChangeText={(value) => {
            setPassword(value)
            clearError('password')
          }}
          error={errors.password}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          placeholder="••••••••"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />
      </View>

      {formError ? (
        <AppText color={colors.negative} style={styles.formError}>
          {formError}
        </AppText>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: submitting }}
        disabled={submitting}
        onPress={handleSubmit}
        style={({ pressed }) => [styles.button, (pressed || submitting) && styles.pressed]}>
        <AppText style={styles.buttonLabel}>{submitting ? 'Entrando…' : 'Entrar'}</AppText>
      </Pressable>

      <Pressable accessibilityRole="link" onPress={() => router.push('/register')} style={styles.link}>
        <AppText color={colors.textMuted}>Criar uma conta</AppText>
      </Pressable>
    </AppShell>
  )
}

const styles = StyleSheet.create({
  shell: {
    justifyContent: 'center',
    gap: spacing.xxl,
  },
  header: {
    gap: spacing.sm,
  },
  form: {
    gap: spacing.xl,
  },
  button: {
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gold,
  },
  buttonLabel: {
    color: colors.background,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
  formError: {
    textAlign: 'center',
  },
  link: {
    alignItems: 'center',
  },
})
