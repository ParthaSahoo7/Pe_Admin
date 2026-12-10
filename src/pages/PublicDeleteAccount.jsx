import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  ShieldAlert,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PublicLegalLayout from '../components/PublicLegalLayout';
import { BASE_URL } from '../constant';
import { ACCOUNT_DELETION_POLICY, LEGAL_META } from '../data/legalDocuments';

const QUICK_LINKS = [
  { number: '1', heading: 'App & Developer Reference' },
  { number: '2', heading: 'Steps to Delete Your Account' },
  { number: '3', heading: 'Self-Service Deletion Form' },
  { number: '4', heading: 'Data Deleted Immediately' },
  { number: '5', heading: 'Data Kept & Retention Periods' },
  { number: '6', heading: 'Subscriptions & Contact' },
];

const API_BASE = String(BASE_URL || '').replace(/\/+$/, '');

export default function PublicDeleteAccount() {
  const [remoteLegal, setRemoteLegal] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [deletedResult, setDeletedResult] = useState(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `Account & Data Deletion — ${ACCOUNT_DELETION_POLICY.appName}`;

    let active = true;
    fetch(`${API_BASE}/config/public`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        const legal = json?.data?.legal || json?.legal;
        if (legal && typeof legal === 'object') {
          setRemoteLegal(legal);
        }
      })
      .catch(() => {
        // Optional live metadata; static Google Play policy disclosures remain authoritative.
      });

    return () => {
      active = false;
      document.title = previousTitle;
    };
  }, []);

  const appName = remoteLegal?.brandName || ACCOUNT_DELETION_POLICY.appName;
  const developerName = ACCOUNT_DELETION_POLICY.developerName || appName;
  const supportEmail =
    remoteLegal?.privacyEmail ||
    remoteLegal?.supportEmail ||
    ACCOUNT_DELETION_POLICY.supportEmail;
  const websiteUrl = remoteLegal?.websiteUrl || LEGAL_META.website;

  const mailtoSubject = encodeURIComponent(`Account Deletion Request — ${appName}`);
  const mailtoBody = encodeURIComponent(
    `Hello ${developerName} Privacy Team,\n\n` +
      `Please permanently delete my ${appName} account and associated personal data.\n\n` +
      `Registered account email: ${email.trim() || '[Enter your account email]'}\n` +
      `Sign-in method (Email / Google / Apple): [Specify]\n\n` +
      `I understand that active Google Play or Apple App Store subscriptions must be cancelled separately in the store.\n`
  );
  const mailtoHref = `mailto:${supportEmail}?subject=${mailtoSubject}&body=${mailtoBody}`;

  const handleSubmitDeletion = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address for your account.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your account password to verify ownership.');
      return;
    }
    if (confirmText.trim().toUpperCase() !== 'DELETE') {
      setErrorMessage('Please type DELETE in the confirmation box to proceed.');
      return;
    }
    if (!acknowledged) {
      setErrorMessage(
        'Please confirm that you understand account deletion is permanent and store subscriptions must be cancelled separately.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const loginRes = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const loginPayload = await loginRes.json().catch(() => null);
      if (!loginRes.ok) {
        throw new Error(
          loginPayload?.message ||
            'Could not verify your email and password. If you sign in with Google or Apple, use the in-app Delete account button or email request below.'
        );
      }

      const token = loginPayload?.data?.token || loginPayload?.token;
      if (!token) {
        throw new Error('Authentication did not return a session token. Please try again.');
      }

      const deleteRes = await fetch(`${API_BASE}/profile`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const deletePayload = await deleteRes.json().catch(() => null);
      if (!deleteRes.ok) {
        throw new Error(
          deletePayload?.message || 'Unable to delete account right now. Please try again or email support.'
        );
      }

      setDeletedResult({
        email: trimmedEmail,
        completedAt: new Date().toLocaleString(),
      });
      setPassword('');
      setConfirmText('');
      setAcknowledged(false);
      toast.success('Your Music Collision Radio account has been permanently deleted.');
    } catch (err) {
      const msg = err?.message || 'Failed to submit deletion request. Please try again.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const pageBody = (
    <div className="space-y-6">
      {/* 1. App & Developer Reference */}
      <section
        id="section-1"
        className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 sm:p-6 scroll-mt-24"
      >
        <div className="flex items-baseline gap-2.5 mb-4">
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#FF725E]/15 text-[#FF8675] border border-[#FF725E]/25">
            1
          </span>
          <h2 className="text-lg sm:text-xl font-bold font-lexend text-white">
            App &amp; Developer Reference
          </h2>
        </div>

        <p className="text-sm text-gray-300 leading-relaxed mb-4">
          This public account deletion portal applies to the{' '}
          <strong className="text-white">{appName}</strong> mobile application on Google Play and
          the Apple App Store, published by{' '}
          <strong className="text-white">{developerName}</strong>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-[#0B0E14] border border-gray-800 rounded-xl p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-gray-400 block">
              App Name
            </span>
            <strong className="text-white text-sm mt-1 block">{appName}</strong>
          </div>
          <div className="bg-[#0B0E14] border border-gray-800 rounded-xl p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-gray-400 block">
              Developer Name
            </span>
            <strong className="text-white text-sm mt-1 block">{developerName}</strong>
          </div>
          <div className="bg-[#0B0E14] border border-gray-800 rounded-xl p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-gray-400 block">
              Android Package ID
            </span>
            <strong className="text-gray-200 text-xs font-mono mt-1.5 block break-all">
              {ACCOUNT_DELETION_POLICY.packageId}
            </strong>
          </div>
          <div className="bg-[#0B0E14] border border-gray-800 rounded-xl p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-gray-400 block">
              Privacy &amp; Support Email
            </span>
            <a
              href={mailtoHref}
              className="text-[#FF8675] hover:underline font-semibold text-xs mt-1.5 block break-all"
            >
              {supportEmail}
            </a>
          </div>
        </div>
      </section>

      {/* 2. Prominent Step-by-Step Instructions */}
      <section
        id="section-2"
        className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 sm:p-6 scroll-mt-24 space-y-4"
      >
        <div className="flex items-baseline gap-2.5">
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#FF725E]/15 text-[#FF8675] border border-[#FF725E]/25">
            2
          </span>
          <h2 className="text-lg sm:text-xl font-bold font-lexend text-white">
            Steps to Request Account &amp; Data Deletion
          </h2>
        </div>

        <p className="text-sm text-gray-300 leading-relaxed">
          You can permanently delete your <strong className="text-white">{appName}</strong> account
          using any of the three methods below:
        </p>

        <div className="grid grid-cols-1 gap-4">
          {ACCOUNT_DELETION_POLICY.deletionMethods.map((method) => (
            <div
              key={method.id}
              className="bg-[#0B0E14] border border-gray-800/90 rounded-xl p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm sm:text-base font-bold font-lexend text-white flex items-center gap-2">
                  {method.id === 'in-app' && <Smartphone className="w-4 h-4 text-[#FF725E]" />}
                  {method.id === 'web-form' && <Trash2 className="w-4 h-4 text-[#FF725E]" />}
                  {method.id === 'email' && <Mail className="w-4 h-4 text-[#FF725E]" />}
                  <span>{method.title}</span>
                </h3>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FF725E]/15 text-[#FF8675] border border-[#FF725E]/30">
                  {method.badge}
                </span>
              </div>
              <ol className="space-y-2 text-sm text-gray-300 list-decimal list-inside">
                {method.steps.map((step, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Self-Service Web Deletion Form + Email Fallback */}
      <section
        id="section-3"
        className="bg-gradient-to-br from-gray-900/90 via-[#141720] to-gray-900/90 border border-rose-500/30 rounded-2xl p-5 sm:p-6 scroll-mt-24 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
              3
            </span>
            <h2 className="text-lg sm:text-xl font-bold font-lexend text-white">
              Request Immediate Account Deletion Online
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/25 px-2.5 py-1 rounded-full">
            Permanent &amp; Irreversible
          </span>
        </div>

        {deletedResult ? (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2.5 text-emerald-300 font-bold text-base">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Account Permanently Deleted</span>
            </div>
            <p className="text-sm text-gray-200 leading-relaxed">
              The {appName} account for <strong className="text-white">{deletedResult.email}</strong>{' '}
              was permanently deleted on <strong>{deletedResult.completedAt}</strong>. Active
              sessions, profile data, listening history, playlists, and device tokens have been
              removed.
            </p>
            <p className="text-xs text-gray-400">
              Reminder: If you had a recurring subscription through Google Play or the Apple App
              Store, please cancel it in your store account settings to stop future renewals.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitDeletion} className="space-y-4">
            <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
              Sign in with your <strong className="text-white">{appName}</strong> credentials to
              verify ownership and delete your account immediately. Signed up with Google or Apple
              without a password? Use the in-app <strong className="text-white">Delete account</strong>{' '}
              option or email{' '}
              <a href={mailtoHref} className="text-[#FF8675] underline font-medium">
                {supportEmail}
              </a>
              .
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs sm:text-sm rounded-xl p-3.5"
              >
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="delete-account-email"
                  className="block text-xs font-semibold text-gray-300 mb-1.5"
                >
                  Account Email Address
                </label>
                <input
                  id="delete-account-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label
                  htmlFor="delete-account-password"
                  className="block text-xs font-semibold text-gray-300 mb-1.5"
                >
                  Account Password
                </label>
                <div className="relative">
                  <input
                    id="delete-account-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="delete-account-confirm"
                className="block text-xs font-semibold text-gray-300 mb-1.5"
              >
                Type <span className="text-rose-300 font-mono">DELETE</span> to confirm permanent removal
              </label>
              <input
                id="delete-account-confirm"
                type="text"
                required
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Type DELETE"
                className="w-full sm:max-w-xs bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-rose-500"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-0.5 rounded border-gray-700 bg-[#0B0E14] text-[#FF725E] focus:ring-[#FF725E]"
              />
              <span>
                I understand this permanently deletes my {appName} account, listening history,
                playlists, and saved preferences, and that active Google Play / Apple App Store
                subscriptions must be cancelled separately in my store account.
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Deleting Account...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Permanently Delete My Account</span>
                  </>
                )}
              </button>

              <a
                href={mailtoHref}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 text-sm font-medium transition-colors"
              >
                <Mail className="w-4 h-4 text-[#FF725E]" />
                <span>Request Deletion via Email Instead</span>
              </a>
            </div>
          </form>
        )}
      </section>

      {/* 4. Data Deleted Immediately */}
      <section
        id="section-4"
        className="bg-gray-900/60 border border-emerald-500/25 rounded-2xl p-5 sm:p-6 scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              4
            </span>
            <h2 className="text-lg sm:text-xl font-bold font-lexend text-white">
              Types of Data Deleted Immediately
            </h2>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            Immediate Erasure
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {ACCOUNT_DELETION_POLICY.deletedData.map((item) => (
            <div
              key={item.category}
              className="bg-[#0B0E14] border border-gray-800 rounded-xl p-4 space-y-1.5"
            >
              <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{item.category}</span>
              </div>
              <p className="text-xs text-gray-300 leading-relaxed">{item.details}</p>
              <p className="text-[11px] text-emerald-400/90 font-medium pt-1">{item.timing}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Data Kept & Retention Periods */}
      <section
        id="section-5"
        className="bg-gray-900/60 border border-amber-500/25 rounded-2xl p-5 sm:p-6 scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
              5
            </span>
            <h2 className="text-lg sm:text-xl font-bold font-lexend text-white">
              Types of Data Kept &amp; Additional Retention Periods
            </h2>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
            Legal &amp; Security Compliance Only
          </span>
        </div>

        <p className="text-sm text-gray-300 leading-relaxed">
          We retain only the narrow categories of records required for financial auditing, tax
          compliance, fraud prevention, disaster recovery, or separate contractual artist agreements:
        </p>

        <div className="space-y-3">
          {ACCOUNT_DELETION_POLICY.retainedData.map((item) => (
            <div
              key={item.category}
              className="bg-[#0B0E14] border border-gray-800 rounded-xl p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-white font-semibold text-sm">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{item.category}</span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {item.retentionPeriod}
                </span>
              </div>
              <p className="text-xs text-gray-300 leading-relaxed">{item.details}</p>
              <p className="text-[11px] text-gray-400">
                <strong className="text-gray-300">Why retained:</strong> {item.reason}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Subscriptions & Contact */}
      <section
        id="section-6"
        className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 sm:p-6 scroll-mt-24 space-y-4"
      >
        <div className="flex items-baseline gap-2.5">
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#FF725E]/15 text-[#FF8675] border border-[#FF725E]/25">
            6
          </span>
          <h2 className="text-lg sm:text-xl font-bold font-lexend text-white">
            Subscriptions, Offline Downloads &amp; Privacy Contact
          </h2>
        </div>

        <div className="space-y-2.5">
          {ACCOUNT_DELETION_POLICY.importantNotes.map((note, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 bg-[#0B0E14] border border-gray-800 rounded-xl p-3.5 text-xs sm:text-sm text-gray-300"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{note}</span>
            </div>
          ))}
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-400 border-t border-gray-800/80">
          <div>
            Privacy Contact:{' '}
            <a href={mailtoHref} className="text-[#FF8675] hover:underline font-semibold">
              {supportEmail}
            </a>{' '}
            &bull; Developer: <strong className="text-gray-200">{developerName}</strong>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/privacy" className="text-gray-300 hover:text-white underline">
              Privacy Policy
            </Link>
            <span>&middot;</span>
            <Link to="/terms" className="text-gray-300 hover:text-white underline">
              Terms of Service
            </Link>
          </div>
        </div>
      </section>
    </div>
  );

  return (
    <PublicLegalLayout
      activePage="delete-account"
      documentData={ACCOUNT_DELETION_POLICY}
      quickLinks={QUICK_LINKS}
      topContent={pageBody}
      showSections={false}
      brandOverride={appName}
      websiteOverride={websiteUrl}
    />
  );
}
