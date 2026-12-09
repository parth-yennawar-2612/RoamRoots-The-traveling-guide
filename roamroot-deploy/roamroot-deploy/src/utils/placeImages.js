const BAD_IMAGE_KEYWORDS = [
  'flag',
  'icon',
  'logo',
  'map',
  'locator',
  'diagram',
  'symbol',
  'coat_of_arms',
  'coat of arms',
  'emblem',
  'blank',
  'signature',
  'stamp',
  'plan_',
  'blueprint',
  'svg',
  'chart',
];

function isValidPhotoPage(page) {
  const title = (page?.title || '').toLowerCase();
  const info = page?.imageinfo?.[0];
  if (!info || !info.thumburl) return false;

  const mime = (info.mime || '').toLowerCase();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return false;

  if ((info.width || 0) < 350 || (info.height || 0) < 250) return false;
  if (BAD_IMAGE_KEYWORDS.some((kw) => title.includes(kw))) return false;

  return true;
}

async function searchCommonsImages(query, limit, signal) {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=${limit}` +
    `&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=800&format=json&origin=*`;

  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});

  return pages
    .filter(isValidPhotoPage)
    .map((page) => {
      const info = page.imageinfo[0];
      const cleanName = page.title
        .replace(/^File:/i, '')
        .replace(/\.[^.]+$/, '')
        .replace(/_/g, ' ');
      return {
        id: `img-${page.pageid}`,
        url: info.thumburl,
        fullUrl: info.url || info.thumburl,
        caption: cleanName,
      };
    });
}

async function fetchWikiArticleImages(placeTitle, signal) {
  try {
    const url =
      `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
        placeTitle,
      )}&generator=images&gimlimit=15&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=800&format=json&origin=*`;

    const res = await fetch(url, { signal });
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});

    return pages
      .filter(isValidPhotoPage)
      .map((page) => {
        const info = page.imageinfo[0];
        const cleanName = page.title
          .replace(/^File:/i, '')
          .replace(/\.[^.]+$/, '')
          .replace(/_/g, ' ');
        return {
          id: `wikiimg-${page.pageid}`,
          url: info.thumburl,
          fullUrl: info.url || info.thumburl,
          caption: cleanName,
        };
      });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return [];
  }
}

const PLACE_IMAGES_CACHE = new Map();

export async function fetchPlaceImages(placeTitle, locationLabel, signal) {
  const cityShort = (locationLabel || '').split(',')[0].trim();
  const cacheKey = `${placeTitle.toLowerCase()}::${cityShort.toLowerCase()}`;
  if (PLACE_IMAGES_CACHE.has(cacheKey)) {
    return PLACE_IMAGES_CACHE.get(cacheKey);
  }

  // Fetch Wikipedia article images + Commons search for exact place in parallel
  const [articleImgs, commonsPlaceImgs] = await Promise.all([
    fetchWikiArticleImages(placeTitle, signal),
    searchCommonsImages(`${placeTitle} ${cityShort}`.trim(), 14, signal),
  ]);

  const seenUrls = new Set();
  const combined = [];

  for (const img of [...commonsPlaceImgs, ...articleImgs]) {
    if (!img.url || seenUrls.has(img.url)) continue;
    seenUrls.add(img.url);
    combined.push(img);
  }

  // Ensure minimum 4 (target 6) images if the specific place has sparse Commons entries
  if (combined.length < 4 && cityShort) {
    const cityFallbackImgs = await searchCommonsImages(
      `${cityShort} landmark tourism`,
      12,
      signal,
    );
    for (const img of cityFallbackImgs) {
      if (!img.url || seenUrls.has(img.url)) continue;
      seenUrls.add(img.url);
      combined.push(img);
      if (combined.length >= 6) break;
    }
  }

  const finalImages = combined.slice(0, 6);
  if (finalImages.length > 0) {
    PLACE_IMAGES_CACHE.set(cacheKey, finalImages);
  }
  return finalImages;
}
