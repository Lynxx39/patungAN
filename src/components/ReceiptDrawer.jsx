import { Check, Copy, Download, X } from "lucide-react";
import { formatIDR } from "../lib/money";

export default function ReceiptDrawer({
  open,
  title,
  items,
  summary,
  taxRate,
  serviceRate,
  discount,
  paymentNote,
  copyState,
  onClose,
  onTitleChange,
  onTaxChange,
  onServiceChange,
  onDiscountChange,
  onNoteChange,
  onCopyWA,
  onExportPng,
}) {
  if (!open) return null;

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-card" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer-head">
          <h2 id="drawer-title" className="neo-h2">
            Struk &amp; Bagikan
          </h2>
          <button type="button" className="neo-icon-btn" onClick={onClose} aria-label="Tutup struk">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <label htmlFor="bill-title-input" className="drawer-label">
            Nama acara
          </label>
          <input
            id="bill-title-input"
            type="text"
            className="neo-input"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
          />

          <div className="drawer-fees">
            <div>
              <span className="drawer-label">PB1 Pajak</span>
              <div className="fee-row">
                {[0, 10, 11].map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`neo-chip-btn mono ${taxRate === r ? "is-active" : ""}`}
                    onClick={() => onTaxChange(r)}
                  >
                    {r}%
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="drawer-label">Service</span>
              <div className="fee-row">
                {[0, 5, 7].map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`neo-chip-btn mono ${serviceRate === r ? "is-active" : ""}`}
                    onClick={() => onServiceChange(r)}
                  >
                    {r}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="bill-discount-input" className="drawer-label">
              Diskon (Rp)
            </label>
            <input
              id="bill-discount-input"
              type="number"
              min="0"
              step="5000"
              className="neo-input mono"
              value={discount || ""}
              onChange={(e) => onDiscountChange(Number(e.target.value) || 0)}
              placeholder="0"
            />
          </div>

          <div className="drawer-summary-box">
            <div className="sum-line">
              <span>Subtotal ({items.length} menu)</span>
              <span className="mono">{formatIDR(summary.subtotal)}</span>
            </div>
            {summary.taxAmount > 0 && (
              <div className="sum-line">
                <span>PB1 ({taxRate}%)</span>
                <span className="mono">{formatIDR(summary.taxAmount)}</span>
              </div>
            )}
            {summary.serviceAmount > 0 && (
              <div className="sum-line">
                <span>Service ({serviceRate}%)</span>
                <span className="mono">{formatIDR(summary.serviceAmount)}</span>
              </div>
            )}
            {summary.discount > 0 && (
              <div className="sum-line">
                <span>Diskon</span>
                <span className="mono">-{formatIDR(summary.discount)}</span>
              </div>
            )}
            <div className="sum-grand">
              <span>Grand Total</span>
              <span className="mono">{formatIDR(summary.grandTotal)}</span>
            </div>
          </div>

          <div>
            <label htmlFor="bill-note-input" className="drawer-label">
              Rekening / QRIS
            </label>
            <input
              id="bill-note-input"
              type="text"
              className="neo-input"
              value={paymentNote}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder="BCA 8420-1192-03 a.n. Raka"
            />
          </div>
        </div>

        <div className="drawer-actions">
          <button type="button" className="neo-btn neo-btn-yellow" onClick={onCopyWA}>
            {copyState === "copied" ? <Check size={17} /> : <Copy size={17} />}
            <span>{copyState === "copied" ? "Tersalin!" : "Salin Tagihan WA"}</span>
          </button>
          <button type="button" className="neo-btn neo-btn-white" onClick={onExportPng}>
            <Download size={17} />
            <span>Simpan PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
