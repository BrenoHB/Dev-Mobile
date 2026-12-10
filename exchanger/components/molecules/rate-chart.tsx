import { AppText } from '@/components/atoms/app-text'
import { RatePoint } from '@/hooks/use-rate-history'
import { formatDate, formatDayMonth, formatMonthYear, formatNumber } from '@/lib/format'
import { colors, fonts, radius, spacing } from '@/theme'
import { useState } from 'react'
import { GestureResponderEvent, LayoutChangeEvent, StyleSheet, View } from 'react-native'
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg'

type RateChartProps = {
  points: RatePoint[]
  height?: number
}

const TOP = 30
const BOTTOM = 20
const CHAR_WIDTH = 6.5
const TOOLTIP_WIDTH = 150
const DAY = 24 * 60 * 60 * 1000

export function RateChart({ points, height = 160 }: RateChartProps) {
  const [width, setWidth] = useState(0)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  if (points.length < 2) return null

  const rates = points.map(point => point.rate)
  const min = Math.min(...rates)
  const max = Math.max(...rates)
  const range = max - min || 1
  const decimals = max >= 100 ? 2 : 4
  const yTicks = [max, (max + min) / 2, min]
  const left = Math.max(...yTicks.map(tick => formatNumber(tick, decimals).length)) * CHAR_WIDTH + spacing.sm
  const plotWidth = width - left
  const bottom = height - BOTTOM
  const last = points.length - 1

  const xOf = (index: number) => left + (index * plotWidth) / last
  const yOf = (rate: number) => TOP + (1 - (rate - min) / range) * (bottom - TOP)

  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${xOf(index)} ${yOf(point.rate)}`).join(' ')
  const longPeriod = Date.parse(points[last].date) - Date.parse(points[0].date) > 60 * DAY
  const xLabel = (iso: string) => (longPeriod ? formatMonthYear(iso) : formatDayMonth(iso))
  const xTicks = [0, Math.floor(last / 2), last]

  const selected = points.findIndex(point => point.date === selectedDate)
  const tooltipLeft = selected < 0 ? 0 : Math.min(Math.max(xOf(selected) - TOOLTIP_WIDTH / 2, 0), width - TOOLTIP_WIDTH)

  function handleLayout(event: LayoutChangeEvent) {
    setWidth(event.nativeEvent.layout.width)
  }

  function select(event: GestureResponderEvent) {
    const index = Math.round(((event.nativeEvent.locationX - left) / plotWidth) * last)
    setSelectedDate(points[Math.min(Math.max(index, 0), last)].date)
  }

  return (
    <View onLayout={handleLayout} style={{ height }}>
      {width > 0 && (
        <>
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="rateChartFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.gold} stopOpacity={0.45} />
                <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
              </LinearGradient>
            </Defs>

            {yTicks.map((tick, position) => (
              <Line
                key={`grid-${position}`}
                x1={left}
                x2={width}
                y1={yOf(tick)}
                y2={yOf(tick)}
                stroke={colors.surfaceBorder}
                strokeDasharray="3 4"
              />
            ))}
            {yTicks.map((tick, position) => (
              <SvgText
                key={`y-${position}`}
                x={left - spacing.sm}
                y={yOf(tick) + 3}
                fontSize={10}
                fontFamily={fonts.mono}
                fill={colors.textMuted}
                textAnchor="end">
                {formatNumber(tick, decimals)}
              </SvgText>
            ))}
            {xTicks.map((index, position) => (
              <SvgText
                key={`x-${position}`}
                x={xOf(index)}
                y={height - 4}
                fontSize={10}
                fontFamily={fonts.mono}
                fill={colors.textMuted}
                textAnchor={position === 0 ? 'start' : position === 1 ? 'middle' : 'end'}>
                {xLabel(points[index].date)}
              </SvgText>
            ))}

            <Path d={`${line} L${xOf(last)} ${bottom} L${left} ${bottom} Z`} fill="url(#rateChartFill)" />
            <Path
              d={line}
              stroke={colors.gold}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="none"
            />

            {selected >= 0 && (
              <>
                <Line
                  x1={xOf(selected)}
                  x2={xOf(selected)}
                  y1={TOP}
                  y2={bottom}
                  stroke={colors.textMuted}
                  strokeDasharray="2 3"
                />
                <Circle
                  cx={xOf(selected)}
                  cy={yOf(points[selected].rate)}
                  r={5}
                  fill={colors.gold}
                  stroke={colors.background}
                  strokeWidth={2}
                />
              </>
            )}
          </Svg>

          {selected >= 0 ? (
            <View style={[styles.tooltip, { left: tooltipLeft }]}>
              <AppText style={styles.tooltipText}>
                {`${formatDate(points[selected].date)} · ${formatNumber(points[selected].rate, decimals)}`}
              </AppText>
            </View>
          ) : (
            <AppText style={styles.hint}>Toque no gráfico para ver os valores</AppText>
          )}

          <View
            style={StyleSheet.absoluteFill}
            onStartShouldSetResponder={() => true}
            onResponderGrant={select}
            onResponderMove={select}
          />
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  tooltip: {
    position: 'absolute',
    top: 0,
    width: TOOLTIP_WIDTH,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  tooltipText: {
    textAlign: 'center',
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text,
  },
  hint: {
    position: 'absolute',
    top: spacing.xs,
    right: 0,
    fontSize: 11,
    color: colors.textMuted,
  },
})
