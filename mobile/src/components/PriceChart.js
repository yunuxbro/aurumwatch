import { useMemo, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors, lkr } from '../theme';
import { useI18n } from '../i18n';

/** Area chart of 22K closes with a gold gradient; drag across it to read any day. */
export default function PriceChart({ points = [], height = 180 }) {
  const { width: screen } = useWindowDimensions();
  const width = screen - 36 - 32;
  const [focus, setFocus] = useState(null);
  const { t } = useI18n();

  const geometry = useMemo(() => {
    if (points.length < 2) return null;
    const values = points.map((point) => point.close);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = (max - min) * 0.08 || 1;
    const x = (i) => (i / (points.length - 1)) * width;
    const y = (v) => height - ((v - (min - pad)) / (max - min + 2 * pad)) * height;
    const line = points.map((point, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(point.close).toFixed(1)}`).join(' ');
    return { line, area: `${line} L${width} ${height} L0 ${height} Z`, x, y, min, max };
  }, [points, width, height]);

  if (!geometry) return <Text style={{ color: colors.muted }}>{t('chart.notEnough')}</Text>;
  const shown = focus ?? points.length - 1;
  const point = points[shown];
  const pick = (event) => {
    const ratio = event.nativeEvent.locationX / width;
    setFocus(Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1)))));
  };

  return (
    <View onStartShouldSetResponder={() => true} onResponderGrant={pick} onResponderMove={pick} onResponderRelease={() => setFocus(null)}>
      <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 6 }}>
        {point.date} · <Text style={{ color: colors.goldLight, fontWeight: '700' }}>{lkr(point.close)}</Text>
      </Text>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.gold} stopOpacity="0.38" />
            <Stop offset="1" stopColor={colors.gold} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d={geometry.area} fill="url(#fill)" />
        <Path d={geometry.line} stroke={colors.gold} strokeWidth={2} fill="none" />
        {focus != null ? (
          <Line x1={geometry.x(shown)} x2={geometry.x(shown)} y1={0} y2={height} stroke={colors.borderStrong} strokeDasharray="4 4" />
        ) : null}
        <Circle cx={geometry.x(shown)} cy={geometry.y(point.close)} r={5} fill={colors.goldLight} stroke={colors.bg} strokeWidth={2} />
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Text style={{ color: colors.muted, fontSize: 11 }}>{points[0].date}</Text>
        <Text style={{ color: colors.muted, fontSize: 11 }}>{t('chart.low')} {lkr(geometry.min)} · {t('chart.high')} {lkr(geometry.max)}</Text>
        <Text style={{ color: colors.muted, fontSize: 11 }}>{points.at(-1).date}</Text>
      </View>
    </View>
  );
}
