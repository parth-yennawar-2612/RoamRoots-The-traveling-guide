import { useEffect, useState } from 'react';
import { Utensils } from 'lucide-react';
import LocalDirectorySection from './LocalDirectorySection';
import { fetchNearbyFood } from '../utils/nearbyStaysAndFood';

const FOOD_FILTERS = [
  { id: 'all', label: 'All Food' },
  { id: 'restaurant', label: 'Restaurants' },
  { id: 'cafe', label: 'Cafés & Bakeries' },
  { id: 'quick_bites', label: 'Quick Bites' },
];

export default function NearbyFoodSection({
  focusedPlace,
  locationLabel,
  currencyCode = 'USD',
}) {
  const [foodSpots, setFoodSpots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!focusedPlace) {
      setFoodSpots([]);
      return;
    }

    const controller = new AbortController();
    let ignore = false;

    async function load() {
      setIsLoading(true);
      try {
        const list = await fetchNearbyFood(focusedPlace, locationLabel, controller.signal);
        if (!ignore) setFoodSpots(list);
      } catch (err) {
        if (ignore || err?.name === 'AbortError') return;
        setFoodSpots([]);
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
      id="nearby-food"
      badgeText="Nearby Food & Dining"
      heading={`Restaurants & Food Near ${focusedPlace.title}`}
      subtitle={`Nearby restaurants, cafés & local eateries with estimated meal cost (${currencyCode}), ratings, official website links, and contacts.`}
      icon={Utensils}
      items={foodSpots}
      filterOptions={FOOD_FILTERS}
      isLoading={isLoading}
      currencyCode={currencyCode}
      costUnitLabel="Est. Meal"
      websiteButtonLabel="Official / Menu Site"
      googleSearchSuffix="restaurants and local food"
      focusedPlaceTitle={focusedPlace.title}
      locationLabel={locationLabel}
      sectionBgClass="bg-gradient-to-b from-orange-100/80 via-yellow-100/85 to-amber-100/85"
      cardBgClass="bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-100/80"
      emptyMessage={`No restaurants or cafés were mapped nearby in OpenStreetMap for ${focusedPlace.title}.`}
    />
  );
}
