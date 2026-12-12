import React, { useEffect, useMemo, useState } from 'react';
import { BookmarkPlus, Coffee, Layers, Pencil, Plus, RotateCcw, Save, Search, Trash2, X } from 'lucide-react';
import {
  DEFAULT_CAFE_MENU,
  MENU_CATEGORIES,
  MenuCategoryId,
  MenuItem,
} from '../data/cafeMenu';

interface CafeProfile {
  id: string;
  name: string;
  updatedAt: string;
  onCount: number;
  totalCount: number;
}

export const CafeAdminTab: React.FC = () => {
  const [items, setItems] = useState<MenuItem[]>(DEFAULT_CAFE_MENU);
  const [profiles, setProfiles] = useState<CafeProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | MenuCategoryId>('all');

  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('120');
  const [newCategoryId, setNewCategoryId] = useState<MenuCategoryId>('mains');
  const [newBadge, setNewBadge] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    price: string;
    categoryId: MenuCategoryId;
    badge: string;
  }>({ name: '', price: '', categoryId: 'mains', badge: '' });

  const getAuthHeaders = () => {
    const token = window.sessionStorage.getItem('kesari_admin_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  useEffect(() => {
    fetch('/api/cafe-menu')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ok && Array.isArray(data.items) && data.items.length > 0) {
          setItems(data.items);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    fetch('/api/admin/cafe-menu/profiles', { headers: getAuthHeaders() })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ok && Array.isArray(data.profiles)) {
          setProfiles(data.profiles);
        }
      })
      .catch(() => {});
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (catFilter !== 'all' && item.categoryId !== catFilter) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [items, search, catFilter]);

  const showNotice = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const price = Number(newPrice);
    if (!cleanName || !Number.isFinite(price) || price <= 0) return;

    const cat = MENU_CATEGORIES.find((c) => c.id === newCategoryId);
    setSaving(true);
    try {
      const res = await fetch('/api/admin/cafe-menu', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          name: cleanName,
          category: cat?.shortLabel || 'Mains',
          categoryId: newCategoryId,
          price,
          badge: newBadge.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.item) {
        setItems((prev) => [data.item, ...prev]);
        setNewName('');
        setNewBadge('');
        showNotice(`Added "${cleanName}" to Café menu!`);
      } else {
        showNotice(data?.error || 'Failed to add item');
      }
    } catch {
      showNotice('Network error adding item');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveItemPrice = async (item: MenuItem) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/cafe-menu/${encodeURIComponent(item.id)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(item),
      });
      if (res.ok) {
        showNotice(`Updated "${item.name}" (₹${item.price})`);
      } else {
        showNotice('Failed to update item');
      }
    } catch {
      showNotice('Network error updating item');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (item: MenuItem) => {
    const nextAvailable = item.available === false;
    const updatedItem: MenuItem = { ...item, available: nextAvailable };
    setItems((prev) => prev.map((it) => (it.id === item.id ? updatedItem : it)));
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/cafe-menu/${encodeURIComponent(item.id)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updatedItem),
      });
      if (res.ok) {
        showNotice(`"${item.name}" turned ${nextAvailable ? 'ON' : 'OFF'}`);
      } else {
        setItems((prev) => prev.map((it) => (it.id === item.id ? item : it)));
        showNotice('Failed to update availability');
      }
    } catch {
      setItems((prev) => prev.map((it) => (it.id === item.id ? item : it)));
      showNotice('Network error updating availability');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/cafe-menu/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setItems((prev) => prev.filter((it) => it.id !== id));
        showNotice('Item removed from Café menu!');
      } else {
        showNotice('Failed to remove item');
      }
    } catch {
      showNotice('Network error removing item');
    } finally {
      setSaving(false);
    }
  };

  const handleSetCurrentAsDefault = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/cafe-menu/set-default', {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        showNotice(`Saved current menu (${data.onCount}/${data.count} ON) as Default!`);
      } else {
        showNotice(data?.error || 'Failed to save default');
      }
    } catch {
      showNotice('Network error saving default');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Restore Café menu to your saved Default (all items return to their saved ON/OFF status)?')
    ) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/cafe-menu/reset', {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data?.items)) {
        setItems(data.items);
        setActiveProfileId(null);
        showNotice('Restored saved Default Café menu!');
      }
    } catch {
      showNotice('Network error restoring default');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    const clean = profileName.trim();
    if (!clean) {
      showNotice('Enter a profile name first');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/cafe-menu/profiles', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name: clean }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data?.profiles)) {
        setProfiles(data.profiles);
        if (data.profile?.id) setActiveProfileId(data.profile.id);
        setProfileName('');
        showNotice(`Saved profile "${clean}" (${data.profile?.onCount ?? 0} ON)!`);
      } else {
        showNotice(data?.error || 'Failed to save profile');
      }
    } catch {
      showNotice('Network error saving profile');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyProfile = async (prof: CafeProfile) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/cafe-menu/profiles/${encodeURIComponent(prof.id)}/apply`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data?.items)) {
        setItems(data.items);
        setActiveProfileId(prof.id);
        showNotice(`Auto-toggled to "${prof.name}" (${prof.onCount}/${prof.totalCount} ON)!`);
      } else {
        showNotice(data?.error || 'Failed to apply profile');
      }
    } catch {
      showNotice('Network error applying profile');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProfile = async (profId: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/cafe-menu/profiles/${encodeURIComponent(profId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data?.profiles)) {
        setProfiles(data.profiles);
        if (activeProfileId === profId) setActiveProfileId(null);
        showNotice('Profile deleted');
      }
    } catch {
      showNotice('Network error deleting profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-label="Café Menu Manager" className="space-y-4">
      <form
        onSubmit={handleAddItem}
        className="surface-charcoal rounded-[26px] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
              CAFÉ MENU MANAGER (REST API)
            </p>
            <h3 className="text-base font-bold text-white flex items-center gap-2 mt-0.5">
              <Coffee className="w-4 h-4 text-[#D8FF48]" />
              <span>Add, Edit Price, or Toggle Café Items ({items.filter((i) => i.available !== false).length}/{items.length} ON)</span>
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSetCurrentAsDefault()}
              disabled={saving}
              className="h-9 px-3.5 rounded-full bg-[#D8FF48]/15 hover:bg-[#D8FF48]/25 border border-[#D8FF48]/40 text-xs font-semibold text-[#D8FF48] inline-flex items-center gap-1.5"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Set Current as Default</span>
            </button>
            <button
              type="button"
              onClick={() => void handleResetDefault()}
              disabled={saving}
              className="h-9 px-3.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-medium text-white/80 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Default</span>
            </button>
          </div>
        </div>

        {/* Saved Profiles Bar (auto-toggle multiple presets) */}
        <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/55 inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#D8FF48]" />
              Menu Profiles (One-Click Auto-Toggle)
            </span>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Profile name (e.g. Event Night)"
                className="flex-1 sm:w-52 h-8 px-3 rounded-lg bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-white/30"
              />
              <button
                type="button"
                onClick={() => void handleSaveProfile()}
                disabled={saving}
                className="h-8 px-3 rounded-lg bg-white text-[#07070A] text-xs font-bold hover:bg-white/90 shrink-0"
              >
                Save Profile
              </button>
            </div>
          </div>

          {profiles.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {profiles.map((prof) => {
                const isActive = activeProfileId === prof.id;
                return (
                  <div
                    key={prof.id}
                    className={`inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full border text-xs transition-all ${
                      isActive
                        ? 'bg-[#D8FF48] text-[#07070A] border-[#D8FF48] font-semibold'
                        : 'bg-white/[0.05] text-white/85 border-white/12 hover:border-white/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleApplyProfile(prof)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5"
                    >
                      <span>{prof.name}</span>
                      <span className={`text-[10px] ${isActive ? 'text-black/70' : 'text-white/45'}`}>
                        ({prof.onCount}/{prof.totalCount} ON)
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProfile(prof.id)}
                      disabled={saving}
                      aria-label={`Delete ${prof.name}`}
                      className={`w-5 h-5 rounded-full flex items-center justify-center ${
                        isActive ? 'hover:bg-black/15 text-black/70' : 'hover:bg-white/15 text-white/50 hover:text-white'
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-white/45">
              Toggle items ON/OFF below, then save a profile (e.g. Morning, Event Night, Weekend) to auto-toggle them anytime.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Item name (e.g. Cold Coffee)"
            className="sm:col-span-4 h-10 px-3.5 rounded-xl bg-black/45 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
          />
          <select
            value={newCategoryId}
            onChange={(e) => setNewCategoryId(e.target.value as MenuCategoryId)}
            className="sm:col-span-3 h-10 px-3 rounded-xl bg-black/45 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
          >
            {MENU_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            required
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="Price ₹"
            className="sm:col-span-2 h-10 px-3 rounded-xl bg-black/45 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-[#D8FF48]"
          />
          <input
            type="text"
            value={newBadge}
            onChange={(e) => setNewBadge(e.target.value)}
            placeholder="Badge (optional)"
            className="sm:col-span-2 h-10 px-3 rounded-xl bg-black/45 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
          />
          <button
            type="submit"
            disabled={saving}
            className="sm:col-span-1 h-10 rounded-xl bg-[#D8FF48] text-black text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-[#C8EE38]"
          >
            <Plus className="w-4 h-4" />
            <span className="sm:hidden">Add</span>
          </button>
        </div>

        {savedMsg && <p className="text-xs font-semibold text-[#D8FF48]">{savedMsg}</p>}
      </form>

      <div className="surface-charcoal rounded-[26px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search café items..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-black/45 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'all' | MenuCategoryId)}
            className="h-10 px-3.5 rounded-xl bg-black/45 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
          >
            <option value="all">All Categories ({items.length})</option>
            {MENU_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-xs text-white/50 py-4 text-center">Loading menu...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
            {filteredItems.map((item) => {
              const isAvailable = item.available !== false;
              const isEditing = editingItemId === item.id;
              if (isEditing) {
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl border border-[#D8FF48]/45 bg-[#10130B] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#D8FF48]">
                        Edit Food Item
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingItemId(null)}
                        aria-label="Cancel edit"
                        className="text-white/55 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                        placeholder="Item name"
                        className="sm:col-span-2 h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
                      />
                      <select
                        value={editDraft.categoryId}
                        onChange={(e) =>
                          setEditDraft((d) => ({ ...d, categoryId: e.target.value as MenuCategoryId }))
                        }
                        className="h-9 px-2.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
                      >
                        {MENU_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        value={editDraft.price}
                        onChange={(e) => setEditDraft((d) => ({ ...d, price: e.target.value }))}
                        placeholder="Price ₹"
                        className="h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-[#D8FF48]"
                      />
                      <input
                        type="text"
                        value={editDraft.badge}
                        onChange={(e) => setEditDraft((d) => ({ ...d, badge: e.target.value }))}
                        placeholder="Badge (optional)"
                        className="sm:col-span-2 h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D8FF48]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={async () => {
                          const cat = MENU_CATEGORIES.find((c) => c.id === editDraft.categoryId);
                          const updated: MenuItem = {
                            ...item,
                            name: editDraft.name.trim() || item.name,
                            price: Math.max(1, Number(editDraft.price) || item.price),
                            categoryId: editDraft.categoryId,
                            category: cat?.label || item.category,
                            badge: editDraft.badge.trim() || undefined,
                          };
                          setItems((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
                          setEditingItemId(null);
                          await handleSaveItemPrice(updated);
                        }}
                        className="flex-1 h-8 rounded-lg bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-xs font-bold"
                      >
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingItemId(null)}
                        className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              }
              return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-2.5 p-3 rounded-2xl border transition-opacity ${
                  isAvailable
                    ? 'bg-black/35 border-white/10'
                    : 'bg-black/20 border-white/5 opacity-60'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white truncate">{item.name}</div>
                  <div className="text-[10.5px] text-white/50 truncate">
                    {item.category}
                    {item.badge ? ` · ${item.badge}` : ''}
                    {!isAvailable ? ' · Off' : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isAvailable}
                    aria-label={`Toggle ${item.name} ${isAvailable ? 'off' : 'on'}`}
                    onClick={() => void handleToggleAvailable(item)}
                    title={isAvailable ? 'Available (click to turn off)' : 'Unavailable (click to turn on)'}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                      isAvailable
                        ? 'bg-[#D8FF48] border-[#D8FF48]'
                        : 'bg-white/10 border-white/15'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full transition-transform ${
                        isAvailable
                          ? 'translate-x-5 bg-[#07070A]'
                          : 'translate-x-1 bg-white/60'
                      }`}
                    />
                  </button>
                  <div className="flex items-center bg-white/5 border border-white/10 rounded-lg px-2 h-8">
                    <span className="text-[11px] text-white/45 mr-1">₹</span>
                    <input
                      type="number"
                      min="1"
                      value={item.price}
                      onChange={(e) => {
                        const price = Number(e.target.value);
                        if (!Number.isFinite(price) || price < 0) return;
                        setItems((prev) =>
                          prev.map((it) => (it.id === item.id ? { ...it, price } : it))
                        );
                      }}
                      className="w-12 bg-transparent text-xs font-mono font-bold text-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItemId(item.id);
                      setEditDraft({
                        name: item.name,
                        price: String(item.price),
                        categoryId: item.categoryId,
                        badge: item.badge || '',
                      });
                    }}
                    aria-label={`Edit ${item.name}`}
                    className="w-8 h-8 rounded-lg bg-white/8 hover:bg-[#D8FF48] text-white/75 hover:text-black flex items-center justify-center transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveItemPrice(item)}
                    aria-label={`Save ${item.name}`}
                    className="w-8 h-8 rounded-lg bg-white/8 hover:bg-[#D8FF48] text-white/75 hover:text-black flex items-center justify-center transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="w-8 h-8 rounded-lg bg-white/5 hover:bg-rose-500/20 text-white/55 hover:text-rose-300 flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
