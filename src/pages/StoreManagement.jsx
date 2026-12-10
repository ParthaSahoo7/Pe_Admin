import React, { useState, useRef } from 'react';
import {
  Package,
  Plus,
  Edit,
  Trash2,
  Search,
  CheckCircle,
  Upload,
  Star,
  DollarSign,
  AlertTriangle,
  ArrowLeft,
  Check,
  Eye,
  RefreshCw,
  Palette,
  Ruler,
  ImageIcon,
  Camera,
  Info,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Loader from '../components/Loader';
import ConfirmationModal from '../components/ConfirmationModal';
import ReviewModerationPanel from '../components/store/ReviewModerationPanel';
import ImageCropperModal from '../components/ImageCropperModal';
import {
  useGetProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetProductImagePresignedUrlMutation,
  useGetAdminArtistsQuery,
  useGetStoreSettingsQuery,
} from '../store/features/adminApi';

// Comprehensive color dictionary covering presets, common apparel colors, and seed names
const KNOWN_COLOR_MAP = {
  // Blacks & Darks
  black: { hex: '#111111', border: '#334155', text: '#FFFFFF', dark: true },
  'jet black': { hex: '#0A0A0A', border: '#334155', text: '#FFFFFF', dark: true },
  'matte black': { hex: '#1A1A1A', border: '#334155', text: '#FFFFFF', dark: true },
  'cyber black': { hex: '#0D0E12', border: '#334155', text: '#FFFFFF', dark: true },
  'carbon black': { hex: '#171717', border: '#334155', text: '#FFFFFF', dark: true },
  charcoal: { hex: '#333A42', border: '#4B5563', text: '#FFFFFF', dark: true },
  'washed charcoal': { hex: '#40454D', border: '#4B5563', text: '#FFFFFF', dark: true },

  // Whites & Creams
  white: { hex: '#FFFFFF', border: '#CBD5E1', text: '#111827', dark: false },
  'off-white': { hex: '#F8F6F0', border: '#CBD5E1', text: '#111827', dark: false },
  'vintage cream': { hex: '#F5EFEB', border: '#DDD4CA', text: '#111827', dark: false },
  cream: { hex: '#FFFDD0', border: '#E5DFB8', text: '#111827', dark: false },
  'metallic silver': { hex: '#CBD5E1', border: '#94A3B8', text: '#111827', dark: false },

  // Greys
  'heather grey': { hex: '#6B7280', border: '#4B5563', text: '#FFFFFF', dark: true },
  grey: { hex: '#6B7280', border: '#4B5563', text: '#FFFFFF', dark: true },
  gray: { hex: '#6B7280', border: '#4B5563', text: '#FFFFFF', dark: true },

  // Blues
  navy: { hex: '#1E293B', border: '#334155', text: '#FFFFFF', dark: true },
  'navy blue': { hex: '#1E293B', border: '#334155', text: '#FFFFFF', dark: true },
  'midnight navy': { hex: '#0F172A', border: '#334155', text: '#FFFFFF', dark: true },
  'royal blue': { hex: '#2563EB', border: '#3B82F6', text: '#FFFFFF', dark: true },
  blue: { hex: '#2563EB', border: '#3B82F6', text: '#FFFFFF', dark: true },
  cyan: { hex: '#06B6D4', border: '#0891B2', text: '#FFFFFF', dark: true },
  'cyan ice': { hex: '#A5F3FC', border: '#67E8F9', text: '#111827', dark: false },
  'cyan ice translucent': { hex: '#BAF7FB', border: '#67E8F9', text: '#111827', dark: false },

  // Reds
  red: { hex: '#991B1B', border: '#B91C1C', text: '#FFFFFF', dark: true },
  'crimson red': { hex: '#991B1B', border: '#B91C1C', text: '#FFFFFF', dark: true },
  crimson: { hex: '#991B1B', border: '#B91C1C', text: '#FFFFFF', dark: true },
  maroon: { hex: '#7F1D1D', border: '#991B1B', text: '#FFFFFF', dark: true },
  burgundy: { hex: '#831843', border: '#9D174D', text: '#FFFFFF', dark: true },

  // Greens
  green: { hex: '#14532D', border: '#166534', text: '#FFFFFF', dark: true },
  'forest green': { hex: '#14532D', border: '#166534', text: '#FFFFFF', dark: true },
  'forest pine': { hex: '#14462B', border: '#166534', text: '#FFFFFF', dark: true },
  'olive green': { hex: '#3F4A3C', border: '#53624F', text: '#FFFFFF', dark: true },
  olive: { hex: '#3F4A3C', border: '#53624F', text: '#FFFFFF', dark: true },
  sage: { hex: '#8A9A86', border: '#6F806B', text: '#111827', dark: false },

  // Earth / Tans / Yellows
  'sand / beige': { hex: '#D6C7B2', border: '#B8A68F', text: '#111827', dark: false },
  sand: { hex: '#D6C7B2', border: '#B8A68F', text: '#111827', dark: false },
  beige: { hex: '#D6C7B2', border: '#B8A68F', text: '#111827', dark: false },
  'earthy tan': { hex: '#C2A382', border: '#A68867', text: '#111827', dark: false },
  tan: { hex: '#D2B48C', border: '#B89B74', text: '#111827', dark: false },
  khaki: { hex: '#C3B091', border: '#A89678', text: '#111827', dark: false },
  orange: { hex: '#EA580C', border: '#F97316', text: '#FFFFFF', dark: true },
  'sunset orange': { hex: '#EA580C', border: '#F97316', text: '#FFFFFF', dark: true },
  gold: { hex: '#D97706', border: '#F59E0B', text: '#FFFFFF', dark: true },
  yellow: { hex: '#EAB308', border: '#FACC15', text: '#111827', dark: false },

  // Purples & Pinks
  purple: { hex: '#581C87', border: '#7E22CE', text: '#FFFFFF', dark: true },
  'retro purple': { hex: '#6B21A8', border: '#9333EA', text: '#FFFFFF', dark: true },
  'royal purple': { hex: '#581C87', border: '#7E22CE', text: '#FFFFFF', dark: true },
  'galaxy lavender marble': { hex: '#8B5CF6', border: '#A78BFA', text: '#FFFFFF', dark: true },
  lavender: { hex: '#C4B5FD', border: '#A78BFA', text: '#111827', dark: false },
  pink: { hex: '#EC4899', border: '#F472B6', text: '#FFFFFF', dark: true },
  'brushed steel': { hex: '#94A3B8', border: '#64748B', text: '#111827', dark: false },
  'holographic rainbow foil': { hex: '#E0E7FF', border: '#818CF8', text: '#111827', dark: false },
};

// Resolver helper to get color details for ANY name
const resolveColorDetails = (name) => {
  if (!name) return { name: 'Standard', hex: '#6B7280', border: '#4B5563', text: '#FFFFFF', dark: true };
  const lower = name.toLowerCase().trim();
  if (KNOWN_COLOR_MAP[lower]) {
    return { name, ...KNOWN_COLOR_MAP[lower] };
  }
  for (const [key, val] of Object.entries(KNOWN_COLOR_MAP)) {
    if (lower.includes(key) || key.includes(lower)) {
      return { name, ...val };
    }
  }
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = lower.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return {
    name,
    hex: `hsl(${h}, 60%, 45%)`,
    border: `hsl(${h}, 60%, 55%)`,
    text: '#FFFFFF',
    dark: true,
  };
};

// Pre-curated visual Coloured Tiles with authentic hex values and display names
const PRESET_COLOR_TILES = [
  { name: 'Black', hex: '#111111', border: '#334155', text: '#FFFFFF', dark: true },
  { name: 'White', hex: '#FFFFFF', border: '#CBD5E1', text: '#111827', dark: false },
  { name: 'Heather Grey', hex: '#6B7280', border: '#4B5563', text: '#FFFFFF', dark: true },
  { name: 'Charcoal', hex: '#333A42', border: '#4B5563', text: '#FFFFFF', dark: true },
  { name: 'Navy Blue', hex: '#1E293B', border: '#334155', text: '#FFFFFF', dark: true },
  { name: 'Royal Blue', hex: '#2563EB', border: '#3B82F6', text: '#FFFFFF', dark: true },
  { name: 'Crimson Red', hex: '#991B1B', border: '#B91C1C', text: '#FFFFFF', dark: true },
  { name: 'Forest Green', hex: '#14532D', border: '#166534', text: '#FFFFFF', dark: true },
  { name: 'Sand / Beige', hex: '#D6C7B2', border: '#B8A68F', text: '#111827', dark: false },
  { name: 'Sunset Orange', hex: '#EA580C', border: '#F97316', text: '#FFFFFF', dark: true },
  { name: 'Royal Purple', hex: '#581C87', border: '#7E22CE', text: '#FFFFFF', dark: true },
  { name: 'Olive Green', hex: '#3F4A3C', border: '#53624F', text: '#FFFFFF', dark: true },
];

const PRESET_PHOTO_LIBRARY = {
  Black: [
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1578768079052-aa76e520028b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
  ],
  White: [
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80',
  ],
  'Heather Grey': [
    'https://images.unsplash.com/photo-1578768079052-aa76e520028b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
  ],
  Charcoal: [
    'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1578768079052-aa76e520028b?auto=format&fit=crop&w=800&q=80',
  ],
  'Navy Blue': [
    'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
  ],
  'Royal Blue': [
    'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=800&q=80',
  ],
  'Crimson Red': [
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
  ],
  'Forest Green': [
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1578768079052-aa76e520028b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
  ],
  'Sand / Beige': [
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
  ],
  'Sunset Orange': [
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
  ],
  'Royal Purple': [
    'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
  ],
  'Olive Green': [
    'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1578768079052-aa76e520028b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=800&q=80',
  ],
};

const getDemoPhotosForColor = (colorName) => {
  if (!colorName) return PRESET_PHOTO_LIBRARY['Black'];
  const lower = colorName.toLowerCase().trim();
  for (const [key, photos] of Object.entries(PRESET_PHOTO_LIBRARY)) {
    if (lower === key.toLowerCase() || lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
      return photos;
    }
  }
  if (lower.includes('black') || lower.includes('dark') || lower.includes('carbon')) return PRESET_PHOTO_LIBRARY['Black'];
  if (lower.includes('white') || lower.includes('cream') || lower.includes('silver')) return PRESET_PHOTO_LIBRARY['White'];
  if (lower.includes('grey') || lower.includes('gray') || lower.includes('charcoal')) return PRESET_PHOTO_LIBRARY['Heather Grey'];
  if (lower.includes('blue') || lower.includes('navy') || lower.includes('cyan')) return PRESET_PHOTO_LIBRARY['Navy Blue'];
  if (lower.includes('red') || lower.includes('crimson') || lower.includes('maroon')) return PRESET_PHOTO_LIBRARY['Crimson Red'];
  if (lower.includes('green') || lower.includes('pine') || lower.includes('olive')) return PRESET_PHOTO_LIBRARY['Forest Green'];
  if (lower.includes('purple') || lower.includes('lavender')) return PRESET_PHOTO_LIBRARY['Royal Purple'];
  if (lower.includes('orange') || lower.includes('gold')) return PRESET_PHOTO_LIBRARY['Sunset Orange'];
  if (lower.includes('tan') || lower.includes('sand') || lower.includes('beige')) return PRESET_PHOTO_LIBRARY['Sand / Beige'];
  return PRESET_PHOTO_LIBRARY['Black'];
};

const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', 'One Size'];

const CATEGORIES = [
  { value: 'Apparel', label: 'Apparel', icon: '👕', desc: 'T-Shirts, Hoodies, Outerwear' },
  { value: 'Vinyl', label: 'Vinyl / CD', icon: '💿', desc: 'Records, Audio Media, Limited Pressings' },
  { value: 'Accessories', label: 'Accessories', icon: '🧢', desc: 'Caps, Bags, Cases, Jewellery' },
  { value: 'Merchandise', label: 'Merchandise', icon: '📦', desc: 'Posters, Drinkware, Collectibles' },
];

// Photo angle slot descriptions
const PHOTO_SLOTS = [
  { id: 0, title: 'Photo 1 (Front / Main)', subtitle: 'Catalog Cover Shot', required: true },
  { id: 1, title: 'Photo 2 (Back Angle)', subtitle: 'Reverse Side View', required: true },
  { id: 2, title: 'Photo 3 (Side / Detail)', subtitle: 'Profile & Stitching', required: true },
  { id: 3, title: 'Photo 4 (Model / Fit)', subtitle: 'Worn on Body', required: false },
  { id: 4, title: 'Photo 5 (Tags / Fabric)', subtitle: 'Texture Close-up', required: false },
];

const StoreManagement = () => {
  const { data: products, isLoading, error } = useGetProductsQuery();
  const { data: artistsData } = useGetAdminArtistsQuery();
  const { data: storeSettings } = useGetStoreSettingsQuery();
  const lowStockThreshold = Math.max(0, Number(storeSettings?.lowStockThreshold ?? 5));
  const artists = Array.isArray(artistsData) ? artistsData : artistsData?.artists || [];

  const [storeTab, setStoreTab] = useState('catalog'); // 'catalog' | 'reviews'

  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();
  const [getProductImagePresignedUrl] = useGetProductImagePresignedUrlMutation();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [artistFilter, setArtistFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('All');

  // Full page view modes: 'list' | 'create' | 'edit'
  const [viewMode, setViewMode] = useState('list');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);

  const fileInputRef = useRef(null);
  const singleSlotFileInputRef = useRef(null);
  const [slotIndexToUpload, setSlotIndexToUpload] = useState(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [pendingProductCrop, setPendingProductCrop] = useState(null);
  const [customSizeInput, setCustomSizeInput] = useState('');

  // Custom Color State
  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#FF725E');
  const [customImageUrlInput, setCustomImageUrlInput] = useState('');

  // Active color tab for uploading & managing its 3-5 photos
  const [activeColorTab, setActiveColorTab] = useState('Black');
  const [activePreviewPhotoIdx, setActivePreviewPhotoIdx] = useState(0);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: 29.99,
    compareAtPrice: '',
    stock: 50,
    category: 'Apparel',
    artist: '',
    sizeGuide: 'Unisex standard fit. Size up for relaxed oversized look.',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Black', 'Heather Grey'],
    colorImages: {
      Black: [
        'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1578768079052-aa76e520028b?auto=format&fit=crop&w=800&q=80',
      ],
      'Heather Grey': [
        'https://images.unsplash.com/photo-1578768079052-aa76e520028b?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
      ],
    },
    images: ['https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80'],
    isFeatured: false,
    isActive: true,
  });

  // Safe color photos lookup (case-insensitive and trimmed)
  const getColorPhotos = (colorName) => {
    if (!colorName || !formData.colorImages) return [];
    if (Array.isArray(formData.colorImages[colorName])) {
      return formData.colorImages[colorName];
    }
    const target = colorName.trim().toLowerCase();
    const matchedKey = Object.keys(formData.colorImages).find(
      (k) => k.trim().toLowerCase() === target
    );
    if (matchedKey && Array.isArray(formData.colorImages[matchedKey])) {
      return formData.colorImages[matchedKey];
    }
    return [];
  };

  const handleOpenCreate = () => {
    setFormData({
      name: '',
      description: '',
      price: 29.99,
      compareAtPrice: '',
      stock: 50,
      category: 'Apparel',
      artist: '',
      sizeGuide: 'Unisex standard fit. Size up for relaxed oversized look.',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Black', 'Heather Grey'],
      colorImages: {
        Black: [
          'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1578768079052-aa76e520028b?auto=format&fit=crop&w=800&q=80',
        ],
        'Heather Grey': [
          'https://images.unsplash.com/photo-1578768079052-aa76e520028b?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
        ],
      },
      images: ['https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80'],
      isFeatured: false,
      isActive: true,
    });
    setCustomSizeInput('');
    setCustomColorName('');
    setCustomImageUrlInput('');
    setActiveColorTab('Black');
    setActivePreviewPhotoIdx(0);
    setSelectedProduct(null);
    setViewMode('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEdit = (prod) => {
    setSelectedProduct(prod);
    const initialColors =
      Array.isArray(prod.colors) && prod.colors.length > 0
        ? prod.colors.map((c) => String(c).trim()).filter(Boolean)
        : ['Black'];

    // Normalize colorImages into { [color]: string[] }
    const normalizedColorImages = {};
    if (prod.colorImages && typeof prod.colorImages === 'object') {
      for (const [col, val] of Object.entries(prod.colorImages)) {
        if (Array.isArray(val)) {
          normalizedColorImages[col] = [...val];
        } else if (typeof val === 'string' && val) {
          normalizedColorImages[col] = [val];
        }
      }
    }

    const prodImages =
      Array.isArray(prod.images) && prod.images.length > 0
        ? prod.images
        : ['https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80'];

    // If first active color has no photos, attach prod.images
    if (initialColors[0] && (!normalizedColorImages[initialColors[0]] || normalizedColorImages[initialColors[0]].length === 0)) {
      normalizedColorImages[initialColors[0]] = [...prodImages];
    }

    setFormData({
      name: prod.name || '',
      description: prod.description || '',
      price: prod.price ?? 29.99,
      compareAtPrice: prod.compareAtPrice || '',
      stock: prod.stock ?? 0,
      category: prod.category || 'Apparel',
      artist: prod.artist?._id || (typeof prod.artist === 'string' ? prod.artist : ''),
      sizeGuide: prod.sizeGuide || '',
      sizes: Array.isArray(prod.sizes) && prod.sizes.length > 0 ? [...prod.sizes] : ['S', 'M', 'L', 'XL'],
      colors: initialColors,
      colorImages: normalizedColorImages,
      images: prodImages,
      isFeatured: Boolean(prod.isFeatured),
      isActive: prod.isActive ?? true,
    });
    setCustomSizeInput('');
    setCustomColorName('');
    setCustomImageUrlInput('');
    setActiveColorTab(initialColors[0] || 'Black');
    setActivePreviewPhotoIdx(0);
    setViewMode('edit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseEditor = () => {
    setViewMode('list');
    setSelectedProduct(null);
  };

  // Size toggling logic
  const toggleSize = (size) => {
    setFormData((prev) => {
      const exists = prev.sizes.includes(size);
      const nextSizes = exists ? prev.sizes.filter((s) => s !== size) : [...prev.sizes, size];
      return { ...prev, sizes: nextSizes };
    });
  };

  const handleAddCustomSize = (e) => {
    e?.preventDefault();
    const val = customSizeInput.trim().toUpperCase();
    if (!val) return;
    if (formData.sizes.includes(val)) {
      toast.info(`Size ${val} is already added.`);
      setCustomSizeInput('');
      return;
    }
    setFormData((prev) => ({ ...prev, sizes: [...prev.sizes, val] }));
    setCustomSizeInput('');
  };

  // Add a new colorway (either preset or custom)
  const addColorway = (colorName) => {
    const trimmed = colorName.trim();
    if (!trimmed) return;
    setFormData((prev) => {
      const exists = prev.colors.some(
        (c) => c.trim().toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) {
        setActiveColorTab(trimmed);
        setActivePreviewPhotoIdx(0);
        return prev;
      }
      const nextColors = [...prev.colors, trimmed];
      const nextColorImages = { ...prev.colorImages };
      if (!nextColorImages[trimmed] || nextColorImages[trimmed].length === 0) {
        nextColorImages[trimmed] = getDemoPhotosForColor(trimmed) || [];
      }
      setActiveColorTab(trimmed);
      setActivePreviewPhotoIdx(0);
      return { ...prev, colors: nextColors, colorImages: nextColorImages };
    });
    toast.success(`Colorway "${trimmed}" activated! You can now manage its photos.`);
  };

  // Remove a colorway
  const removeColorway = (colorName) => {
    const trimmed = colorName.trim();
    setFormData((prev) => {
      if (prev.colors.length <= 1) {
        toast.warning('Product must have at least one active colorway.');
        return prev;
      }
      const nextColors = prev.colors.filter(
        (c) => c.trim().toLowerCase() !== trimmed.toLowerCase()
      );
      const nextColorImages = { ...prev.colorImages };
      delete nextColorImages[trimmed];

      for (const key of Object.keys(nextColorImages)) {
        if (key.trim().toLowerCase() === trimmed.toLowerCase()) {
          delete nextColorImages[key];
        }
      }

      if (activeColorTab.trim().toLowerCase() === trimmed.toLowerCase()) {
        setActiveColorTab(nextColors[0]);
        setActivePreviewPhotoIdx(0);
      }
      return { ...prev, colors: nextColors, colorImages: nextColorImages };
    });
    toast.info(`Colorway "${trimmed}" removed.`);
  };

  const handleAddCustomColor = (e) => {
    e?.preventDefault();
    const name = customColorName.trim();
    if (!name) {
      toast.warning('Please enter a color name.');
      return;
    }
    if (formData.colors.some((c) => c.trim().toLowerCase() === name.toLowerCase())) {
      toast.info(`Color "${name}" is already active.`);
      setActiveColorTab(name);
      setCustomColorName('');
      return;
    }
    addColorway(name);
    setCustomColorName('');
  };

  // Helper promise for FileReader fallback
  const readAsDataUrlPromise = (file) =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.readAsDataURL(file);
    });

  // Uploading 3-5 photos for the ACTIVE color (opens cropper batch)
  const handleUploadPhotosForActiveColor = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const validFiles = files.filter((f) => f.type.startsWith('image/'));
    if (!validFiles.length) {
      toast.error('Please select valid JPG, PNG, or WebP image files.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setPendingProductCrop({
      mode: 'batch',
      files: validFiles,
      slotIndex: null,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadCroppedBatchForActiveColor = async (croppedFiles) => {
    if (!croppedFiles?.length) return;
    setIsUploadingImage(true);
    let uploadedUrls = [];

    for (const file of croppedFiles) {
      try {
        const presignedRes = await getProductImagePresignedUrl({
          filename: file.name,
          contentType: file.type,
        }).unwrap();

        const { presignedUrl, publicUrl } = presignedRes.data || presignedRes;

        const uploadRes = await fetch(presignedUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });

        if (uploadRes.ok) {
          uploadedUrls.push(publicUrl);
        } else {
          const fallbackDataUrl = await readAsDataUrlPromise(file);
          uploadedUrls.push(fallbackDataUrl);
        }
      } catch (err) {
        console.warn('Presigned upload failed, using local preview data:', err);
        const fallbackDataUrl = await readAsDataUrlPromise(file);
        uploadedUrls.push(fallbackDataUrl);
      }
    }

    setIsUploadingImage(false);
    if (uploadedUrls.length > 0) {
      setFormData((prev) => {
        const currentPhotos = getColorPhotos(activeColorTab);
        const updatedColorPhotos = [...currentPhotos, ...uploadedUrls];
        return {
          ...prev,
          colorImages: {
            ...prev.colorImages,
            [activeColorTab]: updatedColorPhotos,
          },
        };
      });
      toast.success(`${uploadedUrls.length} photo(s) added to ${activeColorTab}!`);
    }
  };

  // Upload single photo for a specific slot index (0 to 4)
  const handleUploadSingleSlot = (e) => {
    const file = e.target.files?.[0];
    if (!file || slotIndexToUpload === null) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid JPG, PNG, or WebP image.');
      if (singleSlotFileInputRef.current) singleSlotFileInputRef.current.value = '';
      return;
    }

    setPendingProductCrop({
      mode: 'single',
      files: [file],
      slotIndex: slotIndexToUpload,
    });
    if (singleSlotFileInputRef.current) singleSlotFileInputRef.current.value = '';
  };

  const uploadCroppedSingleSlot = async (file, targetSlot) => {
    if (!file || targetSlot === null || targetSlot === undefined) return;
    setIsUploadingImage(true);
    let finalUrl = '';

    try {
      const presignedRes = await getProductImagePresignedUrl({
        filename: file.name,
        contentType: file.type,
      }).unwrap();
      const { presignedUrl, publicUrl } = presignedRes.data || presignedRes;
      const uploadRes = await fetch(presignedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (uploadRes.ok) {
        finalUrl = publicUrl;
      } else {
        finalUrl = await readAsDataUrlPromise(file);
      }
    } catch {
      finalUrl = await readAsDataUrlPromise(file);
    }

    setIsUploadingImage(false);

    if (finalUrl) {
      setFormData((prev) => {
        const currentList = [...getColorPhotos(activeColorTab)];
        if (targetSlot < currentList.length) {
          currentList[targetSlot] = finalUrl;
        } else {
          currentList.push(finalUrl);
        }
        return {
          ...prev,
          colorImages: {
            ...prev.colorImages,
            [activeColorTab]: currentList,
          },
        };
      });
      toast.success(`Photo saved for ${activeColorTab} slot ${targetSlot + 1}!`);
    }
    setSlotIndexToUpload(null);
  };

  // Add photo via direct URL for active color
  const handleAddUrlPhotoForActiveColor = (e) => {
    e?.preventDefault();
    const url = customImageUrlInput.trim();
    if (!url) return;
    setFormData((prev) => {
      const currentList = getColorPhotos(activeColorTab);
      if (currentList.includes(url)) {
        toast.info('This photo URL is already added.');
        return prev;
      }
      return {
        ...prev,
        colorImages: {
          ...prev.colorImages,
          [activeColorTab]: [...currentList, url],
        },
      };
    });
    setCustomImageUrlInput('');
    toast.success(`Photo added for ${activeColorTab}.`);
  };

  // Delete a photo from the active color's gallery
  const handleRemovePhotoFromActiveColor = (photoIdx) => {
    setFormData((prev) => {
      const currentList = getColorPhotos(activeColorTab);
      const updatedList = currentList.filter((_, i) => i !== photoIdx);
      return {
        ...prev,
        colorImages: {
          ...prev.colorImages,
          [activeColorTab]: updatedList,
        },
      };
    });
    if (activePreviewPhotoIdx >= photoIdx && activePreviewPhotoIdx > 0) {
      setActivePreviewPhotoIdx(activePreviewPhotoIdx - 1);
    }
  };

  // Set as primary/cover photo for this colorway
  const handleSetPrimaryForActiveColor = (photoIdx) => {
    if (photoIdx === 0) return;
    setFormData((prev) => {
      const currentList = [...getColorPhotos(activeColorTab)];
      const [chosen] = currentList.splice(photoIdx, 1);
      currentList.unshift(chosen);
      return {
        ...prev,
        colorImages: {
          ...prev.colorImages,
          [activeColorTab]: currentList,
        },
      };
    });
    setActivePreviewPhotoIdx(0);
    toast.info(`Cover photo for ${activeColorTab} updated.`);
  };

  // Load preset 3-4 photos for active colorway
  const handleLoadPresetsForActiveColor = () => {
    const presetPhotos = getDemoPhotosForColor(activeColorTab);
    setFormData((prev) => ({
      ...prev,
      colorImages: {
        ...prev.colorImages,
        [activeColorTab]: [...presetPhotos],
      },
    }));
    setActivePreviewPhotoIdx(0);
    toast.success(`Loaded 3–4 high-resolution demo photos for ${activeColorTab}!`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.description.trim()) {
      toast.error('Product title and description are required.');
      return;
    }

    // Assemble all images across colors for general catalog display
    const aggregatedImages = [];
    for (const color of formData.colors) {
      const list = getColorPhotos(color);
      for (const img of list) {
        if (!aggregatedImages.includes(img)) aggregatedImages.push(img);
      }
    }
    if (aggregatedImages.length === 0 && formData.images.length > 0) {
      aggregatedImages.push(...formData.images);
    }

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      price: Number(formData.price),
      compareAtPrice: formData.compareAtPrice ? Number(formData.compareAtPrice) : undefined,
      stock: parseInt(formData.stock, 10),
      category: formData.category,
      artist: formData.artist || null,
      sizeGuide: formData.sizeGuide.trim(),
      sizes: formData.sizes,
      colors: formData.colors,
      images: aggregatedImages,
      colorImages: formData.colorImages,
      isFeatured: formData.isFeatured,
      isActive: formData.isActive,
    };

    try {
      if (viewMode === 'create') {
        await createProduct(payload).unwrap();
        toast.success('Product added to merchandise catalog successfully!');
      } else {
        await updateProduct({
          id: selectedProduct._id,
          updatedAt: selectedProduct.updatedAt,
          ...payload,
        }).unwrap();
        toast.success('Product updated successfully!');
      }
      handleCloseEditor();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to save product');
    }
  };

  const handleToggleActive = async (prod) => {
    try {
      await updateProduct({
        id: prod._id,
        updatedAt: prod.updatedAt,
        isActive: !prod.isActive,
      }).unwrap();
      toast.success(`Product ${!prod.isActive ? 'listed' : 'unlisted'} successfully`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update product state');
    }
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;
    try {
      await deleteProduct(productToDelete._id).unwrap();
      toast.success('Product removed from merchandise catalog.');
      setProductToDelete(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete product');
    }
  };

  const productList = Array.isArray(products) ? products : products?.data || [];

  // Filter products for the list table
  const filteredProducts = productList.filter((prod) => {
    const matchesSearch =
      prod.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prod.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prod.artist?.name?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'All' || prod.category === categoryFilter;

    const matchesArtist =
      artistFilter === 'All' ||
      (artistFilter === 'none' && !prod.artist) ||
      prod.artist?._id === artistFilter ||
      prod.artist === artistFilter;

    const matchesStock =
      stockFilter === 'All' ||
      (stockFilter === 'in_stock' && prod.stock > 0) ||
      (stockFilter === 'low_stock' && prod.stock > 0 && prod.stock <= lowStockThreshold) ||
      (stockFilter === 'out_of_stock' && prod.stock <= 0);

    return matchesSearch && matchesCategory && matchesArtist && matchesStock;
  });

  // Calculate KPIs
  const totalProductsCount = productList.length;
  const activeProductsCount = productList.filter((p) => p.isActive !== false).length;
  const outOfStockCount = productList.filter((p) => p.stock <= 0).length;
  const lowStockCount = productList.filter((p) => p.stock > 0 && p.stock <= lowStockThreshold).length;
  const totalInventoryValue = productList.reduce(
    (acc, p) => acc + (Number(p.price) || 0) * (p.stock || 0),
    0
  );

  const discountPercent =
    formData.compareAtPrice && Number(formData.compareAtPrice) > Number(formData.price)
      ? Math.round(
          ((Number(formData.compareAtPrice) - Number(formData.price)) /
            Number(formData.compareAtPrice)) *
            100
        )
      : 0;

  // Active photos for current color tab in editor
  const activeColorPhotos = getColorPhotos(activeColorTab);

  // Active photos for Mobile Preview based on preview color
  const mobilePreviewPhotos =
    activeColorPhotos.length > 0 ? activeColorPhotos : formData.images;

  // Build the complete list of displayed tiles:
  // 1. All currently active colors in formData.colors (rendered prominently as active tiles)
  // 2. All PRESET_COLOR_TILES that are not currently active (shown as available presets to add)
  const activeTileList = formData.colors.map((colorName) => {
    const resolved = resolveColorDetails(colorName);
    return {
      ...resolved,
      name: colorName,
      isActive: true,
    };
  });

  const inactivePresetTiles = PRESET_COLOR_TILES.filter(
    (preset) => !formData.colors.some((c) => c.trim().toLowerCase() === preset.name.trim().toLowerCase())
  ).map((preset) => ({
    ...preset,
    isActive: false,
  }));

  // -------------------------------------------------------------
  // FULL PAGE PRODUCT EDITOR VIEW (ADD / EDIT PRODUCT)
  // -------------------------------------------------------------
  if (viewMode === 'create' || viewMode === 'edit') {
    return (
      <div className="min-h-screen bg-[#070A0F] text-white p-4 sm:p-6 lg:p-8">
        {/* Top Sticky Header */}
        <div className="sticky top-0 z-40 bg-[#070A0F]/95 backdrop-blur-md pb-4 pt-2 border-b border-gray-800/80 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-w-7xl mx-auto">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleCloseEditor}
                className="p-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white transition-all flex items-center gap-2 group shadow-sm"
                title="Back to Catalog"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                <span className="text-xs font-semibold hidden sm:inline">Back to Products</span>
              </button>

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500">Store Catalog</span>
                  <span className="text-xs text-gray-600">/</span>
                  <span className="text-xs font-semibold text-[#FF725E]">
                    {viewMode === 'create' ? 'Add Merchandise' : 'Edit Product'}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold font-lexend text-white">
                  {viewMode === 'create' ? 'Create New Merchandise' : formData.name || 'Edit Product'}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCloseEditor}
                className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white text-xs font-semibold transition-colors"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isCreating || isUpdating || isUploadingImage}
                className="px-6 py-2.5 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-bold shadow-lg shadow-[#FF725E]/25 flex items-center gap-2 transition-all disabled:opacity-50"
              >
                {isCreating || isUpdating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Product...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{viewMode === 'create' ? 'Publish to Store' : 'Save Changes'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Hidden inputs for single slot file uploads */}
        <input
          type="file"
          ref={singleSlotFileInputRef}
          accept="image/jpeg,image/png,image/webp"
          onChange={handleUploadSingleSlot}
          className="hidden"
        />

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="max-w-7xl mx-auto space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Form Configuration (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              {/* Card 1: Basic Information */}
              <div className="bg-[#0D131F] border border-gray-800/80 rounded-2xl p-6 sm:p-7 shadow-xl space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-gray-800/60">
                  <div className="w-8 h-8 rounded-lg bg-[#FF725E]/10 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E]">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white font-lexend">1. Product Information</h2>
                    <p className="text-xs text-gray-400">Name, category, description, and artist ownership</p>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-xs font-semibold mb-2">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Celestial Tour Heavyweight Hoodie"
                    className="w-full bg-[#131B2A] border border-gray-800 rounded-xl px-4 py-3 text-white text-sm font-medium focus:outline-none focus:border-[#FF725E] transition-colors"
                  />
                </div>

                {/* Artist & Category Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-300 text-xs font-semibold mb-2">
                      Associated Artist
                    </label>
                    <select
                      value={formData.artist}
                      onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
                      className="w-full bg-[#131B2A] border border-gray-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#FF725E] cursor-pointer"
                    >
                      <option value="">Music Collision Radio Official (No Artist Link)</option>
                      {artists.map((art) => (
                        <option key={art._id} value={art._id}>
                          {art.name} ({art.primaryGenre || 'Artist'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-300 text-xs font-semibold mb-2">
                      Category *
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full bg-[#131B2A] border border-gray-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#FF725E] cursor-pointer"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.icon} {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-xs font-semibold mb-2">
                    Product Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe material, fabric weight, screen printing technique, fit guidelines, and packaging..."
                    className="w-full bg-[#131B2A] border border-gray-800 rounded-xl p-4 text-white text-sm focus:outline-none focus:border-[#FF725E] transition-colors leading-relaxed"
                  />
                </div>
              </div>

              {/* Card 2: Pricing & Inventory */}
              <div className="bg-[#0D131F] border border-gray-800/80 rounded-2xl p-6 sm:p-7 shadow-xl space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-gray-800/60">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white font-lexend">2. Pricing & Stock</h2>
                    <p className="text-xs text-gray-400">Retail price, compare-at MSRP and available inventory</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-gray-300 text-xs font-semibold mb-2">
                      Retail Price (USD) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-bold">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-[#131B2A] border border-gray-800 rounded-xl pl-8 pr-4 py-3 text-white text-sm font-bold focus:outline-none focus:border-[#FF725E]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-gray-300 text-xs font-semibold">
                        MSRP Price (Optional)
                      </label>
                      {discountPercent > 0 && (
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-full">
                          SAVE {discountPercent}%
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-bold">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="e.g. 45.00"
                        value={formData.compareAtPrice}
                        onChange={(e) => setFormData({ ...formData, compareAtPrice: e.target.value })}
                        className="w-full bg-[#131B2A] border border-gray-800 rounded-xl pl-8 pr-4 py-3 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-300 text-xs font-semibold mb-2">
                      Units in Stock *
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={formData.stock}
                      onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value, 10) || 0 })}
                      className="w-full bg-[#131B2A] border border-gray-800 rounded-xl px-4 py-3 text-white text-sm font-bold focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                </div>

                {/* Status Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#131B2A] border border-gray-800 cursor-pointer hover:border-gray-700 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-4 h-4 rounded text-[#FF725E] focus:ring-[#FF725E] border-gray-700 bg-gray-900 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-white block">Active in Store</span>
                      <span className="text-[11px] text-gray-400">Visible and buyable on mobile</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#131B2A] border border-gray-800 cursor-pointer hover:border-gray-700 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.isFeatured}
                      onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                      className="w-4 h-4 rounded text-[#FF725E] focus:ring-[#FF725E] border-gray-700 bg-gray-900 cursor-pointer"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white">Featured Drop</span>
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      </div>
                      <span className="text-[11px] text-gray-400">Highlighted in top showcase banner</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Card 3: Sizing Buttons */}
              <div className="bg-[#0D131F] border border-gray-800/80 rounded-2xl p-6 sm:p-7 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-800/60">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                      <Ruler className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white font-lexend">3. Available Sizes</h2>
                      <p className="text-xs text-gray-400">Click button tiles to toggle sizes on/off</p>
                    </div>
                  </div>

                  <span className="text-xs text-gray-400 font-medium">
                    {formData.sizes.length} selected
                  </span>
                </div>

                {/* Size Button Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
                  {STANDARD_SIZES.map((size) => {
                    const isSelected = formData.sizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => toggleSize(size)}
                        className={`h-11 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                          isSelected
                            ? 'bg-[#FF725E] border-[#FF725E] text-white shadow-md shadow-[#FF725E]/20 scale-[1.02]'
                            : 'bg-[#131B2A] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        <span>{size}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Add Custom Sizing */}
                <div className="flex gap-2 pt-2">
                  <input
                    type="text"
                    placeholder="Custom size (e.g. 4XL, 12-Inch Vinyl, 32x30)..."
                    value={customSizeInput}
                    onChange={(e) => setCustomSizeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSize();
                      }
                    }}
                    className="flex-1 bg-[#131B2A] border border-gray-800 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSize}
                    className="px-3.5 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Visual Coloured Tiles & 3-5 Photos Studio (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              {/* Card 4: Visual Coloured Tiles */}
              <div className="bg-[#0D131F] border border-gray-800/80 rounded-2xl p-6 shadow-xl space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-gray-800/60">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400">
                      <Palette className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white font-lexend">4. Coloured Tiles</h2>
                      <p className="text-xs text-gray-400">Active colorways are enabled on mobile</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#FF725E] bg-[#FF725E]/10 px-2.5 py-1 rounded-full border border-[#FF725E]/20">
                    {formData.colors.length} active
                  </span>
                </div>

                {/* Active Colorways Grid */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                      Active Colorways ({formData.colors.length})
                    </span>
                    <span className="text-[11px] text-gray-500">
                      Click any tile to edit its photos below
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeTileList.map((tile) => {
                      const isCurrentlyActiveTab =
                        activeColorTab.trim().toLowerCase() === tile.name.trim().toLowerCase();
                      const photoCount = getColorPhotos(tile.name).length;

                      return (
                        <div
                          key={tile.name}
                          onClick={() => {
                            setActiveColorTab(tile.name);
                            setActivePreviewPhotoIdx(0);
                          }}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer relative ${
                            isCurrentlyActiveTab
                              ? 'bg-[#182338] border-[#FF725E] shadow-md ring-2 ring-[#FF725E]/40'
                              : 'bg-[#131B2A] border-[#FF725E]/50 hover:border-[#FF725E]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {/* Color Swatch Tile */}
                              <div
                                className="w-7 h-7 rounded-lg border shadow-sm flex items-center justify-center flex-shrink-0"
                                style={{ backgroundColor: tile.hex, borderColor: tile.border }}
                              >
                                <Check
                                  className="w-3.5 h-3.5 stroke-[3]"
                                  style={{ color: tile.text }}
                                />
                              </div>
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-white block truncate">{tile.name}</span>
                                <span className="text-[10px] text-gray-500 font-mono">{tile.hex}</span>
                              </div>
                            </div>

                            {/* Remove button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeColorway(tile.name);
                              }}
                              className="p-1.5 rounded-lg hover:bg-rose-950/60 text-gray-400 hover:text-rose-400 transition-colors flex-shrink-0"
                              title={`Remove ${tile.name}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-gray-800/60">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                photoCount >= 3
                                  ? 'bg-emerald-950/80 border border-emerald-700/60 text-emerald-400'
                                  : photoCount > 0
                                  ? 'bg-amber-950/80 border border-amber-700/60 text-amber-400'
                                  : 'bg-rose-950/80 border border-rose-700/60 text-rose-400'
                              }`}
                            >
                              ● {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
                            </span>

                            {isCurrentlyActiveTab ? (
                              <span className="text-[10px] text-[#FF725E] font-bold flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#FF725E] animate-pulse" />
                                <span>Editing Photos</span>
                              </span>
                            ) : (
                              <span className="text-[10px] text-gray-400 font-medium hover:text-white flex items-center gap-0.5">
                                <span>Manage</span>
                                <ChevronRight className="w-3 h-3 text-[#FF725E]" />
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Inactive Preset Tiles (Available to Add) */}
                {inactivePresetTiles.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-gray-800/60">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                      More Preset Colors (Click to Add)
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {inactivePresetTiles.map((tile) => (
                        <button
                          key={tile.name}
                          type="button"
                          onClick={() => addColorway(tile.name)}
                          className="p-2.5 rounded-xl border border-gray-800/80 bg-[#131B2A]/40 hover:bg-[#131B2A] hover:border-gray-700 transition-all text-left flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className="w-5 h-5 rounded-md border flex-shrink-0"
                              style={{ backgroundColor: tile.hex, borderColor: tile.border }}
                            />
                            <span className="text-xs font-semibold text-gray-300 group-hover:text-white truncate">
                              {tile.name}
                            </span>
                          </div>
                          <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-[#FF725E] flex-shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Custom Coloured Tile Creator */}
                <div className="pt-3 border-t border-gray-800/60">
                  <p className="text-xs font-semibold text-gray-400 mb-2">Create Custom Coloured Tile:</p>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={customColorHex}
                      onChange={(e) => setCustomColorHex(e.target.value)}
                      className="w-10 h-10 rounded-xl bg-transparent border border-gray-800 cursor-pointer p-0.5 flex-shrink-0"
                      title="Pick hex color"
                    />
                    <input
                      type="text"
                      placeholder="Color name (e.g. Tie-Dye Blue, Lavender)..."
                      value={customColorName}
                      onChange={(e) => setCustomColorName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomColor();
                        }
                      }}
                      className="flex-1 bg-[#131B2A] border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomColor}
                      className="px-3.5 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Tile</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 5: Dedicated 3-5 Photos for Each Colorway */}
              <div className="bg-[#0D131F] border border-gray-800/80 rounded-2xl p-6 shadow-xl space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-gray-800/60">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#FF725E]" />
                    <div>
                      <h3 className="text-sm font-bold text-white font-lexend">
                        3 to 5 Photos for <span className="text-[#FF725E]">{activeColorTab}</span>
                      </h3>
                      <p className="text-[11px] text-gray-400">
                        Upload front, back, on-model fit, and detail photos for this colorway
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLoadPresetsForActiveColor}
                    className="text-[11px] text-[#FF725E] hover:underline font-semibold bg-[#FF725E]/10 px-2.5 py-1 rounded-lg border border-[#FF725E]/20"
                  >
                    + Load Demo Photos
                  </button>
                </div>

                {/* Color Selector Pills to Switch Active Color Tab */}
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {formData.colors.map((colorName) => {
                    const isActive = activeColorTab.trim().toLowerCase() === colorName.trim().toLowerCase();
                    const count = getColorPhotos(colorName).length;
                    const resolved = resolveColorDetails(colorName);

                    return (
                      <button
                        key={colorName}
                        type="button"
                        onClick={() => {
                          setActiveColorTab(colorName);
                          setActivePreviewPhotoIdx(0);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 flex-shrink-0 transition-all ${
                          isActive
                            ? 'bg-[#FF725E] text-white shadow-md shadow-[#FF725E]/20'
                            : 'bg-[#131B2A] border border-gray-800 text-gray-300 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/30"
                          style={{ backgroundColor: resolved.hex }}
                        />
                        <span>{colorName}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                            isActive ? 'bg-white/20' : 'bg-gray-800 text-gray-400'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Completeness Bar */}
                <div className="bg-[#131B2A] p-3 rounded-xl border border-gray-800/80">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-gray-300">
                      {activeColorTab} Gallery: <b className="text-white">{activeColorPhotos.length}</b> / 5 Photos
                    </span>
                    <span
                      className={`font-bold text-[10px] ${
                        activeColorPhotos.length >= 3 ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {activeColorPhotos.length >= 3 ? '✓ Recommended (3–5 Photos)' : '⚠️ Minimum 3 Recommended'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        activeColorPhotos.length >= 3 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min((activeColorPhotos.length / 5) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                {/* 5-Slot Photo Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {PHOTO_SLOTS.map((slot) => {
                    const photoUrl = activeColorPhotos[slot.id];
                    const isFilled = Boolean(photoUrl);

                    return (
                      <div
                        key={slot.id}
                        className={`rounded-xl border overflow-hidden flex flex-col justify-between ${
                          isFilled
                            ? 'bg-gray-900 border-gray-700 shadow-md'
                            : 'bg-[#131B2A]/60 border-dashed border-gray-800 hover:border-gray-700'
                        }`}
                      >
                        <div className="aspect-square relative overflow-hidden bg-black/40 group">
                          {isFilled ? (
                            <>
                              <img
                                src={photoUrl}
                                alt={`${activeColorTab} angle ${slot.id + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />

                              {/* Slot Tag */}
                              <div className="absolute top-1.5 left-1.5">
                                {slot.id === 0 ? (
                                  <span className="px-1.5 py-0.5 rounded bg-[#FF725E] text-white text-[9px] font-extrabold shadow">
                                    ★ Cover
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleSetPrimaryForActiveColor(slot.id)}
                                    className="px-1.5 py-0.5 rounded bg-black/80 hover:bg-black text-gray-300 text-[9px] font-semibold"
                                  >
                                    Set Cover
                                  </button>
                                )}
                              </div>

                              {/* Delete Action */}
                              <button
                                type="button"
                                onClick={() => handleRemovePhotoFromActiveColor(slot.id)}
                                className="absolute top-1.5 right-1.5 p-1 rounded bg-black/80 hover:bg-rose-900 text-gray-300 hover:text-white"
                                title="Remove photo"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSlotIndexToUpload(slot.id);
                                singleSlotFileInputRef.current?.click();
                              }}
                              className="w-full h-full flex flex-col items-center justify-center p-3 text-center cursor-pointer hover:bg-gray-800/30 transition-colors"
                            >
                              <div className="w-8 h-8 rounded-full bg-gray-800/80 flex items-center justify-center mb-1 text-gray-400 group-hover:text-white">
                                <Plus className="w-4 h-4" />
                              </div>
                              <span className="text-[11px] font-bold text-gray-300 block">
                                + Add Photo {slot.id + 1}
                              </span>
                              <span className="text-[9px] text-gray-500 block">{slot.subtitle}</span>
                            </button>
                          )}
                        </div>

                        <div className="p-1.5 bg-[#0B101A] border-t border-gray-800/60 text-center">
                          <span className="text-[10px] text-gray-400 font-medium truncate block">
                            {slot.title}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bulk Actions: Upload Multi-Photos & Add by URL */}
                <div className="pt-2 border-t border-gray-800/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400 font-medium">Quick Bulk Upload:</span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingImage}
                      className="px-3.5 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#FF725E]" />
                      <span>Upload All 3–5 Photos at Once</span>
                    </button>
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUploadPhotosForActiveColor}
                    className="hidden"
                  />

                  {isUploadingImage && (
                    <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl flex items-center justify-center gap-2 text-xs text-gray-300">
                      <Loader />
                      <span>Uploading to S3 merchandise bucket...</span>
                    </div>
                  )}

                  {/* Add by Direct Photo URL */}
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder={`Paste image URL for ${activeColorTab}...`}
                      value={customImageUrlInput}
                      onChange={(e) => setCustomImageUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddUrlPhotoForActiveColor();
                        }
                      }}
                      className="flex-1 bg-[#131B2A] border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                    />
                    <button
                      type="button"
                      onClick={handleAddUrlPhotoForActiveColor}
                      className="px-3.5 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-xs font-semibold"
                    >
                      + Add URL
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 6: Live Mobile Screen Preview */}
              <div className="bg-[#0D131F] border border-gray-800/80 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#FF725E]" />
                    <h3 className="text-sm font-bold text-white font-lexend">Live Mobile App Preview</h3>
                  </div>
                  <span className="text-[10px] text-gray-400">Tap color swatch to test photo swapping</span>
                </div>

                <div className="w-full max-w-[280px] mx-auto rounded-2xl bg-[#161F30] border border-[#26334D] overflow-hidden shadow-2xl">
                  {/* Hero Image */}
                  <div className="w-full h-48 bg-gray-900 relative">
                    <img
                      src={
                        mobilePreviewPhotos[activePreviewPhotoIdx] ||
                        mobilePreviewPhotos[0] ||
                        'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=400&q=80'
                      }
                      alt="Mobile Preview"
                      className="w-full h-full object-cover transition-all duration-300"
                    />
                    {discountPercent > 0 && (
                      <div className="absolute top-2 right-2 bg-red-600 px-2 py-0.5 rounded text-[10px] font-bold text-white shadow">
                        SAVE {discountPercent}%
                      </div>
                    )}
                  </div>

                  {/* 3-5 Photos Thumbnail Strip */}
                  {mobilePreviewPhotos.length > 1 && (
                    <div className="p-2 bg-[#0E1522] flex gap-1.5 overflow-x-auto">
                      {mobilePreviewPhotos.map((img, i) => (
                        <div
                          key={i}
                          onClick={() => setActivePreviewPhotoIdx(i)}
                          className={`w-9 h-9 rounded-lg border overflow-hidden flex-shrink-0 cursor-pointer ${
                            activePreviewPhotoIdx === i
                              ? 'border-[#FF725E] ring-1 ring-[#FF725E]'
                              : 'border-gray-800'
                          }`}
                        >
                          <img src={img} alt={`Angle ${i}`} className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-3.5 space-y-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      {artists.find((a) => a._id === formData.artist)?.name || formData.category}
                    </span>
                    <h4 className="text-white text-sm font-bold truncate">
                      {formData.name || 'Product Title'}
                    </h4>

                    {/* Price */}
                    <div className="flex items-baseline gap-2">
                      <span className="text-[#FF725E] text-base font-extrabold">
                        ${Number(formData.price || 0).toFixed(2)}
                      </span>
                      {formData.compareAtPrice && (
                        <span className="text-gray-500 text-xs line-through">
                          ${Number(formData.compareAtPrice).toFixed(2)}
                        </span>
                      )}
                    </div>

                    {/* Coloured Tiles in Mobile View */}
                    <div className="pt-1">
                      <span className="text-[10px] text-gray-400 block mb-1">
                        Color: <b className="text-white">{activeColorTab}</b>
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {formData.colors.map((c) => {
                          const isCurrent = activeColorTab.trim().toLowerCase() === c.trim().toLowerCase();
                          const resolved = resolveColorDetails(c);

                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => {
                                setActiveColorTab(c);
                                setActivePreviewPhotoIdx(0);
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 border transition-colors ${
                                isCurrent
                                  ? 'bg-[#FF725E] border-[#FF725E] text-white'
                                  : 'bg-[#1E293B] border-transparent text-gray-300'
                              }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: resolved.hex }}
                              />
                              <span>{c}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Size Pills */}
                    {formData.sizes.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-gray-800/60">
                        {formData.sizes.slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="text-[9px] bg-[#1E293B] text-gray-300 px-1.5 py-0.5 rounded font-semibold"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // -------------------------------------------------------------
  // PRODUCTS CATALOG LIST VIEW
  // -------------------------------------------------------------
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-lexend text-white">Store & Merchandise</h1>
          <p className="text-xs text-gray-400 mt-1">
            Manage official artist gear, stock alerts, colorway galleries, and customer product reviews
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
          <div className="inline-flex items-center gap-1 bg-gray-900 p-1 rounded-xl border border-gray-800">
            <button
              type="button"
              onClick={() => setStoreTab('catalog')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                storeTab === 'catalog' ? 'bg-[#FF725E] text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Products Catalog
            </button>
            <button
              type="button"
              onClick={() => setStoreTab('reviews')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                storeTab === 'reviews' ? 'bg-[#FF725E] text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Reviews Moderation
            </button>
          </div>

          {storeTab === 'catalog' && (
            <button
              onClick={handleOpenCreate}
              className="px-5 py-2.5 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold shadow-lg shadow-[#FF725E]/20 flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          )}
        </div>
      </div>

      {storeTab === 'reviews' ? (
        <ReviewModerationPanel />
      ) : (
        <>

      {/* KPI Metrics Dashboard Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gray-950 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-400">Total Products</span>
            <Package className="w-4 h-4 text-[#FF725E]" />
          </div>
          <div className="text-2xl font-bold font-lexend text-white">{totalProductsCount}</div>
          <p className="text-[11px] text-gray-500 mt-1">Across all merchandise drops</p>
        </div>

        <div className="bg-gray-950 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-400">Active Catalog</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-emerald-400">{activeProductsCount}</div>
          <p className="text-[11px] text-gray-500 mt-1">Visible on customer app</p>
        </div>

        <div className="bg-gray-950 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-400">Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-rose-400">
            {outOfStockCount}{' '}
            <span className="text-sm font-semibold text-amber-300">/ {lowStockCount} low</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            Threshold: ≤ {lowStockThreshold} units
          </p>
        </div>

        <div className="bg-gray-950 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-400">Inventory Value</span>
            <DollarSign className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-white">
            ${totalInventoryValue.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <p className="text-[11px] text-gray-500 mt-1">Retail stock value</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-gray-950 border border-gray-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search merchandise by product name, category, or artist..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-[#FF725E] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E] cursor-pointer"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.icon} {c.label}
              </option>
            ))}
          </select>

          {/* Artist Filter */}
          <select
            value={artistFilter}
            onChange={(e) => setArtistFilter(e.target.value)}
            className="bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E] cursor-pointer max-w-[150px] truncate"
          >
            <option value="All">All Artists</option>
            <option value="none">Platform (No Artist)</option>
            {artists.map((art) => (
              <option key={art._id} value={art._id}>
                {art.name}
              </option>
            ))}
          </select>

          {/* Stock Filter */}
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E] cursor-pointer"
          >
            <option value="All">All Stock Levels</option>
            <option value="in_stock">In Stock Only</option>
            <option value="low_stock">Low Stock (≤ {lowStockThreshold})</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* Catalog Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader />
        </div>
      ) : error ? (
        <div className="bg-rose-950/30 border border-rose-800/40 rounded-xl p-6 text-center text-rose-300">
          Failed to load products. Please check server connectivity.
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-gray-950 border border-gray-800 rounded-2xl p-12 text-center">
          <Package className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <h3 className="text-white font-semibold mb-1">No merchandise products found</h3>
          <p className="text-gray-400 text-xs mb-4">
            {searchTerm || categoryFilter !== 'All' || artistFilter !== 'All'
              ? 'Try adjusting your search query or filter selections.'
              : 'Add your first merchandise product to start selling.'}
          </p>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-[#FF725E] text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add First Product</span>
          </button>
        </div>
      ) : (
        <div className="bg-gray-950 border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-gray-900/60 border-b border-gray-800 text-xs text-gray-400 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Artist Link</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-4">Coloured Tiles & Photos</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {filteredProducts.map((p) => {
                  const hasDiscount = p.compareAtPrice && p.compareAtPrice > p.price;
                  const discountPercent = hasDiscount
                    ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100)
                    : 0;

                  return (
                    <tr key={p._id} className="hover:bg-gray-900/40 transition-colors">
                      {/* Product Thumbnail & Title */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-gray-900 border border-gray-800 overflow-hidden flex-shrink-0 relative">
                            {p.images?.[0] ? (
                              <img
                                src={p.images[0]}
                                alt={p.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-600">
                                <Package className="w-5 h-5" />
                              </div>
                            )}
                            {p.isFeatured && (
                              <div className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-amber-400 border border-black flex items-center justify-center" title="Featured Product">
                                <Star className="w-2 h-2 text-black fill-black" />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-white hover:text-[#FF725E] transition-colors line-clamp-1">
                              {p.name}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span
                                className={`text-[10px] font-semibold ${
                                  p.isActive !== false ? 'text-emerald-400' : 'text-gray-500'
                                }`}
                              >
                                {p.isActive !== false ? '● Active' : '○ Draft'}
                              </span>
                              {p.images?.length > 1 && (
                                <span className="text-[10px] text-gray-500">
                                  · {p.images.length} photos
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Artist Link */}
                      <td className="py-3.5 px-4">
                        {p.artist ? (
                          <div className="flex items-center gap-2">
                            {p.artist.avatar || p.artist.thumbnailUrl ? (
                              <img
                                src={p.artist.avatar || p.artist.thumbnailUrl}
                                alt={p.artist.name}
                                className="w-6 h-6 rounded-full object-cover border border-gray-700"
                              />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-indigo-950 border border-indigo-700 flex items-center justify-center text-[10px] font-bold text-indigo-300">
                                {p.artist.name?.charAt(0) || 'A'}
                              </div>
                            )}
                            <span className="font-medium text-xs text-gray-200">{p.artist.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-500">Music Collision Radio Official</span>
                        )}
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-900 border border-gray-800 text-gray-300">
                          {p.category}
                        </span>
                      </td>

                      {/* Price & Discount */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-bold text-white">${p.price?.toFixed(2)}</span>
                          {hasDiscount && (
                            <span className="text-xs text-gray-500 line-through">
                              ${p.compareAtPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                        {hasDiscount && (
                          <span className="text-[10px] font-semibold text-emerald-400">
                            Save {discountPercent}%
                          </span>
                        )}
                      </td>

                      {/* Stock Level */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            p.stock > lowStockThreshold
                              ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                              : p.stock > 0
                              ? 'bg-amber-950/60 text-amber-400 border border-amber-800/60'
                              : 'bg-rose-950/60 text-rose-400 border border-rose-800/60'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              p.stock > lowStockThreshold ? 'bg-emerald-400' : p.stock > 0 ? 'bg-amber-400' : 'bg-rose-400'
                            }`}
                          />
                          {p.stock > 0
                            ? `${p.stock} in stock${p.stock <= lowStockThreshold ? ' (Low)' : ''}`
                            : 'Out of stock'}
                        </span>
                      </td>

                      {/* Coloured Tiles & Photos Column */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5 max-w-[200px]">
                          {Array.isArray(p.colors) && p.colors.length > 0 ? (
                            p.colors.map((c) => {
                              const resolved = resolveColorDetails(c);
                              const photoCount =
                                p.colorImages?.[c]?.length ||
                                (p.images?.length > 0 ? 1 : 0);

                              return (
                                <div
                                  key={c}
                                  className="flex items-center gap-1 bg-gray-900 border border-gray-800 px-2 py-0.5 rounded-md"
                                  title={`${c}: ${photoCount} photo(s)`}
                                >
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-black/30"
                                    style={{ backgroundColor: resolved.hex }}
                                  />
                                  <span className="text-[10px] font-bold text-gray-300">{c}</span>
                                  <span className="text-[9px] text-[#FF725E] font-extrabold">({photoCount})</span>
                                </div>
                              );
                            })
                          ) : (
                            <span className="text-xs text-gray-500">Standard</span>
                          )}
                        </div>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="p-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white transition-colors"
                            title="Edit Product"
                          >
                            <Edit className="w-4 h-4 text-[#FF725E]" />
                          </button>

                          <button
                            onClick={() => handleToggleActive(p)}
                            className={`p-2 rounded-xl border transition-colors ${
                              p.isActive !== false
                                ? 'bg-gray-900 border-gray-800 text-emerald-400 hover:bg-emerald-950/40'
                                : 'bg-gray-900 border-gray-800 text-gray-500 hover:bg-gray-800'
                            }`}
                            title={p.isActive !== false ? 'Active (Click to unlist)' : 'Draft (Click to list)'}
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setProductToDelete(p)}
                            className="p-2 rounded-xl bg-gray-900 hover:bg-rose-950/40 border border-gray-800 text-gray-300 hover:text-rose-400 transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {productToDelete && (
        <ConfirmationModal
          isOpen={Boolean(productToDelete)}
          onClose={() => setProductToDelete(null)}
          onConfirm={confirmDeleteProduct}
          title="Delete Merchandise Product"
          message={`Are you sure you want to delete "${productToDelete.name}"? This will permanently remove the item and its colorway image galleries.`}
          confirmText={isDeleting ? 'Deleting...' : 'Delete Product'}
          cancelText="Keep Product"
        />
      )}
        </>
      )}

      <ImageCropperModal
        isOpen={Boolean(pendingProductCrop)}
        files={pendingProductCrop?.files || null}
        profileKey="store"
        sampleTitle={formData.name || 'Merchandise Product'}
        sampleSubtitle={activeColorTab || formData.category || 'Store'}
        onClose={() => {
          setPendingProductCrop(null);
          setSlotIndexToUpload(null);
        }}
        onConfirm={(croppedFile) => {
          if (pendingProductCrop?.mode === 'single') {
            uploadCroppedSingleSlot(croppedFile, pendingProductCrop.slotIndex);
          } else {
            uploadCroppedBatchForActiveColor([croppedFile]);
          }
        }}
        onConfirmBatch={(croppedFiles) => uploadCroppedBatchForActiveColor(croppedFiles)}
      />
    </div>
  );
};

export default StoreManagement;
