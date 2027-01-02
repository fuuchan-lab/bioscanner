/* 生体スキャナー BioScanner — Service Worker
 *
 * 屋外の電波のない場所でも起動できるように、アプリ本体(シェル)を
 * 先読みキャッシュする。「まずキャッシュを返し、裏で取得して
 * 次回に反映」するのは外部の書体だけ。アプリ本体はネット優先。
 *
 * CACHE 名の版を上げると、古いキャッシュは activate 時に破棄される。
 */
"use strict";

/* 版を上げると古いキャッシュが activate 時に破棄される。アプリやアイコンを
   更新したら必ず上げること。上げないと、ホーム画面に追加済みの端末が古い
   内容を持ち続ける。 */
const CACHE = "bioscanner-v9";

/* アプリの動作に必要な自前のファイル */
const SHELL = [
  "./",
  "./index.html",
  "./appver.js",
  "./privacy.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon-180.png"
];

/* 書体は読めなくても CSS 側に実在するフォールバックを宣言してあるので、
   取得できたときだけ機会的にキャッシュする(失敗を致命にしない)。 */
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      /* 1つでも失敗すると addAll 全体が落ちるので個別に入れる。
         ブラウザの HTTP キャッシュに残る古い内容を、新しい版として入れない */
      .then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("bioscanner-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = FONT_HOSTS.includes(url.hostname);
  if (!sameOrigin && !isFont) return;

  /* 自前のファイルは ?以降を無視して1つにまとめる(付くたびに増やさない) */
  const key = sameOrigin ? url.origin + url.pathname : req;
  const cacheP = caches.open(CACHE);

  /* 同じサイトのファイルはネット優先(必ずサーバーに確かめる)。開くたびに最新版になる */
  const load = async () => {
    const res = await (sameOrigin ? fetch(req.url, { cache: "no-cache", credentials: "same-origin" }) : fetch(req));
    /* opaque(フォント等の no-cors)も含めて保存する。
       status 0 の opaque 応答は ok が false になるため個別に許す。
       応答を返した後も、保存が終わるまで止められないようにする */
    if (res.ok || res.type === "opaque") {
      const copy = res.clone();
      e.waitUntil(cacheP.then((c) => c.put(key, copy)).catch(() => {}));
    }
    return res;
  };

  e.respondWith((async () => {
    const cache = await cacheP;
    const hit = await cache.match(key);
    /* フォントは中身が変わらないので、保存済みならネットに出ない */
    if (hit && !sameOrigin) return hit;

    const res = await load().catch(() => null);
    if (res && (res.ok || !hit)) return res;
    if (hit) return hit;

    /* 完全オフラインで未キャッシュのページ遷移 → アプリ本体を返す */
    const shell = req.mode === "navigate" && await cache.match("./index.html");
    return shell || new Response("オフラインです。", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  })());
});
