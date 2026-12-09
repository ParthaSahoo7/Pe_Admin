import { useOutletContext } from 'react-router-dom';
import MediaUpload from './MediaUpload';
import Playlist from './Playlist';
import Radio from './Radio';
import MediaManagement from './MediaManagement';
import FeaturedBillboard from '../pages/FeaturedBillboard';
import Albums from '../pages/Albums';

export default function MediaContent() {
  const context = useOutletContext();
  const activeSubTab = context?.activeSubTab || 'Upload'; // Fallback to 'Upload' if context is undefined
  const setActiveSubTab = context?.setActiveSubTab || (() => {}); // Fallback to no-op function

  switch (activeSubTab) {
    case 'Upload':
      return <MediaUpload />;
    case 'Albums':
      return <Albums />;
    case 'Playlist':
      return <MediaManagement onTabChange={setActiveSubTab} />;
    case 'Radio':
      return <Radio onTabChange={setActiveSubTab} />;
    case 'Billboard':
    case 'Hero Carousel':
    case 'Hero Carousel (Billboard)':
    case 'Featured':
      return <FeaturedBillboard onTabChange={setActiveSubTab} />;
    default:
      return <MediaUpload />; // Fallback to MediaUpload
  }
}