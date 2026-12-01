import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Card, Chip, Row, Screen, styles } from '../../src/components/ui';
import { useData } from '../../src/DataContext';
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
    <Screen title="Business tools" kicker="For jewellers">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="Price a piece" active={tool === 'price'} onPress={() => setTool('price')} />
        <Chip label="Old gold" active={tool === 'old'} onPress={() => setTool('old')} />
        <Chip label="Converter" active={tool === 'convert'} onPress={() => setTool('convert')} />
      </View>

      {tool === 'price' ? (
        <Card index={1} title="Jewellery price calculator" sub={`24K rate ${lkr(gramRate)} per gram (today's lowest shop rate). Example charges shown; set your own.`}>
          <View style={{ flexDirection: 'row', gap: 8 }}>{KARATS.map((k) => <Chip key={k} label={`${k}K`} active={piece.karat === k} onPress={() => setPiece({ ...piece, karat: k })} />)}</View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Field label="Weight (g)" value={piece.weight} onChange={(v) => setPiece({ ...piece, weight: v })} />
            <Field label="Wastage (%)" value={piece.wastage} onChange={(v) => setPiece({ ...piece, wastage: v })} />
            <Field label="Making (LKR / g)" value={piece.making} onChange={(v) => setPiece({ ...piece, making: v })} />
            <Field label="Stones (LKR)" value={piece.stones} onChange={(v) => setPiece({ ...piece, stones: v })} />
            <Field label="Margin (%)" value={piece.margin} onChange={(v) => setPiece({ ...piece, margin: v })} />
            <Field label="Tax (%)" value={piece.tax} onChange={(v) => setPiece({ ...piece, tax: v })} />
            <Field label="Own 24K rate / g (optional)" value={piece.rate} onChange={(v) => setPiece({ ...piece, rate: v })} />
          </View>
          <Row label="Gold content" value={lkr(metal)} />
          <Row label="Wastage" value={lkr(wastage)} />
          <Row label="Making charge" value={lkr(making)} />
          <Row label="Margin + tax" value={lkr(margin + tax)} />
          <Row label="Selling price" value={lkr(cost + margin + tax)} strong />
        </Card>
      ) : null}

      {tool === 'old' ? (
        <Card index={1} title="Old gold exchange" sub="Value old jewellery by pure gold content, less your melting and testing deduction.">
          <View style={{ flexDirection: 'row', gap: 8 }}>{KARATS.map((k) => <Chip key={k} label={`${k}K`} active={old.karat === k} onPress={() => setOld({ ...old, karat: k })} />)}</View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Field label="Weight (g)" value={old.weight} onChange={(v) => setOld({ ...old, weight: v })} />
            <Field label="Deduction (%)" value={old.deduction} onChange={(v) => setOld({ ...old, deduction: v })} />
          </View>
          <Row label="Pure gold" value={`${pure.toFixed(3)} g`} />
          <Row label="22K equivalent" value={`${(pure * 24 / 22).toFixed(3)} g`} />
          <Row label="Gross value" value={lkr(gross)} />
          <Row label="Exchange value" value={lkr(gross * (1 - num(old.deduction) / 100))} strong />
        </Card>
      ) : null}

      {tool === 'convert' ? (
        <Card index={1} title="Weight converter" sub="Sovereign (pawn) = 8 g · tola = 11.664 g · troy ounce = 31.103 g">
          <Field label="Sovereigns" value={sov} onChange={setSov} />
          <Row label="Grams" value={grams.toFixed(3)} />
          <Row label="Tola" value={(grams / 11.6638).toFixed(4)} />
          <Row label="Troy ounces" value={(grams / 31.1035).toFixed(4)} />
          <Row label="22K value today" value={lkr(grams * (22 / 24) * rate)} strong />
        </Card>
      ) : null}
    </Screen>
  );
}
