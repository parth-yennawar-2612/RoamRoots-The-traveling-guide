import { useEffect, useState } from 'react';
import { ExternalLink, Navigation, Eye, Layers } from 'lucide-react';

export default function GoogleMapSearchSection({
  baseLocationQuery = '',
  focusedPlace = null,
}) {
  const [mapType, setMapType] = useState('k');
  const [resolvedCoords, setResolvedCoords] = useState(null);

  const locationText = (baseLocationQuery || '').trim() || 'Tokyo, Japan';

  useEffect(() => {
    if (!focusedPlace) {
      setResolvedCoords(null);
      return;
    }

    if (focusedPlace.lat != null && focusedPlace.lon != null) {
      setResolvedCoords({ lat: focusedPlace.lat, lon: focusedPlace.lon });
      return;
    }

    const controller = new AbortController();
    let ignore = false;

    async function lookupCoords() {
      try {
        const q = `${focusedPlace.title} ${locationText.split(',')[0]}`.trim();
        const res = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data = await res.json();
        const coords = data?.features?.[0]?.geometry?.coordinates;
        if (!ignore && Array.isArray(coords) && coords.length >= 2) {
          setResolvedCoords({ lat: coords[1], lon: coords[0] });
        }
      } catch {
        // Ignore lookup failures
      }
    }

    lookupCoords();
    return () => {
      ignore = true;
      controller.abort();
    };
  }, [focusedPlace, locationText]);

  if (!focusedPlace) {
    return null;
  }

  const lat = resolvedCoords?.lat ?? focusedPlace.lat;
  const lon = resolvedCoords?.lon ?? focusedPlace.lon;

  const embedQueryText =
    lat != null && lon != null
      ? `${focusedPlace.title} (${lat},${lon})`
      : `${focusedPlace.title}, ${locationText}`;

  const encodedEmbed = encodeURIComponent(embedQueryText);
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodedEmbed}&t=${mapType}&z=16&ie=UTF8&iwloc=&output=embed`;

  const streetViewEmbedUrl =
    lat != null && lon != null
      ? `https://maps.google.com/maps?q=&layer=c&cbll=${lat},${lon}&cbp=11,0,0,0,0&output=svembed`
      : null;

  const streetViewDirectUrl =
    lat != null && lon != null
      ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}`
      : `https://www.google.com/maps/search/?api=1&query=${encodedEmbed}`;

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedEmbed}`;
  const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `${focusedPlace.title} ${locationText}`,
  )}`;
  const redditOpinionsUrl = `https://www.reddit.com/search/?q=${encodeURIComponent(
    `${focusedPlace.title} ${locationText.split(',')[0]}`,
  )}`;

  return (
    <section id="map" className="uw-animate-enter bg-gradient-to-b from-orange-100/75 via-yellow-100/80 to-amber-100/85 py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="inline-block rounded-full border border-orange-400 bg-yellow-300 px-3 py-0.5 text-xs font-bold tracking-wider text-orange-950 uppercase">
              Satellite Map &amp; Street View
            </span>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900 sm:text-3xl">
              {focusedPlace.title} on Google Maps
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              {focusedPlace.description}
              {focusedPlace.distanceKm != null && (
                <span>
                  {' '}
                  · {focusedPlace.distanceKm.toFixed(1)} km from {locationText.split(',')[0]}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <div className="inline-flex items-center rounded-xl border border-orange-300 bg-yellow-100 p-0.5">
              <button
                type="button"
                onClick={() => setMapType('k')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  mapType === 'k'
                    ? 'bg-orange-600 text-white shadow-2xs'
                    : 'text-orange-950 hover:text-orange-700'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Satellite</span>
              </button>
              <button
                type="button"
                onClick={() => setMapType('m')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  mapType === 'm'
                    ? 'bg-orange-600 text-white shadow-2xs'
                    : 'text-orange-950 hover:text-orange-700'
                }`}
              >
                Road Map
              </button>
            </div>

            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-3.5 py-2 text-white shadow-sm hover:from-orange-700 hover:to-amber-600"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>Directions</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={googleSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-yellow-200 px-3.5 py-2 text-orange-950 hover:bg-yellow-300"
            >
              <span>Google Reviews</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={redditOpinionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-400 bg-yellow-300 px-3.5 py-2 text-orange-950 hover:bg-yellow-400"
            >
              <span>Reddit Opinions</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="uw-panel-3d overflow-hidden rounded-2xl border-2 border-orange-300 bg-yellow-50 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-orange-400 bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2.5 text-xs font-bold text-white">
              <span>
                {mapType === 'k' ? 'Google Maps · Satellite View' : 'Google Maps · Road View'}
              </span>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-yellow-200 hover:underline"
              >
                <span>Open Full Map</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <iframe
              title={`Google Satellite Map for ${focusedPlace.title}`}
              src={mapEmbedUrl}
              className="h-[380px] w-full border-0 sm:h-[440px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>

          <div className="uw-panel-3d overflow-hidden rounded-2xl border-2 border-orange-300 bg-yellow-50 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-orange-400 bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2.5 text-xs font-bold text-white">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-yellow-200" />
                <span>Google Street View</span>
              </span>
              <a
                href={streetViewDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-yellow-200 hover:underline"
              >
                <span>Open 360° Street View</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {streetViewEmbedUrl ? (
              <iframe
                title={`Google Street View for ${focusedPlace.title}`}
                src={streetViewEmbedUrl}
                className="h-[380px] w-full border-0 sm:h-[440px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            ) : (
              <div className="flex h-[380px] flex-col items-center justify-center bg-yellow-50/50 p-6 text-center sm:h-[440px]">
                <Eye className="h-8 w-8 text-orange-500" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Street View Panorama
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Exact coordinates are loading or unavailable for inline preview.
                </p>
                <a
                  href={streetViewDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                >
                  <span>Launch in Google Street View</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
