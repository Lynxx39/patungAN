import { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Moon, Plus, Receipt, Sun, Trash2 } from "lucide-react";
import { PRESET_BILLS } from "./data/presets";
import { buildWhatsAppText, computeSplit, exportReceiptPng, formatIDR } from "./lib/money";
import MenuTray from "./components/MenuTray";
import FriendPlates from "./components/FriendPlates";
import ReceiptDrawer from "./components/ReceiptDrawer";

const STORAGE_KEY = "patungan_sessions_v4";

function makeInitialSessions() {
  return Object.values(PRESET_BILLS).map((p) => ({
    id: p.id,
    title: p.title,
    paymentNote: p.paymentNote,
    taxRate: p.taxRate,
    serviceRate: p.serviceRate,
    discount: p.discount,
    friends: p.friends.map((f) => ({ ...f })),
    items: p.items.map((it) => ({ ...it, sharedBy: [...it.sharedBy] })),
    paid: { ...p.paid },
  }));
}

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
        return {
          sessions: parsed.sessions,
          activeId: parsed.activeId || parsed.sessions[0].id,
          theme: parsed.theme === "dark" ? "dark" : "light",
        };
      }
    }
  } catch (err) {
    console.warn("Storage load error:", err);
  }
  const sessions = makeInitialSessions();
  return { sessions, activeId: sessions[0].id, theme: "light" };
}

