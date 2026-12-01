import { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Chip, Row, Screen, styles } from '../../src/components/ui';
import { useData } from '../../src/DataContext';
import { colors, lkr, pct } from '../../src/theme';

/** Horizontal band from the 1st to 99th percentile with the 5–95 core and the median marked. */
function RangeBar({ p }) {
  const lo = p.p1, hi = p.p99, span = hi - lo || 1;
  const at = (v) => `${((v - lo) / span) * 100}%`;
  return (
    <View style={{ height: 26, marginVertical: 8 }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 11, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
      <View style={{ position: 'absolute', left: at(p.p5), width: `${((p.p95 - p.p5) / span) * 100}%`, top: 8, height: 10, borderRadius: 5, backgroundColor: 'rgba(228,185,91,0.35)' }} />
      <View style={{ position: 'absolute', left: at(p.p50), top: 2, width: 3, height: 22, marginLeft: -1.5, borderRadius: 2, backgroundColor: colors.goldLight }} />
    </View>
  );
}

export default function InsightsScreen() {
  const { data } = useData();
  const [horizon, setHorizon] = useState('h7');
  const [grams, setGrams] = useState(80);
  const risk = data?.risk?.[horizon];
  const forecast = data?.forecast;
  const scale = grams / 8;

  return (
    <Screen title="Risk & forecast" kicker="Stock exposure">
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Chip label="7 days" active={horizon === 'h7'} onPress={() => setHorizon('h7')} />
        <Chip label="14 days" active={horizon === 'h14'} onPress={() => setHorizon('h14')} />
        {[8, 80, 500, 1000].map((g) => <Chip key={g} label={g >= 1000 ? '1 kg' : `${g} g`} active={grams === g} onPress={() => setGrams(g)} />)}
      </View>

      {risk ? (
        <Card index={1} title={`${risk.horizon_days}-day value range for ${grams >= 1000 ? '1 kg' : `${grams} g`} of 22K`} sub={`Starting at ${lkr(risk.start_price_lkr_per_8g)} per 8 g (${risk.start_source}).`}>
          <RangeBar p={risk.percentiles_lkr_per_8g} />
          <Row label="Worst 5%" value={lkr(risk.percentiles_lkr_per_8g.p5 * scale)} valueStyle={{ color: colors.down }} />
          <Row label="Median" value={lkr(risk.percentiles_lkr_per_8g.p50 * scale)} />
          <Row label="Best 5%" value={lkr(risk.percentiles_lkr_per_8g.p95 * scale)} valueStyle={{ color: colors.up }} />
          <Row label="95% value-at-risk" value={`− ${lkr((risk.start_price_lkr_per_8g - risk.percentiles_lkr_per_8g.p5) * scale)}`} strong />
          <Text style={styles.cardSub}>Chance of a fall over 5%: {(risk.prob_fall_5pct * 100).toFixed(0)}% · over 10%: {(risk.prob_fall_10pct * 100).toFixed(0)}%</Text>
        </Card>
      ) : (
        <Card index={1} title="Risk range unavailable" sub="The risk model needs a current starting price." />
      )}

      {forecast?.status === 'available' ? (
        <Card index={2} title="Model comparison" sub={`7 market days ahead · selected: ${forecast.selected_model}. Lower holdout error is better; ✓ beats the no-change baseline.`}>
          {forecast.models.map((model) => (
            <Row
              key={model.model}
              label={`${model.label}${model.label === forecast.selected_model ? ' ★' : ''}`}
              value={`${pct(model.change_percent)} · ${model.holdout_mae_bps?.toFixed(0)} bps${model.beats_no_change ? ' ✓' : ''}`}
            />
          ))}
          <Text style={styles.cardSub}>
            {forecast.selected_is_baseline
              ? 'No machine-learning model beat the simple baselines on recent data, so a baseline is used. This is shown openly, not hidden.'
              : 'The selected model had the lowest walk-forward error.'}
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}
