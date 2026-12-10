import { IconButton } from '@/components/atoms/icon-button'
import { useSession } from '@/context/session-context'
import { colors, spacing } from '@/theme'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'
import { StyleSheet, View } from 'react-native'

export function AccountButtons() {
  const { signOut } = useSession()

  return (
    <View style={styles.row}>
      <IconButton
        accessibilityRole="button"
        accessibilityLabel="Abrir perfil"
        onPress={() => router.push('/profile')}>
        <Feather name="user" size={18} color={colors.textMuted} />
      </IconButton>
      <IconButton accessibilityRole="button" accessibilityLabel="Sair da conta" onPress={signOut}>
        <Feather name="log-out" size={18} color={colors.textMuted} />
      </IconButton>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    top: 0,
    right: 0,
    zIndex: 1,
    flexDirection: 'row',
    gap: spacing.sm,
  },
})
