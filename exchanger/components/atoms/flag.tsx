import { colors } from '@/theme'
import { Feather } from '@expo/vector-icons'
import * as flags from 'country-flag-icons/string/3x2'
import { StyleSheet, View } from 'react-native'
import { SvgXml } from 'react-native-svg'

type FlagProps = {
  country: string | null
  width?: number
}

export function Flag({ country, width = 26 }: FlagProps) {
  const xml = country ? (flags as Record<string, string>)[country] : undefined
  const height = (width * 2) / 3

  if (!xml) {
    return (
      <View style={[styles.frame, styles.globe, { width, height }]}>
        <Feather name="globe" size={height - 2} color={colors.textMuted} />
      </View>
    )
  }

  return (
    <View style={[styles.frame, { width, height }]}>
      <SvgXml xml={xml} width={width} height={height} />
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 4,
    overflow: 'hidden',
  },
  globe: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
