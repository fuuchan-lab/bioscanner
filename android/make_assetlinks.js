// アプリとサイトが同じ持ち主だと示すファイル .well-known/assetlinks.json を作る。これがないと、アプリの上に住所の帯が出る。
// 使い方: node android/make_assetlinks.js <SHA-256> [<SHA-256> ...]
//   Play Console の「アプリの署名」に出る「アプリ署名鍵の証明書」の SHA-256 を渡す。手もとの APK で試すなら、アップロード鍵の SHA-256 も並べる。
//   すでにある SHA-256 は残して足す。
const fs = require('fs'), path = require('path');
const PKG = 'net.doitmyself.bioscanner';
const shas = process.argv.slice(2).map((s) => s.trim().toUpperCase());
if (!shas.length || shas.some((s) => !/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s))) {
  console.error('SHA-256 は AA:BB:… の形（32組）で渡してください');
  process.exit(1);
}
const file = path.join(__dirname, '../.well-known/assetlinks.json');
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
const mine = old.find((s) => s.target?.package_name === PKG);
const all = [...new Set([...(mine?.target.sha256_cert_fingerprints ?? []), ...shas])];
const entry = {
  relation: ['delegate_permission/common.handle_all_urls'],
  target: { namespace: 'android_app', package_name: PKG, sha256_cert_fingerprints: all },
};
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify([...old.filter((s) => s !== mine), entry], null, 2) + '\n');
console.log(`OK: ${all.length} 件。git diff で確かめて、コミット・公開してください`);
