import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { Moon, Sun, ShieldCheck, Globe, Share2, Loader2, Lock } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { ASSETS } from '../data/catalog';
import { LANGUAGE_OPTIONS, TranslationStrings } from '../data/i18n';
import { BusinessSettings, LanguageCode } from '../types';
import { MediaFrame } from './MediaFrame';
import { PWAInstallButton } from './PWAInstallButton';
import type { LegalTabId } from './LegalView';

interface LoginViewProps {
  t: TranslationStrings;
  language: LanguageCode;
  theme: 'dark' | 'light';
  businessSettings: BusinessSettings;
  onLanguageChange: (lang: LanguageCode) => void;
  onToggleTheme: () => void;
  onOpenShare: () => void;
  onOpenLegal: (tab: LegalTabId) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function LoginView({
  t,
  language,
  theme,
  businessSettings,
  onLanguageChange,
  onToggleTheme,
  onOpenShare,
  onOpenLegal,
  onNotify,
}: LoginViewProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onNotify(
        'success',
        language === 'hi' ? 'Google से सफलतापूर्वक लॉगिन हो गया।' : 'Signed in securely with Google.'
      );
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg(
          language === 'hi'
            ? 'लॉगिन विंडो बंद कर दी गई। कृपया दोबारा प्रयास करें।'
            : 'Sign-in popup was closed. Please try again.'
        );
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          language === 'hi'
            ? 'ब्राउज़र ने पॉपअप ब्लॉक किया। कृपया पॉपअप अनुमति देकर दोबारा कोशिश करें।'
            : 'Popup blocked by browser. Please allow popups for this site and retry.'
        );
      } else {
        setErrorMsg(
          language === 'hi'
            ? 'लॉगिन नहीं हो सका। कृपया इंटरनेट चेक करें और दोबारा प्रयास करें।'
            : 'Unable to sign in right now. Please check your connection and retry.'
        );
      }
      onNotify('error', 'Google sign-in did not complete.');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-[100dvh] pt-safe pb-safe flex flex-col lg:grid lg:grid-cols-12 bg-[#F8F6F1] dark:bg-[#0B0B0E]">
      {/* Left: Editorial Hero Photography */}
      <div className="relative hidden lg:flex lg:col-span-7 flex-col justify-between p-12 overflow-hidden bg-[#12100C]">
        <MediaFrame
          src={ASSETS.heroRoyalEvent}
          alt="SK Events Pariwar luxury royal wedding reception pavilion"
          className="absolute inset-0 w-full h-full"
          imgClassName="w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090807]/95 via-[#090807]/45 to-[#090807]/40" />

        <div className="relative z-10 flex items-center justify-between">
          <span className="font-display text-2xl font-semibold tracking-tight text-[#F7EDCB]">
            {businessSettings.businessName || t.brand}
          </span>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="text-sm font-medium text-[#E3C15B] mb-3">
            Rajasthan &amp; Pan-India Event Production
          </p>
          <h1 className="font-display text-4xl xl:text-5xl font-semibold leading-[1.15] text-white mb-4">
            Royal Mandaps, DJ rigs, Band Baja &amp; Marriage Gardens — Verified Cloud Booking.
          </h1>
          <p className="text-base text-white/80 leading-relaxed mb-8">
            {t.tagline}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/75 border-t border-white/15 pt-5 tabular-nums">
            <span>12 Indian Languages</span>
            <span aria-hidden="true">·</span>
            <span>70% Verified UPI Advance</span>
            <span aria-hidden="true">·</span>
            <span>Cloud Sync Across Devices</span>
          </div>
        </div>
      </div>

      {/* Right: Auth Card Column */}
      <div className="flex-1 lg:col-span-5 flex flex-col">
        <div className="flex items-center justify-between px-5 sm:px-8 py-4 border-b border-[#E5DEC9] dark:border-white/10">
          <span className="font-display text-lg font-semibold text-[#725013] dark:text-[#EED992] lg:hidden whitespace-nowrap truncate">
            {businessSettings.businessName || t.brand}
          </span>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <label className="relative flex items-center">
              <Globe className="w-3.5 h-3.5 text-[#725013] dark:text-[#E3C15B] absolute left-2.5 pointer-events-none" />
              <select
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                aria-label="Select Language"
                className="pl-7 pr-2 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#151419] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[38px] max-w-[116px] sm:max-w-none truncate"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel} ({opt.shortCode})
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#151419] text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] transition-colors min-h-[38px]"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#E3C15B]" />
                  <span>{t.themeLight}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#725013]" />
                  <span>{t.themeDark}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Hero Banner */}
        <div className="relative h-48 lg:hidden overflow-hidden">
          <MediaFrame
            src={ASSETS.heroRoyalEvent}
            alt="SK Events Pariwar pavilion"
            className="w-full h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0E]/92 via-[#0B0B0E]/40 to-transparent flex items-end p-5">
            <p className="text-sm text-[#F7EDCB] font-medium">{t.tagline}</p>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md space-y-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC] mb-2">
                {t.loginTitle}
              </h2>
              <p className="text-sm text-[#57524A] dark:text-[#B3AFA5] leading-relaxed">
                {language === 'hi'
                  ? 'अपने सुरक्षित Google खाते से लॉगिन करें। आपकी बुकिंग, रेटिंग और पेमेंट रिकॉर्ड सभी मोबाइल व लैपटॉप में सेव रहेंगे।'
                  : 'Sign in with your verified Google account. Your bookings, invoices, ratings, and payment verification sync securely across devices.'}
              </p>
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-red-600/30 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:text-red-300">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-3 rounded-xl bg-white dark:bg-[#19181F] hover:bg-[#FAF8F4] dark:hover:bg-[#22202A] border border-[#D8CEB3] dark:border-[#D5AA36]/40 text-[#171614] dark:text-[#F7EDCB] font-semibold text-sm px-5 py-3.5 shadow-sm transition-colors disabled:opacity-60 min-h-[52px]"
            >
              {signingIn ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#B88C1E] dark:text-[#E3C15B]" />
              ) : (
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              <span>
                {signingIn
                  ? language === 'hi'
                    ? 'लॉगिन हो रहा है...'
                    : 'Signing in...'
                  : language === 'hi'
                    ? 'Google से जारी रखें (सुरक्षित लॉगिन)'
                    : 'Continue with Google'}
              </span>
            </button>

            <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-[#FCF8EB] dark:bg-[#16130D] p-4 space-y-2 text-xs text-[#57524A] dark:text-[#C5C0B5]">
              <div className="flex items-center gap-2 font-semibold text-[#725013] dark:text-[#EED992]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{language === 'hi' ? 'आधिकारिक सुरक्षा गारंटी' : 'Official Security Standard'}</span>
              </div>
              <div className="flex items-start gap-2 leading-relaxed">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#956D15] dark:text-[#E3C15B]" />
                <span>
                  {language === 'hi'
                    ? 'कोई नकली OTP या डेमो पासवर्ड नहीं। आपके सभी डेटा, बुकिंग व 70% एडवांस रिकॉर्ड क्लाउड पर सुरक्षित रहते हैं।'
                    : 'Real Google-verified login protected by zero-trust database rules. Your private bookings and payment proofs stay isolated to your account.'}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5DEC9] dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <PWAInstallButton />
              <button
                type="button"
                onClick={onOpenShare}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#151419] text-[#725013] dark:text-[#EED992] hover:border-[#B88C1E] min-h-[38px]"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>Share App Link</span>
              </button>
            </div>

            {/* Official Legal Links Footer (Play Store Compliance) */}
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] text-[#6E675C] dark:text-[#9A958A] pt-1">
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-[#956D15] dark:hover:text-[#E3C15B] hover:underline"
              >
                Privacy Policy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="hover:text-[#956D15] dark:hover:text-[#E3C15B] hover:underline"
              >
                Terms &amp; Conditions
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenLegal('refund')}
                className="hover:text-[#956D15] dark:hover:text-[#E3C15B] hover:underline"
              >
                70% Advance &amp; Refund Policy
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
