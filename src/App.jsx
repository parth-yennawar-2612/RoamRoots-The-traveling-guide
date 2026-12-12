import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import PlaceImagesSection from './components/PlaceImagesSection';
import PlaceInfoSection from './components/PlaceInfoSection';
import GoogleMapSearchSection from './components/GoogleMapSearchSection';
import TravelGuideSection from './components/TravelGuideSection';
import NearbyStaysSection from './components/NearbyStaysSection';
import NearbyFoodSection from './components/NearbyFoodSection';
import MoreNearbyPlacesSection from './components/MoreNearbyPlacesSection';
import MakeTripPage from './components/MakeTripPage';
import TripSuggestionsPage from './components/TripSuggestionsPage';
import MyTripsPage from './components/MyTripsPage';
import ProfilePage from './components/ProfilePage';
import SettingsPage from './components/SettingsPage';
import ToastNotifications from './components/ToastNotifications';
import ScenicBackdrop from './components/ScenicBackdrop';
import RoyalIntroSplash from './components/RoyalIntroSplash';
import {
  attachGlobalTickSounds,
  setSoundEffectsEnabled,
} from './utils/soundEffects';
import {
  resolveSearchTarget,
  fetchNearbyTouristPlaces,
} from './utils/nearbyPlaces';
import { STARTER_OPINIONS } from './data/communityOpinions';
import { STARTER_TRIPS } from './data/starterTrips';
import { detectUserCurrencyCode } from './utils/currency';
import { TRIPS_STORAGE_KEY, normalizeTrip } from './utils/tripsStorage';
import {
  DEFAULT_USER_SETTINGS,
  OFFICIAL_SENDER_EMAIL,
  resolveAccountRole,
  getHostEmail,
  isHostEmail,
  isHostAlwaysLoggedIn,
  setHostAlwaysLoggedIn,
  getActiveSessionEmail,
  setActiveSessionEmail,
  loadAccounts,
  registerAccount,
  loginAccount,
  updateAccountData,
  changeHostProfileIdentity,
  changePasswordDirect,
  sendTripItineraryEmail,
} from './utils/authStorage';

const OPINIONS_STORAGE_KEY = 'urbanway_opinions_v1';
const CURRENCY_STORAGE_KEY = 'urbanway_currency_v1';
const SETTINGS_STORAGE_KEY = 'roamroot_settings_v1';
const THEME_STORAGE_KEY = 'roamroot_theme_v1';

function loadGuestSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_USER_SETTINGS, ...parsed };
      }
    }
    const legacyTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (legacyTheme === 'light' || legacyTheme === 'dark') {
      return { ...DEFAULT_USER_SETTINGS, theme: legacyTheme };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_USER_SETTINGS;
}

function loadGuestTrips() {
  try {
    const saved = localStorage.getItem(TRIPS_STORAGE_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.map(normalizeTrip).filter(Boolean);
      }
    }
  } catch {
    // Ignore storage errors
  }
  return STARTER_TRIPS;
}

