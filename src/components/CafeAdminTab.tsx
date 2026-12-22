import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Coffee,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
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

interface CafeDefaultInfo {
  source: 'saved-default' | 'profile-default' | 'builtin-default';
  sourceName: string;
  profileId: string | null;
  updatedAt: string | null;
  count: number;
  onCount: number;
}

interface NoticeState {
  text: string;
  type: 'success' | 'error';
}

function formatApiError(res: Response, data: any, fallback: string): string {
  if (res.status === 429) {
    const retryAfter = res.headers.get('Retry-After');
    return retryAfter
      ? `Too many requests — please wait ${retryAfter}s and try again.`
      : 'Too many requests — please wait a moment and try again.';
  }
  if (res.status === 401) {
    return 'Session expired — please sign in to Admin again.';
  }
  return typeof data?.error === 'string' && data.error.trim() ? data.error : fallback;
}

export const CafeAdminTab: React.FC = () => {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [profiles, setProfiles] = useState<CafeProfile[]>([]);
  const [defaultInfo, setDefaultInfo] = useState<CafeDefaultInfo | null>(null);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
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

  const getAuthHeaders = useCallback(() => {
    const token = window.sessionStorage.getItem('kesari_admin_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const showNotice = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    setNotice({ text, type });
    noticeTimerRef.current = window.setTimeout(
      () => setNotice(null),
      type === 'error' ? 6000 : 3500
    );
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const markItemPending = useCallback((id: string, active: boolean) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (active) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const loadMenuAndProfiles = useCallback(
    async (isMounted: () => boolean = () => true) => {
      setLoading(true);
      setLoadError(null);
      try {
        const [menuRes, profRes] = await Promise.all([
          fetch('/api/admin/cafe-menu', {
            headers: getAuthHeaders(),
            cache: 'no-store',
          }),
          fetch('/api/admin/cafe-menu/profiles', {
            headers: getAuthHeaders(),
            cache: 'no-store',
          }),
        ]);

        const menuData = await menuRes.json().catch(() => null);
        if (!isMounted()) return;

        if (!menuRes.ok || !menuData?.ok || !Array.isArray(menuData.items)) {
          setLoadError(formatApiError(menuRes, menuData, 'Failed to load live café menu.'));
          return;
        }

        setItems(menuData.items);
        if (menuData.defaultInfo) {
          setDefaultInfo(menuData.defaultInfo);
        }

        const profData = await profRes.json().catch(() => null);
        if (!isMounted()) return;
        if (profRes.ok && profData?.ok && Array.isArray(profData.profiles)) {
          setProfiles(profData.profiles);
        } else if (!profRes.ok) {
          showNotice(formatApiError(profRes, profData, 'Failed to load saved profiles.'), 'error');
        }
      } catch {
        if (!isMounted()) return;
        setLoadError('Network error loading café menu. Click Retry to try again.');
      } finally {
        if (isMounted()) setLoading(false);
      }
    },
    [getAuthHeaders, showNotice]
  );

  useEffect(() => {
    let active = true;
    void loadMenuAndProfiles(() => active);
    return () => {
      active = false;
    };
  }, [loadMenuAndProfiles]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (catFilter !== 'all' && item.categoryId !== catFilter) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [items, search, catFilter]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const cleanName = newName.trim();
    const price = Number(newPrice);
    if (!cleanName || !Number.isFinite(price) || price <= 0) {
      showNotice('Enter a valid item name and price greater than ₹0.', 'error');
      return;
    }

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
      const data = await res.json().catch(() => null);
      if (res.ok && data?.item) {
        setItems((prev) => [data.item, ...prev.filter((it) => it.id !== data.item.id)]);
        setNewName('');
        setNewBadge('');
        showNotice(`Added "${cleanName}" to Café menu!`);
      } else {
        showNotice(formatApiError(res, data, 'Failed to add item.'), 'error');
      }
    } catch {
      showNotice('Network error adding item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateItem = async (
    item: MenuItem,
    patch: Partial<Pick<MenuItem, 'name' | 'price' | 'category' | 'categoryId' | 'badge' | 'available'>>,
    successMessage: string
  ): Promise<boolean> => {
    if (pendingIds.has(item.id)) return false;
    markItemPending(item.id, true);
    try {
      const res = await fetch(`/api/admin/cafe-menu/${encodeURIComponent(item.id)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.item) {
        setItems((prev) => prev.map((it) => (it.id === item.id ? data.item : it)));
        showNotice(successMessage);
        return true;
      }
      showNotice(formatApiError(res, data, `Failed to update "${item.name}".`), 'error');
      return false;
    } catch {
      showNotice(`Network error updating "${item.name}".`, 'error');
      return false;
    } finally {
      markItemPending(item.id, false);
    }
  };

  const handleSaveItemPrice = async (item: MenuItem) => {
    const price = Number(item.price);
    if (!Number.isFinite(price) || price <= 0) {
      showNotice('Price must be greater than ₹0.', 'error');
      return;
    }
    await handleUpdateItem(item, { price }, `Updated "${item.name}" (₹${price})`);
  };

  const handleToggleAvailable = async (item: MenuItem) => {
    if (pendingIds.has(item.id)) return;
    const nextAvailable = item.available === false;
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, available: nextAvailable } : it))
    );
    const ok = await handleUpdateItem(
      item,
      { available: nextAvailable },
      `"${item.name}" turned ${nextAvailable ? 'ON' : 'OFF'}`
    );
    if (!ok) {
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, available: item.available } : it))
      );
    }
  };

  const handleDeleteItem = async (item: MenuItem) => {
    if (pendingIds.has(item.id)) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Permanently remove "${item.name}" from the Café menu?`)
    ) {
      return;
    }
    markItemPending(item.id, true);
    try {
      const res = await fetch(`/api/admin/cafe-menu/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setItems((prev) => prev.filter((it) => it.id !== item.id));
        showNotice(`Removed "${item.name}" from Café menu.`);
      } else {
        showNotice(formatApiError(res, data, 'Failed to remove item.'), 'error');
      }
    } catch {
      showNotice('Network error removing item.', 'error');
    } finally {
      markItemPending(item.id, false);
    }
  };

  const handleSetCurrentAsDefault = async () => {
    if (saving || items.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/cafe-menu/set-default', {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        if (data.defaultInfo) setDefaultInfo(data.defaultInfo);
        showNotice(`Saved current menu (${data.onCount}/${data.count} ON) as Default!`);
      } else {
        showNotice(formatApiError(res, data, 'Failed to save default.'), 'error');
      }
    } catch {
      showNotice('Network error saving default.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (saving) return;
    const sourceLabel = defaultInfo?.sourceName || 'saved Default';
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        `Restore menu ON/OFF states from "${sourceLabel}"?\n\nYour extra added dishes will NOT be deleted — they stay in the menu and are turned OFF.`
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/cafe-menu/reset', {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.items)) {
        setItems(data.items);
        if (data.defaultInfo) setDefaultInfo(data.defaultInfo);
        setActiveProfileId(data.profileId || null);
        const keptMsg =
          data.keptOffCount > 0 ? ` ${data.keptOffCount} extra dish(es) kept OFF.` : '';
        showNotice(
          `Restored "${data.sourceName || 'Default'}" (${data.onCount}/${data.totalCount} ON).${keptMsg}`
        );
      } else {
        showNotice(formatApiError(res, data, 'Failed to restore default.'), 'error');
      }
    } catch {
      showNotice('Network error restoring default.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    if (saving || items.length === 0) return;
    const clean = profileName.trim();
    if (!clean) {
      showNotice('Enter a profile name first.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/cafe-menu/profiles', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name: clean }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.profiles)) {
        setProfiles(data.profiles);
        if (data.profile?.id) setActiveProfileId(data.profile.id);
        setProfileName('');
        showNotice(`Saved profile "${clean}" (${data.profile?.onCount ?? 0} ON)!`);
      } else {
        showNotice(formatApiError(res, data, 'Failed to save profile.'), 'error');
      }
    } catch {
      showNotice('Network error saving profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyProfile = async (prof: CafeProfile) => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/cafe-menu/profiles/${encodeURIComponent(prof.id)}/apply`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.items)) {
        setItems(data.items);
        setActiveProfileId(prof.id);
        const onCount = data.items.filter((i: MenuItem) => i.available !== false).length;
        const keptMsg =
          data.keptOffCount > 0 ? ` ${data.keptOffCount} extra dish(es) kept OFF.` : '';
        showNotice(
          `Auto-toggled to "${prof.name}" (${onCount}/${data.items.length} ON).${keptMsg}`
        );
      } else {
        showNotice(formatApiError(res, data, 'Failed to apply profile.'), 'error');
      }
    } catch {
      showNotice('Network error applying profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProfile = async (prof: CafeProfile) => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/cafe-menu/profiles/${encodeURIComponent(prof.id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.profiles)) {
        setProfiles(data.profiles);
        if (activeProfileId === prof.id) setActiveProfileId(null);
        showNotice(`Deleted profile "${prof.name}".`);
      } else {
        showNotice(formatApiError(res, data, 'Failed to delete profile.'), 'error');
      }
    } catch {
      showNotice('Network error deleting profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onCount = items.filter((i) => i.available !== false).length;

  return (
    <section aria-label="Café Menu Manager" className="space-y-4">
      <form
        onSubmit={handleAddItem}
        className="surface-charcoal rounded-[26px] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
              CAFÉ MENU MANAGER (LIVE DB)
            </p>
            <h3 className="text-base font-bold text-white flex items-center gap-2 mt-0.5">
              <Coffee className="w-4 h-4 text-[#D8FF48]" />
              <span>
                Add, Edit Price, or Toggle Café Items ({onCount}/{items.length} ON)
              </span>
            </h3>
            {defaultInfo && (
              <p className="text-[11px] text-white/50 mt-0.5">
                Active Default: <span className="text-white/75 font-medium">{defaultInfo.sourceName}</span>{' '}
                ({defaultInfo.onCount}/{defaultInfo.count} ON) · Extra dishes stay saved and turn OFF on restore
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadMenuAndProfiles()}
              disabled={loading || saving}
              className="h-9 px-3 rounded-full bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-medium text-white/80 inline-flex items-center gap-1.5 disabled:opacity-50"
              title="Reload live menu from database"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSetCurrentAsDefault()}
              disabled={saving || loading || items.length === 0}
              className="h-9 px-3.5 rounded-full bg-[#D8FF48]/15 hover:bg-[#D8FF48]/25 border border-[#D8FF48]/40 text-xs font-semibold text-[#D8FF48] inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Set Current as Default</span>
            </button>
            <button
              type="button"
              onClick={() => void handleResetDefault()}
              disabled={saving || loading}
              className="h-9 px-3.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-medium text-white/80 inline-flex items-center gap-1.5 disabled:opacity-50"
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
                disabled={saving || items.length === 0}
                className="h-8 px-3 rounded-lg bg-white text-[#07070A] text-xs font-bold hover:bg-white/90 shrink-0 disabled:opacity-50"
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
                      className="inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <span>{prof.name}</span>
                      <span className={`text-[10px] ${isActive ? 'text-black/70' : 'text-white/45'}`}>
                        ({prof.onCount}/{prof.totalCount} ON)
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProfile(prof)}
                      disabled={saving}
                      aria-label={`Delete ${prof.name}`}
                      className={`w-5 h-5 rounded-full flex items-center justify-center disabled:opacity-50 ${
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
            className="sm:col-span-1 h-10 rounded-xl bg-[#D8FF48] text-black text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-[#C8EE38] disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span className="sm:hidden">Add</span>
          </button>
        </div>

        {notice && (
          <p
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`text-xs font-semibold flex items-center gap-1.5 ${
              notice.type === 'error' ? 'text-rose-300' : 'text-[#D8FF48]'
            }`}
          >
            {notice.type === 'error' && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
            <span>{notice.text}</span>
          </p>
        )}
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
          <p className="text-xs text-white/50 py-6 text-center">Loading live menu...</p>
        ) : loadError ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-center space-y-2.5">
            <p className="text-xs text-rose-200 font-medium flex items-center justify-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loadError}</span>
            </p>
            <button
              type="button"
              onClick={() => void loadMenuAndProfiles()}
              className="h-8 px-4 rounded-full bg-white text-[#07070A] text-xs font-bold hover:bg-white/90 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <p className="text-xs text-white/50 py-6 text-center">No matching café items found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
            {filteredItems.map((item) => {
              const isAvailable = item.available !== false;
              const isEditing = editingItemId === item.id;
              const isItemPending = pendingIds.has(item.id);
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
                        disabled={isItemPending}
                        onClick={async () => {
                          const cleanName = editDraft.name.trim();
                          const price = Number(editDraft.price);
                          if (!cleanName || !Number.isFinite(price) || price <= 0) {
                            showNotice('Enter a valid name and price greater than ₹0.', 'error');
                            return;
                          }
                          const cat = MENU_CATEGORIES.find((c) => c.id === editDraft.categoryId);
                          const ok = await handleUpdateItem(
                            item,
                            {
                              name: cleanName,
                              price,
                              categoryId: editDraft.categoryId,
                              category: cat?.label || item.category,
                              badge: editDraft.badge.trim(),
                            },
                            `Saved changes to "${cleanName}"`
                          );
                          if (ok) setEditingItemId(null);
                        }}
                        className="flex-1 h-8 rounded-lg bg-[#D8FF48] hover:bg-[#C8EE38] text-[#07070A] text-xs font-bold disabled:opacity-50"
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
                  } ${isItemPending ? 'opacity-70' : ''}`}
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
                      disabled={isItemPending || saving}
                      onClick={() => void handleToggleAvailable(item)}
                      title={isAvailable ? 'Available (click to turn off)' : 'Unavailable (click to turn on)'}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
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
                        disabled={isItemPending}
                        value={item.price}
                        onChange={(e) => {
                          const price = Number(e.target.value);
                          if (!Number.isFinite(price) || price < 0) return;
                          setItems((prev) =>
                            prev.map((it) => (it.id === item.id ? { ...it, price } : it))
                          );
                        }}
                        className="w-12 bg-transparent text-xs font-mono font-bold text-white focus:outline-none disabled:opacity-50"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isItemPending}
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
                      className="w-8 h-8 rounded-lg bg-white/8 hover:bg-[#D8FF48] text-white/75 hover:text-black flex items-center justify-center transition-colors disabled:opacity-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isItemPending}
                      onClick={() => void handleSaveItemPrice(item)}
                      aria-label={`Save ${item.name}`}
                      className="w-8 h-8 rounded-lg bg-white/8 hover:bg-[#D8FF48] text-white/75 hover:text-black flex items-center justify-center transition-colors disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isItemPending || saving}
                      onClick={() => void handleDeleteItem(item)}
                      aria-label={`Remove ${item.name}`}
                      className="w-8 h-8 rounded-lg bg-white/5 hover:bg-rose-500/20 text-white/55 hover:text-rose-300 flex items-center justify-center transition-colors disabled:opacity-50"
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
