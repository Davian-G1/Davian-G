import { ArrowDown, ArrowUp, Plus, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { uploadAdminAsset } from '../../lib/storeService';
import {
  PRODUCT_CATEGORIES,
  type ProductCategory,
  type PublicationStatus,
  type ReleasedTrack,
  type SocialLink,
  type StoreProduct,
  type UpcomingRelease,
} from '../../types';

interface FileUploadButtonProps {
  label: string;
  accept: string;
  kind: 'image' | 'audio' | 'zip';
  category: 'logo' | 'artwork' | 'artist' | 'product' | 'preview';
  onUploaded: (res: { url?: string; privateFileId?: string; filename: string }) => void;
}

export function FileUploadButton({ label, accept, kind, category, onUploaded }: FileUploadButtonProps) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setBusy(true);
    try {
      const res = await uploadAdminAsset(file, kind, category);
      onUploaded(res);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-1">
      <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium border border-white/[0.12] hover:border-[#00E5FF] text-[#E2E5EB] transition-colors cursor-pointer whitespace-nowrap">
        <Upload className="w-3.5 h-3.5" />
        <span>{busy ? 'Uploading...' : label}</span>
        <input type="file" accept={accept} onChange={handleFile} className="hidden" disabled={busy} />
      </label>
      {err && <p className="text-[11px] text-[#FF3B5C]">{err}</p>}
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 bg-[#040406] border border-white/[0.12] focus:border-[#00E5FF] outline-none text-sm text-[#E2E5EB]';
const labelCls = 'block text-xs text-[#9AA1AE] mb-1';

export function UpcomingEditor({
  items,
  onSave,
  onDelete,
}: {
  items: UpcomingRelease[];
  onSave: (item: Partial<UpcomingRelease> & { title: string; label: string }, isNew: boolean) => Promise<void>;
  onDelete: (id: string, title: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState<(Partial<UpcomingRelease> & { isNew: boolean }) | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () =>
    setEditing({
      isNew: true,
      title: '',
      label: 'Coming Soon',
      coverUrl: '',
      releaseDate: '',
      description: '',
      preSaveUrl: '',
      spotifyUrl: '',
      youtubeUrl: '',
      appleMusicUrl: '',
      status: 'draft',
      sortOrder: items.length + 1,
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title?.trim()) return;
    setSaving(true);
    try {
      await onSave(
        { ...editing, title: editing.title.trim(), label: editing.label || 'Coming Soon' },
        editing.isNew
      );
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const swapOrder = async (idx: number, dir: -1 | 1) => {
    const a = items[idx];
    const b = items[idx + dir];
    if (!a || !b) return;
    await onSave({ ...a, sortOrder: b.sortOrder }, false);
    await onSave({ ...b, sortOrder: a.sortOrder }, false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl tracking-wide text-[#E2E5EB]">Upcoming Releases</h2>
          <p className="text-xs text-[#9AA1AE] mt-1">Manage Reflections, Revenant, and future pre-release drops.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Release
        </button>
      </div>

      <div className="overflow-x-auto border border-white/[0.08] bg-[#0B0C10]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.08] text-xs text-[#9AA1AE]">
            <tr>
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Label</th>
              <th className="py-3 px-4">Release Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {items.map((item, idx) => (
              <tr key={item.id} className="hover:bg-[#12141A]">
                <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#9AA1AE]">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => swapOrder(idx, -1)}
                      aria-label={`Move ${item.title} up`}
                      className="p-1 text-[#9AA1AE] hover:text-[#00E5FF] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => swapOrder(idx, 1)}
                      aria-label={`Move ${item.title} down`}
                      className="p-1 text-[#9AA1AE] hover:text-[#00E5FF] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
                <td className="py-3 px-4 font-medium text-[#E2E5EB]">{item.title}</td>
                <td className="py-3 px-4 text-xs text-[#9AA1AE]">{item.label}</td>
                <td className="py-3 px-4 text-xs text-[#9AA1AE] font-mono tabular-nums">
                  {item.releaseDate ? item.releaseDate.slice(0, 16).replace('T', ' ') : 'Unscheduled'}
                </td>
                <td className="py-3 px-4 text-xs capitalize text-[#E2E5EB]">{item.status}</td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...item, isNew: false })}
                    className="text-xs text-[#E2E5EB] hover:text-[#00E5FF] underline-offset-4 hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete upcoming release "${item.title}"?`)) {
                        void onDelete(item.id, item.title);
                      }
                    }}
                    className="text-xs text-[#FF3B5C] hover:opacity-80 cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setEditing(null)} className="absolute inset-0 bg-black/75" />
          <form
            onSubmit={submit}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0B0C10] border border-white/[0.12] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h3 className="font-display text-2xl text-[#E2E5EB]">
                {editing.isNew ? 'New Upcoming Release' : `Edit ${editing.title}`}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="text-[#9AA1AE] hover:text-[#00E5FF] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Title</label>
                <input className={inputCls} required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Label</label>
                <input className={inputCls} value={editing.label || ''} onChange={(e) => setEditing({ ...editing, label: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Release Date &amp; Time (ISO / Local)</label>
                <input
                  type="datetime-local"
                  className={inputCls}
                  value={editing.releaseDate ? editing.releaseDate.slice(0, 16) : ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      releaseDate: e.target.value ? new Date(e.target.value).toISOString() : '',
                    })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select
                  className={inputCls}
                  value={editing.status || 'draft'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as PublicationStatus })}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div>
              <label className={labelCls}>Description</label>
              <textarea
                rows={3}
                className={inputCls}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className={labelCls}>Cover Artwork URL</label>
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  className={`${inputCls} flex-1 min-w-[200px]`}
                  value={editing.coverUrl || ''}
                  onChange={(e) => setEditing({ ...editing, coverUrl: e.target.value })}
                />
                <FileUploadButton
                  label="Upload Art"
                  accept="image/jpeg,image/png,image/webp"
                  kind="image"
                  category="artwork"
                  onUploaded={(res) => res.url && setEditing({ ...editing, coverUrl: res.url })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Pre-Save URL</label>
                <input className={inputCls} value={editing.preSaveUrl || ''} onChange={(e) => setEditing({ ...editing, preSaveUrl: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Spotify URL</label>
                <input className={inputCls} value={editing.spotifyUrl || ''} onChange={(e) => setEditing({ ...editing, spotifyUrl: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>YouTube URL</label>
                <input className={inputCls} value={editing.youtubeUrl || ''} onChange={(e) => setEditing({ ...editing, youtubeUrl: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Apple Music URL</label>
                <input className={inputCls} value={editing.appleMusicUrl || ''} onChange={(e) => setEditing({ ...editing, appleMusicUrl: e.target.value })} />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs text-[#9AA1AE] border border-white/[0.12] hover:border-[#00E5FF] hover:text-[#E2E5EB] cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] cursor-pointer">
                {saving ? 'Saving...' : 'Save Release'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function TracksEditor({
  items,
  onSave,
  onDelete,
}: {
  items: ReleasedTrack[];
  onSave: (item: Partial<ReleasedTrack> & { title: string; artist: string }, isNew: boolean) => Promise<void>;
  onDelete: (id: string, title: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState<(Partial<ReleasedTrack> & { isNew: boolean }) | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () =>
    setEditing({
      isNew: true,
      title: '',
      artist: 'Davian G',
      artworkVariant: 'prism',
      status: 'draft',
      sortOrder: items.length + 1,
      featured: false,
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim()) return;
    setSaving(true);
    try {
      await onSave(
        { ...editing, title: editing.title.trim(), artist: editing.artist?.trim() || 'Davian G' },
        editing.isNew
      );
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl tracking-wide text-[#E2E5EB]">Released Music</h2>
          <p className="text-xs text-[#9AA1AE] mt-1">{items.length} tracks in catalogue. Add streaming links, cover art, and preview audio.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Track
        </button>
      </div>

      <div className="overflow-x-auto border border-white/[0.08] bg-[#0B0C10]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.08] text-xs text-[#9AA1AE]">
            <tr>
              <th className="py-3 px-4">#</th>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Links</th>
              <th className="py-3 px-4">Preview</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {items.map((track) => {
              const linkCount = [
                track.spotifyUrl,
                track.appleMusicUrl,
                track.youtubeUrl,
                track.soundcloudUrl,
                track.smartLinkUrl,
              ].filter(Boolean).length;
              return (
                <tr key={track.id} className="hover:bg-[#12141A]">
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#7D8594]">
                    {String(track.sortOrder).padStart(2, '0')}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#E2E5EB]">{track.title}</td>
                  <td className="py-3 px-4 text-xs text-[#9AA1AE] font-mono tabular-nums">{linkCount} set</td>
                  <td className="py-3 px-4 text-xs text-[#9AA1AE]">{track.previewAudioUrl ? 'Uploaded' : 'None'}</td>
                  <td className="py-3 px-4 text-xs capitalize text-[#E2E5EB]">{track.status}</td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...track, isNew: false })}
                      className="text-xs text-[#E2E5EB] hover:text-[#00E5FF] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete track "${track.title}"?`)) {
                          void onDelete(track.id, track.title);
                        }
                      }}
                      className="text-xs text-[#FF3B5C] hover:opacity-80 cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setEditing(null)} className="absolute inset-0 bg-black/75" />
          <form
            onSubmit={submit}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0B0C10] border border-white/[0.12] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h3 className="font-display text-2xl text-[#E2E5EB]">
                {editing.isNew ? 'New Released Track' : `Edit ${editing.title}`}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="text-[#9AA1AE] hover:text-[#00E5FF] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Title</label>
                <input className={inputCls} required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Artist</label>
                <input className={inputCls} value={editing.artist || 'Davian G'} onChange={(e) => setEditing({ ...editing, artist: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Release Date</label>
                <input className={inputCls} placeholder="e.g. 2025-10-14" value={editing.releaseDate || ''} onChange={(e) => setEditing({ ...editing, releaseDate: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Genre</label>
                <input className={inputCls} value={editing.genre || ''} onChange={(e) => setEditing({ ...editing, genre: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Order</label>
                <input type="number" className={inputCls} value={editing.sortOrder ?? 1} onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select className={inputCls} value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as PublicationStatus })}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#E2E5EB]">
              <input type="checkbox" className="accent-[#00E5FF]" checked={Boolean(editing.featured)} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} />
              Feature on Homepage
            </label>

            <div>
              <label className={labelCls}>Description</label>
              <textarea rows={2} className={inputCls} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>

            <div className="space-y-2">
              <label className={labelCls}>Cover Artwork URL</label>
              <div className="flex flex-wrap gap-2 items-center">
                <input className={`${inputCls} flex-1 min-w-[200px]`} value={editing.coverUrl || ''} onChange={(e) => setEditing({ ...editing, coverUrl: e.target.value })} />
                <FileUploadButton
                  label="Upload Art"
                  accept="image/jpeg,image/png,image/webp"
                  kind="image"
                  category="artwork"
                  onUploaded={(res) => res.url && setEditing({ ...editing, coverUrl: res.url })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className={labelCls}>Preview Audio URL (MP3 / WAV)</label>
              <div className="flex flex-wrap gap-2 items-center">
                <input className={`${inputCls} flex-1 min-w-[200px]`} value={editing.previewAudioUrl || ''} onChange={(e) => setEditing({ ...editing, previewAudioUrl: e.target.value })} />
                <FileUploadButton
                  label="Upload Audio"
                  accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4"
                  kind="audio"
                  category="preview"
                  onUploaded={(res) => res.url && setEditing({ ...editing, previewAudioUrl: res.url })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Spotify URL</label>
                <input className={inputCls} value={editing.spotifyUrl || ''} onChange={(e) => setEditing({ ...editing, spotifyUrl: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Apple Music URL</label>
                <input className={inputCls} value={editing.appleMusicUrl || ''} onChange={(e) => setEditing({ ...editing, appleMusicUrl: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>YouTube URL</label>
                <input className={inputCls} value={editing.youtubeUrl || ''} onChange={(e) => setEditing({ ...editing, youtubeUrl: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>SoundCloud URL</label>
                <input className={inputCls} value={editing.soundcloudUrl || ''} onChange={(e) => setEditing({ ...editing, soundcloudUrl: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Smart Link (push.fm / multi-platform)</label>
                <input className={inputCls} value={editing.smartLinkUrl || ''} onChange={(e) => setEditing({ ...editing, smartLinkUrl: e.target.value })} />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs text-[#9AA1AE] border border-white/[0.12] hover:border-[#00E5FF] hover:text-[#E2E5EB] cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] cursor-pointer">
                {saving ? 'Saving...' : 'Save Track'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function ProductsEditor({
  items,
  onSave,
  onDelete,
}: {
  items: StoreProduct[];
  onSave: (item: Partial<StoreProduct> & { title: string }, isNew: boolean) => Promise<void>;
  onDelete: (id: string, title: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState<(Partial<StoreProduct> & { isNew: boolean }) | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () =>
    setEditing({
      isNew: true,
      title: '',
      category: 'Sample Packs',
      priceUsd: 24,
      available: true,
      status: 'draft',
      sortOrder: items.length + 1,
      featured: false,
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim()) return;
    setSaving(true);
    try {
      await onSave({ ...editing, title: editing.title.trim() }, editing.isNew);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl tracking-wide text-[#E2E5EB]">Sound Packs Store</h2>
          <p className="text-xs text-[#9AA1AE] mt-1">Upload artwork, WAV/MP3 demos, and private ZIP archives delivered only after verified payment.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      <div className="overflow-x-auto border border-white/[0.08] bg-[#0B0C10]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.08] text-xs text-[#9AA1AE]">
            <tr>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Price</th>
              <th className="py-3 px-4">Protected ZIP</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {items.map((p) => (
              <tr key={p.id} className="hover:bg-[#12141A]">
                <td className="py-3 px-4 font-medium text-[#E2E5EB]">{p.title}</td>
                <td className="py-3 px-4 text-xs text-[#9AA1AE]">{p.category}</td>
                <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#E2E5EB]">${p.priceUsd}</td>
                <td className="py-3 px-4 text-xs text-[#9AA1AE] font-mono">{p.privateFileId || 'Missing'}</td>
                <td className="py-3 px-4 text-xs capitalize text-[#E2E5EB]">{p.status}</td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  <button type="button" onClick={() => setEditing({ ...p, isNew: false })} className="text-xs text-[#E2E5EB] hover:text-[#00E5FF] hover:underline cursor-pointer">
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete product "${p.title}"?`)) {
                        void onDelete(p.id, p.title);
                      }
                    }}
                    className="text-xs text-[#FF3B5C] hover:opacity-80 cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setEditing(null)} className="absolute inset-0 bg-black/75" />
          <form
            onSubmit={submit}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0B0C10] border border-white/[0.12] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h3 className="font-display text-2xl text-[#E2E5EB]">
                {editing.isNew ? 'New Digital Product' : `Edit ${editing.title}`}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="text-[#9AA1AE] hover:text-[#00E5FF] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Title</label>
                <input className={inputCls} required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Category</label>
                <select className={inputCls} value={editing.category || 'Sample Packs'} onChange={(e) => setEditing({ ...editing, category: e.target.value as ProductCategory })}>
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Price (USD)</label>
                <input type="number" step="0.01" min="0" className={inputCls} value={editing.priceUsd ?? 0} onChange={(e) => setEditing({ ...editing, priceUsd: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelCls}>Sample Count</label>
                <input type="number" min="0" className={inputCls} value={editing.sampleCount ?? 0} onChange={(e) => setEditing({ ...editing, sampleCount: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelCls}>File Format</label>
                <input className={inputCls} value={editing.fileFormat || ''} onChange={(e) => setEditing({ ...editing, fileFormat: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select className={inputCls} value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as PublicationStatus })}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="inline-flex items-center gap-2 text-xs text-[#E2E5EB]">
                <input type="checkbox" className="accent-[#00E5FF]" checked={editing.available !== false} onChange={(e) => setEditing({ ...editing, available: e.target.checked })} />
                Available for Purchase
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-[#E2E5EB]">
                <input type="checkbox" className="accent-[#00E5FF]" checked={Boolean(editing.featured)} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} />
                Featured on Home
              </label>
            </div>

            <div>
              <label className={labelCls}>Short Description</label>
              <input className={inputCls} value={editing.shortDescription || ''} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Full Description</label>
              <textarea rows={3} className={inputCls} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Included Contents (one per line)</label>
              <textarea rows={3} className={inputCls} value={editing.contents || ''} onChange={(e) => setEditing({ ...editing, contents: e.target.value })} />
            </div>

            <div className="space-y-3 pt-2 border-t border-white/[0.08]">
              <div className="flex flex-wrap gap-2 items-center">
                <input className={`${inputCls} flex-1 min-w-[180px]`} placeholder="Product cover URL" value={editing.coverUrl || ''} onChange={(e) => setEditing({ ...editing, coverUrl: e.target.value })} />
                <FileUploadButton label="Upload Cover" accept="image/jpeg,image/png,image/webp" kind="image" category="product" onUploaded={(res) => res.url && setEditing({ ...editing, coverUrl: res.url })} />
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <input className={`${inputCls} flex-1 min-w-[180px]`} placeholder="Preview WAV/MP3 URL" value={editing.previewAudioUrl || ''} onChange={(e) => setEditing({ ...editing, previewAudioUrl: e.target.value })} />
                <FileUploadButton label="Upload Demo" accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4" kind="audio" category="preview" onUploaded={(res) => res.url && setEditing({ ...editing, previewAudioUrl: res.url })} />
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <input className={`${inputCls} flex-1 min-w-[180px] font-mono text-xs`} placeholder="Private ZIP file ID" value={editing.privateFileId || ''} readOnly />
                <FileUploadButton label="Upload Protected ZIP" accept=".zip,application/zip" kind="zip" category="product" onUploaded={(res) => res.privateFileId && setEditing({ ...editing, privateFileId: res.privateFileId })} />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs text-[#9AA1AE] border border-white/[0.12] hover:border-[#00E5FF] hover:text-[#E2E5EB] cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] cursor-pointer">
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function SocialEditor({
  items,
  onSave,
  onDelete,
}: {
  items: SocialLink[];
  onSave: (item: Partial<SocialLink> & { platform: string; url: string }, isNew: boolean) => Promise<void>;
  onDelete: (id: string, platform: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState<(Partial<SocialLink> & { isNew: boolean }) | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.platform || !editing?.url) return;
    await onSave({ ...editing, platform: editing.platform, url: editing.url }, editing.isNew);
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-3xl tracking-wide text-[#E2E5EB]">Connect &amp; Social Links</h2>
        <button
          type="button"
          onClick={() => setEditing({ isNew: true, platform: '', handle: '', url: '', iconKey: 'link', enabled: true, sortOrder: items.length + 1 })}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Platform
        </button>
      </div>

      <div className="divide-y divide-white/[0.08] border border-white/[0.08] bg-[#0B0C10]">
        {items.map((s) => (
          <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-medium text-[#E2E5EB]">{s.platform}</p>
              <p className="text-xs text-[#9AA1AE]">{s.url}</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-[#9AA1AE]">{s.enabled ? 'Visible' : 'Hidden'}</span>
              <button type="button" onClick={() => setEditing({ ...s, isNew: false })} className="text-[#E2E5EB] hover:text-[#00E5FF] hover:underline cursor-pointer">
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Remove ${s.platform}?`)) void onDelete(s.id, s.platform);
                }}
                aria-label={`Remove ${s.platform}`}
                className="text-[#FF3B5C] hover:opacity-80 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setEditing(null)} className="absolute inset-0 bg-black/75" />
          <form onSubmit={submit} className="relative z-10 w-full max-w-md bg-[#0B0C10] border border-white/[0.12] p-6 space-y-4">
            <h3 className="font-display text-2xl text-[#E2E5EB]">{editing.isNew ? 'Add Social Platform' : `Edit ${editing.platform}`}</h3>
            <div>
              <label className={labelCls}>Platform Name</label>
              <input className={inputCls} required value={editing.platform || ''} onChange={(e) => setEditing({ ...editing, platform: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Handle / Label</label>
              <input className={inputCls} value={editing.handle || ''} onChange={(e) => setEditing({ ...editing, handle: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Profile URL</label>
              <input type="url" className={inputCls} required value={editing.url || ''} onChange={(e) => setEditing({ ...editing, url: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Icon Key</label>
                <select className={inputCls} value={editing.iconKey || 'link'} onChange={(e) => setEditing({ ...editing, iconKey: e.target.value })}>
                  <option value="spotify">Spotify</option>
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                  <option value="x">X</option>
                  <option value="soundcloud">SoundCloud</option>
                  <option value="link">Globe / Other</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Order</label>
                <input type="number" className={inputCls} value={editing.sortOrder ?? 1} onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })} />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#E2E5EB]">
              <input type="checkbox" className="accent-[#00E5FF]" checked={editing.enabled !== false} onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })} />
              Show on public site
            </label>
            <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs text-[#9AA1AE] border border-white/[0.12] hover:border-[#00E5FF] hover:text-[#E2E5EB] cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 text-xs font-semibold bg-[#00E5FF] text-[#040406] hover:bg-[#38BDF8] cursor-pointer">
                Save Link
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
