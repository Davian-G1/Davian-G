import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  SEED_ARTIST_PROFILE,
  SEED_PRODUCTS,
  SEED_RELEASED_MUSIC,
  SEED_SITE_SETTINGS,
  SEED_SOCIAL_LINKS,
  SEED_UPCOMING_RELEASES,
} from '../data/seedCatalog';
import type {
  ArtistProfile,
  AuditLog,
  MediaAsset,
  ReleasedTrack,
  SiteSettings,
  SocialLink,
  StoreProduct,
  UpcomingRelease,
} from '../types';
import { sanitizeExternalUrl, slugify, sortReleasesLatestFirst, normalizeStoreProducts } from '../utils/catalogLogic';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export interface PublicCatalogSnapshot {
  siteSettings: SiteSettings;
  artistProfile: ArtistProfile;
  upcomingReleases: UpcomingRelease[];
  releasedMusic: ReleasedTrack[];
  products: StoreProduct[];
  socialLinks: SocialLink[];
  loadedFromFirestore: boolean;
}

export async function loadPublicCatalog(): Promise<PublicCatalogSnapshot> {
  const fallback: PublicCatalogSnapshot = {
    siteSettings: SEED_SITE_SETTINGS,
    artistProfile: SEED_ARTIST_PROFILE,
    upcomingReleases: SEED_UPCOMING_RELEASES,
    releasedMusic: SEED_RELEASED_MUSIC,
    products: SEED_PRODUCTS,
    socialLinks: SEED_SOCIAL_LINKS,
    loadedFromFirestore: false,
  };

  try {
    const [siteSnap, artistSnap, upcomingSnap, tracksSnap, productsSnap, socialSnap] =
      await Promise.all([
        getDoc(doc(db, 'settings', 'site')),
        getDoc(doc(db, 'settings', 'artist')),
        getDocs(query(collection(db, 'upcomingReleases'), where('status', '==', 'published'), limit(50))),
        getDocs(query(collection(db, 'releasedMusic'), where('status', '==', 'published'), limit(100))),
        getDocs(query(collection(db, 'products'), where('status', '==', 'published'), limit(100))),
        getDocs(query(collection(db, 'socialLinks'), where('enabled', '==', true), limit(50))),
      ]);

    const upcoming = upcomingSnap.docs
      .map((d) => d.data() as UpcomingRelease)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const tracks = sortReleasesLatestFirst(tracksSnap.docs.map((d) => d.data() as ReleasedTrack));
    const products = normalizeStoreProducts(productsSnap.docs.map((d) => d.data() as StoreProduct));
    const socials = socialSnap.docs
      .map((d) => d.data() as SocialLink)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const hasRemoteData =
      siteSnap.exists() ||
      artistSnap.exists() ||
      upcoming.length > 0 ||
      tracks.length > 0 ||
      products.length > 0 ||
      socials.length > 0;

    return {
      siteSettings: siteSnap.exists() ? (siteSnap.data() as SiteSettings) : SEED_SITE_SETTINGS,
      artistProfile: artistSnap.exists() ? (artistSnap.data() as ArtistProfile) : SEED_ARTIST_PROFILE,
      upcomingReleases: upcoming.length > 0 ? upcoming : SEED_UPCOMING_RELEASES,
      releasedMusic: tracks.length > 0 ? tracks : SEED_RELEASED_MUSIC,
      products: products.length > 0 ? products : SEED_PRODUCTS,
      socialLinks: socials.length > 0 ? socials : SEED_SOCIAL_LINKS,
      loadedFromFirestore: hasRemoteData,
    };
  } catch (err) {
    console.warn('Public catalog read fell back to verified defaults:', err);
    return fallback;
  }
}

