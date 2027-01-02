# 生体スキャナー BioScanner の署名済み AAB（Play に出すファイル）と APK（実機で試すファイル）を作る
# 使い方（自分の PowerShell で、リポジトリのフォルダーから）: powershell -ExecutionPolicy Bypass -File android\build.ps1
# パスワードは、この画面で直接入力する。ファイル・スクリプト・ログ・履歴には書かない（ビルドの間だけ、このプロセスのメモリに置く）
# 新しい版を出す時は、先に gradle.properties の appVersionCode を 1 増やす
# 外のコマンドは、進行状況や警告を「エラー出力」に書く。Stop にするとそれだけで止まるので Continue にして、成否は終了コード（$LASTEXITCODE）で判断する
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$store = "$env:USERPROFILE\.bubblewrap\keys\bioscanner-upload.keystore"
if (-not (Test-Path $store)) { throw "キーストアがありません。先に make-keystore.ps1 を実行してください: $store" }

function Read-Secret($prompt) {
  $s = Read-Host $prompt -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

# ほかのアプリで使っている Bubblewrap の JDK。なければ、JAVA_HOME のものを使う
$jdk = Get-ChildItem "$env:USERPROFILE\.bubblewrap" -Directory -Filter "jdk-17*" -ErrorAction SilentlyContinue | Select-Object -Last 1
if ($jdk) { $env:JAVA_HOME = $jdk.FullName }
if (-not $env:JAVA_HOME) { throw "JDK 17 以上が見つかりません（JAVA_HOME を設定してください）" }
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:USERPROFILE\.bubblewrap\android_sdk" }
if (-not (Test-Path $env:ANDROID_HOME)) { throw "Android SDK が見つかりません（ANDROID_HOME を設定してください）: $env:ANDROID_HOME" }

try {
  $pw = Read-Secret "キーストアのパスワード（キーのパスワードも同じ）"
  $env:BIOSCANNER_KEYSTORE = $store
  $env:BIOSCANNER_KEYSTORE_PASSWORD = $pw
  $env:BIOSCANNER_KEY_ALIAS = "bioscanner"
  $env:BIOSCANNER_KEY_PASSWORD = $pw
  # --no-daemon: パスワードを持ったままの Gradle を、裏に残さない
  & "$here\gradlew.bat" --no-daemon -p $here lintRelease bundleRelease assembleRelease
  if ($LASTEXITCODE -ne 0) { throw "ビルドに失敗しました（上の表示を確かめてください。パスワード違いの可能性もあります）" }
  Write-Host ""
  Write-Host "Play に出すファイル: $here\app\build\outputs\bundle\release\app-release.aab"
  Write-Host "実機で試すファイル : $here\app\build\outputs\apk\release\app-release.apk"
} finally {
  $env:BIOSCANNER_KEYSTORE_PASSWORD = $null
  $env:BIOSCANNER_KEY_PASSWORD = $null
  $pw = $null
}
