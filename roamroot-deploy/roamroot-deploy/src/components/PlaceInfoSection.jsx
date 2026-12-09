import { useEffect, useState } from 'react';
import {
  Award,
  MapPin,
  AlertCircle,
  Info,
  Calendar,
  Sun,
  Ticket,
  Landmark,
  TrendingUp,
  Utensils,
  UserCheck,
  ShieldCheck,
  ExternalLink,
  X,
} from 'lucide-react';
import { CURRENCIES } from '../utils/currency';
import { fetchPlaceDetailInfo } from '../utils/placeDetails';

export default function PlaceInfoSection({
  focusedPlace,
  locationLabel,
  onClearSelection,
  currencyCode = 'USD',
  onChangeCurrency,
}) {
  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!focusedPlace) {
      setDetails(null);
      return;
    }

    const controller = new AbortController();
    let ignore = false;

    async function load() {
      setIsLoading(true);
      try {
        const res = await fetchPlaceDetailInfo(
          focusedPlace,
          locationLabel,
          currencyCode,
          controller.signal,
        );
        if (!ignore) setDetails(res);
      } catch (err) {
        if (ignore || err?.name === 'AbortError') return;
        setDetails(null);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
      controller.abort();
    };
  }, [focusedPlace, locationLabel, currencyCode]);

  if (!focusedPlace) {
    return null;
  }

  const googleTicketsUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `${focusedPlace.title} ${locationLabel} ticket price timings`,
  )}`;
  const googleFoodUrl = `https://www.google.com/maps/search/popular+food+near+${encodeURIComponent(
    `${focusedPlace.title} ${locationLabel}`,
  )}`;

  const infoCards = details
    ? [
        { num: '1', title: 'Importance', icon: Award, text: details.importance },
        { num: '2', title: 'Location', icon: MapPin, text: details.location },
        { num: '3', title: 'Local Awareness', icon: AlertCircle, text: details.localAwareness },
        { num: '4', title: 'Information About It', icon: Info, text: details.information },
        { num: '5', title: 'Dates', icon: Calendar, text: details.dates },
        { num: '6', title: 'Best Seasons or Day to Visit', icon: Sun, text: details.bestSeasonsOrDay },
        { num: '7', title: 'Ticket Summary', icon: Ticket, text: details.ticketSummary },
        { num: '8', title: 'History', icon: Landmark, text: details.history },
        { num: '9', title: 'Popularity', icon: TrendingUp, text: details.popularity },
        { num: '10', title: 'Nearby Popular Food & Culture', icon: Utensils, text: details.nearbyFoodAndCulture },
        { num: '11', title: 'Guides & Prices', icon: UserCheck, text: details.guidesAndPrices },
      ]
    : [];

  return (
    <section
      id="place-info"
      className="uw-animate-enter border-b border-orange-300 bg-gradient-to-b from-yellow-100/90 via-amber-50/90 to-orange-100/80 py-10 sm:py-12"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="uw-panel-3d flex flex-col justify-between gap-4 rounded-2xl border border-orange-400 bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 p-5 text-white sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            {details?.thumbnail && (
              <img
                src={details.thumbnail}
                alt={focusedPlace.title}
                className="hidden h-20 w-24 shrink-0 rounded-xl object-cover border-2 border-yellow-300 sm:block"
              />
            )}
            <div>
              <span className="inline-block rounded-full bg-yellow-300 px-3 py-0.5 text-[11px] font-bold text-orange-950 uppercase tracking-wider">
                Selected Place Guide
              </span>
              <h2 className="font-display mt-1.5 text-2xl font-bold text-white sm:text-3xl">
                {focusedPlace.title}
              </h2>
              <p className="mt-0.5 text-xs text-yellow-100">
                Complete 12-point visitor dossier · Scroll down for Satellite Map &amp; Street View
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={googleTicketsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-yellow-200 bg-white px-3 py-2 text-xs font-bold text-orange-700 hover:bg-yellow-50"
            >
              <span>Live Timings &amp; Tickets</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {details?.wikiUrl && (
              <a
                href={details.wikiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-yellow-200 bg-yellow-300 px-3 py-2 text-xs font-bold text-orange-950 hover:bg-yellow-200"
              >
                <span>Wikipedia</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Close place details"
              className="inline-flex items-center gap-1 rounded-xl border border-white/40 bg-orange-700/60 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              <X className="h-3.5 w-3.5" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {isLoading || !details ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-2xl border border-orange-200 bg-yellow-200/60 p-4"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {infoCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.num}
                  className="uw-card-3d flex flex-col justify-between rounded-2xl border border-orange-300 bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-100/70 p-5 hover:border-orange-500"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-orange-900">
                      <span className="flex h-5.5 w-5.5 items-center justify-center rounded-full bg-gradient-to-br from-orange-600 to-amber-500 text-[11px] font-bold text-white">
                        {card.num}
                      </span>
                      <Icon className="h-4 w-4 text-orange-600" />
                      <span className="uppercase tracking-wide">{card.title}</span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-800 sm:text-sm">
                      {card.text}
                    </p>
                  </div>

                  {card.num === '10' && (
                    <a
                      href={googleFoodUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-orange-700 hover:underline"
                    >
                      <span>Explore Food Spots on Google Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {card.num === '11' && onChangeCurrency && (
                    <div className="mt-3 flex items-center gap-2 border-t border-orange-200 pt-2.5 text-xs">
                      <span className="font-semibold text-orange-900">Cost Unit:</span>
                      <select
                        aria-label="Guide price currency"
                        value={currencyCode}
                        onChange={(e) => onChangeCurrency(e.target.value)}
                        className="rounded-md border border-orange-300 bg-yellow-200 px-2 py-1 text-xs font-bold text-orange-950 focus:border-orange-600 focus:outline-none"
                      >
                        {CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} ({c.symbol.trim()})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })}

            {/* 12) Rules, Regulations & Tips */}
            <div className="rounded-2xl border-2 border-orange-400 bg-gradient-to-br from-yellow-200/80 to-orange-200/80 p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-orange-900">
                <span className="flex h-5.5 w-5.5 items-center justify-center rounded-full bg-orange-600 text-[11px] font-bold text-white">
                  12
                </span>
                <ShieldCheck className="h-4 w-4 text-orange-600" />
                <span className="uppercase tracking-wide">Rules, Regulations &amp; Tips</span>
              </div>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-800 sm:text-sm list-disc pl-4">
                {details.rulesAndTips.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
