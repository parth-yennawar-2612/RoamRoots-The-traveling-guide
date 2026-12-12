import { useEffect, useState } from 'react';
import { Camera, ExternalLink, X } from 'lucide-react';
import { fetchPlaceImages } from '../utils/placeImages';

export default function PlaceImagesSection({ focusedPlace, locationLabel }) {
  const [images, setImages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lightboxImg, setLightboxImg] = useState(null);

  useEffect(() => {
    if (!focusedPlace) {
      setImages([]);
      setLightboxImg(null);
      return;
    }

    const controller = new AbortController();
    let ignore = false;

    async function load() {
      setIsLoading(true);
      try {
        const list = await fetchPlaceImages(
          focusedPlace.title,
          locationLabel,
          controller.signal,
        );
        if (!ignore) setImages(list);
      } catch (err) {
        if (ignore || err?.name === 'AbortError') return;
        setImages([]);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
      controller.abort();
    };
  }, [focusedPlace, locationLabel]);

  if (!focusedPlace) {
    return null;
  }

  const googleImagesUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
    `${focusedPlace.title} ${locationLabel}`,
  )}`;

  return (
    <section
      id="place-images"
      className="uw-animate-enter border-b border-orange-300 bg-gradient-to-b from-orange-100/80 via-yellow-100/75 to-amber-100/85 py-10 sm:py-12"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-yellow-300 px-3 py-1 text-xs font-bold tracking-wider text-orange-950 uppercase">
              <Camera className="h-3.5 w-3.5 text-orange-700" />
              <span>Place Photo Gallery</span>
            </div>
            <h2 className="font-display mt-2 text-2xl font-bold text-slate-900">
              Photos of {focusedPlace.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-700">
              {isLoading
                ? 'Loading photos...'
                : `Showing ${images.length} photos · Click any image to enlarge`}
            </p>
          </div>

          <a
            href={googleImagesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-orange-400 bg-yellow-300 px-3.5 py-2 text-xs font-bold text-orange-950 hover:bg-yellow-400"
          >
            <span>More on Google Images</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {isLoading ? (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-48 animate-pulse rounded-2xl border border-orange-300 bg-yellow-200/70"
              />
            ))}
          </div>
        ) : images.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
            {images.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setLightboxImg(img)}
                className="uw-card-3d group relative overflow-hidden rounded-2xl border-2 border-orange-300 bg-gradient-to-b from-yellow-50 to-orange-100/80 text-left hover:border-orange-500"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-amber-100">
                  <img
                    src={img.url}
                    alt={img.caption}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="px-3.5 py-2.5 text-xs font-bold text-orange-950 truncate">
                  {img.caption}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border-2 border-orange-300 bg-yellow-50 p-6 text-center text-sm text-slate-700">
            No photos found directly for this spot.{' '}
            <a
              href={googleImagesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-orange-600 hover:underline"
            >
              View photos on Google Images →
            </a>
          </div>
        )}
      </div>

      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xs"
          onClick={() => setLightboxImg(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-4xl w-full overflow-hidden rounded-2xl border border-orange-400/50 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-orange-100 bg-yellow-50 px-4 py-3">
              <span className="text-sm font-semibold text-slate-900 truncate pr-4">
                {lightboxImg.caption}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                aria-label="Close image preview"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-orange-100 hover:text-orange-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[75vh] bg-slate-950 flex items-center justify-center">
              <img
                src={lightboxImg.fullUrl || lightboxImg.url}
                alt={lightboxImg.caption}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