export default function App() {
  const initial = useMemo(() => loadInitial(), []);
  const [sessions, setSessions] = useState(initial.sessions);
  const [activeId, setActiveId] = useState(initial.activeId);
  const [theme, setTheme] = useState(initial.theme);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [hoveredFriendId, setHoveredFriendId] = useState(null);
  const [payerHeroId, setPayerHeroId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newFriendName, setNewFriendName] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [copyState, setCopyState] = useState(null);
  const [toast, setToast] = useState("");
  const plateRefs = useRef({});
  const toastTimer = useRef(null);
  const wasAllPaid = useRef(false);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeId) || sessions[0],
    [sessions, activeId]
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessions, activeId, theme }));
    } catch (err) {
      console.warn("Storage save error:", err);
    }
  }, [sessions, activeId, theme]);

  function updateActiveSession(updater) {
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? updater(s) : s))
    );
  }

  const summary = useMemo(() => computeSplit(activeSession), [activeSession]);

  useEffect(() => {
    if (summary.allPaid && !wasAllPaid.current && summary.rows.length > 0) {
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      if (!reduced) {
        confetti({ particleCount: 75, spread: 70, origin: { y: 0.7 } });
      }
    }
    wasAllPaid.current = summary.allPaid;
  }, [summary.allPaid, summary.rows.length]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    function onKey(e) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  function showToast(msg) {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }

  /* Session CRUD */
  function handleCreateSession() {
    const id = `pat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const nextNum = sessions.length + 1;
    const fresh = {
      id,
      title: `Patungan #${nextNum}`,
      paymentNote: "",
      taxRate: 10,
      serviceRate: 5,
      discount: 0,
      friends: [
        { id: `f_${Date.now()}_1`, name: "Kamu", colorIdx: 0 },
        { id: `f_${Date.now()}_2`, name: "Teman 1", colorIdx: 1 },
      ],
      items: [],
      paid: {},
    };
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(id);
    setSelectedItemId(null);
    setPayerHeroId(null);
    showToast(`Sesi "${fresh.title}" dibuat!`);
  }

  function handleDeleteSession(id) {
    if (sessions.length <= 1) {
      showToast("Minimal sisakan 1 sesi patungan");
      return;
    }
    const nextList = sessions.filter((s) => s.id !== id);
    setSessions(nextList);
    if (activeId === id) {
      setActiveId(nextList[0].id);
      setSelectedItemId(null);
    }
    showToast("Sesi patungan dihapus");
  }

  /* Drag & Plate (viewport-safe coordinates) */
  function getViewportPoint(event, info) {
    if (event?.changedTouches?.[0]) {
      return { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY };
    }
    if (typeof event?.clientX === "number" && typeof event?.clientY === "number") {
      return { x: event.clientX, y: event.clientY };
    }
    return {
      x: (info?.point?.x || 0) - window.scrollX,
      y: (info?.point?.y || 0) - window.scrollY,
    };
  }

  function findPlateAtPoint(event, info) {
    const pt = getViewportPoint(event, info);
    for (const [fid, el] of Object.entries(plateRefs.current)) {
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (pt.x >= rect.left - 12 && pt.x <= rect.right + 12 && pt.y >= rect.top - 12 && pt.y <= rect.bottom + 12) {
        return fid;
      }
    }
    return null;
  }

  function handleDragMove(event, info) {
    setHoveredFriendId(findPlateAtPoint(event, info));
  }

  function handleDragDrop(itemId, event, info) {
    const targetFriendId = findPlateAtPoint(event, info);
    setHoveredFriendId(null);
    if (!targetFriendId) return;

    const targetFriend = activeSession.friends.find((f) => f.id === targetFriendId);
    const targetItem = activeSession.items.find((it) => it.id === itemId);
    const alreadyOnPlate = targetItem?.sharedBy.includes(targetFriendId);

    updateActiveSession((prev) => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id !== itemId) return it;
        if (it.sharedBy.includes(targetFriendId)) return it;
        return { ...it, sharedBy: [...it.sharedBy, targetFriendId] };
      }),
    }));
    if (targetFriend) {
      showToast(
        alreadyOnPlate
          ? `${targetItem?.name} sudah ada di piring ${targetFriend.name}`
          : `${targetItem?.name} masuk piring ${targetFriend.name}!`
      );
    }
  }

  function handleToggleAssign(itemId, friendId) {
    updateActiveSession((prev) => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id !== itemId) return it;
        const exists = it.sharedBy.includes(friendId);
        return {
          ...it,
          sharedBy: exists ? it.sharedBy.filter((id) => id !== friendId) : [...it.sharedBy, friendId],
        };
      }),
    }));
  }

  function handleAddItem(e) {
    e.preventDefault();
    const name = newItemName.trim();
    const price = Number(String(newItemPrice).replace(/[^0-9]/g, "")) || 0;
    if (!name || price <= 0) {
      showToast("Isi nama menu dan harga valid");
      return;
    }
    const id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    updateActiveSession((prev) => ({
      ...prev,
      items: [
        { id, name, price, qty: 1, sticker: "coffee", sharedBy: prev.friends.map((f) => f.id) },
        ...prev.items,
      ],
    }));
    setNewItemName("");
    setNewItemPrice("");
  }

  function handleUpdateItem(itemId, patch) {
    updateActiveSession((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    }));
    showToast("Menu diperbarui");
  }

  function handleAddFriend(e) {
    e.preventDefault();
    const name = newFriendName.trim();
    if (!name) return;
    const id = `f_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    updateActiveSession((prev) => ({
      ...prev,
      friends: [...prev.friends, { id, name, colorIdx: prev.friends.length % 6 }],
    }));
    setNewFriendName("");
  }

  function handleRemoveFriend(id) {
    if (activeSession.friends.length <= 1) {
      showToast("Minimal sisakan 1 orang");
      return;
    }
    updateActiveSession((prev) => {
      const nextPaid = { ...prev.paid };
      delete nextPaid[id];
      return {
        ...prev,
        friends: prev.friends.filter((f) => f.id !== id),
        items: prev.items.map((it) => ({
          ...it,
          sharedBy: it.sharedBy.filter((fid) => fid !== id),
        })),
        paid: nextPaid,
      };
    });
  }

  function handleSpinPayer() {
    if (activeSession.friends.length === 0) return;
    let ticks = 0;
    const timer = setInterval(() => {
      const pick = activeSession.friends[Math.floor(Math.random() * activeSession.friends.length)];
      setPayerHeroId(pick.id);
      ticks += 1;
      if (ticks >= 10) {
        clearInterval(timer);
        showToast(`${pick.name} terpilih talangin kasir dulu!`);
      }
    }, 85);
  }

  async function handleCopyWA() {
    const text = buildWhatsAppText(activeSession, summary);
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (err) {
      console.warn("Clipboard failed:", err);
    }
    setCopyState(ok ? "copied" : "failed");
    showToast(ok ? "Tagihan WA disalin!" : "Clipboard diblokir");
    setTimeout(() => setCopyState(null), 1800);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-lockup">
            <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">
              <rect x="4" y="4" width="56" height="56" rx="16" fill="#FFE600" stroke="#18181B" strokeWidth="5" />
              <path
                d="M20 18h24v28l-4-3-4 3-4-3-4 3-4-3-4 3V18z"
                fill="#FFFFFF"
                stroke="#18181B"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path d="M26 27h12M26 34h8" stroke="#FF5E5B" strokeWidth="4" strokeLinecap="round" />
            </svg>
            <span className="brand-title">
              patung<span>AN</span>
            </span>
          </div>

          <div className="topbar-actions">
            <span className="total-badge mono">{formatIDR(summary.grandTotal)}</span>
            <button
              type="button"
              className="neo-icon-btn"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              aria-label={theme === "dark" ? "Mode terang" : "Mode gelap"}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button type="button" className="neo-btn neo-btn-coral" onClick={() => setDrawerOpen(true)}>
              <Receipt size={17} />
              <span>Struk &amp; WA</span>
            </button>
          </div>
        </div>
      </header>

      <main className="workspace">
        {/* Full Session CRUD Bar */}
        <section className="session-crud-bar" aria-label="Daftar sesi patungan">
          <div className="session-tabs-scroll">
            {sessions.map((s) => {
              const isActive = s.id === activeSession.id;
              return (
                <div key={s.id} className={`session-pill-wrap ${isActive ? "is-active" : ""}`}>
                  <button
                    type="button"
                    className="session-pill-btn"
                    onClick={() => {
                      setActiveId(s.id);
                      setSelectedItemId(null);
                      setPayerHeroId(null);
                    }}
                  >
                    {s.title || "Tanpa Judul"}
                  </button>
                  {sessions.length > 1 && (
                    <button
                      type="button"
                      className="session-pill-del"
                      onClick={() => handleDeleteSession(s.id)}
                      aria-label={`Hapus sesi ${s.title}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              );
            })}
            <button type="button" className="neo-btn neo-btn-yellow btn-new-session" onClick={handleCreateSession}>
              <Plus size={16} />
              <span>Patungan Baru</span>
            </button>
          </div>

          <div className="session-rename-row">
            <input
              type="text"
              className="session-title-input"
              value={activeSession.title}
              onChange={(e) => updateActiveSession((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Ketik nama acara patungan..."
              aria-label="Edit nama sesi patungan"
            />
          </div>
        </section>

        <div className="stage-grid">
          <MenuTray
            items={activeSession.items}
            friendsCount={activeSession.friends.length}
            selectedItemId={selectedItemId}
            newItemName={newItemName}
            newItemPrice={newItemPrice}
            onNewItemName={setNewItemName}
            onNewItemPrice={setNewItemPrice}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onSelectItem={setSelectedItemId}
            onQtyChange={(id, delta) =>
              updateActiveSession((prev) => ({
                ...prev,
                items: prev.items.map((it) =>
                  it.id === id ? { ...it, qty: Math.max(1, (Number(it.qty) || 1) + delta) } : it
                ),
              }))
            }
            onShareAll={(id) => {
              const allIds = activeSession.friends.map((f) => f.id);
              updateActiveSession((prev) => ({
                ...prev,
                items: prev.items.map((it) =>
                  it.id === id ? { ...it, sharedBy: it.sharedBy.length === allIds.length ? [] : allIds } : it
                ),
              }));
            }}
            onRemoveItem={(id) =>
              updateActiveSession((prev) => ({ ...prev, items: prev.items.filter((it) => it.id !== id) }))
            }
            onDragMove={handleDragMove}
            onDragDrop={handleDragDrop}
          />

          <FriendPlates
            rows={summary.rows}
            maxUnpaidId={summary.maxUnpaidId}
            hoveredFriendId={hoveredFriendId}
            selectedItemId={selectedItemId}
            payerHeroId={payerHeroId}
            plateRefs={plateRefs}
            newFriendName={newFriendName}
            onNewFriendName={setNewFriendName}
            onAddFriend={handleAddFriend}
            onRemoveFriend={handleRemoveFriend}
            onToggleAssign={handleToggleAssign}
            onTogglePaid={(fid) =>
              updateActiveSession((prev) => ({
                ...prev,
                paid: { ...prev.paid, [fid]: !prev.paid?.[fid] },
              }))
            }
            onSpinPayer={handleSpinPayer}
          />
        </div>
      </main>

      <ReceiptDrawer
        open={drawerOpen}
        title={activeSession.title}
        items={activeSession.items}
        summary={summary}
        taxRate={activeSession.taxRate}
        serviceRate={activeSession.serviceRate}
        discount={activeSession.discount}
        paymentNote={activeSession.paymentNote}
        copyState={copyState}
        onClose={() => setDrawerOpen(false)}
        onTitleChange={(title) => updateActiveSession((prev) => ({ ...prev, title }))}
        onTaxChange={(taxRate) => updateActiveSession((prev) => ({ ...prev, taxRate }))}
        onServiceChange={(serviceRate) => updateActiveSession((prev) => ({ ...prev, serviceRate }))}
        onDiscountChange={(discount) => updateActiveSession((prev) => ({ ...prev, discount }))}
        onNoteChange={(paymentNote) => updateActiveSession((prev) => ({ ...prev, paymentNote }))}
        onCopyWA={handleCopyWA}
        onExportPng={() => exportReceiptPng(activeSession, summary)}
      />

      {toast && (
        <div className="toast-pill" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
