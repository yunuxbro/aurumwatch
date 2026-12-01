// Writes web/public/data/mobile_app.json and web/public/app-qr.png from an EAS build
// (JSON from `eas build:view <id> --json` or `eas build --wait --json`), so the website's
// download page and the in-app "new version available" check point at the newest APK.
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

const input = fs.readFileSync(process.argv[2] || 0, 'utf8');
let build = JSON.parse(input);
if (Array.isArray(build)) build = build[0];
const url = build?.artifacts?.buildUrl || build?.artifacts?.applicationArchiveUrl;
if (!url || build.status !== 'FINISHED') {
  console.error(`Build is not finished or has no APK (status: ${build?.status})`);
  process.exit(1);
}
const web = path.resolve(__dirname, '..', '..', 'web', 'public');
const info = {
  version: build.appVersion,
  build_number: build.appBuildVersion,
  apk_url: url,
  build_page: `https://expo.dev/accounts/${build.project?.ownerAccount?.name || 'yunuxbro'}/projects/${build.project?.slug || 'aurumwatch-lk'}/builds/${build.id}`,
  built_at: build.completedAt || build.updatedAt,
  runtime_version: build.runtimeVersion,
  channel: build.channel,
};
fs.writeFileSync(path.join(web, 'data', 'mobile_app.json'), `${JSON.stringify(info, null, 2)}\n`);
QRCode.toFile(path.join(web, 'app-qr.png'), url, { width: 400, margin: 2, color: { dark: '#1D1912', light: '#FFFFFF' } }, (error) => {
  if (error) throw error;
  console.log(`Published APK ${info.version} (${info.build_number}): ${url}`);
});
