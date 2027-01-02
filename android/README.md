# 生体スキャナー BioScanner Android アプリ

公開中のサイト（https://bioscanner.doitmyself.net/）を、端末の Chrome の機能で全画面に開くアプリです（Trusted Web Activity、TWA）。

- **更新**: いままでどおりサイトを公開するだけで、アプリも次に開いた時から最新になります。アプリの出し直しが要るのは、`android/` を変えた時（名前・アイコンなど）と、Google が対象 API の引き上げを求めた時だけです
- **データ**: Chrome で開いた時と同じ保存場所を使います
- カメラの許可は Chrome が画面で聞きます（アプリ自体はカメラの権限を持ちません）
- **初回の起動には通信が必要**です

| 項目 | 値 | 場所 |
|---|---|---|
| アプリ ID | `net.doitmyself.bioscanner`（Play に出すと変えられない） | `app/build.gradle` |
| 対象 / 最低 | Android 16（API 36） / Android 7（API 24） | `app/build.gradle` |
| アプリの番号 | `appVersionCode`（Play に送るたびに +1） | `gradle.properties` |
| 表示する版番号 | サイトの `index.html` の `data-version` と同じ（自動） | `app/build.gradle` |
| 権限 | なし | `app/src/main/AndroidManifest.xml` |

## 作る（自分の PowerShell で。パスワードは画面で直接入力する）

JDK 17 以上と Android SDK（API 36）が必要です。ほかのアプリで使っている Bubblewrap の JDK と SDK（`%USERPROFILE%\.bubblewrap`）があれば、それを使います。

1. **署名鍵を作る**（初回だけ）
   ```powershell
   powershell -ExecutionPolicy Bypass -File android\make-keystore.ps1
   ```
   鍵は `%USERPROFILE%\.bubblewrap\keys\bioscanner-upload.keystore`（別名 `bioscanner`）にできます。**Git に入れません**（このリポジトリは公開です）。なくさないよう、別の場所にも控えてください。
2. **AAB を作る**
   ```powershell
   powershell -ExecutionPolicy Bypass -File android\build.ps1
   ```
   できるもの: `android/app/build/outputs/bundle/release/app-release.aab`（Play に出す）、`…/outputs/apk/release/app-release.apk`（実機で試す）。

Android Studio や Mac・Linux では、`android/` で次を実行します。鍵がなければ署名なしでできます。
```
./gradlew assembleDebug                 # 試し用 APK（署名は試し用）
./gradlew lintRelease bundleRelease     # Play に出す .aab
```
この時の署名は、`android/keystore.properties`（Git では無視）に `storeFile` `storePassword` `keyAlias` `keyPassword` を書くと付きます。

## 公開の手順

1. Play Console でアプリを作る（無料／アプリ）。
2. 上の手順で鍵と `.aab` を作る。
3. **内部テスト**に `.aab` を送る。
4. Play Console の「アプリの完全性」→「アプリの署名」に出る、**アプリ署名鍵の証明書**の SHA-256 で、リポジトリのフォルダーから次を実行し、コミットしてサイトを公開する。
   ```
   node android/make_assetlinks.js <SHA-256>
   ```
   https://bioscanner.doitmyself.net/.well-known/assetlinks.json が開ければよい。これが済むまでは、アプリの上に住所の帯が出る（手もとの APK で試す時は、アップロード鍵の SHA-256 も足す）。
5. 実機で確かめる: 帯が出ない／カメラの許可と走査／記録が残る／「戻る」で終わる。
6. `store/listing.md` の文章と `store/` の画像で、ストアの掲載情報・データ セーフティ・対象年齢を入れる。プライバシーポリシーは https://bioscanner.doitmyself.net/privacy.html 。
7. 2023年11月13日より後に作った個人のアカウントは、**12人以上が14日間続けて参加するクローズドテスト**のあとに、製品版の申請ができる。

## 新しい版を出す時
`gradle.properties` の `appVersionCode` を 1 増やして、`build.ps1` を実行する。
