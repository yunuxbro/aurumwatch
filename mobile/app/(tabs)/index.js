import { useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Card, Chip, GoldText, Row, Screen, styles } from '../../src/components/ui';
import PriceChart from '../../src/components/PriceChart';
import { guidePrice, useData } from '../../src/DataContext';
import { colors, lkr, pct } from '../../src/theme';

const RANGES = [['1M', 22], ['3M', 66], ['6M', 130], ['1Y', 365]];

export default function PricesScreen() {
  const { data, loading } = useData();
  const [range, setRange] = useState(130);
  const points = useMemo(() => (data?.history_22k || []).slice(-range), [data, range]);

  if (!data) {
    return (
      <Screen title="Gold today" kicker="Live Sri Lankan prices">
        {loading ? <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} /> : null}
      </Screen>
    );
  }

  const guide = guidePrice(data);
  const history = data.history_22k || [];
  const dayChange = history.length > 1 ? (history.at(-1).close / history.at(-2).close - 1) * 100 : null;
  const bench = data.benchmark;
  const updated = data.updated_at ? new Date(data.updated_at).toLocaleString() : '—';

  return (
    <Screen title="Gold today" kicker="Live Sri Lankan prices">
      <Card index={1} style={{ borderColor: colors.borderStrong, backgroundColor: '#15110B' }}>
        <Text style={styles.cardSub}>22K dealer guide · per 8 g (one sovereign)</Text>
        <GoldText style={{ fontSize: 42, letterSpacing: -1.5 }}>{lkr(guide)}</GoldText>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Text style={{ color: dayChange >= 0 ? colors.up : colors.down, fontWeight: '800' }}>
            {dayChange == null ? '' : `${dayChange >= 0 ? '▲' : '▼'} ${pct(dayChange)}`}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {data.dealer_guide_22k?.quote_count ? `${data.dealer_guide_22k.quote_count === 1 ? (data.dealer_guide_22k.institutions?.[0]?.name || "1 shop") : `median of ${data.dealer_guide_22k.quote_count} shops`} · ${data.dealer_guide_22k.rate_date}` : 'world benchmark'}
          </Text>
        </View>
        <Text style={{ color: colors.muted, fontSize: 11 }}>Updated {updated}</Text>
      </Card>

      <Card index={2} title="22K benchmark history" sub="World gold × USD/LKR, LKR per 8 g. Drag across the chart to read any day.">
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
          {RANGES.map(([label, days]) => <Chip key={label} label={label} active={range === days} onPress={() => setRange(days)} />)}
        </View>
        <PriceChart points={points} />
      </Card>

      <Card index={3} title="Benchmarks by purity" sub="Before dealer premium, making charges and taxes.">
        {[24, 22, 18].map((karat) => (
          <Row key={karat} label={`${karat}K · per 8 g`} value={`${lkr(bench.lkr_per_8g[karat])}  ·  ${lkr(bench.lkr_per_gram[karat])}/g`} />
        ))}
        <Row label="World gold (USD/oz)" value={Number.isFinite(bench.gold_usd_per_oz) ? `US$ ${bench.gold_usd_per_oz.toFixed(1)}` : '—'} />
        <Row label="USD / LKR" value={Number.isFinite(bench.usd_lkr) ? bench.usd_lkr.toFixed(2) : '—'} />
        <Text style={styles.cardSub}>{bench.gold_source} · {bench.fx_source} · {bench.gold_date}</Text>
      </Card>

      {data.forecast?.status === 'available' ? (
        <Card index={4} title="7-day forecast" sub={`Selected by walk-forward validation: ${data.forecast.selected_model}`}>
          <Row label="Forecast 22K benchmark" value={lkr(data.forecast.forecast_lkr_per_8g)} strong />
          <Row label="Expected change" value={pct(data.forecast.change_percent)} />
          <Row label="80% range" value={`${lkr(data.forecast.range_80.lower_lkr_per_8g)} – ${lkr(data.forecast.range_80.upper_lkr_per_8g)}`} />
        </Card>
      ) : null}
    </Screen>
  );
}
