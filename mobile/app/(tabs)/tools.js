import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Card, Chip, Row, Screen, styles } from '../../src/components/ui';
import { useData } from '../../src/DataContext';
import { useI18n } from '../../src/i18n';
import { lkr } from '../../src/theme';

const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const KARATS = [24, 22, 18];

function Field({ label, value, onChange }) {
  return (
    <View style={{ flex: 1, minWidth: 140 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} keyboardType="decimal-pad" value={value} onChangeText={onChange} placeholderTextColor="#6E6453" />
    </View>
  );
}

/** Lowest current shop 24K rate per gram, else the 24K world benchmark. */
function pureGramRate(data) {
  const shop24 = (data?.dealer_rates || []).filter((r) => r.karat === 24 && ['selling', 'listed'].includes(r.side) && r.shop_type !== 'benchmark_source');
  const best = shop24.length ? Math.min(...shop24.map((r) => r.price_lkr_per_gram)) : null;
  return best || data?.benchmark?.lkr_per_gram?.[24] || 0;
}

export default function ToolsScreen() {
  const { data } = useData();
  const { t } = useI18n();
  const rate = Math.round(pureGramRate(data));
  const [tool, setTool] = useState('price');
  const [piece, setPiece] = useState({ weight: '8', karat: 22, wastage: '8', making: '1500', stones: '0', margin: '10', tax: '0', rate: '' });
  const [old, setOld] = useState({ weight: '10', karat: 22, deduction: '5' });
  const [sov, setSov] = useState('1');
  const gramRate = num(piece.rate) || rate;

  const metal = num(piece.weight) * (piece.karat / 24) * gramRate;
  const wastage = metal * num(piece.wastage) / 100;
  const making = num(piece.making) * num(piece.weight);
  const cost = metal + wastage + making + num(piece.stones);
  const margin = cost * num(piece.margin) / 100;
  const tax = (cost + margin) * num(piece.tax) / 100;
  const pure = num(old.weight) * old.karat / 24;
  const gross = pure * rate;
  const grams = num(sov) * 8;

  return (
    <Screen title={t('tools.title')} kicker={t('tools.kicker')}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label={t('tools.price')} active={tool === 'price'} onPress={() => setTool('price')} />
        <Chip label={t('tools.old')} active={tool === 'old'} onPress={() => setTool('old')} />
        <Chip label={t('tools.convert')} active={tool === 'convert'} onPress={() => setTool('convert')} />
      </View>

      {tool === 'price' ? (
        <Card index={1} title={t('tools.priceTitle')} sub={t('tools.priceSub', { rate: lkr(gramRate) })}>
          <View style={{ flexDirection: 'row', gap: 8 }}>{KARATS.map((k) => <Chip key={k} label={`${k}K`} active={piece.karat === k} onPress={() => setPiece({ ...piece, karat: k })} />)}</View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Field label={t('tools.weight')} value={piece.weight} onChange={(v) => setPiece({ ...piece, weight: v })} />
            <Field label={t('tools.wastage')} value={piece.wastage} onChange={(v) => setPiece({ ...piece, wastage: v })} />
            <Field label={t('tools.making')} value={piece.making} onChange={(v) => setPiece({ ...piece, making: v })} />
            <Field label={t('tools.stones')} value={piece.stones} onChange={(v) => setPiece({ ...piece, stones: v })} />
            <Field label={t('tools.margin')} value={piece.margin} onChange={(v) => setPiece({ ...piece, margin: v })} />
            <Field label={t('tools.tax')} value={piece.tax} onChange={(v) => setPiece({ ...piece, tax: v })} />
            <Field label={t('tools.ownRate')} value={piece.rate} onChange={(v) => setPiece({ ...piece, rate: v })} />
          </View>
          <Row label={t('tools.goldContent')} value={lkr(metal)} />
          <Row label={t('tools.wastageRow')} value={lkr(wastage)} />
          <Row label={t('tools.makingRow')} value={lkr(making)} />
          <Row label={t('tools.marginTax')} value={lkr(margin + tax)} />
          <Row label={t('tools.sellingPrice')} value={lkr(cost + margin + tax)} strong />
        </Card>
      ) : null}

      {tool === 'old' ? (
        <Card index={1} title={t('tools.oldTitle')} sub={t('tools.oldSub')}>
          <View style={{ flexDirection: 'row', gap: 8 }}>{KARATS.map((k) => <Chip key={k} label={`${k}K`} active={old.karat === k} onPress={() => setOld({ ...old, karat: k })} />)}</View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Field label={t('tools.weight')} value={old.weight} onChange={(v) => setOld({ ...old, weight: v })} />
            <Field label={t('tools.deduction')} value={old.deduction} onChange={(v) => setOld({ ...old, deduction: v })} />
          </View>
          <Row label={t('tools.pureGold')} value={`${pure.toFixed(3)} g`} />
          <Row label={t('tools.equiv22')} value={`${(pure * 24 / 22).toFixed(3)} g`} />
          <Row label={t('tools.gross')} value={lkr(gross)} />
          <Row label={t('tools.exchange')} value={lkr(gross * (1 - num(old.deduction) / 100))} strong />
        </Card>
      ) : null}

      {tool === 'convert' ? (
        <Card index={1} title={t('tools.convertTitle')} sub={t('tools.convertSub')}>
          <Field label={t('tools.sovereigns')} value={sov} onChange={setSov} />
          <Row label={t('tools.grams')} value={grams.toFixed(3)} />
          <Row label={t('tools.tola')} value={(grams / 11.6638).toFixed(4)} />
          <Row label={t('tools.troy')} value={(grams / 31.1035).toFixed(4)} />
          <Row label={t('tools.value22')} value={lkr(grams * (22 / 24) * rate)} strong />
        </Card>
      ) : null}
    </Screen>
  );
}
