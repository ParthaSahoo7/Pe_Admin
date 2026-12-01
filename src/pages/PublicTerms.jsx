import React from 'react';
import PublicLegalLayout from '../components/PublicLegalLayout';
import { TERMS_OF_SERVICE } from '../data/legalDocuments';

export default function PublicTerms() {
  return <PublicLegalLayout activePage="terms" documentData={TERMS_OF_SERVICE} />;
}
