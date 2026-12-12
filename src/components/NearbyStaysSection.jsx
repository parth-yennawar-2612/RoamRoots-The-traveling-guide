import { useEffect, useState } from 'react';
import { Hotel } from 'lucide-react';
import LocalDirectorySection from './LocalDirectorySection';
import { fetchNearbyStays } from '../utils/nearbyStaysAndFood';

const STAY_FILTERS = [
  { id: 'all', label: 'All Hotels & Stays' },
  { id: 'hotel', label: 'Hotels' },
  { id: 'resort', label: 'Resorts & Heritage' },
  { id: 'guest_house', label: 'Guest Houses' },
  { id: 'hostel', label: 'Hostels' },
];

export default function NearbyStaysSection({
  focusedPlace,
  locationLabel,
  currencyCode = 'USD',
}) {
  const [stays, setStays] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!focusedPlace) {
      setStays([]);
      return;
    }

    const controller = new AbortController();
    let ignore = false;

    async function load() {
      setIsLoading(true);
      try {
        const list = await fetchNearbyStays(focusedPlace, locationLabel, controller.signal);
        if (!ignore) setStays(list);
      } catch (err) {
        if (ignore || err?.name === 'AbortError') return;
        setStays([]);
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

  return (
    <LocalDirectorySection
      id="nearby-stays"
      badgeText="Hotels & Nearby Stays"
      heading={`Hotels & Stays Near ${focusedPlace.title}`}
      subtitle={`Nearby hotels, heritage resorts, guesthouses & hostels with estimated nightly rates (${currencyCode}), ratings, direct websites, and contacts.`}
      icon={Hotel}
      items={stays}
      filterOptions={STAY_FILTERS}
      isLoading={isLoading}
      currencyCode={currencyCode}
      costUnitLabel="Est. Night"
      websiteButtonLabel="Official Website"
      googleSearchSuffix="hotels resorts and stays"
      focusedPlaceTitle={focusedPlace.title}
      locationLabel={locationLabel}
      sectionBgClass="bg-gradient-to-b from-yellow-100/90 via-amber-50/90 to-orange-100/80"
      cardBgClass="bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-100/75"
      emptyMessage={`No hotels or stays were mapped nearby in OpenStreetMap for ${focusedPlace.title}.`}
    />
  );
}
