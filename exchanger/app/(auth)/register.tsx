import { useRef, useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { AppText } from '@/components/atoms/app-text'
import { TextField } from '@/components/molecules/text-field'
import { AppShell } from '@/components/organisms/app-shell'
import { describeError, post } from '@/lib/api'
import { colors, radius, spacing } from '@/theme'

type Field = 'name' | 'email' | 'password'
type Errors = Partial<Record<Field, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 6

function validate(name: string, email: string, password: string): Errors {
  const errors: Errors = {}
  if (name.trim().length < 2) errors.name = 'Informe seu nome'
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Informe um e-mail válido'
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres`
  }
  return errors
}

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const emailRef = useRef<TextInput>(null)
  const passwordRef = useRef<TextInput>(null)

  function clearError(field: Field) {
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit() {
    if (submitting) return

    const nextErrors = validate(name, email, password)
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await post('/users', { name: name.trim(), email: email.trim(), password })
      router.dismissTo('/login')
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
        <AppText variant="title">Criar conta</AppText>
      </View>

      <View style={styles.form}>
        <TextField
          label="Nome"
          value={name}
          onChangeText={(value) => {
            setName(value)
            clearError('name')
          }}
          error={errors.name}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          placeholder="Seu nome"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
        />

        <TextField
          ref={emailRef}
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
          autoComplete="new-password"
          textContentType="newPassword"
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
        <AppText style={styles.buttonLabel}>{submitting ? 'Cadastrando…' : 'Cadastrar'}</AppText>
      </Pressable>

      <Pressable accessibilityRole="link" onPress={() => router.dismissTo('/login')} style={styles.link}>
        <AppText color={colors.textMuted}>Já tenho uma conta</AppText>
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
