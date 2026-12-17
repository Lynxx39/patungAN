export function formatIDR(amount) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(Number(amount) || 0))}`;
}

export function computeSplit({ friends, items, taxRate, serviceRate, discount, paid }) {
  const friendIds = new Set(friends.map((f) => f.id));
  const rawMap = new Map(friends.map((f) => [f.id, 0]));
  const itemsByFriend = new Map(friends.map((f) => [f.id, []]));

  let subtotal = 0;

  for (const item of items) {
    const lineTotal = Math.max(0, (Number(item.price) || 0) * (Number(item.qty) || 1));
    subtotal += lineTotal;

    const assignees = (item.sharedBy || []).filter((id) => friendIds.has(id));
    if (assignees.length > 0 && lineTotal > 0) {
      const each = lineTotal / assignees.length;
      for (const fid of assignees) {
        rawMap.set(fid, (rawMap.get(fid) || 0) + each);
        itemsByFriend.get(fid)?.push({
          ...item,
          splitPrice: Math.round(each),
          splitCount: assignees.length,
        });
      }
    }
  }

  const taxAmount = Math.round(subtotal * ((Number(taxRate) || 0) / 100));
  const serviceAmount = Math.round(subtotal * ((Number(serviceRate) || 0) / 100));
  const safeDiscount = Math.min(subtotal + taxAmount + serviceAmount, Math.max(0, Number(discount) || 0));
  const grandTotal = Math.max(0, subtotal + taxAmount + serviceAmount - safeDiscount);

  const assignedTotal = Array.from(rawMap.values()).reduce((s, v) => s + v, 0);

  const rows = friends.map((friend) => {
    const raw = rawMap.get(friend.id) || 0;
    const ratio = assignedTotal > 0 ? raw / assignedTotal : friends.length > 0 ? 1 / friends.length : 0;
    const total = Math.round(grandTotal * ratio);
    const pct = grandTotal > 0 ? (total / grandTotal) * 100 : 0;
    return {
      friend,
      total,
      pct,
      isPaid: Boolean(paid?.[friend.id]),
      plateItems: itemsByFriend.get(friend.id) || [],
    };
  });

  const sumRows = rows.reduce((s, r) => s + r.total, 0);
  if (rows.length > 0 && grandTotal > 0 && sumRows !== grandTotal) {
    const diff = grandTotal - sumRows;
    const largest = [...rows].sort((a, b) => b.total - a.total)[0];
    if (largest) largest.total = Math.max(0, largest.total + diff);
  }

  let maxUnpaidId = null;
  let maxVal = 0;
  for (const r of rows) {
    if (!r.isPaid && r.total > maxVal) {
      maxVal = r.total;
      maxUnpaidId = r.friend.id;
    }
  }

  const paidCount = rows.filter((r) => r.isPaid).length;

  return {
    subtotal,
    taxAmount,
    serviceAmount,
    discount: safeDiscount,
    grandTotal,
    rows,
    maxUnpaidId,
    paidCount,
    allPaid: rows.length > 0 && paidCount === rows.length,
  };
}

export function buildWhatsAppText(state, summary) {
  const lines = [
    `*patungAN — ${state.title || "Split Bill"}*`,
    `Total: ${formatIDR(summary.grandTotal)} (${state.items.length} menu, ${state.friends.length} org)`,
    "",
    "*Tagihan per orang:*",
  ];
  for (const row of summary.rows) {
    lines.push(`• ${row.friend.name}: ${formatIDR(row.total)} (${row.isPaid ? "LUNAS" : "Belum"})`);
  }
  if (state.paymentNote?.trim()) {
    lines.push("", `Transfer: ${state.paymentNote.trim()}`);
  }
  return lines.join("\n");
}

export function exportReceiptPng(state, summary) {
  const canvas = document.createElement("canvas");
  const w = 720;
  const h = Math.max(760, 420 + state.items.length * 44 + summary.rows.length * 42);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#FEF9EF";
  ctx.fillRect(0, 0, w, h);

  // Neo-Brutalist hard shadow + card
  ctx.fillStyle = "#18181B";
  ctx.fillRect(58, 46, w - 96, h - 72);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(48, 36, w - 96, h - 72);
  ctx.strokeStyle = "#18181B";
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 36, w - 96, h - 72);

  let y = 94;
  ctx.fillStyle = "#18181B";
  ctx.font = "800 32px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(state.title || "patungAN", w / 2, y);

  y += 30;
  ctx.font = "700 16px monospace";
  ctx.fillStyle = "#52525B";
  ctx.fillText(`${state.items.length} MENU • ${state.friends.length} ORANG`, w / 2, y);

  y += 30;
  ctx.strokeStyle = "#18181B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, y);
  ctx.lineTo(w - 80, y);
  ctx.stroke();

  y += 38;
  ctx.textAlign = "left";
  for (const item of state.items) {
    ctx.fillStyle = "#18181B";
    ctx.font = "700 18px sans-serif";
    ctx.fillText(item.qty > 1 ? `${item.name} x${item.qty}` : item.name, 80, y);
    ctx.textAlign = "right";
    ctx.font = "700 18px monospace";
    ctx.fillText(formatIDR(item.price * item.qty), w - 80, y);
    ctx.textAlign = "left";
    y += 38;
  }

  y += 12;
  ctx.beginPath();
  ctx.moveTo(80, y);
  ctx.lineTo(w - 80, y);
  ctx.stroke();

  y += 40;
  ctx.font = "800 24px sans-serif";
  ctx.fillText("TOTAL", 80, y);
  ctx.textAlign = "right";
  ctx.font = "800 26px monospace";
  ctx.fillStyle = "#FF5E5B";
  ctx.fillText(formatIDR(summary.grandTotal), w - 80, y);

  y += 46;
  ctx.textAlign = "left";
  ctx.fillStyle = "#18181B";
  for (const row of summary.rows) {
    ctx.font = "700 18px sans-serif";
    ctx.fillText(`${row.friend.name} (${Math.round(row.pct)}%)`, 80, y);
    ctx.textAlign = "right";
    ctx.font = "700 18px monospace";
    ctx.fillStyle = row.isPaid ? "#059669" : "#18181B";
    ctx.fillText(`${formatIDR(row.total)} ${row.isPaid ? "[LUNAS]" : ""}`, w - 80, y);
    ctx.fillStyle = "#18181B";
    ctx.textAlign = "left";
    y += 36;
  }

  const a = document.createElement("a");
  a.download = `${(state.title || "patungan").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  a.href = canvas.toDataURL("image/png");
  a.click();
}