function loadGuestOpinions() {
  try {
    const saved = localStorage.getItem(OPINIONS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return STARTER_OPINIONS;
}

function loadGuestCurrency() {
  try {
    const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (saved) return saved;
  } catch {
    // Ignore storage errors
  }
  return detectUserCurrencyCode();
}

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [activeTab, setActiveTab] = useState('explorer'); // 'explorer' | 'make-trip' | 'my-trips' | 'profile' | 'settings'

  const [currentAccount, setCurrentAccount] = useState(() => {
    const accounts = loadAccounts();
    const sessionEmail = getActiveSessionEmail();
    if (sessionEmail && accounts[sessionEmail]) {
      return accounts[sessionEmail];
    }
    if (!sessionEmail && isHostAlwaysLoggedIn()) {
      const hostEmail = getHostEmail();
      if (accounts[hostEmail]) {
        setActiveSessionEmail(hostEmail);
        return accounts[hostEmail];
      }
    }
    return null;
  });

  const [inputValue, setInputValue] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [searchMode, setSearchMode] = useState('idle'); // 'idle' | 'area' | 'place'
  const [activeLocationLabel, setActiveLocationLabel] = useState('');
  const [places, setPlaces] = useState([]);
  const [isResolvingSearch, setIsResolvingSearch] = useState(false);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [focusedPlace, setFocusedPlace] = useState(null);

  const [settings, setSettings] = useState(() => {
    if (currentAccount?.data?.settings) {
      return { ...DEFAULT_USER_SETTINGS, ...currentAccount.data.settings };
    }
    return loadGuestSettings();
  });

  const [currencyCode, setCurrencyCode] = useState(() => {
    return currentAccount?.data?.currencyCode || loadGuestCurrency();
  });

  const [opinions, setOpinions] = useState(() => {
    if (Array.isArray(currentAccount?.data?.opinions)) {
      return currentAccount.data.opinions;
    }
    return loadGuestOpinions();
  });

  const [trips, setTrips] = useState(() => {
    if (Array.isArray(currentAccount?.data?.trips)) {
      return currentAccount.data.trips.map(normalizeTrip).filter(Boolean);
    }
    return loadGuestTrips();
  });

  const [editingTripId, setEditingTripId] = useState(null);
  const [selectedMyTripId, setSelectedMyTripId] = useState(() => trips[0]?.id || null);
  const [notifications, setNotifications] = useState([]);

  const searchAbortRef = useRef(null);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.anim = settings.animationPower || 'royal';
    setSoundEffectsEnabled(settings.soundEnabled !== false);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, settings.theme === 'light' ? 'light' : 'dark');
    } catch {
      // Ignore storage errors
    }
  }, [settings.theme, settings.animationPower, settings.soundEnabled]);

  useEffect(() => {
    return attachGlobalTickSounds();
  }, []);

  // Persist settings, currency, trips, and opinions to either active profile or guest storage
  useEffect(() => {
    if (currentAccount?.email) {
      updateAccountData(currentAccount.email, (acc) => ({
        ...acc,
        data: {
          ...acc.data,
          settings,
          currencyCode,
          trips,
          opinions,
        },
      }));
    } else {
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
        localStorage.setItem(CURRENCY_STORAGE_KEY, currencyCode);
        localStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(trips));
        localStorage.setItem(OPINIONS_STORAGE_KEY, JSON.stringify(opinions));
      } catch {
        // Ignore storage errors
      }
    }
  }, [currentAccount?.email, settings, currencyCode, trips, opinions]);

  const dismissNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const notify = useCallback(
    ({ type = 'info', title = '', message, force = false }) => {
      if (!message) return;
      if (!settings.notificationsEnabled && type !== 'error' && !force) return;
      const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setNotifications((prev) => [...prev.slice(-2), { id, type, title, message }]);
      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      }, 4500);
    },
    [settings.notificationsEnabled],
  );

  const handleUpdateSettings = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleResetSettings = () => {
    setSettings(DEFAULT_USER_SETTINGS);
    notify({
      type: 'info',
      title: 'Settings Reset',
      message: 'Restored default #09 Cappadocia Light theme and travel settings.',
      force: true,
    });
  };

  const handleToggleTheme = () => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    handleUpdateSettings({ theme: nextTheme });
    notify({
      type: 'info',
      title: nextTheme === 'dark' ? 'Dark Theme (#07 Obsidian)' : 'Light Theme (#09 Cappadocia)',
      message:
        nextTheme === 'dark'
          ? 'Switched to Aviation First-Class Obsidian.'
          : 'Switched to Cappadocia Sunrise Balloons.',
    });
  };

  // Profile Auth Handlers
  const handleRegister = async (formData) => {
    const res = await registerAccount({
      ...formData,
      initialTrips: trips,
      initialOpinions: opinions,
      initialSettings: settings,
      currencyCode,
    });
    return res;
  };

  const applyLoggedInAccount = (acc) => {
    setCurrentAccount(acc);
    if (acc.data) {
      const nextTrips = Array.isArray(acc.data.trips)
        ? acc.data.trips.map(normalizeTrip).filter(Boolean)
        : STARTER_TRIPS;
      setTrips(nextTrips);
      setSelectedMyTripId(nextTrips[0]?.id || null);
      setEditingTripId(null);
      if (Array.isArray(acc.data.opinions)) setOpinions(acc.data.opinions);
      if (acc.data.settings) {
        setSettings({ ...DEFAULT_USER_SETTINGS, ...acc.data.settings });
      }
      if (acc.data.currencyCode) setCurrencyCode(acc.data.currencyCode);
    }

    setActiveTab('explorer');

    notify({
      type: 'success',
      title: 'Login Successful',
      message: `Welcome back, ${acc.profile?.name || acc.email}! Your profile & trips are loaded.`,
      force: true,
    });
  };

  const handleLogin = async ({ identifier, email, password, expectedRole = null }) => {
    const res = await loginAccount({ identifier, email, password, expectedRole });
    if (!res.ok) {
      notify({ type: 'error', title: 'Login Failed', message: res.error, force: true });
      return res;
    }
    applyLoggedInAccount(res.account);
    return { ok: true };
  };

  const handleChangeHostProfile = ({ nextName, nextEmail }) => {
    if (!currentAccount?.email) return { ok: false, error: 'Not signed in.' };
    const res = changeHostProfileIdentity({
      currentHostEmail: currentAccount.email,
      nextName,
      nextEmail,
    });
    if (!res.ok) {
      notify({
        type: 'error',
        title: 'Host Profile Update Failed',
        message: res.error || 'Could not update Host profile.',
        force: true,
      });
      return res;
    }
    setCurrentAccount(res.account);
    notify({
      type: 'success',
      title: 'Sole Host Profile Updated',
      message: `Host is now ${res.hostConfig.name} (${res.hostConfig.email}). Note: Strictly 1 Host only.`,
      force: true,
    });
    return res;
  };

  const handleLogout = () => {
    setActiveSessionEmail(null);
    setHostAlwaysLoggedIn(false);
    setCurrentAccount(null);
    setEditingTripId(null);
    const guestTrips = loadGuestTrips();
    setTrips(guestTrips);
    setSelectedMyTripId(guestTrips[0]?.id || null);
    setOpinions(loadGuestOpinions());
    setSettings(loadGuestSettings());
    setCurrencyCode(loadGuestCurrency());
    notify({
      type: 'info',
      title: 'Logged Out',
      message: 'Signed out safely. Log in anytime with your email and password.',
      force: true,
    });
  };

  const handleSwitchToUserLogin = () => {
    setActiveSessionEmail(null);
    setHostAlwaysLoggedIn(false);
    setCurrentAccount(null);
    setEditingTripId(null);
    const guestTrips = loadGuestTrips();
    setTrips(guestTrips);
    setSelectedMyTripId(guestTrips[0]?.id || null);
    setOpinions(loadGuestOpinions());
    setSettings(loadGuestSettings());
    setCurrencyCode(loadGuestCurrency());
    notify({
      type: 'info',
      title: 'Switched to User Login Stream',
      message: 'Users can now sign up or log in using their email and password.',
      force: true,
    });
  };

  const handleUpdateProfile = (patch) => {
    if (!currentAccount?.email) return;
    const updated = updateAccountData(currentAccount.email, (acc) => ({
      ...acc,
      profile: {
        ...acc.profile,
        ...patch,
        email: currentAccount.email,
        role: resolveAccountRole(currentAccount.email),
        updatedAt: new Date().toISOString(),
      },
    }));
    if (updated) {
      setCurrentAccount(updated);
    }
  };

  const handleChangePassword = async ({ currentPassword, newPassword, confirmPassword }) => {
    if (!currentAccount?.email) return { ok: false, error: 'Please log in first.' };
    const res = await changePasswordDirect({
      email: currentAccount.email,
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!res.ok) {
      notify({
        type: 'error',
        title: 'Password Update Failed',
        message: res.error || 'Could not update password.',
        force: true,
      });
      return res;
    }
    setCurrentAccount(res.account);
    notify({
      type: 'success',
      title: 'Password Updated',
      message: 'Your login password has been updated.',
      force: true,
    });
    return res;
  };

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = async (rawQuery, options = {}) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setIsResolvingSearch(true);
    setPlacesError('');
    setActiveQuery(trimmed);

    try {
      const target = await resolveSearchTarget(trimmed, controller.signal);
      if (controller.signal.aborted) return;

      if (!target) {
        setSearchMode('idle');
        setFocusedPlace(null);
        setPlaces([]);
        const errMsg = `Could not find "${trimmed}". Try a city, state, country, or tourist landmark name.`;
        setPlacesError(errMsg);
        setIsResolvingSearch(false);
        notify({ type: 'error', title: 'Not Found', message: errMsg });
        return;
      }

      if (target.kind === 'place') {
        setSearchMode('place');
        setPlaces([]);
        setActiveLocationLabel(target.locationLabel);
        setFocusedPlace(target.place);
        setIsResolvingSearch(false);
        notify({
          type: 'success',
          title: 'Place Loaded',
          message: `Opened photos, guide & map for ${target.place.title}.`,
        });

        setTimeout(() => {
          const el =
            document.getElementById('place-images') ||
            document.getElementById('place-info');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 60);
        return;
      }

      setSearchMode('area');
      setFocusedPlace(null);
      setActiveLocationLabel(target.label);
      setIsResolvingSearch(false);
      setIsLoadingPlaces(true);

      if (options.scrollToArea) {
        setTimeout(() => {
          const el = document.getElementById('nearby');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      }

      const list = await fetchNearbyTouristPlaces(
        target.label,
        target.lat,
        target.lon,
        controller.signal,
        {
          areaType: target.areaType,
          areaName: target.areaName,
          stateName: target.stateName,
          countryName: target.countryName,
        },
      );
      if (controller.signal.aborted) return;
      setPlaces(list);
      setIsLoadingPlaces(false);
      if (list.length > 0) {
        notify({
          type: 'success',
          title: 'Places Ready',
          message: `Found ${list.length} tourist spots around ${target.label}.`,
        });
      } else {
        notify({
          type: 'warning',
          title: 'No Spots Listed',
          message: `No tourist spots returned for ${target.label}.`,
        });
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setIsResolvingSearch(false);
      setIsLoadingPlaces(false);
      const errMsg = `Could not load details for "${trimmed}". Please check your internet connection and try again.`;
      setPlacesError(errMsg);
      notify({ type: 'error', title: 'Search Failed', message: errMsg });
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      const msg = 'Location access is not supported in this browser.';
      setPlacesError(msg);
      notify({ type: 'error', title: 'Location Unavailable', message: msg });
      return;
    }

    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setIsLocating(true);
    setPlacesError('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const coordLabel = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
        setInputValue('My Current Location');
        setActiveQuery(coordLabel);
        setActiveLocationLabel('Your Current Location');
        setSearchMode('area');
        setFocusedPlace(null);
        setIsLocating(false);
        setIsLoadingPlaces(true);

        try {
          const list = await fetchNearbyTouristPlaces(
            'Your Current Location',
            latitude,
            longitude,
            controller.signal,
          );
          if (!controller.signal.aborted) {
            setPlaces(list);
            setIsLoadingPlaces(false);
            notify({
              type: 'success',
              title: 'Near Me Loaded',
              message: `Found ${list.length} places near your location.`,
            });
          }
        } catch (err) {
          if (err?.name === 'AbortError') return;
          setIsLoadingPlaces(false);
          const msg = 'Could not load nearby places for your location.';
          setPlacesError(msg);
          notify({ type: 'error', title: 'Location Error', message: msg });
        }
      },
      () => {
        setIsLocating(false);
        const msg =
          'Location permission was denied. Enter a city or place in the search bar instead.';
        setPlacesError(msg);
        notify({ type: 'warning', title: 'Location Denied', message: msg });
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleSelectPlaceOnMap = (place) => {
    setFocusedPlace(place);
    setTimeout(() => {
      const targetEl =
        document.getElementById('place-images') ||
        document.getElementById('place-info') ||
        document.getElementById('map');
      if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleAddOpinion = (newOp) => {
    setOpinions((prev) => [
      {
        id: `op-user-${Date.now()}`,
        ...newOp,
      },
      ...prev,
    ]);
    notify({
      type: 'success',
      title: 'Opinion Posted',
      message: `Your recommendation for "${newOp.placeTitle}" has been shared.`,
    });
  };

  const handleInstantSaveTrip = (tripObj) => {
    if (!tripObj?.id) return;
    setTrips((prev) => {
      const exists = prev.some((t) => t.id === tripObj.id);
      if (exists) {
        return prev.map((t) => (t.id === tripObj.id ? tripObj : t));
      }
      return [tripObj, ...prev];
    });
    setEditingTripId(tripObj.id);
    setSelectedMyTripId(tripObj.id);
  };

  const handleManualSaveTrip = (tripObj) => {
    if (!tripObj?.id) return;
    setTrips((prev) => {
      const exists = prev.some((t) => t.id === tripObj.id);
      if (exists) {
        return prev.map((t) => (t.id === tripObj.id ? tripObj : t));
      }
      return [tripObj, ...prev];
    });
    setEditingTripId(tripObj.id);
    setSelectedMyTripId(tripObj.id);
    setActiveTab('explorer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify({
      type: 'success',
      title: 'Trip Saved',
      message: `"${tripObj.title}" has been saved${currentAccount ? ' to your profile' : ' to My Trips'}!`,
    });
  };

  const handleToggleNodeCheck = (tripId, nodeId) => {
    const targetTrip = trips.find((t) => t.id === tripId);
    if (!targetTrip) return;

    let updatedTrip;
    if (nodeId === 'start') {
      updatedTrip = {
        ...targetTrip,
        start: { ...targetTrip.start, checked: !targetTrip.start?.checked },
        updatedAt: new Date().toISOString(),
      };
    } else if (nodeId === 'end') {
      updatedTrip = {
        ...targetTrip,
        end: { ...targetTrip.end, checked: !targetTrip.end?.checked },
        updatedAt: new Date().toISOString(),
      };
    } else {
      updatedTrip = {
        ...targetTrip,
        visitingPlaces: (targetTrip.visitingPlaces || []).map((vp) =>
          vp.id === nodeId ? { ...vp, checked: !vp.checked } : vp,
        ),
        updatedAt: new Date().toISOString(),
      };
    }

    setTrips((prev) => prev.map((t) => (t.id === tripId ? updatedTrip : t)));

    const allChecked =
      Boolean(updatedTrip.start?.checked) &&
      Boolean(updatedTrip.end?.checked) &&
      (updatedTrip.visitingPlaces || []).every((vp) => Boolean(vp.checked));

    if (allChecked) {
      notify({
        type: 'success',
        title: 'Trip Completed!',
        message: `All stops checked off for "${updatedTrip.title}"!`,
      });
    }
  };

  const handleResetTripChecks = (tripId) => {
    const targetTrip = trips.find((t) => t.id === tripId);
    setTrips((prev) =>
      prev.map((trip) => {
        if (trip.id !== tripId) return trip;
        return {
          ...trip,
          start: { ...trip.start, checked: false },
          end: { ...trip.end, checked: false },
          visitingPlaces: (trip.visitingPlaces || []).map((vp) => ({
            ...vp,
            checked: false,
          })),
          updatedAt: new Date().toISOString(),
        };
      }),
    );
    if (targetTrip) {
      notify({
        type: 'info',
        title: 'Checklist Reset',
        message: `Reset all checkboxes for "${targetTrip.title}".`,
      });
    }
  };

  const handleEditTrip = (tripId) => {
    setEditingTripId(tripId);
    handleSelectTab('make-trip');
  };

  const handleDeleteTrip = (tripId) => {
    const targetTrip = trips.find((t) => t.id === tripId);
    setTrips((prev) => prev.filter((t) => t.id !== tripId));
    if (editingTripId === tripId) {
      setEditingTripId(null);
    }
    if (selectedMyTripId === tripId) {
      setSelectedMyTripId(null);
    }
    if (targetTrip) {
      notify({
        type: 'info',
        title: 'Trip Removed',
        message: `Deleted "${targetTrip.title}" from My Trips.`,
      });
    }
  };

  const handleOpenMyTrips = (tripId = null) => {
    if (tripId) setSelectedMyTripId(tripId);
    handleSelectTab('my-trips');
  };

  const handleCreateNewTrip = () => {
    setEditingTripId(null);
    handleSelectTab('make-trip');
  };

  const handleOpenSuggestionInMakeTrip = (tripObj) => {
    if (!tripObj?.id) return;
    handleInstantSaveTrip(tripObj);
    setEditingTripId(tripObj.id);
    handleSelectTab('make-trip');
    notify({
      type: 'info',
      title: 'Opened in Make a Trip',
      message: `Now editing "${tripObj.title}" in Make a Trip.`,
    });
  };

  const handleEmailTrip = async (trip, summaryText) => {
    if (!currentAccount?.email || !trip) return;
    const res = await sendTripItineraryEmail({
      toEmail: currentAccount.email,
      recipientName: currentAccount.profile?.name || '',
      trip,
      bodyText: summaryText,
    });
    if (res?.smtpDelivered) {
      notify({
        type: 'success',
        title: 'Trip Emailed to Inbox',
        message: `Itinerary "${trip.title}" emailed from ${OFFICIAL_SENDER_EMAIL} to ${currentAccount.email}.`,
        force: true,
      });
    } else {
      const subject = encodeURIComponent(`RoamRoot Trip Itinerary: ${trip.title || 'Trip'}`);
      const body = encodeURIComponent(summaryText || '');
      window.open(`mailto:${encodeURIComponent(currentAccount.email)}?subject=${subject}&body=${body}`, '_blank');
      notify({
        type: 'info',
        title: 'Mail App Opened',
        message: `Prepared itinerary "${trip.title}" for ${currentAccount.email}.`,
        force: true,
      });
    }
  };

  const handleExplorePlace = (placeName) => {
    const clean = (placeName || '').trim();
    if (!clean) return;
    setActiveTab('explorer');
    setInputValue(clean);
    handleSearchSubmit(clean, { scrollToArea: true });
  };

  const showPlacesList = searchMode === 'area';

  return (
    <div className="relative min-h-screen overflow-x-clip">
      {showIntro && <RoyalIntroSplash onFinish={() => setShowIntro(false)} />}

      <ScenicBackdrop
        theme={settings.theme}
        motionPaused={settings.motionPaused}
        intensity={settings.backdropIntensity}
      />

      {!currentAccount ? (
        <div
          className="uw-app-shell relative z-10 min-h-screen flex flex-col justify-center"
          aria-hidden={showIntro ? 'true' : undefined}
          inert={showIntro}
        >
          <main className="mx-auto w-full max-w-4xl py-4">
            <ProfilePage
              isAuthGate
              theme={settings.theme}
              onToggleTheme={handleToggleTheme}
              currentAccount={currentAccount}
              trips={trips}
              opinionsCount={opinions.length}
              onRegister={handleRegister}
              onLogin={handleLogin}
              onLogout={handleLogout}
              onSwitchToUserLogin={handleSwitchToUserLogin}
              onUpdateProfile={handleUpdateProfile}
              onChangeHostProfile={handleChangeHostProfile}
              onChangePassword={handleChangePassword}
              onOpenSettings={() => handleSelectTab('settings')}
              onOpenMyTrips={() => handleSelectTab('my-trips')}
              onNotify={notify}
            />
          </main>
        </div>
      ) : (
        <div
          className="uw-app-shell relative z-10 min-h-screen flex flex-col md:flex-row"
          aria-hidden={showIntro ? 'true' : undefined}
          inert={showIntro}
        >
          <Navbar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            tripsCount={trips.length}
            activeQuery={activeQuery}
            showPlacesList={showPlacesList}
            hasSelectedPlace={Boolean(focusedPlace)}
            theme={settings.theme}
            onToggleTheme={handleToggleTheme}
            currentProfile={currentAccount?.profile || null}
          />

          <main className="flex-1 min-w-0 flex flex-col">
            {/* Main Tab 1: Explorer & Search View (kept mounted for instant tab switching) */}
            <div className={activeTab === 'explorer' ? 'flex-1' : 'hidden'}>
              <HeroSection
                inputValue={inputValue}
                onInputChange={setInputValue}
                onSearchSubmit={handleSearchSubmit}
                onUseCurrentLocation={handleUseCurrentLocation}
                isLocating={isLocating}
                isResolvingSearch={isResolvingSearch}
                showPlacesList={showPlacesList}
                activeLocationLabel={activeLocationLabel}
                places={places}
                isLoadingPlaces={isLoadingPlaces}
                placesError={placesError}
                selectedPlaceTitle={focusedPlace?.title || ''}
                onSelectPlaceOnMap={handleSelectPlaceOnMap}
                activeQuery={activeQuery}
                opinions={opinions}
                onAddOpinion={handleAddOpinion}
              />

              <PlaceImagesSection
                focusedPlace={focusedPlace}
                locationLabel={activeLocationLabel || activeQuery}
              />

              <PlaceInfoSection
                focusedPlace={focusedPlace}
                locationLabel={activeLocationLabel || activeQuery}
                onClearSelection={() => setFocusedPlace(null)}
                currencyCode={currencyCode}
                onChangeCurrency={setCurrencyCode}
              />

              <GoogleMapSearchSection
                baseLocationQuery={activeLocationLabel || activeQuery}
                focusedPlace={focusedPlace}
              />

              <TravelGuideSection
                focusedPlace={focusedPlace}
                locationLabel={activeLocationLabel || activeQuery}
                currencyCode={currencyCode}
                defaultModeId={settings.defaultTransportMode}
                onChangeCurrency={setCurrencyCode}
                onNotify={notify}
              />

              <NearbyStaysSection
                focusedPlace={focusedPlace}
                locationLabel={activeLocationLabel || activeQuery}
                currencyCode={currencyCode}
              />

              <NearbyFoodSection
                focusedPlace={focusedPlace}
                locationLabel={activeLocationLabel || activeQuery}
                currencyCode={currencyCode}
              />

              <MoreNearbyPlacesSection
                focusedPlace={focusedPlace}
                locationLabel={activeLocationLabel || activeQuery}
                knownPlaces={places}
                onSelectPlaceOnMap={handleSelectPlaceOnMap}
              />
            </div>

            {/* Tab 2: Trip Suggestions & Auto Route Builder */}
            {activeTab === 'suggest-trip' && (
              <div className="flex-1">
                <TripSuggestionsPage
                  activeLocationLabel={activeLocationLabel}
                  selectedPlaceTitle={focusedPlace?.title || ''}
                  discoveredPlaces={places}
                  onSaveTripToMyTrips={handleManualSaveTrip}
                  onOpenInMakeTrip={handleOpenSuggestionInMakeTrip}
                  onOpenMyTrips={(tripId) => {
                    if (tripId) setSelectedMyTripId(tripId);
                    handleSelectTab('my-trips');
                  }}
                  onNotify={notify}
                />
              </div>
            )}

            {/* Tab 3: Make a Trip Page */}
            {activeTab === 'make-trip' && (
              <div className="flex-1">
                <MakeTripPage
                  trips={trips}
                  editingTripId={editingTripId}
                  onSelectEditingTrip={setEditingTripId}
                  onInstantSaveTrip={handleInstantSaveTrip}
                  onManualSaveTrip={handleManualSaveTrip}
                  onOpenMyTrips={handleOpenMyTrips}
                  onNotify={notify}
                  activeLocationLabel={activeLocationLabel}
                  selectedPlaceTitle={focusedPlace?.title || ''}
                  discoveredPlaces={places}
                />
              </div>
            )}

            {/* Tab 3: My Trips Page */}
            {activeTab === 'my-trips' && (
              <div className="flex-1">
                <MyTripsPage
                  trips={trips}
                  selectedTripId={selectedMyTripId}
                  onSelectTrip={setSelectedMyTripId}
                  onToggleNodeCheck={handleToggleNodeCheck}
                  onResetTripChecks={handleResetTripChecks}
                  onEditTrip={handleEditTrip}
                  onDeleteTrip={handleDeleteTrip}
                  onCreateNewTrip={handleCreateNewTrip}
                  onExplorePlace={handleExplorePlace}
                  onEmailTrip={handleEmailTrip}
                  userEmail={currentAccount?.email || ''}
                />
              </div>
            )}

            {/* Tab 4: Profile Page (Sign Up, Login & Profile Storage) */}
            {activeTab === 'profile' && (
              <div className="flex-1">
                <ProfilePage
                  currentAccount={currentAccount}
                  trips={trips}
                  opinionsCount={opinions.length}
                  onRegister={handleRegister}
                  onLogin={handleLogin}
                  onLogout={handleLogout}
                  onSwitchToUserLogin={handleSwitchToUserLogin}
                  onUpdateProfile={handleUpdateProfile}
                  onChangeHostProfile={handleChangeHostProfile}
                  onChangePassword={handleChangePassword}
                  onOpenSettings={() => handleSelectTab('settings')}
                  onOpenMyTrips={() => handleSelectTab('my-trips')}
                  onNotify={notify}
                />
              </div>
            )}

            {/* Tab 5: Settings Page */}
            {activeTab === 'settings' && (
              <div className="flex-1">
                <SettingsPage
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  onResetSettings={handleResetSettings}
                  currencyCode={currencyCode}
                  onChangeCurrency={setCurrencyCode}
                  currentProfile={currentAccount?.profile || null}
                  trips={trips}
                  onReplayIntro={() => setShowIntro(true)}
                  onOpenProfile={() => handleSelectTab('profile')}
                  onNotify={notify}
                />
              </div>
            )}

            {/* Owner Credits & Email Footer */}
            <footer className="uw-footer-glass border-t px-4 py-5 text-xs sm:px-6">
              <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="font-bold" style={{ color: 'var(--text)' }}>
                    RoamRoot
                  </strong>
                  <span>· Travel Guide &amp; Trip Planner</span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    Website:{' '}
                    <a
                      href={`mailto:${OFFICIAL_SENDER_EMAIL}`}
                      className="font-semibold underline-offset-2 hover:underline"
                      style={{ color: 'var(--primary)' }}
                    >
                      {OFFICIAL_SENDER_EMAIL}
                    </a>
                  </span>
                  <span>·</span>
                  <span>
                    Created &amp; Owned by{' '}
                    <strong className="font-bold" style={{ color: 'var(--primary)' }}>
                      Parth Yennawar
                    </strong>
                  </span>
                  <span>·</span>
                  <a
                    href="mailto:parthyennawar944@gmail.com"
                    className="font-semibold underline-offset-2 hover:underline"
                    style={{ color: 'var(--secondary)' }}
                  >
                    parthyennawar944@gmail.com
                  </a>
                  <span>·</span>
                  <span>
                    Partner:{' '}
                    <strong className="font-bold" style={{ color: 'var(--primary)' }}>
                      Pratiksha Kolhe
                    </strong>
                  </span>
                </div>
              </div>
            </footer>
          </main>
        </div>
      )}

      <ToastNotifications notifications={notifications} onDismiss={dismissNotification} />
    </div>
  );
}
