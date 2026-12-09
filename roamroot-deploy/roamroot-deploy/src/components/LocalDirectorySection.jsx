import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, MapPin, Phone, Star, Globe } from 'lucide-react';
import { formatUsdRange } from '../utils/currency';

/**
 * Shared directory layout for Nearby Hotels/Stays and Nearby Food lists,
 * displaying category filters, distance, rating, estimated cost in selected
 * currency, official website/company link, and contact number.
 */
export default function LocalDirectorySection({
  id = 'directory',
  badgeText = 'Nearby',
  heading = 'Nearby Options',
  subtitle = '',
  icon: HeaderIcon = MapPin,
  items = [],
  filterOptions = [],
  isLoading = false,
  currencyCode = 'USD',
  costUnitLabel = '',
  websiteButtonLabel = 'Visit Website',
  googleSearchSuffix = 'Places',
  focusedPlaceTitle = '',
  locationLabel = '',
  sectionBgClass = '',
  cardBgClass = '',
  emptyMessage = 'No listings available.',
}) {
  const [selectedFilter, setSelectedFilter] = useState('all');

  useEffect(() => {
    setSelectedFilter('all');
  }, [focusedPlaceTitle]);

  const filterCounts = useMemo(() => {
    const counts = { all: items.length };
    for (const item of items) {
      if (item.categoryId) {
        counts[item.categoryId] = (counts[item.categoryId] || 0) + 1;
      }
    }
    return counts;
  }, [items]);

  const visibleItems = useMemo(() => {
    if (selectedFilter === 'all') return items;
    return items.filter((item) => item.categoryId === selectedFilter);
  }, [items, selectedFilter]);

  const areaQuery = `${focusedPlaceTitle} ${locationLabel}`.trim();
  const fallbackDirectoryUrl = `https://www.google.com/maps/search/${encodeURIComponent(
    `${googleSearchSuffix} near ${areaQuery}`,
  )}`;

  return (
    <section id={id} className={`border-t border-orange-300 py-10 sm:py-12 ${sectionBgClass}`}>
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-yellow-300 px-3 py-0.5 text-xs font-bold tracking-wider text-orange-950 uppercase">
              <HeaderIcon className="h-3.5 w-3.5 text-orange-700" />
              <span>{badgeText}</span>
            </span>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900 sm:text-3xl">
              {heading}
            </h2>
            <p className="mt-1 text-sm text-slate-700">{subtitle}</p>
          </div>

          <a
            href={fallbackDirectoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:from-orange-700 hover:to-amber-600"
          >
            <span>Browse All on Google Maps</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {!isLoading && items.length > 0 && filterOptions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {filterOptions.map((opt) => {
              const count = filterCounts[opt.id] ?? 0;
              const active = selectedFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedFilter(opt.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-orange-600 bg-orange-600 text-white shadow-2xs'
                      : 'border-orange-300 bg-yellow-100 text-orange-950 hover:bg-yellow-200'
                  }`}
                >
                  {opt.label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-52 animate-pulse rounded-2xl border border-orange-300 bg-yellow-200/60 p-5"
              />
            ))}
          </div>
        ) : visibleItems.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((item) => {
              const costText = formatUsdRange(item.minUsd, item.maxUsd, currencyCode);
              const mapsPinUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${item.name} ${locationLabel}`,
              )}`;
              const officialLookupUrl = `https://www.google.com/search?q=${encodeURIComponent(
                `${item.brand ? `${item.brand} ` : ''}${item.name} ${
                  locationLabel.split(',')[0]
                } official website`,
              )}`;
              const phoneLookupUrl = `https://www.google.com/search?q=${encodeURIComponent(
                `${item.name} ${locationLabel.split(',')[0]} contact phone number`,
              )}`;
              const reviewsLookupUrl = `https://www.google.com/search?q=${encodeURIComponent(
                `${item.name} ${locationLabel.split(',')[0]} reviews rating`,
              )}`;

              return (
                <div
                  key={item.id}
                  className={`uw-card-3d flex flex-col justify-between rounded-2xl border-2 border-orange-300 p-5 hover:border-orange-500 ${cardBgClass}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-md border border-orange-300 bg-yellow-200/90 px-2 py-0.5 text-[10px] font-bold text-orange-950 uppercase">
                          {item.categoryLabel}
                          {item.brand ? ` · ${item.brand}` : ''}
                        </span>
                        <h3 className="mt-1.5 text-base font-bold text-slate-900 leading-snug">
                          {item.name}
                        </h3>
                      </div>

                      <span className="shrink-0 rounded-lg border border-orange-300 bg-white px-2 py-0.5 text-[11px] font-bold text-orange-700">
                        {item.distanceKm.toFixed(1)} km
                      </span>
                    </div>

                    {item.cuisineLabel && (
                      <p className="mt-1 text-xs font-medium text-orange-900">
                        Cuisine: {item.cuisineLabel}
                      </p>
                    )}

                    {item.address && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                        <span className="truncate">{item.address}</span>
                      </p>
                    )}

                    {/* Rating & Cost Row */}
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-orange-200 bg-yellow-100/75 p-2.5">
                        <div className="text-[10px] font-bold text-orange-900/80 uppercase">
                          Rating
                        </div>
                        {item.stars ? (
                          <div className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-orange-800">
                            <Star className="h-3.5 w-3.5 fill-yellow-400 text-orange-600" />
                            <span>{item.stars} / 5★</span>
                          </div>
                        ) : (
                          <a
                            href={reviewsLookupUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-orange-700 hover:underline"
                          >
                            <Star className="h-3.5 w-3.5 fill-yellow-300 text-orange-600" />
                            <span>Live Reviews</span>
                          </a>
                        )}
                      </div>

                      <div className="rounded-xl border border-orange-300 bg-orange-100/80 p-2.5">
                        <div className="text-[10px] font-bold text-orange-900/80 uppercase">
                          {costUnitLabel}
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-orange-950">
                          {costText}
                        </div>
                      </div>
                    </div>

                    {/* Contact Number */}
                    <div className="mt-3 rounded-xl border border-orange-200 bg-white/80 px-3 py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                          <Phone className="h-3.5 w-3.5 text-orange-600" />
                          <span>Contact:</span>
                        </span>
                        {item.phone ? (
                          <a
                            href={`tel:${item.phone.replace(/\s+/g, '')}`}
                            className="font-bold text-orange-700 hover:underline"
                          >
                            {item.phone}
                          </a>
                        ) : (
                          <a
                            href={phoneLookupUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-orange-700 hover:underline"
                          >
                            <span>Find Contact</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Direct Official / Company Website & Maps Links */}
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-orange-200 pt-3">
                    {item.officialUrl ? (
                      <a
                        href={item.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-3 py-2 text-xs font-bold text-white shadow-2xs hover:from-orange-700 hover:to-amber-600"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>{websiteButtonLabel}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <a
                        href={officialLookupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-3 py-2 text-xs font-bold text-white shadow-2xs hover:from-orange-700 hover:to-amber-600"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Official Site / Book</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    <a
                      href={mapsPinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-orange-400 bg-yellow-300 px-3 py-2 text-xs font-bold text-orange-950 hover:bg-yellow-400"
                    >
                      <span>Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : items.length > 0 ? (
          <div className="rounded-2xl border-2 border-orange-300 bg-yellow-50 p-6 text-center text-sm text-slate-700">
            No listings matched this category filter.{' '}
            <button
              type="button"
              onClick={() => setSelectedFilter('all')}
              className="font-bold text-orange-700 hover:underline"
            >
              Show all listings →
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-orange-300 bg-yellow-50 p-6 text-center text-sm text-slate-700">
            {emptyMessage}{' '}
            <a
              href={fallbackDirectoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-orange-700 hover:underline"
            >
              View options directly on Google Maps →
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
