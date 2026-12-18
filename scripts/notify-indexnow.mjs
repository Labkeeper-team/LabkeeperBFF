#!/usr/bin/env node
/**
 * Отправка уведомлений в Яндекс IndexNow после выкладки релиза на боевой домен.
 *
 * Использование:
 *   node scripts/notify-indexnow.mjs --from-sitemap              # отправить все URL из sitemap.xml
 *   node scripts/notify-indexnow.mjs --from-sitemap --dry-run    # проверить список URL без отправки
 *   node scripts/notify-indexnow.mjs https://labkeeper.io/blog/latex-diploma-gost
 */

const HOST = process.env.INDEXNOW_HOST || 'labkeeper.io';
const ORIGIN = `https://${HOST}`;
const KEY = process.env.INDEXNOW_KEY || '7f3c9b2e4d8a1f6c0e5b9a3d7c2e8f14';
const ENDPOINT = process.env.INDEXNOW_ENDPOINT || 'https://yandex.com/indexnow';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const fromSitemap = args.includes('--from-sitemap');
const explicitUrls = args.filter((a) => !a.startsWith('--'));

async function fetchSitemapUrls() {
    const res = await fetch(`${ORIGIN}/sitemap.xml`);
    if (!res.ok) {
        throw new Error(`Не удалось загрузить ${ORIGIN}/sitemap.xml: HTTP ${res.status}`);
    }
    const xml = await res.text();
    return [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim()).filter(Boolean);
}

async function main() {
    const urls = fromSitemap ? await fetchSitemapUrls() : explicitUrls;
    if (urls.length === 0) {
        console.error('Укажите --from-sitemap или один/несколько URL аргументами.');
        process.exit(1);
    }

    const payload = {
        host: HOST,
        key: KEY,
        keyLocation: `${ORIGIN}/${KEY}.txt`,
        urlList: urls,
    };

    if (dryRun) {
        console.log(`[DRY-RUN] Endpoint: ${ENDPOINT}`);
        console.log(`[DRY-RUN] Key URL:  ${payload.keyLocation}`);
        console.log(`[DRY-RUN] URLs (${urls.length}):`, urls.slice(0, 10));
        return;
    }

    const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload),
    });

    if (res.ok) {
        console.log(`IndexNow OK (HTTP ${res.status}): отправлено ${urls.length} URL в ${ENDPOINT}`);
    } else {
        const body = await res.text();
        console.error(`IndexNow ошибка (HTTP ${res.status}): ${body}`);
        process.exit(1);
    }
}

main().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
