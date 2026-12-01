import { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Chip, Row, Screen, styles } from '../../src/components/ui';
import { useData } from '../../src/DataContext';
import { useI18n } from '../../src/i18n';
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
  const { t } = useI18n();
  const [horizon, setHorizon] = useState('h7');
  const [grams, setGrams] = useState(80);
  const risk = data?.risk?.[horizon];
  const forecast = data?.forecast;
  const scale = grams / 8;
  const weightLabel = (g) => (g >= 1000 ? t('risk.kg') : `${g} g`);

  return (
    <Screen title={t('risk.title')} kicker={t('risk.kicker')}>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Chip label={t('risk.days', { n: 7 })} active={horizon === 'h7'} onPress={() => setHorizon('h7')} />
        <Chip label={t('risk.days', { n: 14 })} active={horizon === 'h14'} onPress={() => setHorizon('h14')} />
        {[8, 80, 500, 1000].map((g) => <Chip key={g} label={weightLabel(g)} active={grams === g} onPress={() => setGrams(g)} />)}
      </View>

      {risk ? (
        <Card index={1} title={t('risk.rangeTitle', { n: risk.horizon_days, w: weightLabel(grams) })} sub={t('risk.rangeSub', { price: lkr(risk.start_price_lkr_per_8g) })}>
          <RangeBar p={risk.percentiles_lkr_per_8g} />
          <Row label={t('risk.worst')} value={lkr(risk.percentiles_lkr_per_8g.p5 * scale)} valueStyle={{ color: colors.down }} />
          <Row label={t('risk.median')} value={lkr(risk.percentiles_lkr_per_8g.p50 * scale)} />
          <Row label={t('risk.best')} value={lkr(risk.percentiles_lkr_per_8g.p95 * scale)} valueStyle={{ color: colors.up }} />
          <Row label={t('risk.var')} value={`− ${lkr((risk.start_price_lkr_per_8g - risk.percentiles_lkr_per_8g.p5) * scale)}`} strong />
          <Text style={styles.cardSub}>{t('risk.fallChance', { a: (risk.prob_fall_5pct * 100).toFixed(0), b: (risk.prob_fall_10pct * 100).toFixed(0) })}</Text>
        </Card>
      ) : (
        <Card index={1} title={t('risk.unavailable')} sub={t('risk.unavailableSub')} />
      )}

      {forecast?.status === 'available' ? (
        <Card index={2} title={t('risk.models')} sub={t('risk.modelsSub', { model: forecast.selected_model })}>
          {forecast.models.map((model) => (
            <Row
              key={model.model}
              label={`${model.label}${model.label === forecast.selected_model ? ' ★' : ''}`}
              value={`${pct(model.change_percent)} · ${model.holdout_mae_bps?.toFixed(0)} bps${model.beats_no_change ? ' ✓' : ''}`}
            />
          ))}
          <Text style={styles.cardSub}>{forecast.selected_is_baseline ? t('risk.baselineNote') : t('risk.learnedNote')}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}
