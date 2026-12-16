import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Headphones,
  LifeBuoy,
  Mail,
  ShoppingBag,
  ShieldCheck,
  FileText,
  UserX,
  Radio,
} from 'lucide-react';
import PublicLegalLayout from '../components/PublicLegalLayout';
import { BASE_URL } from '../constant';
import { LEGAL_META, SUPPORT_GUIDE } from '../data/legalDocuments';

const API_BASE = String(BASE_URL || '').replace(/\/+$/, '');

const TOPIC_OPTIONS = [
  'General App Support',
  'Account & Sign-In Issue',
  'Audio / Radio / Video Playback',
  'Merchandise Order & Shipping',
  'Creator Studio / Artist Inquiry',
  'Copyright / Content Rights',
];

export default function PublicSupport() {
  const [remoteLegal, setRemoteLegal] = useState(null);
  const [topic, setTopic] = useState(TOPIC_OPTIONS[0]);
  const [accountEmail, setAccountEmail] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `Support — ${LEGAL_META.brand}`;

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
        // Fallback to static legal metadata when public config is unreachable.
      });

    return () => {
      active = false;
      document.title = previousTitle;
    };
  }, []);

  const brandName = remoteLegal?.brandName || LEGAL_META.brand;
  const rawRemoteSupport = String(remoteLegal?.supportEmail || '').trim();
  const supportEmail =
    rawRemoteSupport && rawRemoteSupport.toLowerCase() !== 'support@musiccollisionradio.com'
      ? rawRemoteSupport
      : LEGAL_META.supportEmail;
  const websiteUrl = remoteLegal?.websiteUrl || LEGAL_META.website;

  const mailSubject = encodeURIComponent(`[${topic}] ${brandName} Support Request`);
  const mailBody = encodeURIComponent(
    `Hello ${brandName} Support Team,\n\n` +
      `Topic: ${topic}\n` +
      `Account Email: ${accountEmail.trim() || '[Enter your registered email]'}\n` +
      `Device / OS: [e.g. iPhone / iOS or Android]\n\n` +
      `Details:\n${message.trim() || '[Describe how we can help]'}\n`
  );
  const mailtoHref = `mailto:${supportEmail}?subject=${mailSubject}&body=${mailBody}`;

  const topContent = (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gray-900/60 border border-gray-800/80 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-[#FF8675] text-xs font-semibold uppercase tracking-wider mb-2">
            <Mail className="w-4 h-4" />
            <span>Direct Email Support</span>
          </div>
          <a
            href={`mailto:${supportEmail}`}
            className="text-sm font-semibold text-white hover:text-[#FF8675] break-all transition-colors"
          >
            {supportEmail}
          </a>
          <p className="text-xs text-gray-400 mt-1.5">
            Listener, creator, order, and technical support inbox.
          </p>
        </div>

        <div className="bg-gray-900/60 border border-gray-800/80 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-[#FF8675] text-xs font-semibold uppercase tracking-wider mb-2">
            <Clock className="w-4 h-4" />
            <span>Response Time</span>
          </div>
          <p className="text-sm font-semibold text-white">1–2 Business Days</p>
          <p className="text-xs text-gray-400 mt-1.5">
            Include your registered email or order ID for faster resolution.
          </p>
        </div>

        <div className="bg-gray-900/60 border border-gray-800/80 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-[#FF8675] text-xs font-semibold uppercase tracking-wider mb-2">
            <LifeBuoy className="w-4 h-4" />
            <span>Helpful Links</span>
          </div>
          <div className="flex flex-wrap gap-2 mt-1">
            <Link
              to="/privacy"
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF8675]" />
              <span>Privacy Policy</span>
            </Link>
            <Link
              to="/terms"
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-[#FF8675]" />
              <span>Terms</span>
            </Link>
            <Link
              to="/delete-account"
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition-colors"
            >
              <UserX className="w-3.5 h-3.5 text-[#FF8675]" />
              <span>Delete Account</span>
            </Link>
          </div>
        </div>
      </div>

      <section className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold font-lexend text-white">
              Send a Support Request
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Prepare your support message below and open it directly in your mail app.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="inline-flex items-center gap-1">
              <Radio className="w-3.5 h-3.5 text-[#FF8675]" /> Radio &amp; Music
            </span>
            <span className="inline-flex items-center gap-1">
              <Headphones className="w-3.5 h-3.5 text-[#FF8675]" /> Playback
            </span>
            <span className="inline-flex items-center gap-1">
              <ShoppingBag className="w-3.5 h-3.5 text-[#FF8675]" /> Store Orders
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">
              Support Topic
            </label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full bg-[#070A10] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF725E]"
            >
              {TOPIC_OPTIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">
              Your Registered Account Email
            </label>
            <input
              type="email"
              value={accountEmail}
              onChange={(e) => setAccountEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-[#070A10] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-medium text-gray-300 mb-1.5">
            How can we help?
          </label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe the issue, order ID, or question..."
            className="w-full bg-[#070A10] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF725E] hover:bg-[#ff5d47] text-white text-sm font-semibold transition-colors"
          >
            <Mail className="w-4 h-4" />
            <span>Email {brandName} Support</span>
          </a>
          <span className="text-xs text-gray-400">
            Opens your email client addressed to <strong className="text-gray-200">{supportEmail}</strong>
          </span>
        </div>
      </section>
    </div>
  );

  return (
    <PublicLegalLayout
      activePage="support"
      documentData={SUPPORT_GUIDE}
      topContent={topContent}
      brandOverride={brandName}
      websiteOverride={websiteUrl}
    />
  );
}