export async function loadAdminWorkspaceData() {
  try {
    const [siteSnap, artistSnap, upcomingSnap, tracksSnap, productsSnap, socialSnap, mediaSnap, auditSnap] =
      await Promise.all([
        getDoc(doc(db, 'settings', 'site')),
        getDoc(doc(db, 'settings', 'artist')),
        getDocs(query(collection(db, 'upcomingReleases'), limit(100))),
        getDocs(query(collection(db, 'releasedMusic'), limit(200))),
        getDocs(query(collection(db, 'products'), limit(200))),
        getDocs(query(collection(db, 'socialLinks'), limit(100))),
        getDocs(query(collection(db, 'mediaAssets'), limit(200))),
        getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50))),
      ]);

    return {
      siteSettings: siteSnap.exists() ? (siteSnap.data() as SiteSettings) : SEED_SITE_SETTINGS,
      artistProfile: artistSnap.exists() ? (artistSnap.data() as ArtistProfile) : SEED_ARTIST_PROFILE,
      upcomingReleases: upcomingSnap.docs
        .map((d) => d.data() as UpcomingRelease)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      releasedMusic: sortReleasesLatestFirst(tracksSnap.docs.map((d) => d.data() as ReleasedTrack)),
      products: productsSnap.docs
        .map((d) => d.data() as StoreProduct)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      socialLinks: socialSnap.docs
        .map((d) => d.data() as SocialLink)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      mediaAssets: mediaSnap.docs.map((d) => d.data() as MediaAsset),
      auditLogs: auditSnap.docs.map((d) => d.data() as AuditLog),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin-workspace');
  }
}

export async function logAdminAction(action: string, target: string) {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      actorUid: user.uid,
      actorEmail: user.email,
      action: action.slice(0, 120),
      target: target.slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err);
  }
}

export async function seedInitialDatabase(): Promise<void> {
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'settings', 'site'), {
      ...SEED_SITE_SETTINGS,
      updatedAt: now,
    });
    batch.set(doc(db, 'settings', 'artist'), {
      ...SEED_ARTIST_PROFILE,
      updatedAt: now,
    });
    for (const item of SEED_UPCOMING_RELEASES) {
      batch.set(doc(db, 'upcomingReleases', item.id), { ...item, createdAt: now, updatedAt: now });
    }
    for (const track of SEED_RELEASED_MUSIC) {
      batch.set(doc(db, 'releasedMusic', track.id), { ...track, createdAt: now, updatedAt: now });
    }
    for (const prod of SEED_PRODUCTS) {
      batch.set(doc(db, 'products', prod.id), { ...prod, createdAt: now, updatedAt: now });
    }
    for (const link of SEED_SOCIAL_LINKS) {
      batch.set(doc(db, 'socialLinks', link.id), { ...link, createdAt: now, updatedAt: now });
    }

    await batch.commit();
    await logAdminAction('SEED_CATALOG', 'Initialized verified DAVIAN G 2.0 catalog');
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch-seed');
  }
}

function cleanId(raw: string, fallbackPrefix: string): string {
  const s = slugify(raw).replace(/[^a-zA-Z0-9_-]/g, '');
  return s || `${fallbackPrefix}-${Date.now()}`;
}

export async function saveUpcomingRelease(data: Partial<UpcomingRelease> & { title: string; label: string }, isNew: boolean) {
  const id = isNew ? cleanId(data.id || data.title, 'upcoming') : data.id!;
  const path = `upcomingReleases/${id}`;
  const payload = {
    id,
    title: data.title.trim().slice(0, 160),
    coverUrl: sanitizeExternalUrl(data.coverUrl),
    label: (data.label || 'Coming Soon').trim().slice(0, 60),
    releaseDate: (data.releaseDate || '').trim().slice(0, 64),
    description: (data.description || '').trim().slice(0, 2000),
    preSaveUrl: sanitizeExternalUrl(data.preSaveUrl),
    spotifyUrl: sanitizeExternalUrl(data.spotifyUrl),
    youtubeUrl: sanitizeExternalUrl(data.youtubeUrl),
    appleMusicUrl: sanitizeExternalUrl(data.appleMusicUrl),
    status: data.status || 'draft',
    sortOrder: Number.isFinite(data.sortOrder) ? Number(data.sortOrder) : 99,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'upcomingReleases', id), { ...payload, createdAt: serverTimestamp() });
      await logAdminAction('CREATE_UPCOMING', payload.title);
    } else {
      const { id: _ignore, ...updateFields } = payload;
      await updateDoc(doc(db, 'upcomingReleases', id), updateFields);
      await logAdminAction('UPDATE_UPCOMING', payload.title);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeUpcomingRelease(id: string, title: string) {
  try {
    await deleteDoc(doc(db, 'upcomingReleases', id));
    await logAdminAction('DELETE_UPCOMING', title);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `upcomingReleases/${id}`);
  }
}

