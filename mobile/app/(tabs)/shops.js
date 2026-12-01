import { Linking, Pressable, Text, View } from 'react-native';
import { Card, Screen, styles } from '../../src/components/ui';
import { useData } from '../../src/DataContext';
import { useI18n } from '../../src/i18n';
import { colors, lkr } from '../../src/theme';

export default function ShopsScreen() {
  const { data } = useData();
  const { t } = useI18n();
  const rates = data?.dealer_rates || [];
  const shops = {};
  rates.forEach((rate) => {
    shops[rate.shop] = shops[rate.shop] || { name: rate.shop, type: rate.shop_type, rates: [], latest: rate.rate_date, url: rate.source_url };
    shops[rate.shop].rates.push(rate);
    if (rate.rate_date > shops[rate.shop].latest) shops[rate.shop].latest = rate.rate_date;
  });
  const list = Object.values(shops).sort((a, b) => b.latest.localeCompare(a.latest));
  const sell = (shop, karat) => shop.rates.find((r) => r.karat === karat && ['selling', 'listed', 'benchmark'].includes(r.side));
  const buy = (shop, karat) => shop.rates.find((r) => r.karat === karat && r.side === 'buying');
  const age = (date) => {
    const days = Math.round((Date.now() - Date.parse(`${date}T00:00:00+05:30`)) / 864e5);
    if (days <= 0) return [t('shops.today'), colors.up];
    if (days === 1) return [t('shops.yesterday'), colors.up];
    return [t('shops.daysOld', { n: days }), days <= 7 ? colors.goldLight : colors.warn];
  };
  const typeLabel = (type) => (type === 'benchmark_source' ? t('shops.official') : type === 'gold_dealer' ? t('shops.dealer') : t('shops.jeweller'));

  return (
    <Screen title={t('shops.title')} kicker={t('shops.kicker', { n: list.length })}>
      {list.map((shop, index) => {
        const [ageText, ageColor] = age(shop.latest);
        return (
          <Card key={shop.name} index={index + 1}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <Text style={[styles.cardTitle, { flexShrink: 1 }]}>{shop.name}</Text>
              <Text style={{ color: ageColor, fontSize: 12, fontWeight: '700' }}>{ageText}</Text>
            </View>
            <Text style={styles.cardSub}>{t('shops.meta', { type: typeLabel(shop.type), date: shop.latest })}</Text>
            <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 6 }}>
              {[t('shops.purity'), t('shops.sells'), t('shops.buys')].map((head) => (
                <Text key={head} style={{ flex: 1, color: colors.muted, fontSize: 11, fontWeight: '700' }}>{head.toUpperCase()}</Text>
              ))}
            </View>
            {[24, 22, 18].map((karat) => (
              <View key={karat} style={{ flexDirection: 'row', paddingVertical: 4 }}>
                <Text style={{ flex: 1, color: colors.textSecondary, fontWeight: '700' }}>{karat}K</Text>
                <Text style={{ flex: 1, color: colors.text }}>{sell(shop, karat) ? lkr(sell(shop, karat).price_lkr_per_8g) : '—'}</Text>
                <Text style={{ flex: 1, color: colors.text }}>{buy(shop, karat) ? lkr(buy(shop, karat).price_lkr_per_8g) : '—'}</Text>
              </View>
            ))}
            {shop.url ? (
              <Pressable onPress={() => Linking.openURL(shop.url)}>
                <Text style={{ color: colors.gold, fontWeight: '700', marginTop: 4 }}>{t('shops.viewRates')}</Text>
              </Pressable>
            ) : null}
          </Card>
        );
      })}
      <Card index={list.length + 1} title={t('shops.missing')} sub={t('shops.missingSub')} />
    </Screen>
  );
}
