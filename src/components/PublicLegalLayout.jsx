import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, FileText, Printer, ArrowRight, UserX, LifeBuoy } from 'lucide-react';
import { LEGAL_META } from '../data/legalDocuments';
import BrandLogo from './BrandLogo';

export default function PublicLegalLayout({
  activePage,
  documentData,
  quickLinks,
  topContent = null,
  showSections = true,
  brandOverride,
  websiteOverride,
}) {
  const brandName = brandOverride || LEGAL_META.brand;
  const websiteUrl = websiteOverride || LEGAL_META.website;
  const navItems = quickLinks || documentData.sections || [];

  const scrollToSection = (num) => {
    const el = document.getElementById(`section-${num}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#070A10] text-gray-100 font-inter">
      {/* Public Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-gray-800/80 bg-[#070A10]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/terms" className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size={38} />
            <div className="min-w-0">
              <span className="font-lexend font-extrabold text-sm sm:text-base tracking-wide text-white block truncate">
                {brandName}
              </span>
              <span className="text-[10px] uppercase tracking-widest text-[#FF725E] font-semibold block">
                Legal &amp; Trust Center
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3 text-xs font-medium">
            <Link
              to="/terms"
              className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                activePage === 'terms'
                  ? 'bg-[#FF725E] text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Terms</span>
            </Link>
            <Link
              to="/privacy"
              className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                activePage === 'privacy'
                  ? 'bg-[#FF725E] text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Privacy</span>
            </Link>
            <Link
              to="/support"
              className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                activePage === 'support'
                  ? 'bg-[#FF725E] text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span>Support</span>
            </Link>
            <Link
              to="/delete-account"
              className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                activePage === 'delete-account'
                  ? 'bg-[#FF725E] text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <UserX className="w-3.5 h-3.5" />
              <span>Delete Account</span>
            </Link>
            <Link
              to="/login"
              className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 transition-colors"
            >
              <span>Admin Login</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Layout */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sticky Quick Index */}
          <aside className="hidden lg:block lg:col-span-1">
            <div className="sticky top-24 bg-gray-900/60 border border-gray-800/80 rounded-2xl p-4 max-h-[calc(100vh-7rem)] overflow-y-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                Quick Contents
              </p>
              <ul className="space-y-1.5 text-xs">
                {navItems.map((sec) => (
                  <li key={sec.number}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(sec.number)}
                      className="text-left w-full px-2.5 py-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/70 transition-colors truncate"
                    >
                      <span className="text-[#FF725E] font-semibold mr-1.5">{sec.number}.</span>
                      {sec.heading}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Document Body */}
          <article className="lg:col-span-3 space-y-6">
            <div className="bg-gradient-to-br from-gray-900 via-[#121622] to-gray-900 border border-gray-800 rounded-2xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#FF725E]/15 text-[#FF8675] border border-[#FF725E]/30">
                  Public Official Document
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white bg-gray-800/80 px-3 py-1.5 rounded-lg border border-gray-700"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </button>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold font-lexend text-white">
                {brandName} — {documentData.title}
              </h1>

              <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-400">
                <span>
                  Effective Date: <strong className="text-gray-200">{documentData.effectiveDate}</strong>
                </span>
                <span>
                  Last Updated: <strong className="text-gray-200">{documentData.lastUpdated}</strong>
                </span>
                <span>
                  Website: <strong className="text-gray-200">{websiteUrl}</strong>
                </span>
              </div>
            </div>

            {topContent}

            {showSections && documentData.sections.map((sec) => (
              <section
                key={sec.number}
                id={`section-${sec.number}`}
                className="bg-gray-900/50 border border-gray-800/80 rounded-2xl p-5 sm:p-6 scroll-mt-24"
              >
                <div className="flex items-baseline gap-2.5 mb-3">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#FF725E]/15 text-[#FF8675] border border-[#FF725E]/25">
                    {sec.number}
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold font-lexend text-white">
                    {sec.heading}
                  </h2>
                </div>

                <div className="space-y-3 text-sm text-gray-300 leading-relaxed">
                  {sec.paragraphs?.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}

                  {sec.bullets?.length > 0 && (
                    <ul className="space-y-1.5 pl-4 border-l-2 border-[#FF725E]/40 my-3">
                      {sec.bullets.map((b, idx) => (
                        <li key={idx} className="text-gray-300">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}

                  {sec.trailing?.map((p, idx) => (
                    <p key={`tr-${idx}`}>{p}</p>
                  ))}
                </div>
              </section>
            ))}

            <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-5 text-xs text-gray-400 leading-relaxed">
              {documentData.acknowledgment}
            </div>
          </article>
        </div>
      </main>
    </div>
  );
}