export async function saveReleasedTrack(data: Partial<ReleasedTrack> & { title: string; artist: string }, isNew: boolean) {
  const id = isNew ? cleanId(data.id || data.title, 'track') : data.id!;
  const path = `releasedMusic/${id}`;
  const payload = {
    id,
    title: data.title.trim().slice(0, 160),
    artist: (data.artist || 'Davian G').trim().slice(0, 160),
    coverUrl: sanitizeExternalUrl(data.coverUrl),
    artworkVariant: (data.artworkVariant || 'prism').slice(0, 40),
    releaseDate: (data.releaseDate || '').trim().slice(0, 64),
    description: (data.description || '').trim().slice(0, 2000),
    spotifyUrl: sanitizeExternalUrl(data.spotifyUrl),
    appleMusicUrl: sanitizeExternalUrl(data.appleMusicUrl),
    youtubeUrl: sanitizeExternalUrl(data.youtubeUrl),
    soundcloudUrl: sanitizeExternalUrl(data.soundcloudUrl),
    smartLinkUrl: sanitizeExternalUrl(data.smartLinkUrl),
    previewAudioUrl: sanitizeExternalUrl(data.previewAudioUrl),
    genre: (data.genre || '').trim().slice(0, 80),
    featured: Boolean(data.featured),
    status: data.status || 'draft',
    sortOrder: Number.isFinite(data.sortOrder) ? Number(data.sortOrder) : 99,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'releasedMusic', id), { ...payload, createdAt: serverTimestamp() });
      await logAdminAction('CREATE_TRACK', payload.title);
    } else {
      const { id: _ignore, ...updateFields } = payload;
      await updateDoc(doc(db, 'releasedMusic', id), updateFields);
      await logAdminAction('UPDATE_TRACK', payload.title);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeReleasedTrack(id: string, title: string) {
  try {
    await deleteDoc(doc(db, 'releasedMusic', id));
    await logAdminAction('DELETE_TRACK', title);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `releasedMusic/${id}`);
  }
}

export async function saveProduct(data: Partial<StoreProduct> & { title: string }, isNew: boolean) {
  const id = isNew ? cleanId(data.id || data.title, 'product') : data.id!;
  const slug = cleanId(data.slug || data.title, id);
  const path = `products/${id}`;
  const payload = {
    id,
    slug,
    title: data.title.trim().slice(0, 160),
    category: data.category || 'Sample Packs',
    priceUsd: Math.max(0, Math.min(10000, Number(data.priceUsd) || 0)),
    shortDescription: (data.shortDescription || '').trim().slice(0, 400),
    description: (data.description || '').trim().slice(0, 3000),
    coverUrl: sanitizeExternalUrl(data.coverUrl),
    previewAudioUrl: sanitizeExternalUrl(data.previewAudioUrl),
    privateFileId: (data.privateFileId || '').trim().slice(0, 200),
    fileFormat: (data.fileFormat || '').trim().slice(0, 120),
    sampleCount: Math.max(0, Math.min(100000, Math.floor(Number(data.sampleCount) || 0))),
    contents: (data.contents || '').trim().slice(0, 2000),
    licenseInfo: (data.licenseInfo || '').trim().slice(0, 1200),
    available: data.available !== false,
    featured: Boolean(data.featured),
    status: data.status || 'draft',
    sortOrder: Number.isFinite(data.sortOrder) ? Number(data.sortOrder) : 99,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'products', id), { ...payload, createdAt: serverTimestamp() });
      await logAdminAction('CREATE_PRODUCT', payload.title);
    } else {
      const { id: _ignore, ...updateFields } = payload;
      await updateDoc(doc(db, 'products', id), updateFields);
      await logAdminAction('UPDATE_PRODUCT', payload.title);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeProduct(id: string, title: string) {
  try {
    await deleteDoc(doc(db, 'products', id));
    await logAdminAction('DELETE_PRODUCT', title);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
  }
}

export async function saveSocialLink(data: Partial<SocialLink> & { platform: string; url: string }, isNew: boolean) {
  const id = isNew ? cleanId(data.id || data.platform, 'social') : data.id!;
  const safeUrl = sanitizeExternalUrl(data.url);
  if (!safeUrl) throw new Error('Please enter a valid http:// or https:// URL.');

  const payload = {
    id,
    platform: data.platform.trim().slice(0, 80),
    handle: (data.handle || '').trim().slice(0, 120),
    url: safeUrl,
    iconKey: (data.iconKey || 'link').slice(0, 40),
    enabled: data.enabled !== false,
    sortOrder: Number.isFinite(data.sortOrder) ? Number(data.sortOrder) : 99,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'socialLinks', id), { ...payload, createdAt: serverTimestamp() });
      await logAdminAction('CREATE_SOCIAL', payload.platform);
    } else {
      const { id: _ignore, ...updateFields } = payload;
      await updateDoc(doc(db, 'socialLinks', id), updateFields);
      await logAdminAction('UPDATE_SOCIAL', payload.platform);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `socialLinks/${id}`);
  }
}

