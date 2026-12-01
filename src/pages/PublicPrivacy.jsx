import React from 'react';
import PublicLegalLayout from '../components/PublicLegalLayout';
import { PRIVACY_POLICY } from '../data/legalDocuments';

export default function PublicPrivacy() {
  return <PublicLegalLayout activePage="privacy" documentData={PRIVACY_POLICY} />;
}
