import { AppText } from '@/components/atoms/app-text'
import { AccountButtons } from '@/components/organisms/account-buttons'
import { colors, spacing } from '@/theme'
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native'

type ScreenHeaderProps = {
  caption: string
  title: string
  style?: StyleProp<ViewStyle>
}

export function ScreenHeader({ caption, title, style }: ScreenHeaderProps) {
  return (
    <View style={[styles.header, style]}>
      <AccountButtons />
      <AppText variant="caption" color={colors.gold} style={styles.text}>
        {caption}
      </AppText>
      <AppText variant="title" style={styles.text}>
        {title}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm },
  // Largura dos botões de perfil e sair
  text: { paddingRight: 100 },
})
