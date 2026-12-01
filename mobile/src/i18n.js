import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'si', label: 'Sinhala', native: 'සිංහල' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
];

const STRINGS = {
  en: {
    'tab.prices': 'Prices', 'tab.shops': 'Shops', 'tab.tools': 'Tools', 'tab.risk': 'Risk', 'tab.settings': 'Settings',
    'common.disclaimer': 'Dated observations and model estimates, not financial advice.',
    'common.offline': 'Offline · showing data saved {when}',
    'common.earlier': 'earlier',
    'common.loadError': 'Could not load prices: {error}. Pull down to retry.',
    'common.perGram': '/g',

    'prices.title': 'Gold today', 'prices.kicker': 'Live Sri Lankan prices',
    'prices.guide': '22K dealer guide · per 8 g (one sovereign)',
    'prices.median': 'median of {n} shops', 'prices.world': 'world benchmark', 'prices.updated': 'Updated {when}',
    'prices.history': '22K benchmark history',
    'prices.historySub': 'World gold × USD/LKR, LKR per 8 g. Drag across the chart to read any day.',
    'prices.byPurity': 'Benchmarks by purity', 'prices.byPuritySub': 'Before dealer premium, making charges and taxes.',
    'prices.per8g': '{k}K · per 8 g', 'prices.goldUsd': 'World gold (USD/oz)', 'prices.usdLkr': 'USD / LKR',
    'prices.forecast': '7-day forecast', 'prices.forecastSub': 'Selected by walk-forward validation: {model}',
    'prices.forecastValue': 'Forecast 22K benchmark', 'prices.expected': 'Expected change', 'prices.range80': '80% range',
    'chart.notEnough': 'Not enough history to draw a chart.', 'chart.low': 'Low', 'chart.high': 'High',

    'shops.title': 'Gold shops', 'shops.kicker': '{n} sources tracked',
    'shops.today': 'Today', 'shops.yesterday': 'Yesterday', 'shops.daysOld': '{n} days old',
    'shops.official': 'Official reference', 'shops.dealer': 'Gold dealer', 'shops.jeweller': 'Jeweller',
    'shops.meta': '{type} · per 8 g · {date}',
    'shops.purity': 'Purity', 'shops.sells': 'Sells', 'shops.buys': 'Buys', 'shops.viewRates': 'View published rates ↗',
    'shops.missing': 'Is your shop missing?',
    'shops.missingSub': "AurumWatch reads shops that publish their daily rate online. Send your rate page from the website's Gold shops page to be added to the daily scan.",

    'tools.title': 'Business tools', 'tools.kicker': 'For jewellers',
    'tools.price': 'Price a piece', 'tools.old': 'Old gold', 'tools.convert': 'Converter',
    'tools.priceTitle': 'Jewellery price calculator',
    'tools.priceSub': "24K rate {rate} per gram (today's lowest shop rate). Example charges shown; set your own.",
    'tools.weight': 'Weight (g)', 'tools.wastage': 'Wastage (%)', 'tools.making': 'Making (LKR / g)', 'tools.stones': 'Stones (LKR)',
    'tools.margin': 'Margin (%)', 'tools.tax': 'Tax (%)', 'tools.ownRate': 'Own 24K rate / g (optional)',
    'tools.goldContent': 'Gold content', 'tools.wastageRow': 'Wastage', 'tools.makingRow': 'Making charge',
    'tools.marginTax': 'Margin + tax', 'tools.sellingPrice': 'Selling price',
    'tools.oldTitle': 'Old gold exchange', 'tools.oldSub': 'Value old jewellery by pure gold content, less your melting and testing deduction.',
    'tools.deduction': 'Deduction (%)', 'tools.pureGold': 'Pure gold', 'tools.equiv22': '22K equivalent',
    'tools.gross': 'Gross value', 'tools.exchange': 'Exchange value',
    'tools.convertTitle': 'Weight converter', 'tools.convertSub': 'Sovereign (pawn) = 8 g · tola = 11.664 g · troy ounce = 31.103 g',
    'tools.sovereigns': 'Sovereigns', 'tools.grams': 'Grams', 'tools.tola': 'Tola', 'tools.troy': 'Troy ounces', 'tools.value22': '22K value today',

    'risk.title': 'Risk & forecast', 'risk.kicker': 'Stock exposure',
    'risk.days': '{n} days', 'risk.kg': '1 kg',
    'risk.rangeTitle': '{n}-day value range for {w} of 22K', 'risk.rangeSub': 'Starting at {price} per 8 g.',
    'risk.worst': 'Worst 5%', 'risk.median': 'Median', 'risk.best': 'Best 5%', 'risk.var': '95% value-at-risk',
    'risk.fallChance': 'Chance of a fall over 5%: {a}% · over 10%: {b}%',
    'risk.unavailable': 'Risk range unavailable', 'risk.unavailableSub': 'The risk model needs a current starting price.',
    'risk.models': 'Model comparison',
    'risk.modelsSub': '7 market days ahead · selected: {model}. Lower holdout error is better; ✓ beats the no-change baseline.',
    'risk.baselineNote': 'No machine-learning model beat the simple baselines on recent data, so a baseline is used. This is shown openly, not hidden.',
    'risk.learnedNote': 'The selected model had the lowest walk-forward error.',

    'settings.title': 'Settings', 'settings.kicker': 'Alerts and about',
    'settings.language': 'Language', 'settings.languageSub': 'Choose the language for the whole app.',
    'settings.alerts': 'Price alerts',
    'settings.alertsSub': "Today's 22K guide: {price} per 8 g. Alerts are checked whenever the app opens or refreshes.",
    'settings.notifications': 'Phone notifications',
    'settings.above': 'Alert when 22K rises above (LKR / 8 g)', 'settings.below': 'Alert when 22K falls below (LKR / 8 g)',
    'settings.saveAlert': 'Save alert',
    'settings.notifOff': 'Notifications are off',
    'settings.notifOffBody': 'Allow notifications for AurumWatch in your phone settings to receive price alerts.',
    'settings.data': 'Data', 'settings.dataSub': 'Prices refresh in the cloud three times a day, every day.',
    'settings.lastRun': 'Last pipeline run', 'settings.status': 'Pipeline status', 'settings.sources': 'Dealer sources',
    'settings.openData': 'Open datasets and API ↗', 'settings.openSite': 'Open the full website ↗',
    'settings.updates': 'App updates', 'settings.updatesSub': 'New features install automatically. Check now to get the latest version straight away.',
    'settings.installed': 'Installed version', 'settings.channel': 'Update channel', 'settings.current': 'Current update',
    'settings.builtIn': 'Built-in', 'settings.updStatus': 'Status', 'settings.checking': 'Checking…',
    'settings.ready': 'Update ready', 'settings.available': 'Version {v} available', 'settings.upToDate': 'Up to date',
    'settings.expoGo': 'Automatic updates run in the installed app, not in Expo Go.',
    'settings.restart': 'Restart to update', 'settings.download': 'Download version {v}', 'settings.check': 'Check for updates',
    'settings.about': 'About AurumWatch LK',
    'settings.aboutSub': 'Dated gold prices, stock risk and pricing tools for Sri Lankan jewellery businesses. Ranges and forecasts are model estimates, never buy or sell advice.',
    'settings.appVersion': 'App version',

    'update.apkTitle': 'Version {v} is available', 'update.apkSub': 'Download the new app to install it.',
    'update.otaTitle': 'An update is ready', 'update.otaSub': 'Restart to get the latest features and fixes.',
    'update.download': 'Download', 'update.restart': 'Restart',
    'update.otaFailed': 'Over-the-air check failed: {error}', 'update.serverFailed': 'Could not reach the update server: {error}',

    'alert.title': '22K gold price alert', 'alert.above': 'above your {level} alert', 'alert.below': 'below your {level} alert',
    'alert.body': '22K is {price} per 8 g, {crossed}.',

    'welcome.title': 'Choose your language', 'welcome.sub': 'You can change this later in Settings.', 'welcome.continue': 'Continue',
  },

  si: {
    'tab.prices': 'මිල', 'tab.shops': 'වෙළඳසැල්', 'tab.tools': 'මෙවලම්', 'tab.risk': 'අවදානම', 'tab.settings': 'සැකසුම්',
    'common.disclaimer': 'දිනය සහිත නිරීක්ෂණ සහ ආකෘති ඇස්තමේන්තු පමණි; මූල්‍ය උපදෙස් නොවේ.',
    'common.offline': 'නොබැඳි · {when} සුරැකි දත්ත පෙන්වයි',
    'common.earlier': 'කලින්',
    'common.loadError': 'මිල ගණන් ලබා ගත නොහැක: {error}. නැවත උත්සාහ කිරීමට පහළට අදින්න.',
    'common.perGram': '/ග්‍රෑ',

    'prices.title': 'අද රත්තරන්', 'prices.kicker': 'සජීවී ශ්‍රී ලංකා මිල',
    'prices.guide': '22K වෙළෙන්දන්ගේ මිල · ග්‍රෑම් 8 කට (පවුමකට)',
    'prices.median': 'වෙළඳසැල් {n} ක මධ්‍යස්ථය', 'prices.world': 'ලෝක මිල මිනුම', 'prices.updated': 'යාවත්කාලීන කළේ {when}',
    'prices.history': '22K මිල ඉතිහාසය',
    'prices.historySub': 'ලෝක රත්තරන් × USD/LKR, ග්‍රෑම් 8 කට රුපියල්. ඕනෑම දිනයක් බැලීමට ප්‍රස්තාරය හරහා අදින්න.',
    'prices.byPurity': 'කැරට් අනුව මිල', 'prices.byPuritySub': 'වෙළෙන්දාගේ වාරිකය, නිෂ්පාදන ගාස්තු සහ බදු ඇතුළත් නොවේ.',
    'prices.per8g': '{k}K · ග්‍රෑම් 8 කට', 'prices.goldUsd': 'ලෝක රත්තරන් (USD/අවුන්සය)', 'prices.usdLkr': 'USD / LKR',
    'prices.forecast': 'දින 7 පුරෝකථනය', 'prices.forecastSub': 'වලංගුකරණය මගින් තෝරාගත්: {model}',
    'prices.forecastValue': 'පුරෝකථනය කළ 22K මිල', 'prices.expected': 'අපේක්ෂිත වෙනස', 'prices.range80': '80% පරාසය',
    'chart.notEnough': 'ප්‍රස්තාරයක් ඇඳීමට ප්‍රමාණවත් දත්ත නැත.', 'chart.low': 'අවම', 'chart.high': 'උපරිම',

    'shops.title': 'රත්තරන් වෙළඳසැල්', 'shops.kicker': 'මූලාශ්‍ර {n} ක් නිරීක්ෂණය',
    'shops.today': 'අද', 'shops.yesterday': 'ඊයේ', 'shops.daysOld': 'දින {n} ක් පැරණි',
    'shops.official': 'නිල මිල', 'shops.dealer': 'රත්තරන් වෙළෙන්දා', 'shops.jeweller': 'ස්වර්ණාභරණ වෙළඳසැල',
    'shops.meta': '{type} · ග්‍රෑම් 8 කට · {date}',
    'shops.purity': 'කැරට්', 'shops.sells': 'විකුණුම්', 'shops.buys': 'මිලදී ගැනුම්', 'shops.viewRates': 'ප්‍රකාශිත මිල බලන්න ↗',
    'shops.missing': 'ඔබේ වෙළඳසැල මෙහි නැද්ද?',
    'shops.missingSub': 'දෛනික මිල අන්තර්ජාලයේ පළ කරන වෙළඳසැල් AurumWatch කියවයි. දෛනික පරීක්ෂාවට එක් කිරීමට වෙබ් අඩවියේ රත්තරන් වෙළඳසැල් පිටුවෙන් ඔබේ මිල පිටුව එවන්න.',

    'tools.title': 'ව්‍යාපාරික මෙවලම්', 'tools.kicker': 'ස්වර්ණාභරණ කරුවන් සඳහා',
    'tools.price': 'භාණ්ඩයක මිල', 'tools.old': 'පැරණි රත්තරන්', 'tools.convert': 'පරිවර්තකය',
    'tools.priceTitle': 'ස්වර්ණාභරණ මිල ගණකය',
    'tools.priceSub': '24K මිල ග්‍රෑමයට {rate} (අද අඩුම වෙළඳසැල් මිල). උදාහරණ ගාස්තු පෙන්වා ඇත; ඔබේම ගාස්තු ඇතුළත් කරන්න.',
    'tools.weight': 'බර (ග්‍රෑම්)', 'tools.wastage': 'අපතේ යාම (%)', 'tools.making': 'නිෂ්පාදන ගාස්තුව (ග්‍රෑමයට රු.)', 'tools.stones': 'මැණික් (රු.)',
    'tools.margin': 'ලාභාංශය (%)', 'tools.tax': 'බද්ද (%)', 'tools.ownRate': 'ඔබේ 24K මිල / ග්‍රෑ (විකල්ප)',
    'tools.goldContent': 'රත්තරන් වටිනාකම', 'tools.wastageRow': 'අපතේ යාම', 'tools.makingRow': 'නිෂ්පාදන ගාස්තුව',
    'tools.marginTax': 'ලාභය + බද්ද', 'tools.sellingPrice': 'විකුණුම් මිල',
    'tools.oldTitle': 'පැරණි රත්තරන් හුවමාරුව', 'tools.oldSub': 'පැරණි ආභරණ පිරිසිදු රත්තරන් ප්‍රමාණය අනුව, උණු කිරීමේ සහ පරීක්ෂණ අඩු කිරීම් හැර තක්සේරු කරන්න.',
    'tools.deduction': 'අඩු කිරීම (%)', 'tools.pureGold': 'පිරිසිදු රත්තරන්', 'tools.equiv22': '22K සමාන බර',
    'tools.gross': 'මුළු වටිනාකම', 'tools.exchange': 'හුවමාරු වටිනාකම',
    'tools.convertTitle': 'බර පරිවර්තකය', 'tools.convertSub': 'පවුම = ග්‍රෑම් 8 · තෝලය = ග්‍රෑම් 11.664 · ට්‍රෝයි අවුන්සය = ග්‍රෑම් 31.103',
    'tools.sovereigns': 'පවුම්', 'tools.grams': 'ග්‍රෑම්', 'tools.tola': 'තෝල', 'tools.troy': 'ට්‍රෝයි අවුන්ස', 'tools.value22': 'අද 22K වටිනාකම',

    'risk.title': 'අවදානම සහ පුරෝකථනය', 'risk.kicker': 'තොග අවදානම',
    'risk.days': 'දින {n}', 'risk.kg': 'කිලෝ 1',
    'risk.rangeTitle': '22K {w} සඳහා දින {n} වටිනාකම් පරාසය', 'risk.rangeSub': 'ග්‍රෑම් 8 කට {price} සිට ආරම්භ වේ.',
    'risk.worst': 'නරකම 5%', 'risk.median': 'මධ්‍යස්ථය', 'risk.best': 'හොඳම 5%', 'risk.var': '95% අවදානම් වටිනාකම',
    'risk.fallChance': '5% ට වැඩි පහත වැටීමක සම්භාවිතාව: {a}% · 10% ට වැඩි: {b}%',
    'risk.unavailable': 'අවදානම් පරාසය නොමැත', 'risk.unavailableSub': 'අවදානම් ආකෘතියට වත්මන් ආරම්භක මිලක් අවශ්‍යයි.',
    'risk.models': 'ආකෘති සංසන්දනය',
    'risk.modelsSub': 'වෙළඳ දින 7 ක් ඉදිරියට · තෝරාගත්: {model}. අඩු දෝෂය වඩා හොඳයි; ✓ වෙනසක් නැති මූලිකයට වඩා හොඳයි.',
    'risk.baselineNote': 'මෑත දත්ත මත කිසිදු යන්ත්‍ර ඉගෙනුම් ආකෘතියක් සරල මූලික ආකෘතිවලට වඩා හොඳ නොවීය; එබැවින් මූලික ආකෘතියක් භාවිත වේ. මෙය සඟවන්නේ නැතිව විවෘතව පෙන්වයි.',
    'risk.learnedNote': 'තෝරාගත් ආකෘතියට අඩුම වලංගුකරණ දෝෂය තිබුණි.',

    'settings.title': 'සැකසුම්', 'settings.kicker': 'දැනුම්දීම් සහ විස්තර',
    'settings.language': 'භාෂාව', 'settings.languageSub': 'සම්පූර්ණ යෙදුම සඳහා භාෂාව තෝරන්න.',
    'settings.alerts': 'මිල දැනුම්දීම්',
    'settings.alertsSub': 'අද 22K මිල: ග්‍රෑම් 8 කට {price}. යෙදුම විවෘත කරන හෝ යාවත්කාලීන කරන සෑම විටම පරීක්ෂා කෙරේ.',
    'settings.notifications': 'දුරකථන දැනුම්දීම්',
    'settings.above': '22K මෙයට වඩා ඉහළ ගිය විට (ග්‍රෑම් 8 කට රු.)', 'settings.below': '22K මෙයට වඩා පහළ ගිය විට (ග්‍රෑම් 8 කට රු.)',
    'settings.saveAlert': 'දැනුම්දීම සුරකින්න',
    'settings.notifOff': 'දැනුම්දීම් අක්‍රියයි',
    'settings.notifOffBody': 'මිල දැනුම්දීම් ලැබීමට දුරකථන සැකසුම්වලින් AurumWatch සඳහා දැනුම්දීම් සක්‍රිය කරන්න.',
    'settings.data': 'දත්ත', 'settings.dataSub': 'මිල ගණන් දිනකට තුන් වරක් වලාකුළෙහි යාවත්කාලීන වේ.',
    'settings.lastRun': 'අවසන් යාවත්කාලීනය', 'settings.status': 'තත්ත්වය', 'settings.sources': 'වෙළඳ මූලාශ්‍ර',
    'settings.openData': 'දත්ත කට්ටල සහ API ↗', 'settings.openSite': 'සම්පූර්ණ වෙබ් අඩවිය ↗',
    'settings.updates': 'යෙදුම් යාවත්කාලීන', 'settings.updatesSub': 'නව විශේෂාංග ස්වයංක්‍රීයව ස්ථාපනය වේ. නවතම අනුවාදය දැන්ම ලබා ගැනීමට පරීක්ෂා කරන්න.',
    'settings.installed': 'ස්ථාපිත අනුවාදය', 'settings.channel': 'යාවත්කාලීන නාලිකාව', 'settings.current': 'වත්මන් යාවත්කාලීනය',
    'settings.builtIn': 'මුල් අනුවාදය', 'settings.updStatus': 'තත්ත්වය', 'settings.checking': 'පරීක්ෂා කරමින්…',
    'settings.ready': 'යාවත්කාලීනය සූදානම්', 'settings.available': 'අනුවාදය {v} ලබා ගත හැක', 'settings.upToDate': 'යාවත්කාලීනයි',
    'settings.expoGo': 'ස්වයංක්‍රීය යාවත්කාලීන ක්‍රියා කරන්නේ ස්ථාපිත යෙදුමේ පමණි, Expo Go තුළ නොවේ.',
    'settings.restart': 'යාවත්කාලීන කිරීමට නැවත අරඹන්න', 'settings.download': 'අනුවාදය {v} බාගන්න', 'settings.check': 'යාවත්කාලීන පරීක්ෂා කරන්න',
    'settings.about': 'AurumWatch LK ගැන',
    'settings.aboutSub': 'ශ්‍රී ලංකා ස්වර්ණාභරණ ව්‍යාපාර සඳහා දිනය සහිත රත්තරන් මිල, තොග අවදානම සහ මිල ගණන් මෙවලම්. පරාස සහ පුරෝකථන ආකෘති ඇස්තමේන්තු පමණි; මිලදී ගැනීමට හෝ විකිණීමට උපදෙස් නොවේ.',
    'settings.appVersion': 'යෙදුම් අනුවාදය',

    'update.apkTitle': 'අනුවාදය {v} ලබා ගත හැක', 'update.apkSub': 'ස්ථාපනය කිරීමට නව යෙදුම බාගන්න.',
    'update.otaTitle': 'යාවත්කාලීනයක් සූදානම්', 'update.otaSub': 'නවතම විශේෂාංග සහ නිවැරදි කිරීම් ලබා ගැනීමට නැවත අරඹන්න.',
    'update.download': 'බාගන්න', 'update.restart': 'නැවත අරඹන්න',
    'update.otaFailed': 'යාවත්කාලීන පරීක්ෂාව අසාර්ථකයි: {error}', 'update.serverFailed': 'යාවත්කාලීන සේවාදායකයට සම්බන්ධ විය නොහැක: {error}',

    'alert.title': '22K රත්තරන් මිල දැනුම්දීම', 'alert.above': 'ඔබේ {level} සීමාවට වඩා ඉහළයි', 'alert.below': 'ඔබේ {level} සීමාවට වඩා පහළයි',
    'alert.body': '22K ග්‍රෑම් 8 කට {price}, {crossed}.',

    'welcome.title': 'ඔබේ භාෂාව තෝරන්න', 'welcome.sub': 'මෙය පසුව සැකසුම්වලින් වෙනස් කළ හැක.', 'welcome.continue': 'ඉදිරියට',
  },

  ta: {
    'tab.prices': 'விலை', 'tab.shops': 'கடைகள்', 'tab.tools': 'கருவிகள்', 'tab.risk': 'அபாயம்', 'tab.settings': 'அமைப்புகள்',
    'common.disclaimer': 'தேதியிட்ட அவதானிப்புகளும் மாதிரி மதிப்பீடுகளும் மட்டுமே; நிதி ஆலோசனை அல்ல.',
    'common.offline': 'இணைப்பு இல்லை · {when} சேமித்த தரவு காட்டப்படுகிறது',
    'common.earlier': 'முன்பு',
    'common.loadError': 'விலைகளை ஏற்ற முடியவில்லை: {error}. மீண்டும் முயல கீழே இழுக்கவும்.',
    'common.perGram': '/கி',

    'prices.title': 'இன்றைய தங்கம்', 'prices.kicker': 'நேரடி இலங்கை விலைகள்',
    'prices.guide': '22K வணிகர் விலை · 8 கிராமுக்கு (ஒரு பவுன்)',
    'prices.median': '{n} கடைகளின் இடைநிலை', 'prices.world': 'உலக அளவுகோல்', 'prices.updated': 'புதுப்பிக்கப்பட்டது {when}',
    'prices.history': '22K விலை வரலாறு',
    'prices.historySub': 'உலக தங்கம் × USD/LKR, 8 கிராமுக்கு ரூபாய். எந்த நாளையும் பார்க்க வரைபடத்தில் இழுக்கவும்.',
    'prices.byPurity': 'தரம் வாரியான விலை', 'prices.byPuritySub': 'வணிகர் கூடுதல் விலை, செய்கூலி மற்றும் வரிகள் சேர்க்கப்படவில்லை.',
    'prices.per8g': '{k}K · 8 கிராமுக்கு', 'prices.goldUsd': 'உலக தங்கம் (USD/அவுன்ஸ்)', 'prices.usdLkr': 'USD / LKR',
    'prices.forecast': '7 நாள் முன்னறிவிப்பு', 'prices.forecastSub': 'சரிபார்ப்பு மூலம் தேர்ந்தெடுக்கப்பட்டது: {model}',
    'prices.forecastValue': 'முன்னறிவித்த 22K விலை', 'prices.expected': 'எதிர்பார்க்கும் மாற்றம்', 'prices.range80': '80% வரம்பு',
    'chart.notEnough': 'வரைபடம் வரைய போதுமான தரவு இல்லை.', 'chart.low': 'குறைந்தது', 'chart.high': 'அதிகம்',

    'shops.title': 'தங்கக் கடைகள்', 'shops.kicker': '{n} மூலங்கள் கண்காணிப்பில்',
    'shops.today': 'இன்று', 'shops.yesterday': 'நேற்று', 'shops.daysOld': '{n} நாட்கள் பழையது',
    'shops.official': 'அதிகாரப்பூர்வ விலை', 'shops.dealer': 'தங்க வணிகர்', 'shops.jeweller': 'நகைக்கடை',
    'shops.meta': '{type} · 8 கிராமுக்கு · {date}',
    'shops.purity': 'தரம்', 'shops.sells': 'விற்பனை', 'shops.buys': 'கொள்முதல்', 'shops.viewRates': 'வெளியிட்ட விலைகளைப் பார்க்க ↗',
    'shops.missing': 'உங்கள் கடை இங்கு இல்லையா?',
    'shops.missingSub': 'தினசரி விலையை இணையத்தில் வெளியிடும் கடைகளை AurumWatch படிக்கிறது. தினசரி ஸ்கேனில் சேர்க்க இணையதளத்தின் தங்கக் கடைகள் பக்கத்தில் உங்கள் விலைப் பக்கத்தை அனுப்பவும்.',

    'tools.title': 'வணிகக் கருவிகள்', 'tools.kicker': 'நகைக்கடையாளர்களுக்கு',
    'tools.price': 'நகை விலை', 'tools.old': 'பழைய தங்கம்', 'tools.convert': 'மாற்றி',
    'tools.priceTitle': 'நகை விலை கணிப்பான்',
    'tools.priceSub': '24K விலை கிராமுக்கு {rate} (இன்றைய குறைந்த கடை விலை). உதாரணக் கட்டணங்கள் காட்டப்பட்டுள்ளன; உங்கள் சொந்தக் கட்டணங்களை உள்ளிடவும்.',
    'tools.weight': 'எடை (கி)', 'tools.wastage': 'சேதாரம் (%)', 'tools.making': 'செய்கூலி (கிராமுக்கு ரூ.)', 'tools.stones': 'கற்கள் (ரூ.)',
    'tools.margin': 'லாபம் (%)', 'tools.tax': 'வரி (%)', 'tools.ownRate': 'உங்கள் 24K விலை / கி (விருப்பம்)',
    'tools.goldContent': 'தங்க மதிப்பு', 'tools.wastageRow': 'சேதாரம்', 'tools.makingRow': 'செய்கூலி',
    'tools.marginTax': 'லாபம் + வரி', 'tools.sellingPrice': 'விற்பனை விலை',
    'tools.oldTitle': 'பழைய தங்க மாற்று', 'tools.oldSub': 'பழைய நகைகளைத் தூய தங்க அளவின்படி, உருக்குதல் மற்றும் சோதனைக் கழிவு போக மதிப்பிடவும்.',
    'tools.deduction': 'கழிவு (%)', 'tools.pureGold': 'தூய தங்கம்', 'tools.equiv22': '22K சமமான எடை',
    'tools.gross': 'மொத்த மதிப்பு', 'tools.exchange': 'மாற்று மதிப்பு',
    'tools.convertTitle': 'எடை மாற்றி', 'tools.convertSub': 'பவுன் = 8 கி · தோலா = 11.664 கி · டிராய் அவுன்ஸ் = 31.103 கி',
    'tools.sovereigns': 'பவுன்', 'tools.grams': 'கிராம்', 'tools.tola': 'தோலா', 'tools.troy': 'டிராய் அவுன்ஸ்', 'tools.value22': 'இன்றைய 22K மதிப்பு',

    'risk.title': 'அபாயம் & முன்னறிவிப்பு', 'risk.kicker': 'இருப்பு அபாயம்',
    'risk.days': '{n} நாட்கள்', 'risk.kg': '1 கிலோ',
    'risk.rangeTitle': '22K {w} க்கான {n} நாள் மதிப்பு வரம்பு', 'risk.rangeSub': '8 கிராமுக்கு {price} இலிருந்து தொடங்குகிறது.',
    'risk.worst': 'மோசமான 5%', 'risk.median': 'இடைநிலை', 'risk.best': 'சிறந்த 5%', 'risk.var': '95% அபாய மதிப்பு',
    'risk.fallChance': '5% க்கு மேல் வீழ்ச்சி வாய்ப்பு: {a}% · 10% க்கு மேல்: {b}%',
    'risk.unavailable': 'அபாய வரம்பு கிடைக்கவில்லை', 'risk.unavailableSub': 'அபாய மாதிரிக்கு தற்போதைய தொடக்க விலை தேவை.',
    'risk.models': 'மாதிரி ஒப்பீடு',
    'risk.modelsSub': '7 சந்தை நாட்கள் முன்னால் · தேர்வு: {model}. குறைந்த பிழை சிறந்தது; ✓ மாற்றமில்லா அடிப்படையை விட சிறந்தது.',
    'risk.baselineNote': 'சமீபத்திய தரவில் எந்த இயந்திரக் கற்றல் மாதிரியும் எளிய அடிப்படை மாதிரிகளை விட சிறப்பாக இல்லை; எனவே அடிப்படை மாதிரி பயன்படுத்தப்படுகிறது. இது மறைக்கப்படாமல் வெளிப்படையாகக் காட்டப்படுகிறது.',
    'risk.learnedNote': 'தேர்ந்தெடுத்த மாதிரிக்கு மிகக் குறைந்த சரிபார்ப்புப் பிழை இருந்தது.',

    'settings.title': 'அமைப்புகள்', 'settings.kicker': 'எச்சரிக்கைகள் மற்றும் விவரம்',
    'settings.language': 'மொழி', 'settings.languageSub': 'முழு செயலிக்குமான மொழியைத் தேர்ந்தெடுக்கவும்.',
    'settings.alerts': 'விலை எச்சரிக்கைகள்',
    'settings.alertsSub': 'இன்றைய 22K விலை: 8 கிராமுக்கு {price}. செயலியைத் திறக்கும்போதும் புதுப்பிக்கும்போதும் சரிபார்க்கப்படும்.',
    'settings.notifications': 'தொலைபேசி அறிவிப்புகள்',
    'settings.above': '22K இதற்கு மேல் உயர்ந்தால் (8 கிராமுக்கு ரூ.)', 'settings.below': '22K இதற்குக் கீழ் குறைந்தால் (8 கிராமுக்கு ரூ.)',
    'settings.saveAlert': 'எச்சரிக்கையைச் சேமி',
    'settings.notifOff': 'அறிவிப்புகள் முடக்கப்பட்டுள்ளன',
    'settings.notifOffBody': 'விலை எச்சரிக்கைகளைப் பெற, தொலைபேசி அமைப்புகளில் AurumWatch க்கு அறிவிப்புகளை அனுமதிக்கவும்.',
    'settings.data': 'தரவு', 'settings.dataSub': 'விலைகள் தினமும் மூன்று முறை கிளவுடில் புதுப்பிக்கப்படுகின்றன.',
    'settings.lastRun': 'கடைசிப் புதுப்பிப்பு', 'settings.status': 'நிலை', 'settings.sources': 'வணிக மூலங்கள்',
    'settings.openData': 'தரவுத் தொகுப்புகள் மற்றும் API ↗', 'settings.openSite': 'முழு இணையதளம் ↗',
    'settings.updates': 'செயலி புதுப்பிப்புகள்', 'settings.updatesSub': 'புதிய அம்சங்கள் தானாக நிறுவப்படும். சமீபத்திய பதிப்பை இப்போதே பெற சரிபார்க்கவும்.',
    'settings.installed': 'நிறுவிய பதிப்பு', 'settings.channel': 'புதுப்பிப்பு சேனல்', 'settings.current': 'தற்போதைய புதுப்பிப்பு',
    'settings.builtIn': 'அசல் பதிப்பு', 'settings.updStatus': 'நிலை', 'settings.checking': 'சரிபார்க்கிறது…',
    'settings.ready': 'புதுப்பிப்பு தயார்', 'settings.available': 'பதிப்பு {v} கிடைக்கிறது', 'settings.upToDate': 'சமீபத்தியது',
    'settings.expoGo': 'தானியங்கி புதுப்பிப்புகள் நிறுவிய செயலியில் மட்டுமே இயங்கும், Expo Go இல் அல்ல.',
    'settings.restart': 'புதுப்பிக்க மறுதொடக்கம்', 'settings.download': 'பதிப்பு {v} பதிவிறக்கு', 'settings.check': 'புதுப்பிப்புகளைச் சரிபார்',
    'settings.about': 'AurumWatch LK பற்றி',
    'settings.aboutSub': 'இலங்கை நகை வணிகங்களுக்கான தேதியிட்ட தங்க விலைகள், இருப்பு அபாயம் மற்றும் விலைக் கருவிகள். வரம்புகளும் முன்னறிவிப்புகளும் மாதிரி மதிப்பீடுகள் மட்டுமே; வாங்க அல்லது விற்க ஆலோசனை அல்ல.',
    'settings.appVersion': 'செயலி பதிப்பு',

    'update.apkTitle': 'பதிப்பு {v} கிடைக்கிறது', 'update.apkSub': 'நிறுவ புதிய செயலியைப் பதிவிறக்கவும்.',
    'update.otaTitle': 'புதுப்பிப்பு தயார்', 'update.otaSub': 'சமீபத்திய அம்சங்களையும் திருத்தங்களையும் பெற மறுதொடக்கம் செய்யவும்.',
    'update.download': 'பதிவிறக்கு', 'update.restart': 'மறுதொடக்கம்',
    'update.otaFailed': 'புதுப்பிப்புச் சரிபார்ப்பு தோல்வி: {error}', 'update.serverFailed': 'புதுப்பிப்புச் சேவையகத்தை அணுக முடியவில்லை: {error}',

    'alert.title': '22K தங்க விலை எச்சரிக்கை', 'alert.above': 'உங்கள் {level} எல்லைக்கு மேல்', 'alert.below': 'உங்கள் {level} எல்லைக்குக் கீழ்',
    'alert.body': '22K 8 கிராமுக்கு {price}, {crossed}.',

    'welcome.title': 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்', 'welcome.sub': 'இதைப் பின்னர் அமைப்புகளில் மாற்றலாம்.', 'welcome.continue': 'தொடரவும்',
  },
};

const LANG_KEY = 'aw-language';

/** Translate a key for a language, filling {placeholders}; falls back to English. */
export function translate(lang, key, vars = {}) {
  const template = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? `{${name}}`));
}

export async function storedLanguage() {
  try {
    return await AsyncStorage.getItem(LANG_KEY);
  } catch {
    return null;
  }
}

const I18nContext = createContext({ lang: 'en', t: (key, vars) => translate('en', key, vars), setLang: () => {}, ready: false, chosen: true });

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState('en');
  const [ready, setReady] = useState(false);
  const [chosen, setChosen] = useState(true);

  useEffect(() => {
    storedLanguage().then((saved) => {
      if (saved && STRINGS[saved]) setLangState(saved);
      setChosen(Boolean(saved));
      setReady(true);
    });
  }, []);

  const setLang = useCallback(async (code) => {
    setLangState(code);
    setChosen(true);
    try { await AsyncStorage.setItem(LANG_KEY, code); } catch { /* applies for this session */ }
  }, []);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  return <I18nContext.Provider value={{ lang, t, setLang, ready, chosen }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
