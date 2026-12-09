import { useEffect, useState } from 'react';
import { Compass, MapPin, ExternalLink } from 'lucide-react';
import { fetchNearbyTouristPlaces } from '../utils/nearbyPlaces';
import { geocodePlaceOrAddress } from '../utils/travelGuide';

export default function MoreNearbyPlacesSection({
  focusedPlace,
  locationLabel,
  knownPlaces = [],
  onSelectPlaceOnMap,
}) {
  const [morePlaces, setMorePlaces] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!focusedPlace) {
      setMorePlaces([]);
      return;
    }

    const currentNorm = focusedPlace.title.trim().toLowerCase();
    if (Array.isArray(knownPlaces) && knownPlaces.length > 1) {
      const reused = knownPlaces
        .filter((p) => p?.title && p.title.trim().toLowerCase() !== currentNorm)
        .slice(0, 9);
      if (reused.length > 0) {
        setMorePlaces(reused);
        setIsLoading(false);
        return;
      }
    }

    const controller = new AbortController();
    let ignore = false;

    async function load() {
      setIsLoading(true);
      try {
        let lat = focusedPlace.lat;
        let lon = focusedPlace.lon;
        if (lat == null || lon == null) {
          const geo = await geocodePlaceOrAddress(
            `${focusedPlace.title} ${(locationLabel || '').split(',')[0]}`.trim(),
            controller.signal,
          );
          if (geo) {
            lat = geo.lat;
            lon = geo.lon;
          }
        }

        if (lat == null || lon == null) {
          if (!ignore) setMorePlaces([]);
          return;
        }

        const list = await fetchNearbyTouristPlaces(
          locationLabel || focusedPlace.title,
          lat,
          lon,
          controller.signal,
          { areaType: 'city', areaName: (locationLabel || focusedPlace.title).split(',')[0] },
        );

        if (!ignore) {
          const currentNorm = focusedPlace.title.trim().toLowerCase();
          const filtered = list
            .filter((p) => p.title.trim().toLowerCase() !== currentNorm)
            .slice(0, 9);
          setMorePlaces(filtered);
        }
      } catch (err) {
        if (ignore || err?.name === 'AbortError') return;
        setMorePlaces([]);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
      controller.abort();
    };
  }, [focusedPlace, locationLabel, knownPlaces]);

  if (!focusedPlace) {
    return null;
  }

  const googleMorePlacesUrl = `https://www.google.com/maps/search/tourist+attractions+near+${encodeURIComponent(
    `${focusedPlace.title} ${locationLabel}`.trim(),
  )}`;

  return (
    <section
      id="more-places"
      className="border-t border-orange-300 bg-gradient-to-b from-amber-100/90 via-yellow-100/80 to-orange-200/80 py-10 sm:py-12"
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-yellow-300 px-3 py-0.5 text-xs font-bold tracking-wider text-orange-950 uppercase">
              <Compass className="h-3.5 w-3.5 text-orange-700" />
              <span>More Places to Visit</span>
            </span>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900 sm:text-3xl">
              More Nearby Places Around {focusedPlace.title}
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              Continue exploring popular tourist spots near {focusedPlace.title}. Click any place to load its photos, guide, map, stays, and food.
            </p>
          </div>

          <a
            href={googleMorePlacesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:from-orange-700 hover:to-amber-600"
          >
            <span>More on Google Maps</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-32 animate-pulse rounded-2xl border border-orange-300 bg-yellow-200/60 p-4"
              />
            ))}
          </div>
        ) : morePlaces.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {morePlaces.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => onSelectPlaceOnMap(place)}
                className="uw-card-3d flex flex-col justify-between rounded-2xl border-2 border-orange-300 bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-100/80 p-5 text-left hover:border-orange-500 hover:from-yellow-100 hover:to-orange-200/75"
              >
                <div className="w-full">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {place.title}
                    </h3>
                    {place.distanceKm != null && (
                      <span className="shrink-0 rounded-lg border border-orange-300 bg-white px-2 py-0.5 text-[11px] font-bold text-orange-700">
                        {place.distanceKm.toFixed(1)} km
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-700 line-clamp-2">
                    {place.description}
                  </p>
                </div>

                <div className="mt-4 flex w-full items-center justify-between border-t border-orange-200 pt-2.5 text-xs font-bold text-orange-700">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-orange-600" />
                    <span>Explore Place Guide &amp; Map →</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-orange-300 bg-yellow-50 p-6 text-center text-sm text-slate-700">
            No additional nearby attractions found within range.{' '}
            <a
              href={googleMorePlacesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-orange-700 hover:underline"
            >
              Discover more attractions on Google Maps →
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
