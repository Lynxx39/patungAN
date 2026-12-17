import { useState } from "react";
import { motion } from "framer-motion";
import { Check, GripVertical, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import FoodSticker from "./FoodSticker";
import { formatIDR } from "../lib/money";

const STICKER_TYPES = [
  { id: "coffee", label: "Kopi" },
  { id: "matcha", label: "Matcha" },
  { id: "croissant", label: "Pastry" },
  { id: "fries", label: "Snack" },
  { id: "grill", label: "Grill" },
  { id: "car", label: "Trip" },
];

export default function MenuTray({
  items,
  friendsCount,
  selectedItemId,
  newItemName,
  newItemPrice,
  onNewItemName,
  onNewItemPrice,
  onAddItem,
  onUpdateItem,
  onSelectItem,
  onQtyChange,
  onShareAll,
  onRemoveItem,
  onDragMove,
  onDragDrop,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ name: "", price: "", sticker: "coffee" });

  function startEdit(item) {
    setEditingId(item.id);
    setEditDraft({ name: item.name, price: String(item.price), sticker: item.sticker || "coffee" });
  }

  function saveEdit(e) {
    e.preventDefault();
    const name = editDraft.name.trim();
    const price = Number(String(editDraft.price).replace(/[^0-9]/g, "")) || 0;
    if (!name || price <= 0) return;
    onUpdateItem(editingId, { name, price, sticker: editDraft.sticker });
    setEditingId(null);
  }

  return (
    <section className="neo-panel tray-panel" aria-label="Baki menu dan stiker">
      <div className="panel-head-row">
        <div>
          <h2 className="neo-h2">Baki Menu</h2>
          <p className="neo-sub">Seret stiker 3D ke piring teman, atau klik lalu tap piringnya.</p>
        </div>
        <span className="neo-badge-count mono">{items.length} menu</span>
      </div>

      <form className="tray-add-form" onSubmit={onAddItem}>
        <input
          type="text"
          className="neo-input"
          value={newItemName}
          onChange={(e) => onNewItemName(e.target.value)}
          placeholder="Nama menu..."
          aria-label="Nama menu baru"
        />
        <input
          type="number"
          min="0"
          step="1000"
          className="neo-input mono"
          value={newItemPrice}
          onChange={(e) => onNewItemPrice(e.target.value)}
          placeholder="Rp"
          aria-label="Harga menu baru"
        />
        <button type="submit" className="neo-btn neo-btn-yellow" aria-label="Tambah menu">
          <Plus size={18} />
          <span>Menu</span>
        </button>
      </form>

      <div className="sticker-tray">
        {items.length === 0 ? (
          <p className="plate-empty">Belum ada menu. Tambahkan menu pertama di atas!</p>
        ) : (
          items.map((item) => {
            const isSelected = selectedItemId === item.id;
            const isEditing = editingId === item.id;
            const lineTotal = (Number(item.price) || 0) * (Number(item.qty) || 1);

            if (isEditing) {
              return (
                <form key={item.id} className="sticker-card is-editing" onSubmit={saveEdit}>
                  <div className="edit-menu-grid">
                    <input
                      type="text"
                      className="neo-input"
                      value={editDraft.name}
                      onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                      aria-label="Edit nama menu"
                    />
                    <input
                      type="number"
                      min="1"
                      className="neo-input mono"
                      value={editDraft.price}
                      onChange={(e) => setEditDraft((d) => ({ ...d, price: e.target.value }))}
                      aria-label="Edit harga menu"
                    />
                  </div>
                  <div className="edit-sticker-row">
                    {STICKER_TYPES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        className={`neo-chip-btn ${editDraft.sticker === st.id ? "is-active" : ""}`}
                        onClick={() => setEditDraft((d) => ({ ...d, sticker: st.id }))}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  <div className="edit-actions-row">
                    <button type="button" className="neo-chip-btn" onClick={() => setEditingId(null)}>
                      <X size={14} />
                      <span>Batal</span>
                    </button>
                    <button type="submit" className="neo-chip-btn is-active">
                      <Check size={14} />
                      <span>Simpan</span>
                    </button>
                  </div>
                </form>
              );
            }

            return (
              <motion.div
                key={item.id}
                drag
                dragSnapToOrigin
                dragElastic={0.18}
                dragMomentum={false}
                whileDrag={{ scale: 1.05, rotate: -2, zIndex: 80 }}
                onDrag={(event, info) => onDragMove(event, info)}
                onDragEnd={(event, info) => onDragDrop(item.id, event, info)}
                className={`sticker-card ${isSelected ? "is-selected" : ""}`}
              >
                <div className="sticker-top">
                  <div
                    role="button"
                    tabIndex={0}
                    className="sticker-select-btn"
                    onClick={() => onSelectItem(isSelected ? null : item.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectItem(isSelected ? null : item.id);
                      }
                    }}
                  >
                    <span className="drag-grip" aria-hidden="true">
                      <GripVertical size={16} />
                    </span>
                    <FoodSticker type={item.sticker} size={46} label={item.name} />
                    <div className="sticker-meta">
                      <div className="sticker-name">{item.name}</div>
                      <div className="sticker-price mono">
                        {formatIDR(lineTotal)} • {item.sharedBy.length}/{friendsCount} org
                      </div>
                    </div>
                  </div>

                  <div className="sticker-icon-group">
                    <button
                      type="button"
                      className="neo-icon-btn"
                      onClick={() => startEdit(item)}
                      aria-label={`Edit ${item.name}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="neo-icon-btn is-danger"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="sticker-bottom">
                  <div className="neo-stepper">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => onQtyChange(item.id, -1)}
                      aria-label={`Kurangi ${item.name}`}
                    >
                      -
                    </button>
                    <span className="stepper-val mono">x{item.qty}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => onQtyChange(item.id, 1)}
                      aria-label={`Tambah ${item.name}`}
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    className={`neo-chip-btn ${item.sharedBy.length === friendsCount && friendsCount > 0 ? "is-active" : ""}`}
                    onClick={() => onShareAll(item.id)}
                  >
                    <Users size={13} />
                    <span>{item.sharedBy.length === friendsCount && friendsCount > 0 ? "Semua" : "Bagi Rata"}</span>
                  </button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </section>
  );
}
