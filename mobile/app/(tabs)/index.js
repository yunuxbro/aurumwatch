import { useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Card, Chip, GoldText, Row, Screen, styles } from '../../src/components/ui';
import PriceChart from '../../src/components/PriceChart';
import { guidePrice, useData } from '../../src/DataContext';
import { useI18n } from '../../src/i18n';
import { colors, lkr, pct } from '../../src/theme';

const RANGES = [['1M', 22], ['3M', 66], ['6M', 130], ['1Y', 365]];

export default function PricesScreen() {
  const { data, loading } = useData();
  const { t } = useI18n();
  const [range, setRange] = useState(130);
  const points = useMemo(() => (data?.history_22k || []).slice(-range), [data, range]);

  if (!data) {
    return (
      <Screen title={t('prices.title')} kicker={t('prices.kicker')}>
        {loading ? <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} /> : null}
      </Screen>
    );
  }

  const guide = guidePrice(data);
  const history = data.history_22k || [];
  const dayChange = history.length > 1 ? (history.at(-1).close / history.at(-2).close - 1) * 100 : null;
  const bench = data.benchmark;
  const dealer = data.dealer_guide_22k;
  const basis = dealer?.quote_count
    ? `${dealer.quote_count === 1 ? (dealer.institutions?.[0]?.name || '') : t('prices.median', { n: dealer.quote_count })} · ${dealer.rate_date}`
    : t('prices.world');

  return (
    <Screen title={t('prices.title')} kicker={t('prices.kicker')}>
      <Card index={1} style={{ borderColor: colors.borderStrong, backgroundColor: '#15110B' }}>
        <Text style={styles.cardSub}>{t('prices.guide')}</Text>
        <GoldText style={{ fontSize: 42, letterSpacing: -1.5 }}>{lkr(guide)}</GoldText>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <Text style={{ color: dayChange >= 0 ? colors.up : colors.down, fontWeight: '800' }}>
            {dayChange == null ? '' : `${dayChange >= 0 ? '▲' : '▼'} ${pct(dayChange)}`}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{basis}</Text>
        </View>
        <Text style={{ color: colors.muted, fontSize: 11 }}>{t('prices.updated', { when: data.updated_at ? new Date(data.updated_at).toLocaleString() : '—' })}</Text>
      </Card>

      <Card index={2} title={t('prices.history')} sub={t('prices.historySub')}>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
          {RANGES.map(([label, days]) => <Chip key={label} label={label} active={range === days} onPress={() => setRange(days)} />)}
        </View>
        <PriceChart points={points} />
      </Card>

      <Card index={3} title={t('prices.byPurity')} sub={t('prices.byPuritySub')}>
        {[24, 22, 18].map((karat) => (
          <Row key={karat} label={t('prices.per8g', { k: karat })} value={`${lkr(bench.lkr_per_8g[karat])}  ·  ${lkr(bench.lkr_per_gram[karat])}${t('common.perGram')}`} />
        ))}
        <Row label={t('prices.goldUsd')} value={Number.isFinite(bench.gold_usd_per_oz) ? `US$ ${bench.gold_usd_per_oz.toFixed(1)}` : '—'} />
        <Row label={t('prices.usdLkr')} value={Number.isFinite(bench.usd_lkr) ? bench.usd_lkr.toFixed(2) : '—'} />
        <Text style={styles.cardSub}>{bench.gold_source} · {bench.fx_source} · {bench.gold_date}</Text>
      </Card>

      {data.forecast?.status === 'available' ? (
        <Card index={4} title={t('prices.forecast')} sub={t('prices.forecastSub', { model: data.forecast.selected_model })}>
          <Row label={t('prices.forecastValue')} value={lkr(data.forecast.forecast_lkr_per_8g)} strong />
          <Row label={t('prices.expected')} value={pct(data.forecast.change_percent)} />
          <Row label={t('prices.range80')} value={`${lkr(data.forecast.range_80.lower_lkr_per_8g)} – ${lkr(data.forecast.range_80.upper_lkr_per_8g)}`} />
        </Card>
      ) : null}
    </Screen>
  );
}
