import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Dices, Plus, Search, X } from "lucide-react";
import { PLATE_COLORS } from "../data/presets";
import { formatIDR } from "../lib/money";
import FoodSticker from "./FoodSticker";
import FriendFace from "./FriendFace";

const POKE_LINES = ["Gas patungan!", "Siap transfer!", "Jangan lupa QRIS", "Aman bos!", "Porsi pas!"];

export default function FriendPlates({
  rows,
  maxUnpaidId,
  hoveredFriendId,
  selectedItemId,
  payerHeroId,
  plateRefs,
  newFriendName,
  onNewFriendName,
  onAddFriend,
  onRemoveFriend,
  onToggleAssign,
  onTogglePaid,
  onSpinPayer,
}) {
  const [pokeBubble, setPokeBubble] = useState({ id: null, text: "" });
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter === "paid" && !row.isPaid) return false;
      if (statusFilter === "unpaid" && row.isPaid) return false;
      if (q) {
        const nameMatch = row.friend.name.toLowerCase().includes(q);
        const itemMatch = row.plateItems.some((it) => it.name.toLowerCase().includes(q));
        if (!nameMatch && !itemMatch) return false;
      }
      return true;
    });
  }, [rows, searchQuery, statusFilter]);

  const unpaidCount = rows.filter((r) => !r.isPaid).length;
  const paidCount = rows.length - unpaidCount;

  function handlePoke(friendId) {
    const line = POKE_LINES[Math.floor(Math.random() * POKE_LINES.length)];
    setPokeBubble({ id: friendId, text: line });
    setTimeout(() => {
      setPokeBubble((prev) => (prev.id === friendId ? { id: null, text: "" } : prev));
    }, 1700);
  }

  return (
    <section className="plates-section" aria-label="Meja piring teman">
      <div className="plates-header">
        <div>
          <h2 className="neo-h2">Meja Teman</h2>
          <p className="neo-sub">
            {selectedItemId
              ? "Klik piring teman untuk taruh/lepas menu terpilih."
              : "Seret stiker 3D ke piring, cari teman, atau kocok siapa yang talangin."}
          </p>
        </div>

        <div className="plates-actions-row">
          <button type="button" className="neo-btn neo-btn-yellow" onClick={onSpinPayer}>
            <Dices size={17} />
            <span>Kocok Talangin</span>
          </button>

          <form className="friend-add-form" onSubmit={onAddFriend}>
            <input
              type="text"
              className="neo-input"
              value={newFriendName}
              onChange={(e) => onNewFriendName(e.target.value)}
              placeholder="Tambah teman..."
              aria-label="Tambah nama teman"
            />
            <button type="submit" className="neo-btn neo-btn-green">
              <Plus size={17} />
              <span>Teman</span>
            </button>
          </form>
        </div>
      </div>

      {/* Search & Status Filter for Meja Teman */}
      <div className="plates-filter-bar">
        <div className="plates-search-wrap">
          <Search size={16} className="plates-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="neo-input plates-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama teman atau menu..."
            aria-label="Cari teman di meja"
          />
          {searchQuery && (
            <button
              type="button"
              className="plates-search-clear"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="plates-status-pills" role="group" aria-label="Filter status bayar">
          <button
            type="button"
            className={`neo-chip-btn ${statusFilter === "all" ? "is-active" : ""}`}
            onClick={() => setStatusFilter("all")}
          >
            Semua ({rows.length})
          </button>
          <button
            type="button"
            className={`neo-chip-btn ${statusFilter === "unpaid" ? "is-active" : ""}`}
            onClick={() => setStatusFilter("unpaid")}
          >
            Belum ({unpaidCount})
          </button>
          <button
            type="button"
            className={`neo-chip-btn ${statusFilter === "paid" ? "is-active" : ""}`}
            onClick={() => setStatusFilter("paid")}
          >
            Lunas ({paidCount})
          </button>
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <div className="plates-empty-box">
          <p className="plate-empty">Tidak ada teman yang cocok dengan pencarian/filter.</p>
          <button
            type="button"
            className="neo-chip-btn is-active"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="plates-grid">
          {visibleRows.map((row) => {
            const theme = PLATE_COLORS[row.friend.colorIdx % PLATE_COLORS.length];
            const isHovered = hoveredFriendId === row.friend.id;
            const isPayerHero = payerHeroId === row.friend.id;
            const status = row.isPaid
              ? "paid"
              : row.friend.id === maxUnpaidId && rows.length > 1
                ? "heavy"
                : "normal";

            const activeBubble = isHovered
              ? "Lepas di sini!"
              : pokeBubble.id === row.friend.id
                ? pokeBubble.text
                : isPayerHero
                  ? "Talangin dulu!"
                  : null;

            return (
              <motion.article
                key={row.friend.id}
                ref={(el) => {
                  if (el) plateRefs.current[row.friend.id] = el;
                  else delete plateRefs.current[row.friend.id];
                }}
                animate={{
                  scale: isHovered ? 1.03 : isPayerHero ? 1.015 : 1,
                  y: isHovered ? -4 : 0,
                }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
                className={`plate-card ${isHovered ? "is-drop-target" : ""} ${isPayerHero ? "is-payer-hero" : ""} ${selectedItemId ? "is-clickable" : ""}`}
                onClick={() => {
                  if (selectedItemId) onToggleAssign(selectedItemId, row.friend.id);
                }}
              >
                <div className="plate-banner" style={{ backgroundColor: theme.header }}>
                  <div className="plate-identity">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.1, rotate: -6 }}
                      whileTap={{ scale: 0.88, rotate: 8 }}
                      className="avatar-poke-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePoke(row.friend.id);
                      }}
                      aria-label={`Interaksi dengan ${row.friend.name}`}
                    >
                      <FriendFace colorIdx={row.friend.colorIdx} status={status} size={46} />
                    </motion.button>
                    <div>
                      <div className="plate-name-row">
                        <span className="plate-name">{row.friend.name}</span>
                        <AnimatePresence>
                          {activeBubble && (
                            <motion.span
                              initial={{ opacity: 0, scale: 0.7, y: 4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.7 }}
                              className="reaction-bubble"
                            >
                              {activeBubble}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <div className="plate-pct mono">
                        {Math.round(row.pct)}% • {status === "heavy" ? "porsi terbesar" : row.isPaid ? "beres" : "aktif"}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="plate-remove-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFriend(row.friend.id);
                    }}
                    aria-label={`Hapus ${row.friend.name}`}
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="plate-body">
                  <div className="plate-stickers">
                    {row.plateItems.length === 0 ? (
                      <span className="plate-empty">Seret stiker menu ke sini</span>
                    ) : (
                      row.plateItems.map((it) => (
                        <motion.button
                          key={it.id}
                          type="button"
                          layout
                          initial={{ scale: 0.85, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          className="plate-item-pill"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleAssign(it.id, row.friend.id);
                          }}
                          title="Klik untuk lepas dari piring"
                        >
                          <FoodSticker type={it.sticker} size={28} label={it.name} />
                          <span className="plate-item-label">{it.name}</span>
                          <span className="plate-item-share mono">{formatIDR(it.splitPrice)}</span>
                        </motion.button>
                      ))
                    )}
                  </div>

                  <div className="plate-footer">
                    <div>
                      <span className="plate-total-label">Total bayar</span>
                      <div className="plate-total mono">{formatIDR(row.total)}</div>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      className={`neo-stamp-btn ${row.isPaid ? "is-lunas" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePaid(row.friend.id);
                      }}
                      aria-pressed={row.isPaid}
                    >
                      {row.isPaid && <Check size={15} />}
                      <span>{row.isPaid ? "LUNAS!" : "Stempel LUNAS"}</span>
                    </motion.button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
