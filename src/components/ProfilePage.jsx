import { useEffect, useState } from 'react';
import {
  User,
  UserPlus,
  LogIn,
  LogOut,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Camera,
  MapPin,
  Sparkles,
  CheckCircle2,
  BookmarkCheck,
  ShieldCheck,
  Trash2,
  Globe,
  Settings,
  Sun,
  Moon,
  Crown,
} from 'lucide-react';
import {
  HOST_OWNER_ROLE,
  USER_ROLE,
  OFFICIAL_SENDER_EMAIL,
  getHostConfig,
  isHostEmail,
  loadAccounts,
} from '../utils/authStorage';
import BrandLogo from './BrandLogo';
import HostVaultPanel from './HostVaultPanel';

const DIETARY_OPTIONS = [
  'Any',
  'Vegetarian',
  'Vegan',
  'Halal',
  'Jain',
  'Gluten-Free',
];

const TRAVEL_STYLES = [
  'Solo Explorer',
  'Family Traveler',
  'Heritage & Culture',
  'Budget Backpacker',
  'Adventure & Nature',
  'Luxury & Comfort',
];

function resizeImageFileToDataUrl(file, maxDim = 220) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage({
  currentAccount = null,
  trips = [],
  opinionsCount = 0,
  onRegister = async () => ({ ok: false }),
  onLogin = async () => ({ ok: false }),
  onLogout = () => {},
  onSwitchToUserLogin = () => {},
  onUpdateProfile = () => {},
  onChangeHostProfile = () => ({ ok: false }),
  onChangePassword = async () => ({ ok: false }),
  onOpenSettings = () => {},
  onOpenMyTrips = () => {},
  onNotify = () => {},
  isAuthGate = false,
  theme = 'light',
  onToggleTheme = () => {},
}) {
  const hostConfig = getHostConfig();
  const activeHostEmail = hostConfig.email;
  const activeHostName = hostConfig.name;
  const accountsMap = loadAccounts();
  const hostExists = Boolean(accountsMap[activeHostEmail]);
  const [authMode, setAuthMode] = useState('login');

  // Sign Up state (Common Stream strictly creates User accounts)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regStyle, setRegStyle] = useState('Solo Explorer');
  const [regPhoto, setRegPhoto] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

  // Unified Login state (automatically logs in as Host for roamroots.official.gmail.com / @gmail.com, else User)
  const [userLoginEmail, setUserLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Logged-in Profile Edit state
  const profile = currentAccount?.profile || null;
  const [editName, setEditName] = useState(profile?.name || '');
  const [editPhone, setEditPhone] = useState(profile?.phone || '');
  const [editCity, setEditCity] = useState(profile?.city || '');
  const [editStyle, setEditStyle] = useState(profile?.travelStyle || 'Solo Explorer');
  const [editDietary, setEditDietary] = useState(profile?.dietaryPreference || 'Any');
  const [editAccessibility, setEditAccessibility] = useState(profile?.accessibilityNote || '');
  const [editLang, setEditLang] = useState(profile?.preferredLanguage || 'English');
  const [editEmergency, setEditEmergency] = useState(profile?.emergencyContact || '');
  const [editBio, setEditBio] = useState(profile?.bio || '');
  const [editPhoto, setEditPhoto] = useState(profile?.photoDataUrl || '');

  // Host Change / Transfer state (Host-only, strictly 1 Host)
  const [nextHostName, setNextHostName] = useState(activeHostName);
  const [nextHostEmail, setNextHostEmail] = useState(activeHostEmail);

  // Direct Password Change state
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccessMsg, setPassSuccessMsg] = useState('');
  const [isPassBusy, setIsPassBusy] = useState(false);
  const [vaultRefresh, setVaultRefresh] = useState(0);

  useEffect(() => {
    if (profile) {
      setEditName(profile.name || '');
      setEditPhone(profile.phone || '');
      setEditCity(profile.city || '');
      setEditStyle(profile.travelStyle || 'Solo Explorer');
      setEditDietary(profile.dietaryPreference || 'Any');
      setEditAccessibility(profile.accessibilityNote || '');
      setEditLang(profile.preferredLanguage || 'English');
      setEditEmergency(profile.emergencyContact || '');
      setEditBio(profile.bio || '');
      setEditPhoto(profile.photoDataUrl || '');
      setPassError('');
      setPassSuccessMsg('');
      const latestHost = getHostConfig();
      setNextHostName(latestHost.name);
      setNextHostEmail(latestHost.email);
    }
  }, [currentAccount?.email]);

  const handlePhotoUpload = async (e, target) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      if (target === 'signup') {
        setRegPhoto(dataUrl);
      } else {
        setEditPhoto(dataUrl);
        onUpdateProfile({ photoDataUrl: dataUrl });
        onNotify({ type: 'success', title: 'Photo Updated', message: 'Profile photo saved.' });
      }
    } catch {
      onNotify({ type: 'error', title: 'Photo Error', message: 'Could not process image.' });
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmitting(true);
    try {
      const res = await onRegister({
        name: regName,
        email: regEmail,
        password: regPassword,
        phone: regPhone,
        city: regCity,
        travelStyle: regStyle,
        photoDataUrl: regPhoto,
      });
      if (!res.ok) {
        setAuthError(res.error || 'Could not create profile.');
        return;
      }
      const createdEmail = regEmail.trim().toLowerCase();
      const createdHost = isHostEmail(createdEmail);
      setUserLoginEmail(createdEmail);
      setLoginPassword('');
      setRegPassword('');
      setAuthMode('login');
      onNotify({
        type: 'success',
        title: createdHost ? 'Host Profile Activated!' : 'User Profile Created!',
        message: 'Now log in with your email and password to access RoamRoot.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmitting(true);
    try {
      const res = await onLogin({
        identifier: userLoginEmail,
        password: loginPassword,
        expectedRole: null,
      });
      if (!res.ok) {
        setAuthError(res.error || 'Login failed.');
        return;
      }
      setLoginPassword('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveDetails = (e) => {
    e.preventDefault();
    if (!editName.trim()) {
      onNotify({ type: 'error', title: 'Missing Name', message: 'Full name cannot be empty.' });
      return;
    }
    onUpdateProfile({
      name: editName.trim(),
      phone: editPhone.trim(),
      city: editCity.trim(),
      travelStyle: editStyle,
      dietaryPreference: editDietary,
      accessibilityNote: editAccessibility.trim(),
      preferredLanguage: editLang.trim() || 'English',
      emergencyContact: editEmergency.trim(),
      bio: editBio.trim(),
      photoDataUrl: editPhoto,
    });
    setVaultRefresh((v) => v + 1);
    onNotify({
      type: 'success',
      title: 'Profile Saved',
      message: 'All your profile details have been saved neatly.',
    });
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setPassError('');
    setPassSuccessMsg('');
    if (newPass !== confirmPass) {
      setPassError('New password and Confirm password do not match.');
      return;
    }
    setIsPassBusy(true);
    try {
      const res = await onChangePassword({
        currentPassword: currPass,
        newPassword: newPass,
        confirmPassword: confirmPass,
      });
      if (!res.ok) {
        setPassError(res.error || 'Could not update password.');
        return;
      }
      setCurrPass('');
      setNewPass('');
      setConfirmPass('');
      setPassSuccessMsg('Password updated successfully!');
      setVaultRefresh((v) => v + 1);
    } finally {
      setIsPassBusy(false);
    }
  };

  // Logged-Out View: Sign Up & Login (also acts as Auth Gate before entering website)
  if (!currentAccount || !profile) {
    return (
      <div className={`uw-animate-enter ${isAuthGate ? 'py-6 sm:py-10' : 'py-8 sm:py-12'}`}>
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
          {isAuthGate && (
            <div className="uw-panel-3d flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 px-5 py-4">
              <BrandLogo />
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold tracking-wider uppercase"
                  style={{
                    borderColor: 'var(--card-border)',
                    backgroundColor: 'color-mix(in srgb, var(--primary) 16%, transparent)',
                    color: 'var(--primary)',
                  }}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Sign In · Account Access</span>
                </span>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                      <span>#09 Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                      <span>#07 Dark</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          <div className="uw-panel-3d rounded-2xl border-2 p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase"
                  style={{
                    borderColor: 'var(--card-border)',
                    color: 'var(--primary)',
                    backgroundColor: 'color-mix(in srgb, var(--primary) 14%, transparent)',
                  }}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Account Access</span>
                </div>
                <h1 className="font-display mt-2.5 text-2xl font-bold sm:text-3xl">
                  {isAuthGate ? 'Welcome to RoamRoot' : 'Traveler Profile & Login'}
                </h1>
                <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--muted)' }}>
                  Create your profile or log in cleanly using your Email ID and Password.
                </p>
              </div>
            </div>

            {/* Auth Mode Switch Tabs */}
            <div
              className="mt-6 grid grid-cols-2 gap-2 rounded-xl border p-1.5"
              style={{
                borderColor: 'var(--card-border)',
                backgroundColor: 'color-mix(in srgb, var(--bg) 60%, var(--surface))',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError('');
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                  authMode === 'signup' ? 'uw-btn-3d' : 'hover:bg-white/10'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                <span>1. Sign In / Create Account</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                  authMode === 'login' ? 'uw-btn-3d' : 'hover:bg-white/10'
                }`}
              >
                <LogIn className="h-4 w-4" />
                <span>2. Account Login</span>
              </button>
            </div>

            {authError && (
              <div className="mt-4 rounded-xl border border-red-400/50 bg-red-50 px-4 py-3 text-xs font-bold text-red-600">
                {authError}
              </div>
            )}

            {authMode === 'signup' ? (
              <form onSubmit={handleSignupSubmit} className="uw-animate-enter mt-6 space-y-4">
                {/* Role Assignment Notice */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-bold"
                  style={{
                    borderColor: 'var(--card-border)',
                    backgroundColor: isHostEmail(regEmail)
                      ? 'color-mix(in srgb, var(--primary) 14%, var(--surface))'
                      : 'color-mix(in srgb, var(--secondary) 12%, var(--surface))',
                    color: isHostEmail(regEmail) ? 'var(--primary)' : 'var(--secondary)',
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    {isHostEmail(regEmail) ? (
                      <>
                        <Crown className="h-4 w-4 shrink-0" />
                        <span>
                          {hostExists
                            ? 'Host already exists (only 1 Host allowed) — log in on Account Login'
                            : `Activating Sole ${HOST_OWNER_ROLE} (1 / 1) — ${activeHostName}`}
                        </span>
                      </>
                    ) : (
                      <>
                        <User className="h-4 w-4 shrink-0" />
                        <span>Assigned Role: {USER_ROLE} Only (Other accounts register strictly as User)</span>
                      </>
                    )}
                  </span>

                  {!hostExists && !isHostEmail(regEmail) && (
                    <button
                      type="button"
                      onClick={() => {
                        setRegName(activeHostName);
                        setRegEmail(activeHostEmail);
                        setAuthError('');
                      }}
                      className="uw-btn-3d-soft rounded-lg border px-2.5 py-1 text-[11px] font-extrabold"
                    >
                      Activate Host ({activeHostName})
                    </button>
                  )}
                </div>
                {/* Profile Photo Picker */}
                <div
                  className="flex flex-wrap items-center gap-4 rounded-xl border p-4"
                  style={{ borderColor: 'var(--card-border)' }}
                >
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2"
                    style={{
                      borderColor: 'var(--primary)',
                      backgroundColor: 'color-mix(in srgb, var(--primary) 14%, transparent)',
                    }}
                  >
                    {regPhoto ? (
                      <img src={regPhoto} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-7 w-7" style={{ color: 'var(--primary)' }} />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold">Profile Photo (Optional)</div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="uw-btn-3d-soft inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold">
                        <Camera className="h-3.5 w-3.5" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(e, 'signup')}
                          className="sr-only"
                        />
                      </label>
                      {regPhoto && (
                        <button
                          type="button"
                          onClick={() => setRegPhoto('')}
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Enter your full name"
                      className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Email ID * (New Users Only)
                  </label>
                  <input
                    type="text"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none"
                  />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                      Password * (Min 4 characters)
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        type={showRegPass ? 'text' : 'password'}
                        required
                        minLength={4}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Create password"
                        className="w-full rounded-xl border py-2.5 pr-10 pl-3.5 text-sm font-semibold focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPass((v) => !v)}
                        aria-label="Toggle password visibility"
                        className="absolute top-1/2 right-3 -translate-y-1/2"
                        style={{ color: 'var(--muted)' }}
                      >
                        {showRegPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                      Home City / Country
                    </label>
                    <input
                      type="text"
                      value={regCity}
                      onChange={(e) => setRegCity(e.target.value)}
                      placeholder="e.g., Nagpur, India"
                      className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                      Travel Style
                    </label>
                    <select
                      value={regStyle}
                      onChange={(e) => setRegStyle(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none"
                    >
                      {TRAVEL_STYLES.map((style) => (
                        <option key={style} value={style}>
                          {style}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="uw-btn-3d inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold disabled:opacity-60"
                >
                  {isHostEmail(regEmail) ? (
                    <Crown className="h-4 w-4" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  <span>
                    {isSubmitting
                      ? 'Saving Profile...'
                      : isHostEmail(regEmail)
                        ? 'Activate Host Profile & Proceed to Login'
                        : 'Create User Profile & Proceed to Login'}
                  </span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="uw-animate-enter mt-6 space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                      Email ID *
                    </label>
                    {isHostEmail(userLoginEmail) && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                        style={{
                          backgroundColor: 'color-mix(in srgb, var(--primary) 20%, transparent)',
                          color: 'var(--primary)',
                        }}
                      >
                        <Crown className="h-3 w-3" />
                        <span>Host &amp; Owner Access</span>
                      </span>
                    )}
                  </div>

                  <div className="relative mt-1.5">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--primary)' }}
                    />
                    <input
                      type="text"
                      inputMode="email"
                      autoComplete="email"
                      required
                      value={userLoginEmail}
                      onChange={(e) => setUserLoginEmail(e.target.value)}
                      placeholder="Enter your email ID (or roamroots.official.gmail.com for Host)"
                      className="w-full rounded-xl border py-2.5 pr-4 pl-10 text-sm font-semibold focus:outline-none"
                    />
                  </div>
                  <p className="mt-1 text-[11px]" style={{ color: 'var(--muted)' }}>
                    {isHostEmail(userLoginEmail)
                      ? `Recognized sole Host email — logging in grants exclusive ${HOST_OWNER_ROLE} access and stays always logged in.`
                      : 'Log in directly with your registered Email ID & Password.'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Password *
                  </label>
                  <div className="relative mt-1.5">
                    <Lock
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--primary)' }}
                    />
                    <input
                      type={showLoginPass ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border py-2.5 pr-10 pl-10 text-sm font-semibold focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="absolute top-1/2 right-3 -translate-y-1/2"
                      style={{ color: 'var(--muted)' }}
                    >
                      {showLoginPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="uw-btn-3d inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {isSubmitting
                      ? 'Logging in...'
                      : isHostEmail(userLoginEmail)
                        ? 'Login as Host (Always Logged In)'
                        : 'Login & Enter RoamRoot'}
                  </span>
                </button>
              </form>
            )}
          </div>

          {isAuthGate && (
            <div
              className="uw-footer-glass flex flex-col items-center justify-between gap-2 rounded-2xl border px-5 py-3.5 text-xs sm:flex-row"
            >
              <span>
                <strong style={{ color: 'var(--text)' }}>RoamRoot</strong> · Travel Guide &amp; Trip Planner
              </span>
              <span>
                Official:{' '}
                <a
                  href={`mailto:${OFFICIAL_SENDER_EMAIL}`}
                  className="font-semibold underline-offset-2 hover:underline"
                  style={{ color: 'var(--primary)' }}
                >
                  {OFFICIAL_SENDER_EMAIL}
                </a>{' '}
                · Owned by{' '}
                <strong style={{ color: 'var(--primary)' }}>Parth Yennawar</strong> ·{' '}
                <a
                  href="mailto:parthyennawar944@gmail.com"
                  className="font-semibold underline-offset-2 hover:underline"
                  style={{ color: 'var(--secondary)' }}
                >
                  parthyennawar944@gmail.com
                </a>{' '}
                · Partner:{' '}
                <strong style={{ color: 'var(--primary)' }}>Pratiksha Kolhe</strong>
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Logged-In View: Full Profile Dashboard
  const isHostProfile = isHostEmail(profile.email);
  const isProfileDirty =
    editName !== (profile.name || '') ||
    editPhone !== (profile.phone || '') ||
    editCity !== (profile.city || '') ||
    editStyle !== (profile.travelStyle || 'Solo Explorer') ||
    editDietary !== (profile.dietaryPreference || 'Any') ||
    editAccessibility !== (profile.accessibilityNote || '') ||
    editLang !== (profile.preferredLanguage || 'English') ||
    editEmergency !== (profile.emergencyContact || '') ||
    editBio !== (profile.bio || '') ||
    editPhoto !== (profile.photoDataUrl || '');
  const completedStopsCount = trips.reduce((acc, trip) => {
    const startDone = trip.start?.checked ? 1 : 0;
    const endDone = trip.end?.checked ? 1 : 0;
    const midDone = (trip.visitingPlaces || []).filter((vp) => vp?.checked).length;
    return acc + startDone + endDone + midDone;
  }, 0);

  return (
    <div className="uw-animate-enter py-8 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
        {/* Profile Header Card */}
        <div className="uw-panel-3d rounded-2xl border-2 p-6">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div
                className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 shadow-lg"
                style={{
                  borderColor: 'var(--primary)',
                  backgroundColor: 'color-mix(in srgb, var(--primary) 16%, transparent)',
                }}
              >
                {editPhoto ? (
                  <img src={editPhoto} alt={profile.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="font-display text-2xl font-extrabold" style={{ color: 'var(--primary)' }}>
                    {(profile.name || 'U').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold">{profile.name}</h1>
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase"
                    style={{
                      borderColor: 'var(--card-border)',
                      backgroundColor: isHostProfile
                        ? 'color-mix(in srgb, var(--primary) 24%, transparent)'
                        : 'color-mix(in srgb, var(--secondary) 20%, transparent)',
                      color: isHostProfile ? 'var(--primary)' : 'var(--secondary)',
                    }}
                  >
                    {isHostProfile ? (
                      <>
                        <Crown className="h-3 w-3" />
                        <span>{HOST_OWNER_ROLE} (1 / 1)</span>
                      </>
                    ) : (
                      <>
                        <User className="h-3 w-3" />
                        <span>{USER_ROLE} Only</span>
                      </>
                    )}
                  </span>
                  {isHostProfile && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                      style={{
                        borderColor: 'var(--card-border)',
                        backgroundColor: 'color-mix(in srgb, var(--secondary) 16%, transparent)',
                        color: 'var(--secondary)',
                      }}
                    >
                      <ShieldCheck className="h-3 w-3" />
                      <span>Always Logged In</span>
                    </span>
                  )}
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--secondary) 16%, transparent)',
                      color: 'var(--secondary)',
                    }}
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>{profile.travelStyle || 'Explorer'}</span>
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" style={{ color: 'var(--muted)' }}>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" style={{ color: 'var(--secondary)' }} />
                    <span>{profile.email}</span>
                  </span>
                  {profile.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                      <span>{profile.phone}</span>
                    </span>
                  )}
                  {profile.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                      <span>{profile.city}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold"
              >
                <Settings className="h-4 w-4" />
                <span>App Settings</span>
              </button>

              {isHostProfile && (
                <button
                  type="button"
                  onClick={onSwitchToUserLogin}
                  className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold"
                >
                  <User className="h-4 w-4" />
                  <span>Switch to User Login</span>
                </button>
              )}

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/50 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100"
              >
                <LogOut className="h-4 w-4" />
                <span>{isHostProfile ? 'Lock & Logout Host' : 'Logout'}</span>
              </button>
            </div>
          </div>

          {/* Stats Strip */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={onOpenMyTrips}
              className="uw-card-3d rounded-xl border p-3.5 text-left"
            >
              <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--muted)' }}>
                Saved Trips
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold" style={{ color: 'var(--primary)' }}>
                <BookmarkCheck className="h-5 w-5" />
                <span>{trips.length}</span>
              </div>
            </button>

            <div className="uw-card-3d rounded-xl border p-3.5">
              <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--muted)' }}>
                Stops Ticked
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold" style={{ color: 'var(--secondary)' }}>
                <CheckCircle2 className="h-5 w-5" />
                <span>{completedStopsCount}</span>
              </div>
            </div>

            <div className="uw-card-3d rounded-xl border p-3.5">
              <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--muted)' }}>
                Community Tips
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold" style={{ color: 'var(--primary)' }}>
                <Globe className="h-5 w-5" />
                <span>{opinionsCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Neat Sectioned Profile Editor & Password Security */}
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveDetails}
            className="uw-panel-3d space-y-5 rounded-2xl border-2 p-6 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--card-border)' }}>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold">Profile Details</h2>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                    style={{
                      backgroundColor: isProfileDirty
                        ? 'color-mix(in srgb, var(--primary) 22%, transparent)'
                        : 'color-mix(in srgb, var(--secondary) 18%, transparent)',
                      color: isProfileDirty ? 'var(--primary)' : 'var(--secondary)',
                    }}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span>{isProfileDirty ? 'Unsaved Changes' : 'All Saved'}</span>
                  </span>
                </div>
                {profile.updatedAt && (
                  <p className="mt-0.5 text-[11px]" style={{ color: 'var(--muted)' }}>
                    Last saved: {new Date(profile.updatedAt).toLocaleString()}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="uw-btn-3d-soft inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold">
                  <Camera className="h-3.5 w-3.5" />
                  <span>Change Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePhotoUpload(e, 'edit')}
                    className="sr-only"
                  />
                </label>
                {editPhoto && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditPhoto('');
                      onUpdateProfile({ photoDataUrl: '' });
                      setVaultRefresh((v) => v + 1);
                    }}
                    aria-label="Remove profile photo"
                    className="rounded-lg border border-red-400/40 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Group A: Identity & Contact */}
            <div className="space-y-3 rounded-xl border p-4" style={{ borderColor: 'var(--card-border)' }}>
              <div className="text-[11px] font-extrabold tracking-wider uppercase" style={{ color: 'var(--primary)' }}>
                1. Identity &amp; Contact
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Account Email (Locked)
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={profile.email}
                    className="mt-1 w-full cursor-not-allowed rounded-xl border px-3 py-2 text-sm font-semibold opacity-80 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Home City / Country
                  </label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    placeholder="City, Country"
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Group B: Travel Preferences & Safety */}
            <div className="space-y-3 rounded-xl border p-4" style={{ borderColor: 'var(--card-border)' }}>
              <div className="text-[11px] font-extrabold tracking-wider uppercase" style={{ color: 'var(--secondary)' }}>
                2. Travel Preferences &amp; Safety
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Preferred Travel Style
                  </label>
                  <select
                    value={editStyle}
                    onChange={(e) => setEditStyle(e.target.value)}
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                  >
                    {TRAVEL_STYLES.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Dietary / Food Preference
                  </label>
                  <select
                    value={editDietary}
                    onChange={(e) => setEditDietary(e.target.value)}
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                  >
                    {DIETARY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Preferred Language
                  </label>
                  <input
                    type="text"
                    value={editLang}
                    onChange={(e) => setEditLang(e.target.value)}
                    placeholder="English, Hindi..."
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                    Emergency Contact
                  </label>
                  <input
                    type="text"
                    value={editEmergency}
                    onChange={(e) => setEditEmergency(e.target.value)}
                    placeholder="Name & phone number"
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                  Accessibility / Comfort Note
                </label>
                <input
                  type="text"
                  value={editAccessibility}
                  onChange={(e) => setEditAccessibility(e.target.value)}
                  placeholder="Wheelchair access, window seat, elevator preference..."
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                  Travel Bio &amp; Notes
                </label>
                <textarea
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Favorite cuisines, photography interests, budget preferences..."
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="uw-btn-3d inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold sm:w-auto"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Save Profile Details</span>
            </button>
          </form>

          {/* Direct Password Security */}
          <div className="uw-panel-3d space-y-4 rounded-2xl border-2 p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--card-border)' }}>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5" style={{ color: 'var(--primary)' }} />
                <h2 className="font-display text-base font-bold">Password Security</h2>
              </div>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
              Update the login password for{' '}
              <strong style={{ color: 'var(--text)' }}>{profile.email}</strong>.
            </p>

            {passError && (
              <div className="rounded-xl border border-red-400/50 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-600">
                {passError}
              </div>
            )}

            {passSuccessMsg && (
              <div
                className="rounded-xl border px-3.5 py-2.5 text-xs font-bold"
                style={{
                  borderColor: 'var(--card-border)',
                  backgroundColor: 'color-mix(in srgb, var(--secondary) 16%, transparent)',
                  color: 'var(--secondary)',
                }}
              >
                {passSuccessMsg}
              </div>
            )}

            <form onSubmit={handleChangePasswordSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                  Current Password *
                </label>
                <input
                  type="password"
                  required
                  value={currPass}
                  onChange={(e) => setCurrPass(e.target.value)}
                  placeholder="Enter current password"
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                  New Password * (Min 4 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Enter new password"
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                  Confirm New Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="Re-enter new password"
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isPassBusy}
                className="uw-btn-3d inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isPassBusy ? 'Updating Password...' : 'Update Password'}</span>
              </button>
            </form>

            {profile.passwordUpdatedAt && (
              <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                Last password update: {new Date(profile.passwordUpdatedAt).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        {/* Change / Transfer Sole Host Profile (Host-only, strictly 1 Host allowed) */}
        {isHostProfile && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = onChangeHostProfile({
                nextName: nextHostName,
                nextEmail: nextHostEmail,
              });
              if (res?.ok) {
                setVaultRefresh((v) => v + 1);
              }
            }}
            className="uw-panel-3d space-y-4 rounded-2xl border-2 p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--card-border)' }}>
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5" style={{ color: 'var(--primary)' }} />
                <h2 className="font-display text-lg font-bold">Change Sole Host Profile</h2>
              </div>
              <span
                className="rounded-full border px-3 py-0.5 text-[11px] font-extrabold uppercase"
                style={{
                  borderColor: 'var(--card-border)',
                  backgroundColor: 'color-mix(in srgb, var(--primary) 18%, transparent)',
                  color: 'var(--primary)',
                }}
              >
                Note: Only 1 Host Allowed
              </span>
            </div>

            <div
              className="rounded-xl border px-4 py-3 text-xs leading-relaxed"
              style={{
                borderColor: 'var(--card-border)',
                backgroundColor: 'color-mix(in srgb, var(--primary) 10%, var(--surface))',
                color: 'var(--text)',
              }}
            >
              <strong>Note: There must be strictly ONLY ONE Host profile on RoamRoot.</strong> Updating
              the Host Name or Email moves the exclusive <strong>Host &amp; Owner (1 / 1)</strong>{' '}
              profile to the new identity without creating a second Host.
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                  Host Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={nextHostName}
                  onChange={(e) => setNextHostName(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                  Sole Host Email ID *
                </label>
                <input
                  type="email"
                  required
                  value={nextHostEmail}
                  onChange={(e) => setNextHostEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="uw-btn-3d inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold"
            >
              <Crown className="h-4 w-4" />
              <span>Save / Change Sole Host Profile (1 Host Only)</span>
            </button>
          </form>
        )}

        {/* Host-Only All-Data Access Vault (never rendered for standard Users) */}
        {isHostProfile && (
          <HostVaultPanel
            requesterEmail={profile.email}
            refreshTrigger={vaultRefresh + trips.length}
            onNotify={onNotify}
          />
        )}
      </div>
    </div>
  );
}
