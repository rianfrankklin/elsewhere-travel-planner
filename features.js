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

  /* ---------------- 2. Smart Packing Checklist ---------------- */
  const PACK_KEY = "elsewhere:packing:v1";
  const defaultPacking = [
    { id: "p1", cat: "Essentials", text: "Passport / ID & travel cards", done: false },
    { id: "p2", cat: "Essentials", text: "Universal charger & power bank", done: false },
    { id: "p3", cat: "Essentials", text: "Refillable water bottle", done: false },
    { id: "p4", cat: "Clothing", text: "Comfortable walking shoes", done: false },
    { id: "p5", cat: "Clothing", text: "Light windproof layer", done: false },
    { id: "p6", cat: "Clothing", text: "Packable sun hat or scarf", done: false },
    { id: "p7", cat: "Slow Travel", text: "Paperback book & pen", done: false },
    { id: "p8", cat: "Slow Travel", text: "Small pocket notebook", done: false },
    { id: "p9", cat: "Slow Travel", text: "Canvas tote for local markets", done: false },
  ];
  let packing = safeRead(PACK_KEY, defaultPacking);
  if (!Array.isArray(packing)) packing = defaultPacking;

  const packGroupsEl = document.querySelector("#pack-groups");
  const packCountEl = document.querySelector("#pack-count");
  const packFillEl = document.querySelector("#pack-progress-fill");

  function savePacking() {
    safeWrite(PACK_KEY, packing);
    renderPacking();
  }

  function renderPacking() {
    if (!packGroupsEl) return;
    const total = packing.length;
    const doneCount = packing.filter((i) => i.done).length;
    if (packCountEl) packCountEl.textContent = `${doneCount} / ${total} packed`;
    if (packFillEl) packFillEl.style.width = total ? `${Math.round((doneCount / total) * 100)}%` : "0%";

    const cats = ["Essentials", "Clothing", "Slow Travel"];
    packGroupsEl.innerHTML = cats.map((cat) => {
      const list = packing.filter((i) => i.cat === cat);
      return `
        <div class="pack-col">
          <h4>${cat}</h4>
          <ul class="pack-list">
            ${list.map((item) => `
              <li class="pack-item${item.done ? " is-done" : ""}">
                <label>
                  <input type="checkbox" data-pack-toggle="${escapeHtml(item.id)}" ${item.done ? "checked" : ""} />
                  <span>${escapeHtml(item.text)}</span>
                </label>
                <button type="button" class="mini-del" data-pack-del="${escapeHtml(item.id)}" aria-label="Remove item">×</button>
              </li>`).join("")}
          </ul>
        </div>`;
    }).join("");
  }

  packGroupsEl?.addEventListener("change", (e) => {
    const id = e.target.dataset?.packToggle;
    if (!id) return;
    packing = packing.map((i) => (i.id === id ? { ...i, done: !i.done } : i));
    savePacking();
  });

  packGroupsEl?.addEventListener("click", (e) => {
    const del = e.target.closest("[data-pack-del]");
    if (!del) return;
    packing = packing.filter((i) => i.id !== del.dataset.packDel);
    savePacking();
  });

  document.querySelector("#pack-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const cat = document.querySelector("#pack-cat-select").value;
    const input = document.querySelector("#pack-item-input");
    const text = input.value.trim().slice(0, 50);
    if (!text) return;
    packing.push({ id: `pk-${Date.now()}`, cat, text, done: false });
    input.value = "";
    savePacking();
    notify(`Added "${text}" to ${cat}.`);
  });

  document.querySelector("#reset-pack-button")?.addEventListener("click", () => {
    packing = packing.map((i) => ({ ...i, done: false }));
    savePacking();
    notify("Packing checkmarks reset.");
  });

  renderPacking();

  /* ---------------- 3. Travel Budget Estimator ---------------- */
  const BUDGET_KEY = "elsewhere:budget:v1";
  const currencyMeta = {
    INR: { symbol: "₹", locale: "en-IN", stay: 3800, food: 1200, transit: 500, exp: 800 },
    USD: { symbol: "$", locale: "en-US", stay: 120, food: 45, transit: 18, exp: 30 },
    EUR: { symbol: "€", locale: "de-DE", stay: 110, food: 40, transit: 15, exp: 25 },
  };
  const defaultBudget = { currency: "INR", travelers: 2, nights: 3, stay: 3800, food: 1200, transit: 500, exp: 800 };
  const storedBudget = safeRead(BUDGET_KEY, null);
  let budget = storedBudget && typeof storedBudget === "object"
    ? {
        currency: currencyMeta[storedBudget.currency] ? storedBudget.currency : defaultBudget.currency,
        travelers: Math.max(1, Math.min(20, Number(storedBudget.travelers) || defaultBudget.travelers)),
        nights: Math.max(1, Math.min(60, Number(storedBudget.nights) || defaultBudget.nights)),
        stay: Math.max(0, Number(storedBudget.stay) >= 0 ? Number(storedBudget.stay) : defaultBudget.stay),
        food: Math.max(0, Number(storedBudget.food) >= 0 ? Number(storedBudget.food) : defaultBudget.food),
        transit: Math.max(0, Number(storedBudget.transit) >= 0 ? Number(storedBudget.transit) : defaultBudget.transit),
        exp: Math.max(0, Number(storedBudget.exp) >= 0 ? Number(storedBudget.exp) : defaultBudget.exp),
      }
    : { ...defaultBudget };

  const bCurrency = document.querySelector("#budget-currency");
  const bTravelers = document.querySelector("#budget-travelers");
  const bNights = document.querySelector("#budget-nights");
  const bStay = document.querySelector("#budget-stay");
  const bFood = document.querySelector("#budget-food");
  const bTransit = document.querySelector("#budget-transit");
  const bExp = document.querySelector("#budget-exp");

  const fmtMoney = (amount, code) => {
    const meta = currencyMeta[code] || currencyMeta.INR;
    const rounded = Math.round(amount);
    return `${meta.symbol}${rounded.toLocaleString(meta.locale)}`;
  };

  function syncBudgetInputs() {
    if (!bCurrency) return;
    bCurrency.value = budget.currency;
    bTravelers.value = String(budget.travelers);
    bNights.value = String(budget.nights);
    bStay.value = String(budget.stay);
    bFood.value = String(budget.food);
    bTransit.value = String(budget.transit);
    bExp.value = String(budget.exp);
  }

  function renderBudget() {
    if (!bCurrency) return;
    const days = budget.nights + 1;
    const stayTotal = budget.stay * budget.nights;
    const foodTotal = budget.food * days * budget.travelers;
    const transitTotal = budget.transit * days * budget.travelers;
    const expTotal = budget.exp * days * budget.travelers;
    const grandTotal = stayTotal + foodTotal + transitTotal + expTotal;
    const perPerson = budget.travelers ? grandTotal / budget.travelers : grandTotal;
    const perDay = days ? grandTotal / days : grandTotal;

    const totalEl = document.querySelector("#budget-total");
    const ppEl = document.querySelector("#budget-per-person");
    const pdEl = document.querySelector("#budget-per-day");
    if (totalEl) totalEl.textContent = fmtMoney(grandTotal, budget.currency);
    if (ppEl) ppEl.textContent = fmtMoney(perPerson, budget.currency);
    if (pdEl) pdEl.textContent = fmtMoney(perDay, budget.currency);

    const pct = (val) => (grandTotal > 0 ? ((val / grandTotal) * 100).toFixed(1) : "0");
    document.querySelector("#seg-stay")?.style.setProperty("width", `${pct(stayTotal)}%`);
    document.querySelector("#seg-food")?.style.setProperty("width", `${pct(foodTotal)}%`);
    document.querySelector("#seg-transit")?.style.setProperty("width", `${pct(transitTotal)}%`);
    document.querySelector("#seg-exp")?.style.setProperty("width", `${pct(expTotal)}%`);

    const legendEl = document.querySelector("#budget-legend");
    if (legendEl) {
      const items = [
        { cls: "seg-stay", label: "Stay", val: stayTotal },
        { cls: "seg-food", label: "Food", val: foodTotal },
        { cls: "seg-transit", label: "Transit", val: transitTotal },
        { cls: "seg-exp", label: "Experiences", val: expTotal },
      ];
      legendEl.innerHTML = items.map((it) => `
        <span class="legend-item">
          <i class="legend-dot ${it.cls}" aria-hidden="true"></i>
          <span>${it.label} · <strong>${fmtMoney(it.val, budget.currency)}</strong></span>
        </span>`).join("");
    }
  }

  function saveBudget() {
    safeWrite(BUDGET_KEY, budget);
    renderBudget();
  }

  bCurrency?.addEventListener("change", () => {
    const next = bCurrency.value;
    if (!currencyMeta[next]) return;
    const preset = currencyMeta[next];
    budget = { ...budget, currency: next, stay: preset.stay, food: preset.food, transit: preset.transit, exp: preset.exp };
    syncBudgetInputs();
    saveBudget();
    notify(`Budget switched to ${next}.`);
  });

  const bindBudgetField = (el, key, min, max) => {
    el?.addEventListener("input", () => {
      const parsed = Number(el.value);
      if (Number.isNaN(parsed)) return;
      budget[key] = Math.max(min, max ? Math.min(max, parsed) : parsed);
      saveBudget();
    });
  };
  bindBudgetField(bTravelers, "travelers", 1, 20);
  bindBudgetField(bNights, "nights", 1, 60);
  bindBudgetField(bStay, "stay", 0);
  bindBudgetField(bFood, "food", 0);
  bindBudgetField(bTransit, "transit", 0);
  bindBudgetField(bExp, "exp", 0);

  syncBudgetInputs();
  renderBudget();
})();
