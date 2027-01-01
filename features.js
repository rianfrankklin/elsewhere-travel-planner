/* Elsewhere — Extended Travel Planning Modules */
(() => {
  const safeRead = (key, fallback) => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const safeWrite = (key, value) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage errors
    }
  };

  const escapeHtml = (str) =>
    String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  const notify = (msg) => {
    const el = document.querySelector("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    window.clearTimeout(window.__elsewhereToast);
    window.__elsewhereToast = window.setTimeout(() => el.classList.remove("is-visible"), 2400);
  };

  /* ---------------- 1. Day-by-Day Itinerary Builder ---------------- */
  const ITIN_KEY = "elsewhere:itinerary:v1";
  const defaultItinerary = [
    { day: 1, items: [{ id: "seed-1", slot: "Morning", text: "Slow coffee & wander the old lanes" }, { id: "seed-2", slot: "Evening", text: "Golden hour viewpoint & long dinner" }] },
    { day: 2, items: [{ id: "seed-3", slot: "Morning", text: "Visit one neighbourhood market unhurriedly" }] },
  ];
  let itinerary = safeRead(ITIN_KEY, defaultItinerary);
  if (!Array.isArray(itinerary) || !itinerary.length) itinerary = defaultItinerary;

  const daysWrap = document.querySelector("#itinerary-days");
  const daySelect = document.querySelector("#itin-day-select");
  const itinForm = document.querySelector("#itinerary-form");

  function saveItinerary() {
    safeWrite(ITIN_KEY, itinerary);
    renderItinerary();
  }

  function renderItinerary() {
    if (!daysWrap || !daySelect) return;
    const prevDay = daySelect.value;
    daySelect.innerHTML = itinerary.map((d) => `<option value="${d.day}">Day ${d.day}</option>`).join("");
    if (prevDay && itinerary.some((d) => String(d.day) === prevDay)) daySelect.value = prevDay;

    daysWrap.innerHTML = itinerary.map((d) => `
      <div class="itin-day-col">
        <div class="itin-day-head">
          <strong>Day ${String(d.day).padStart(2, "0")}</strong>
          ${itinerary.length > 1 ? `<button type="button" class="mini-remove" data-remove-day="${d.day}" aria-label="Remove Day ${d.day}">Remove</button>` : ""}
        </div>
        ${d.items.length
          ? `<ul class="itin-list">${d.items.map((item) => `
              <li class="itin-item">
                <span class="itin-slot">${escapeHtml(item.slot)}</span>
                <span class="itin-text">${escapeHtml(item.text)}</span>
                <button type="button" class="mini-del" data-del-item="${escapeHtml(item.id)}" data-day="${d.day}" aria-label="Delete stop">×</button>
              </li>`).join("")}</ul>`
          : `<p class="itin-empty">Open day — leave room for wandering.</p>`}
      </div>
    `).join("");
  }

  document.querySelector("#add-day-button")?.addEventListener("click", () => {
    const nextDay = itinerary.reduce((m, d) => Math.max(m, d.day), 0) + 1;
    if (nextDay > 14) { notify("Keep your slow getaway to 14 days or fewer."); return; }
    itinerary.push({ day: nextDay, items: [] });
    saveItinerary();
    daySelect.value = String(nextDay);
    notify(`Day ${nextDay} added to your itinerary.`);
  });

  itinForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const dayNum = Number(daySelect.value || 1);
    const slot = document.querySelector("#itin-slot-select").value;
    const input = document.querySelector("#itin-title-input");
    const text = input.value.trim().slice(0, 70);
    if (!text) return;
    const bucket = itinerary.find((d) => d.day === dayNum);
    if (!bucket) return;
    bucket.items.push({ id: `s-${Date.now()}`, slot, text });
    input.value = "";
    saveItinerary();
    notify(`Added to Day ${dayNum} (${slot}).`);
  });

  daysWrap?.addEventListener("click", (e) => {
    const delBtn = e.target.closest("[data-del-item]");
    if (delBtn) {
      const dayNum = Number(delBtn.dataset.day);
      const id = delBtn.dataset.delItem;
      const bucket = itinerary.find((d) => d.day === dayNum);
      if (bucket) {
        bucket.items = bucket.items.filter((i) => i.id !== id);
        saveItinerary();
      }
      return;
    }
    const rmDay = e.target.closest("[data-remove-day]");
    if (rmDay) {
      const num = Number(rmDay.dataset.removeDay);
      itinerary = itinerary.filter((d) => d.day !== num).map((d, i) => ({ ...d, day: i + 1 }));
      saveItinerary();
      notify(`Day ${num} removed.`);
    }
  });

  // Wire "Add to itinerary +" inside Place Detail Dialog
  document.querySelector("#dialog-add-itinerary")?.addEventListener("click", () => {
    const title = document.querySelector("#dialog-title")?.textContent?.trim();
    if (!title) return;
    const targetDay = itinerary[0];
    if (!targetDay) return;
    targetDay.items.push({ id: `p-${Date.now()}`, slot: "Afternoon", text: `Explore ${title}` });
    saveItinerary();
    notify(`${title} added to Day ${targetDay.day}.`);
  });

  renderItinerary();
})();