export async function removeSocialLink(id: string, platform: string) {
  try {
    await deleteDoc(doc(db, 'socialLinks', id));
    await logAdminAction('DELETE_SOCIAL', platform);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `socialLinks/${id}`);
  }
}

export async function saveSiteSettings(settings: SiteSettings) {
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      brandName: settings.brandName.trim().slice(0, 80) || 'DAVIAN G',
      tagline: settings.tagline.trim().slice(0, 240),
      heroSubtitle: (settings.heroSubtitle || '').trim().slice(0, 600),
      logoUrl: sanitizeExternalUrl(settings.logoUrl),
      faviconUrl: sanitizeExternalUrl(settings.faviconUrl),
      introEnabled: Boolean(settings.introEnabled),
      seoTitle: (settings.seoTitle || '').trim().slice(0, 160),
      seoDescription: (settings.seoDescription || '').trim().slice(0, 320),
      footerText: (settings.footerText || '').trim().slice(0, 240),
      refundPolicy: (settings.refundPolicy || '').trim().slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('UPDATE_SETTINGS', 'site');
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/site');
  }
}

export async function saveArtistProfile(profile: ArtistProfile) {
  try {
    await setDoc(doc(db, 'settings', 'artist'), {
      heading: profile.heading.trim().slice(0, 160) || 'About Davian G',
      subHeading: (profile.subHeading || '').trim().slice(0, 240),
      biography: profile.biography.trim().slice(0, 4000),
      musicalIdentity: (profile.musicalIdentity || '').trim().slice(0, 2000),
      creativeVision: (profile.creativeVision || '').trim().slice(0, 2000),
      artisticPhilosophy: (profile.artisticPhilosophy || '').trim().slice(0, 2000),
      photoUrl: sanitizeExternalUrl(profile.photoUrl),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('UPDATE_ARTIST_PROFILE', 'artist');
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/artist');
  }
}

export async function uploadAdminAsset(
  file: File,
  kind: 'image' | 'audio' | 'zip',
  category: MediaAsset['category']
): Promise<{ url?: string; privateFileId?: string; filename: string; sizeBytes: number; mimeType: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to upload files.');
  const token = await user.getIdToken();

  const form = new FormData();
  form.append('kind', kind);
  form.append('file', file);

  const resp = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const json = await resp.json();
  if (!resp.ok) {
    throw new Error(json.error || 'Upload failed.');
  }

  // Only register public media in Firestore mediaAssets (NEVER private ZIPs!)
  if (kind !== 'zip' && json.url) {
    const assetId = `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'mediaAssets', assetId), {
        id: assetId,
        filename: String(json.filename || file.name).slice(0, 200),
        url: String(json.url).slice(0, 1000),
        mimeType: String(json.mimeType || file.type).slice(0, 120),
        sizeBytes: Number(json.sizeBytes || file.size),
        category,
        uploadedBy: user.uid,
        createdAt: serverTimestamp(),
      });
      await logAdminAction('UPLOAD_MEDIA', file.name);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `mediaAssets/${assetId}`);
    }
  } else {
    await logAdminAction('UPLOAD_PRIVATE_ZIP', file.name);
  }

  return json;
}

export async function deleteMediaAsset(asset: MediaAsset) {
  try {
    await deleteDoc(doc(db, 'mediaAssets', asset.id));
    await logAdminAction('DELETE_MEDIA', asset.filename);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `mediaAssets/${asset.id}`);
  }
}
