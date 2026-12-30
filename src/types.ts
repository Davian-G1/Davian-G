export type PublicationStatus = 'draft' | 'published' | 'archived';

export type ProductCategory =
  | 'Sample Packs'
  | 'One-Shots'
  | 'Drum Sounds'
  | 'Melodic Sounds'
  | 'Future Products';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Sample Packs',
  'One-Shots',
  'Drum Sounds',
  'Melodic Sounds',
  'Future Products',
];

export interface UpcomingRelease {
  id: string;
  title: string;
  coverUrl?: string;
  label: string;
  releaseDate?: string;
  description?: string;
  preSaveUrl?: string;
  spotifyUrl?: string;
  youtubeUrl?: string;
  appleMusicUrl?: string;
  status: PublicationStatus;
  sortOrder: number;
  createdAt?: string | number | { seconds: number };
  updatedAt?: string | number | { seconds: number };
}

export interface ReleasedTrack {
  id: string;
  title: string;
  artist: string;
  coverUrl?: string;
  artworkVariant?: string;
  releaseDate?: string;
  description?: string;
  spotifyUrl?: string;
  appleMusicUrl?: string;
  youtubeUrl?: string;
  soundcloudUrl?: string;
  smartLinkUrl?: string;
  previewAudioUrl?: string;
  genre?: string;
  featured?: boolean;
  status: PublicationStatus;
  sortOrder: number;
  createdAt?: string | number | { seconds: number };
  updatedAt?: string | number | { seconds: number };
}

export interface StoreProduct {
  id: string;
  slug: string;
  title: string;
  category: ProductCategory;
  priceUsd: number;
  shortDescription?: string;
  description?: string;
  coverUrl?: string;
  previewAudioUrl?: string;
  privateFileId?: string;
  fileFormat?: string;
  sampleCount?: number;
  contents?: string;
  licenseInfo?: string;
  available: boolean;
  featured?: boolean;
  status: PublicationStatus;
  sortOrder: number;
  createdAt?: string | number | { seconds: number };
  updatedAt?: string | number | { seconds: number };
}

export interface SocialLink {
  id: string;
  platform: string;
  handle?: string;
  url: string;
  iconKey?: string;
  enabled: boolean;
  sortOrder: number;
  createdAt?: string | number | { seconds: number };
  updatedAt?: string | number | { seconds: number };
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  heroSubtitle?: string;
  logoUrl?: string;
  faviconUrl?: string;
  introEnabled: boolean;
  seoTitle?: string;
  seoDescription?: string;
  footerText?: string;
  refundPolicy?: string;
  updatedAt?: string | number | { seconds: number };
}

export interface ArtistProfile {
  heading: string;
  subHeading?: string;
  biography: string;
  musicalIdentity?: string;
  creativeVision?: string;
  artisticPhilosophy?: string;
  photoUrl?: string;
  updatedAt?: string | number | { seconds: number };
}

export interface MediaAsset {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  category: 'logo' | 'artwork' | 'artist' | 'product' | 'preview';
  uploadedBy: string;
  createdAt?: string | number | { seconds: number };
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  target: string;
  createdAt?: string | number | { seconds: number };
}

export interface OrderRecord {
  id: string;
  customerEmail: string;
  items: {
    productId: string;
    title: string;
    priceUsd: number;
    privateFileId?: string;
  }[];
  totalUsd: number;
  currency: 'USD';
  paymentMode: 'test_mode' | 'stripe';
  paymentStatus: 'pending' | 'paid' | 'failed';
  createdAt: string;
  paidAt?: string;
  downloadCount: number;
  stripeSessionId?: string;
}

export interface PlayableItem {
  id: string;
  title: string;
  subtitle: string;
  audioUrl?: string;
  coverUrl?: string;
  externalUrl?: string;
  externalLabel?: string;
  artworkVariant?: string;
}

export interface CartItem {
  product: StoreProduct;
  quantity: number;
}
