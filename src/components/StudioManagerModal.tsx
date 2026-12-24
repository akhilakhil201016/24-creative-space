import { useEffect, useState } from 'react';
import { X, Plus, Trash2, Upload, Save, Check } from 'lucide-react';
import type {
  DesignCategory,
  DesignProject,
  PortfolioData,
} from '../types/portfolio';
import {
  DESIGN_CATEGORIES,
  removeDesignProject,
  upsertDesignProject,
} from '../utils/portfolioLogic';

interface StudioManagerModalProps {
  open: boolean;
  data: PortfolioData;
  initialTab?: 'designs' | 'profile' | 'contact';
  onClose: () => void;
  onSavePortfolio: (next: PortfolioData) => Promise<boolean>;
}

async function uploadFileToServer(file: File): Promise<string> {
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: file.name, base64Data }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Upload failed');
  }
  return json.url as string;
}

export function StudioManagerModal({
  open,
  data,
  initialTab = 'designs',
  onClose,
  onSavePortfolio,
}: StudioManagerModalProps) {
  const [tab, setTab] = useState<'designs' | 'profile' | 'contact'>(initialTab);
  const [draft, setDraft] = useState<PortfolioData>(data);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // New Design Form
  const [newDesTitle, setNewDesTitle] = useState('');
  const [newDesCat, setNewDesCat] = useState<DesignCategory>('Movie Posters');
  const [newDesYear, setNewDesYear] = useState('2026');
  const [newDesDesc, setNewDesDesc] = useState('');
  const [newDesSize, setNewDesSize] = useState<'tall' | 'wide' | 'square'>('tall');
  const [newDesImg, setNewDesImg] = useState('/src/assets/images/poster_movie_eclipse_1796651026250.jpg');

  useEffect(() => {
    setDraft(data);
    setTab(initialTab);
  }, [data, initialTab, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSaveAll = async (nextDraft: PortfolioData = draft) => {
    setSaving(true);
    setErrorMsg('');
    const ok = await onSavePortfolio(nextDraft);
    setSaving(false);
    if (ok) {
      setSavedNotice('Saved to studio');
      window.setTimeout(() => setSavedNotice(''), 2500);
    } else {
      setErrorMsg('Failed to save changes. Check media URLs.');
    }
  };

  const handleFileUpload = async (
    file: File,
    onUrl: (url: string) => void,
  ) => {
    try {
      setErrorMsg('');
      const url = await uploadFileToServer(file);
      onUrl(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleAddDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesTitle.trim()) {
      setErrorMsg('Please enter a poster or design title.');
      return;
    }
    const newItem: DesignProject = {
      id: `des-${Date.now()}`,
      title: newDesTitle.trim(),
      category: newDesCat,
      year: newDesYear.trim() || '2026',
      description: newDesDesc.trim() || 'Uploaded graphic design composition.',
      imageUrl: newDesImg,
      artworkPreset: 'eclipse',
      layoutSize: newDesSize,
      isTemplateSlot: false,
    };
    const nextDraft = {
      ...draft,
      designs: upsertDesignProject(draft.designs, newItem),
    };
    setDraft(nextDraft);
    setNewDesTitle('');
    setNewDesDesc('');
    await handleSaveAll(nextDraft);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="24 Creative Space Studio Content Manager"
      className="fixed inset-0 z-[85] flex justify-end bg-[#061426]/80"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-[#35B9FF]/30 bg-[#061426] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#103B70] px-6 py-4">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-[#35B9FF]">
              Content Management
            </p>
            <h2 className="font-display text-xl font-bold text-[#F5FAFF]">
              24 Studio Manager
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#35B9FF]">
                <Check className="h-3.5 w-3.5" />
                {savedNotice}
              </span>
            )}
            <button
              type="button"
              onClick={() => handleSaveAll()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#087BCB] px-3.5 py-2 text-xs font-semibold text-[#F5FAFF]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Studio Manager"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#103B70] text-[#F5FAFF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#103B70] px-6 py-3">
          {(
            [
              { id: 'designs', label: 'Graphic Design' },
              { id: 'profile', label: 'About & Studio' },
              { id: 'contact', label: 'Contact & Social' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === item.id
                  ? 'bg-[#087BCB] text-[#F5FAFF]'
                  : 'text-[#A5DFFF]/80'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 rounded-lg border border-red-400/40 bg-red-950/35 px-4 py-2.5 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">

          {tab === 'designs' && (
            <>
              <form
                onSubmit={handleAddDesign}
                className="space-y-4 rounded-xl border border-[#103B70] bg-[#103B70]/15 p-5"
              >
                <h3 className="font-display text-base font-bold text-[#F5FAFF]">
                  Add Graphic Design Artwork
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Poster / artwork title"
                    value={newDesTitle}
                    onChange={(e) => setNewDesTitle(e.target.value)}
                    className="rounded-lg border border-[#103B70] bg-[#061426] px-3.5 py-2.5 text-sm text-[#F5FAFF]"
                  />
                  <select
                    value={newDesCat}
                    onChange={(e) => setNewDesCat(e.target.value as DesignCategory)}
                    className="rounded-lg border border-[#103B70] bg-[#061426] px-3.5 py-2.5 text-sm text-[#F5FAFF]"
                  >
                    {DESIGN_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={newDesSize}
                    onChange={(e) =>
                      setNewDesSize(e.target.value as 'tall' | 'wide' | 'square')
                    }
                    className="rounded-lg border border-[#103B70] bg-[#061426] px-3.5 py-2 text-sm text-[#F5FAFF]"
                  >
                    <option value="tall">Tall Poster</option>
                    <option value="wide">Wide Banner</option>
                    <option value="square">Square Art</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Year"
                    value={newDesYear}
                    onChange={(e) => setNewDesYear(e.target.value)}
                    className="rounded-lg border border-[#103B70] bg-[#061426] px-3.5 py-2 text-sm text-[#F5FAFF]"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#35B9FF]/45 bg-[#061426] px-3 py-2.5 text-xs font-medium text-[#A5DFFF] hover:border-[#35B9FF]">
                  <Upload className="h-3.5 w-3.5 text-[#35B9FF]" />
                  <span>Upload Poster Image (JPG/PNG/WebP)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, setNewDesImg);
                    }}
                  />
                </label>

                <textarea
                  rows={2}
                  placeholder="Artwork description"
                  value={newDesDesc}
                  onChange={(e) => setNewDesDesc(e.target.value)}
                  className="w-full rounded-lg border border-[#103B70] bg-[#061426] px-3.5 py-2 text-sm text-[#F5FAFF]"
                />

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#087BCB] px-4 py-2 text-xs font-semibold text-[#F5FAFF]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Artwork to Gallery</span>
                </button>
              </form>

              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#A5DFFF]">
                  Current Exhibition Artworks ({draft.designs.length})
                </h3>
                {draft.designs.map((des) => (
                  <div
                    key={des.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#103B70] bg-[#103B70]/15 p-4"
                  >
                    <div className="flex-1">
                      <input
                        type="text"
                        aria-label={`Edit title for ${des.title}`}
                        value={des.title}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            designs: upsertDesignProject(prev.designs, {
                              ...des,
                              title: e.target.value,
                            }),
                          }))
                        }
                        className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 font-display text-sm font-bold text-[#F5FAFF] focus:border-[#35B9FF] focus:bg-[#061426] focus:outline-none"
                      />
                      <p className="px-1 text-xs text-[#A5DFFF]/75">
                        {des.category} · {des.year}
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${des.title}`}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          designs: removeDesignProject(prev.designs, des.id),
                        }))
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#103B70] text-[#A5DFFF]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'profile' && (
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="studio-about-heading"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A5DFFF]"
                >
                  About Heading
                </label>
                <input
                  id="studio-about-heading"
                  type="text"
                  value={draft.profile.aboutHeading}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, aboutHeading: e.target.value },
                    }))
                  }
                  className="mt-2 w-full rounded-lg border border-[#103B70] bg-[#103B70]/20 px-4 py-2.5 text-sm text-[#F5FAFF]"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-about-bio"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A5DFFF]"
                >
                  About Bio
                </label>
                <textarea
                  id="studio-about-bio"
                  rows={4}
                  value={draft.profile.aboutDescription}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, aboutDescription: e.target.value },
                    }))
                  }
                  className="mt-2 w-full rounded-lg border border-[#103B70] bg-[#103B70]/20 px-4 py-2.5 text-sm text-[#F5FAFF]"
                />
              </div>
            </div>
          )}

          {tab === 'contact' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="studio-contact-whatsapp"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A5DFFF]"
                >
                  WhatsApp Number (with country code)
                </label>
                <input
                  id="studio-contact-whatsapp"
                  type="text"
                  value={draft.contact.whatsappNumber}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, whatsappNumber: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#103B70] bg-[#103B70]/20 px-4 py-2.5 text-sm text-[#F5FAFF]"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-contact-phone"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A5DFFF]"
                >
                  Phone Number
                </label>
                <input
                  id="studio-contact-phone"
                  type="text"
                  value={draft.contact.phoneNumber}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, phoneNumber: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#103B70] bg-[#103B70]/20 px-4 py-2.5 text-sm text-[#F5FAFF]"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-contact-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A5DFFF]"
                >
                  Gmail / Email Address
                </label>
                <input
                  id="studio-contact-email"
                  type="email"
                  value={draft.contact.email}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, email: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#103B70] bg-[#103B70]/20 px-4 py-2.5 text-sm text-[#F5FAFF]"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-contact-instagram"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A5DFFF]"
                >
                  Instagram URL
                </label>
                <input
                  id="studio-contact-instagram"
                  type="url"
                  value={draft.contact.instagramUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, instagramUrl: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#103B70] bg-[#103B70]/20 px-4 py-2.5 text-sm text-[#F5FAFF]"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-contact-youtube"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A5DFFF]"
                >
                  YouTube URL
                </label>
                <input
                  id="studio-contact-youtube"
                  type="url"
                  value={draft.contact.youtubeUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, youtubeUrl: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#103B70] bg-[#103B70]/20 px-4 py-2.5 text-sm text-[#F5FAFF]"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-contact-facebook"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A5DFFF]"
                >
                  Facebook URL
                </label>
                <input
                  id="studio-contact-facebook"
                  type="url"
                  value={draft.contact.facebookUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, facebookUrl: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#103B70] bg-[#103B70]/20 px-4 py-2.5 text-sm text-[#F5FAFF]"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
