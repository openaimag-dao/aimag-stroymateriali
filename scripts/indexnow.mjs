// Сообщает Яндексу и Bing об адресах из sitemap (IndexNow). Google этот протокол не поддерживает.
// Запуск: node scripts/indexnow.mjs
const site = "https://aimag-stroy.store";
const key = "bd987301481fc90ab6c1d01b0d3c956b"; // публичный по замыслу протокола, лежит в public/${key}.txt

const xml = await (await fetch(`${site}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(site));
if (!urls.length) throw new Error("В sitemap нет адресов");

for (let i = 0; i < urls.length; i += 10000) {
  const urlList = urls.slice(i, i + 10000);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList }),
  });
  console.log(`${urlList.length} адресов: ${res.status}`);
  if (!res.ok) process.exitCode = 1;
}
