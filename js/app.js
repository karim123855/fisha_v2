(function () {
  const STORAGE_KEY = "fisha_bana_mvp_v1";
  // ضع إيميل الأدمن هنا لفتح لوحة الإدارة عند تسجيل الدخول به
  const ADMIN_EMAIL = "";

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...structuredClone(DEFAULT_APP_DATA),
          ...parsed,
          app_settings: {
            ...DEFAULT_APP_DATA.app_settings,
            ...(parsed.app_settings || {}),
            initiative_name: DEFAULT_APP_DATA.app_settings.initiative_name,
            logo_url: DEFAULT_APP_DATA.app_settings.logo_url,
            about_us_text: DEFAULT_APP_DATA.app_settings.about_us_text,
            vodafone_cash_number: DEFAULT_APP_DATA.app_settings.vodafone_cash_number,
            instapay_handle: DEFAULT_APP_DATA.app_settings.instapay_handle,
            contact_phone: DEFAULT_APP_DATA.app_settings.contact_phone,
            whatsapp_number: DEFAULT_APP_DATA.app_settings.whatsapp_number,
            facebook_url: DEFAULT_APP_DATA.app_settings.facebook_url,
          },
        };
      }
    } catch (err) {
      console.warn("Could not read localStorage:", err);
    }
    return structuredClone(DEFAULT_APP_DATA);
  }

  let state = loadState();
  let adhkarCounts = {}; // { id: count }
  let currentAdhkarCat = "after_prayer";
  let currentBloodFilter = "ALL";
  let currentPharmacyFilter = "ALL";
  let currentWorkerCat = "ALL";
  let uploadedImagesBase64 = [];
  let lastNotifiedPrayerKey = "";
  let currentUser = null;
  let currentUserRole = null; // "admin" | "user" | null
  let editingFareId = null;
  let announcementData = {
    id: null,
    text: "",
    is_active: false,
  };
  let ambulanceStatus = {
    id: 1,
    is_available: true,
    note: "",
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn("Could not save localStorage:", err);
    }
  }

  // ==================== UTILITIES ====================
  function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  function addMinutesToTime(hhmm, offsetMin) {
    const [h, m] = hhmm.split(":").map(Number);
    const total = (h * 60 + m + offsetMin + 1440) % 1440;
    const nh = String(Math.floor(total / 60)).padStart(2, "0");
    const nm = String(total % 60).padStart(2, "0");
    return `${nh}:${nm}`;
  }

  function formatTime12(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    const period = h >= 12 ? "م" : "ص";
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, "0")} ${period}`;
  }

  function getAdjustedPrayers() {
    const offset = Number(state.app_settings.prayer_offset_minutes || 0);
    return state.base_prayers.map((p) => ({
      ...p,
      adjustedTime: addMinutesToTime(p.time, offset),
    }));
  }

  // ==================== NAVIGATION ====================
  function switchTab(tabName) {
    document.querySelectorAll(".tab-view").forEach((el) => el.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach((btn) => btn.classList.remove("active"));

    const targetView = document.getElementById(`tab-${tabName}`);
    const targetNav = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
    if (targetView) targetView.classList.add("active");
    if (targetNav) targetNav.classList.add("active");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function switchSubTab(tabName, subName) {
    const tabEl = document.getElementById(`tab-${tabName}`);
    if (!tabEl) return;

    tabEl.querySelectorAll(".seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.subtab === `${tabName}-${subName}`);
    });
    tabEl.querySelectorAll(".subtab-view").forEach((v) => {
      v.classList.toggle("active", v.id === `sub-${tabName}-${subName}`);
    });
  }

  function initNavigation() {
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll(".seg-btn[data-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [tabName, subName] = btn.dataset.subtab.split("-");
        switchSubTab(tabName, subName);
      });
    });

    document.querySelectorAll(".quick-tile").forEach((tile) => {
      tile.addEventListener("click", () => {
        const tab = tile.dataset.nav;
        const sub = tile.dataset.sub;
        switchTab(tab);
        if (sub) switchSubTab(tab, sub);
      });
    });
  }

  // ==================== BRANDING & HEADER ====================
  function renderBranding() {
    const { initiative_name, logo_url, about_us_text, vodafone_cash_number, instapay_handle, contact_phone, whatsapp_number, facebook_url } =
      state.app_settings;

    const headerInitEl = document.getElementById("headerInitiativeName");
    if (headerInitEl) headerInitEl.textContent = initiative_name;
    document.getElementById("aboutInitiativeName").textContent = initiative_name;
    document.getElementById("aboutUsText").textContent = about_us_text;
    document.getElementById("vfCashNumber").textContent = vodafone_cash_number;
    document.getElementById("instaPayHandle").textContent = instapay_handle;

    const firstChar = (initiative_name || "ف").trim().charAt(0);
    document.getElementById("headerLogoFallback").textContent = firstChar;
    document.getElementById("aboutLogoFallback").textContent = firstChar;

    const resolvedLogo =
      !logo_url || logo_url === "logo.png" || logo_url === "assets/logo.png"
        ? "./assets/logo.png"
        : logo_url;

    if (resolvedLogo) {
      ["headerLogoImg", "aboutLogoImg"].forEach((id) => {
        const img = document.getElementById(id);
        img.src = resolvedLogo;
        img.classList.remove("hidden");
      });
      document.getElementById("headerLogoFallback").classList.add("hidden");
      document.getElementById("aboutLogoFallback").classList.add("hidden");
    } else {
      ["headerLogoImg", "aboutLogoImg"].forEach((id) => {
        const img = document.getElementById(id);
        img.src = "";
        img.classList.add("hidden");
      });
      document.getElementById("headerLogoFallback").classList.remove("hidden");
      document.getElementById("aboutLogoFallback").classList.remove("hidden");
    }

    const contactCallBtn = document.getElementById("contactCallBtn");
    const contactWaBtn = document.getElementById("contactWaBtn");
    if (contact_phone) contactCallBtn.href = `tel:${contact_phone}`;
    else contactCallBtn.removeAttribute("href");
    if (whatsapp_number) contactWaBtn.href = `https://wa.me/${whatsapp_number}`;
    else contactWaBtn.removeAttribute("href");
    document.getElementById("contactFbBtn").href = facebook_url;
    const receiptWhatsappLink = document.getElementById("receiptWhatsappLink");
    if (whatsapp_number) {
      receiptWhatsappLink.href =
        `https://wa.me/${whatsapp_number}?text=${encodeURIComponent("السلام عليكم، أرفق لكم صورة إيصال التبرع للمبادرة.")}`;
    } else {
      receiptWhatsappLink.removeAttribute("href");
    }
  }

  // ==================== DYNAMIC EVENT BANNER ====================
  function renderEventBanner() {
    const banner = document.getElementById("dynamicEventBanner");
    const activeEvent = state.events.find((e) => e.is_active) || state.events[0];
    if (!activeEvent) {
      banner.classList.add("hidden");
      return;
    }

    const now = new Date();
    const target = new Date(activeEvent.event_date + "T00:00:00");
    const diffDays = Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));

    const typeLabels = {
      ramadan: "موسم رمضان",
      eid: "صلاة العيد",
      tournament: "دورة رمضان",
      general: "حدث مهم",
    };

    banner.innerHTML = `
      <div>
        <span class="event-badge">${typeLabels[activeEvent.type] || "مناسبة"}</span>
        <h3>${activeEvent.title}</h3>
        <p>${activeEvent.details}</p>
      </div>
      <div class="event-counter-box">
        <strong>${diffDays}</strong>
        <span>يوم متبقي</span>
      </div>
    `;
  }

  // ==================== CLOCK, DATES & PRAYER TIMES (Africa/Cairo) ====================
  function getCairoTimeParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Cairo",
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(date);

    const map = {};
    for (const p of parts) {
      if (p.type !== "literal") map[p.type] = p.value;
    }
    const h24 = Number(map.hour) % 24;
    const m = Number(map.minute);
    const s = Number(map.second);
    const dateKey = `${map.year}-${map.month}-${map.day}`;
    return { h24, m, s, dateKey };
  }

  function updateClockAndPrayers() {
    const now = new Date();
    const { h24, m: nowMin, s: nowSecPart, dateKey: cairoDateKey } = getCairoTimeParts(now);
    const h12 = h24 % 12 || 12;
    const clockMins = String(nowMin).padStart(2, "0");
    const clockSecs = String(nowSecPart).padStart(2, "0");
    const period = h24 >= 12 ? "م" : "ص";
    const timeStr = `${h12}:${clockMins}:${clockSecs} ${period}`;
    document.getElementById("liveClock").textContent = timeStr;

    try {
      const hijri = new Intl.DateTimeFormat("ar-EG-u-ca-islamic", {
        timeZone: "Africa/Cairo",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(now);
      const gregorian = new Intl.DateTimeFormat("ar-EG", {
        timeZone: "Africa/Cairo",
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(now);
      document.getElementById("hijriDate").textContent = hijri;
      document.getElementById("gregorianDate").textContent = gregorian;
    } catch {
      document.getElementById("gregorianDate").textContent = now.toLocaleDateString("ar-EG", {
        timeZone: "Africa/Cairo",
      });
    }

    const prayers = getAdjustedPrayers();
    const nowSec = h24 * 3600 + nowMin * 60 + nowSecPart;

    let nextPrayer = null;
    let minDiff = Infinity;

    for (const p of prayers) {
      const [h, m] = p.adjustedTime.split(":").map(Number);
      let pSec = h * 3600 + m * 60;
      let diff = pSec - nowSec;
      if (diff <= 0) diff += 86400;
      if (diff < minDiff) {
        minDiff = diff;
        nextPrayer = p;
      }

      // Trigger local notification exactly when prayer time enters (Cairo time)
      if (
        pSec === nowSec &&
        state.app_settings.prayer_notif_enabled[p.key] &&
        lastNotifiedPrayerKey !== `${p.key}-${cairoDateKey}`
      ) {
        lastNotifiedPrayerKey = `${p.key}-${cairoDateKey}`;
        triggerLocalNotification(`حان الآن موعد صلاة ${p.name}`, "تقبل الله طاعتكم — قرية فيشا بنا");

        if (state.app_settings.post_prayer_adhkar_notif && p.key !== "sunrise") {
          setTimeout(() => {
            triggerLocalNotification(
              "تذكير بأذكار ما بعد الصلاة",
              "اضغط لفتح شاشة الأذكار والتسبيح"
            );
          }, 15 * 60 * 1000);
        }
      }
    }

    if (nextPrayer) {
      document.getElementById("nextPrayerName").textContent = nextPrayer.name;
      const hrs = String(Math.floor(minDiff / 3600)).padStart(2, "0");
      const mins = String(Math.floor((minDiff % 3600) / 60)).padStart(2, "0");
      const secs = String(minDiff % 60).padStart(2, "0");
      document.getElementById("nextPrayerCountdown").textContent = `${hrs}:${mins}:${secs}`;
    }

    renderMiniPrayerStrip(prayers, nextPrayer?.key);
  }

  function renderMiniPrayerStrip(prayers, nextKey) {
    const strip = document.getElementById("miniPrayerStrip");
    strip.innerHTML = prayers
      .map(
        (p) => `
      <div class="mini-prayer-item ${p.key === nextKey ? "active" : ""}">
        <span>${p.name}</span>
        <strong>${formatTime12(p.adjustedTime)}</strong>
      </div>
    `
      )
      .join("");
  }

  function renderPrayerTimesList() {
    const prayers = getAdjustedPrayers();
    const list = document.getElementById("prayerTimesList");
    const enabledMap = state.app_settings.prayer_notif_enabled;

    list.innerHTML = prayers
      .map(
        (p) => `
      <div class="prayer-row">
        <div class="prayer-row-left">
          <i data-lucide="sun-medium"></i>
          <strong>${p.name}</strong>
        </div>
        <div class="prayer-row-right">
          <span class="prayer-time-val">${formatTime12(p.adjustedTime)}</span>
          <label class="switch" title="تفعيل التنبيه">
            <input type="checkbox" class="prayer-notif-toggle" data-key="${p.key}" ${enabledMap[p.key] ? "checked" : ""} />
            <span class="slider"></span>
          </label>
        </div>
      </div>
    `
      )
      .join("");

    list.querySelectorAll(".prayer-notif-toggle").forEach((input) => {
      input.addEventListener("change", () => {
        state.app_settings.prayer_notif_enabled[input.dataset.key] = input.checked;
        saveState();
        showToast("تم تحديث إعدادات التنبيه", "success");
      });
    });

    document.getElementById("prayerOffsetVal").textContent = `${state.app_settings.prayer_offset_minutes} د`;
    document.getElementById("postPrayerNotifToggle").checked = Boolean(state.app_settings.post_prayer_adhkar_notif);
    refreshIcons();
  }

  function triggerLocalNotification(title, body) {
    state.notifications.unshift({
      id: "n_" + Date.now(),
      title,
      body,
      time: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
    });
    saveState();
    renderNotificationsModal();

    if ("Notification" in window && Notification.permission === "granted") {
      const notif = new Notification(title, { body });
      notif.onclick = () => {
        window.focus();
        switchTab("prayers");
        switchSubTab("prayers", "adhkar");
      };
    } else {
      showToast(`${title}: ${body}`, "success");
    }
  }

  function initPrayerControls() {
    document.getElementById("offsetMinus").addEventListener("click", () => {
      state.app_settings.prayer_offset_minutes -= 1;
      saveState();
      renderPrayerTimesList();
      updateClockAndPrayers();
    });

    document.getElementById("offsetPlus").addEventListener("click", () => {
      state.app_settings.prayer_offset_minutes += 1;
      saveState();
      renderPrayerTimesList();
      updateClockAndPrayers();
    });

    document.getElementById("postPrayerNotifToggle").addEventListener("change", (e) => {
      state.app_settings.post_prayer_adhkar_notif = e.target.checked;
      saveState();
    });

    document.getElementById("enableNotifBtn").addEventListener("click", async () => {
      if (!("Notification" in window)) {
        showToast("المتصفح لا يدعم إشعارات النظام، سيتم استخدام التنبيهات الداخلية", "info");
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        showToast("تم تفعيل إشعارات الصلاة بنجاح!", "success");
      } else {
        showToast("لم يتم منح إذن الإشعارات", "error");
      }
    });

    document.getElementById("testAdhkarNotifBtn").addEventListener("click", () => {
      triggerLocalNotification("تذكير بأذكار ما بعد الصلاة", "اضغط هنا لقراءة أذكار ما بعد الصلاة");
      switchTab("prayers");
      switchSubTab("prayers", "adhkar");
    });
  }

  // ==================== ADHKAR & TASBEEH ====================
  function renderAdhkar() {
    const items = state.adhkar[currentAdhkarCat] || [];
    const list = document.getElementById("adhkarList");

    list.innerHTML = items
      .map((item) => {
        const current = adhkarCounts[item.id] || 0;
        const done = current >= item.target;
        return `
        <div class="glass-card dhikr-card ${done ? "done" : ""}">
          <p class="dhikr-text">${item.text}</p>
          <div class="dhikr-footer">
            <button class="tasbeeh-btn" data-id="${item.id}" data-target="${item.target}">
              <i data-lucide="${done ? "check-check" : "fingerprint"}"></i>
              <span>${current} / ${item.target}</span>
            </button>
            <div class="dhikr-actions">
              <button class="btn-mini-icon copy-dhikr" data-text="${item.text.replace(/"/g, "&quot;")}" title="نسخ">
                <i data-lucide="copy"></i>
              </button>
              <button class="btn-mini-icon reset-dhikr" data-id="${item.id}" title="إعادة">
                <i data-lucide="rotate-ccw"></i>
              </button>
            </div>
          </div>
        </div>
      `;
      })
      .join("");

    list.querySelectorAll(".tasbeeh-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        const target = Number(btn.dataset.target);
        const cur = adhkarCounts[id] || 0;
        if (cur < target) {
          adhkarCounts[id] = cur + 1;
          if (navigator.vibrate) navigator.vibrate(25);
          renderAdhkar();
        }
      });
    });

    list.querySelectorAll(".reset-dhikr").forEach((btn) => {
      btn.addEventListener("click", () => {
        adhkarCounts[btn.dataset.id] = 0;
        renderAdhkar();
      });
    });

    list.querySelectorAll(".copy-dhikr").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard?.writeText(btn.dataset.text);
        showToast("تم نسخ الذكر", "success");
      });
    });

    refreshIcons();
  }

  function initAdhkarChips() {
    document.querySelectorAll("#adhkarCategoryChips .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#adhkarCategoryChips .chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        currentAdhkarCat = chip.dataset.cat;
        renderAdhkar();
      });
    });
  }

  // ==================== AMBULANCE ====================
  function renderAmbulance() {
    const units = DEFAULT_APP_DATA.ambulance_status.units;
    const isAvailable = Boolean(ambulanceStatus.is_available);
    const noteText = (ambulanceStatus.note || "").trim();
    const card = document.getElementById("ambulanceCard");
    const homeBadge = document.getElementById("homeAmbulanceBadge");

    if (homeBadge) {
      homeBadge.textContent = isAvailable ? "متاحة الآن" : "غير متاحة حاليًا";
      homeBadge.className = `status-mini ${isAvailable ? "available" : "busy"}`;
    }

    card.innerHTML = `
      <div class="status-pill-lg ${isAvailable ? "available" : "busy"}">
        <span class="pulse-dot"></span>
        ${isAvailable ? "الإسعاف متاحة الآن" : "الإسعاف غير متاحة حاليًا"}
      </div>
      <h3>إسعاف قرية فيشا بنا</h3>
      ${noteText ? `<div class="amb-note-box">${noteText}</div>` : ""}
      <div class="ambulance-numbers">
        ${units
        .map(
          (u) => `
          <div class="amb-call-row">
            <div>
              <strong>${u.label}</strong>
              <div style="font-size:0.8rem;color:var(--text-muted)" dir="ltr">${u.phone}</div>
            </div>
            <a href="tel:${u.phone.replace(/\s+/g, "")}"><i data-lucide="phone"></i> اتصال</a>
          </div>
        `
        )
        .join("")}
      </div>
    `;
    refreshIcons();
  }

  // ==================== BLOOD DONORS (CSV) ====================
  function renderBloodDonors() {
    const query = (document.getElementById("bloodSearchInput")?.value || "").trim().toLowerCase();
    const filtered = state.blood_donors.filter((d) => {
      const typeMatch = currentBloodFilter === "ALL" || d.blood_type === currentBloodFilter;
      const nameMatch = !query || (d.name && d.name.toLowerCase().includes(query));
      return typeMatch && nameMatch;
    });

    const list = document.getElementById("bloodDonorsList");
    if (!filtered.length) {
      list.innerHTML = `<p class="helper-text">لا يوجد متبرعون مطابقون للبحث أو الفصيلة حاليًا.</p>`;
      return;
    }

    list.innerHTML = filtered
      .map(
        (d) => `
      <div class="directory-item">
        <div class="dir-main">
          <strong>${d.name}</strong>
          <span>${d.age ? "السن: " + d.age + " سنة" : "متبرع بالدم"}</span>
        </div>
        <div class="dir-actions">
          <span class="blood-badge">${d.blood_type}</span>
          ${d.phone ? `<a href="tel:${d.phone}" class="action-circle call" title="اتصال"><i data-lucide="phone"></i></a>` : ""}
        </div>
      </div>
    `
      )
      .join("");
    refreshIcons();
  }

  function initBloodFilter() {
    const searchInput = document.getElementById("bloodSearchInput");
    if (searchInput) searchInput.addEventListener("input", renderBloodDonors);

    document.querySelectorAll("#bloodFilterGrid .blood-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#bloodFilterGrid .blood-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        currentBloodFilter = chip.dataset.blood;
        renderBloodDonors();
      });
    });
  }

  // ==================== PHARMACIES (CSV) ====================
  function renderPharmacies() {
    const list = document.getElementById("pharmaciesList");
    if (!state.pharmacies.length) {
      list.innerHTML = `<p class="helper-text">لا توجد صيدليات مسجلة حاليًا.</p>`;
      return;
    }

    list.innerHTML = state.pharmacies
      .map(
        (p) => `
      <div class="directory-item">
        <div class="dir-main">
          <strong>${p.name}</strong>
          <span>الفتح: ${p.open_time || "--"} • الغلق: ${p.close_time || "--"}</span>
        </div>
        <div class="dir-actions">
          ${p.phone ? `<a href="tel:${p.phone}" class="action-circle call" title="اتصال بالدكتور"><i data-lucide="phone"></i></a>` : ""}
        </div>
      </div>
    `
      )
      .join("");
    refreshIcons();
  }

  // ==================== FARES (SUPABASE) ====================
  function renderFares() {
    const tbody = document.getElementById("faresTableBody");
    if (!state.fares.length) {
      tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;color:var(--text-muted)">لا توجد بيانات أجرة حاليًا.</td></tr>`;
      document.getElementById("faresLastUpdated").textContent = "--";
      return;
    }

    tbody.innerHTML = state.fares
      .map((f) => {
        const fromVal = f.from_location || f.origin || f.from_place || "فيشا بنا";
        const toVal = f.to_location || f.destination || f.to_place || "";
        return `
      <tr>
        <td>${fromVal}</td>
        <td>${toVal}</td>
        <td><span class="price-tag">${f.price}</span></td>
      </tr>
    `;
      })
      .join("");

    const latestDate = state.fares[0]?.updated_at || "--";
    document.getElementById("faresLastUpdated").textContent = latestDate;
  }

  // ==================== WORKERS ====================
  function renderWorkers() {
    const query = (document.getElementById("workerSearchInput").value || "").trim().toLowerCase();
    const filtered = state.workers.filter((w) => {
      const catMatch = currentWorkerCat === "ALL" || w.category === currentWorkerCat;
      const textMatch =
        !query ||
        w.name.toLowerCase().includes(query) ||
        w.category.toLowerCase().includes(query) ||
        (w.notes && w.notes.toLowerCase().includes(query));
      return catMatch && textMatch;
    });

    const list = document.getElementById("workersList");
    if (!filtered.length) {
      list.innerHTML = `<p class="helper-text">لا توجد نتائج مطابقة للبحث.</p>`;
      return;
    }

    list.innerHTML = filtered
      .map(
        (w) => `
      <div class="directory-item">
        <div class="dir-main">
          <strong>${w.name}</strong>
          <span>${w.category}${w.notes ? " • " + w.notes : ""}</span>
        </div>
        <div class="dir-actions">
          ${w.phone ? `<a href="tel:${w.phone}" class="action-circle call" title="اتصال"><i data-lucide="phone"></i></a>
          <a href="https://wa.me/2${w.phone}" target="_blank" rel="noopener" class="action-circle wa" title="واتساب"><i data-lucide="message-circle"></i></a>` : ""}
        </div>
      </div>
    `
      )
      .join("");
    refreshIcons();
  }

  function initWorkersFilter() {
    document.getElementById("workerSearchInput").addEventListener("input", renderWorkers);
    document.querySelectorAll("#workerCategoryChips .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#workerCategoryChips .chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        currentWorkerCat = chip.dataset.cat;
        renderWorkers();
      });
    });
  }

  // ==================== IN-KIND DONATIONS (SUPABASE) ====================
  function renderApprovedDonations() {
    const list = document.getElementById("approvedDonationsList");
    const approved = state.donations.filter(
      (d) => d.status === "approved" || d.status === "available"
    );

    if (!approved.length) {
      list.innerHTML = `<p class="helper-text">لا توجد تبرعات معروضة حاليًا.</p>`;
      return;
    }

    list.innerHTML = approved
      .map((d) => {
        const imgSrc = d.image_url || (d.image_urls && d.image_urls[0]) || "";
        return `
      <div class="donation-item">
        ${imgSrc ? `<div class="donation-imgs"><img src="${imgSrc}" alt="صورة تبرع" /></div>` : ""}
        <strong style="display:block;font-size:0.9rem;margin-bottom:4px;">${d.description}</strong>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.78rem;color:var(--text-muted)">
          <span>المتبرع: ${d.donor_name}</span>
          <a href="tel:${d.donor_phone || d.phone || ""}" class="btn-outline-sm">تواصل للاستلام</a>
        </div>
      </div>
    `;
      })
      .join("");
  }

  function initDonationForm() {
    const fileInput = document.getElementById("donationImages");
    const previewGrid = document.getElementById("donationPreviewGrid");
    const pendingNotice = document.getElementById("donationPendingNotice");

    fileInput.addEventListener("change", () => {
      previewGrid.innerHTML = "";
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = document.createElement("img");
        img.src = ev.target.result;
        previewGrid.appendChild(img);
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("donationForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSb();
      if (!sb) {
        showToast("تعذر الاتصال بـ Supabase", "error");
        return;
      }

      const submitBtn = document.getElementById("donationSubmitBtn");
      const description = document.getElementById("donationDesc").value.trim();
      const donor_name = document.getElementById("donorName").value.trim();
      const donor_phone = document.getElementById("donorPhone").value.trim();
      const file = fileInput.files?.[0] || null;

      submitBtn.disabled = true;
      if (pendingNotice) pendingNotice.classList.add("hidden");

      try {
        let image_url = null;
        if (file) {
          const ext = (file.name.split(".").pop() || "jpg").replace(/[^a-zA-Z0-9]/g, "");
          const filePath = `donation-${Date.now()}.${ext}`;
          const { error: uploadErr } = await sb.storage
            .from("donations")
            .upload(filePath, file, { upsert: true });

          if (uploadErr) {
            showToast("تعذر رفع الصورة: " + uploadErr.message, "error");
            return;
          }
          const { data: pubData } = sb.storage.from("donations").getPublicUrl(filePath);
          image_url = pubData?.publicUrl || null;
        }

        const { error: insertErr } = await sb.from("in_kind_donations").insert({
          donor_name,
          donor_phone,
          description,
          image_url,
          status: "pending",
        });

        if (insertErr) {
          showToast("تعذر إرسال التبرع: " + insertErr.message, "error");
          return;
        }

        previewGrid.innerHTML = "";
        e.target.reset();
        if (pendingNotice) pendingNotice.classList.remove("hidden");
        showToast("تم إرسال التبرع بنجاح وهو الآن قيد المراجعة", "success");
        await loadSupabaseTables();
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // ==================== COPY & CONTACT FORM ====================
  function initCopyButtons() {
    document.querySelectorAll(".btn-copy").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.copyTarget);
        if (target) {
          navigator.clipboard?.writeText(target.textContent.trim());
          showToast("تم النسخ بنجاح", "success");
        }
      });
    });
  }

  function initContactForm() {
    document.getElementById("contactReportForm").addEventListener("submit", (e) => {
      e.preventDefault();
      state.contact_messages.push({
        id: "msg_" + Date.now(),
        type: document.getElementById("msgType").value,
        sender_name: document.getElementById("msgSender").value.trim(),
        phone: document.getElementById("msgPhone").value.trim(),
        message: document.getElementById("msgBody").value.trim(),
        created_at: new Date().toISOString(),
      });
      saveState();
      e.target.reset();
      showToast("شكرًا لك! تم إرسال رسالتك إلى إدارة المبادرة", "success");
    });
  }

  // ==================== MODALS & ADMIN PANEL ====================
  function renderNotificationsModal() {
    const list = document.getElementById("notificationsList");
    if (!state.notifications.length) {
      list.innerHTML = `<p class="helper-text">لا توجد إشعارات جديدة.</p>`;
      return;
    }
    list.innerHTML = state.notifications
      .slice(0, 15)
      .map(
        (n) => `
      <div class="directory-item">
        <div class="dir-main">
          <strong>${n.title}</strong>
          <span>${n.body}</span>
        </div>
        <small style="color:var(--text-soft);font-size:0.72rem">${n.time}</small>
      </div>
    `
      )
      .join("");
  }

  // ==================== CSV LOADER ====================
  function parseCSV(text) {
    const rows = [];
    let row = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const next = text[i + 1];
      if (char === '"') {
        if (inQuotes && next === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        row.push(current.trim());
        current = "";
      } else if ((char === "\n" || char === "\r") && !inQuotes) {
        if (char === "\r" && next === "\n") i++;
        row.push(current.trim());
        if (row.some((cell) => cell !== "")) rows.push(row);
        row = [];
        current = "";
      } else {
        current += char;
      }
    }
    row.push(current.trim());
    if (row.some((cell) => cell !== "")) rows.push(row);
    return rows;
  }

  async function fetchCsvText(paths) {
    for (const url of paths) {
      try {
        const res = await fetch(url);
        if (res.ok) return await res.text();
      } catch {
        // try next fallback path
      }
    }
    return null;
  }

  function normHeader(h) {
    return (h || "").replace(/\u0640/g, "").replace(/\s+/g, "").toLowerCase();
  }

  async function loadCsvData() {
    // 1. Blood donors CSV
    const bloodText = await fetchCsvText(["./data/blood_donors.csv"]);
    if (bloodText) {
      const rows = parseCSV(bloodText);
      if (rows.length > 1) {
        const headers = rows[0].map(normHeader);
        const nameIdx = headers.findIndex((h) => h.includes("name") || h.includes("الاسم"));
        const typeIdx = headers.findIndex((h) => h.includes("فصيل") || h.includes("blood"));
        const ageIdx = headers.findIndex((h) => h.includes("السن") || h.includes("age"));
        const phoneIdx = headers.findIndex((h) => h.includes("هاتف") || h.includes("phone"));

        state.blood_donors = rows
          .slice(1)
          .map((r, idx) => ({
            id: "csv_b_" + idx,
            name: r[nameIdx >= 0 ? nameIdx : 2] || "",
            blood_type: (r[typeIdx >= 0 ? typeIdx : 3] || "").toUpperCase(),
            age: r[ageIdx >= 0 ? ageIdx : 4] || "",
            phone: r[phoneIdx >= 0 ? phoneIdx : 5] || "",
          }))
          .filter((d) => d.name && d.blood_type);
        renderBloodDonors();
      }
    }

    // 2. Workers CSV
    const workersText = await fetchCsvText(["./data/workers.csv"]);
    if (workersText) {
      const rows = parseCSV(workersText);
      if (rows.length > 1) {
        const headers = rows[0].map(normHeader);
        const nameIdx = headers.findIndex((h) => h.includes("الاسم") || h.includes("name"));
        const catIdx = headers.findIndex((h) => h.includes("المهنة") || h.includes("category"));
        const phoneIdx = headers.findIndex((h) => h.includes("الهاتف") || h.includes("phone"));
        const notesIdx = headers.findIndex((h) => h.includes("ملاحظ") || h.includes("notes"));

        state.workers = rows
          .slice(1)
          .map((r, idx) => ({
            id: "csv_w_" + idx,
            name: r[nameIdx >= 0 ? nameIdx : 0] || "",
            category: r[catIdx >= 0 ? catIdx : 1] || "",
            phone: r[phoneIdx >= 0 ? phoneIdx : 2] || "",
            notes: r[notesIdx >= 0 ? notesIdx : 3] || "",
          }))
          .filter((w) => w.name);
        renderWorkers();
      }
    }

    // 3. Pharmacies CSV
    const pharmaciesText = await fetchCsvText(["./data/pharmacies.csv"]);
    if (pharmaciesText) {
      const rows = parseCSV(pharmaciesText);
      if (rows.length > 1) {
        const headers = rows[0].map(normHeader);
        const nameIdx = headers.findIndex((h) => h.includes("اسم") || h.includes("name"));
        const openIdx = headers.findIndex((h) => h.includes("فتح") || h.includes("open"));
        const closeIdx = headers.findIndex((h) => h.includes("غلق") || h.includes("close"));
        const phoneIdx = headers.findIndex((h) => h.includes("رقم") || h.includes("هاتف") || h.includes("phone"));

        state.pharmacies = rows
          .slice(1)
          .map((r, idx) => ({
            id: "csv_p_" + idx,
            name: r[nameIdx >= 0 ? nameIdx : 0] || "",
            open_time: r[openIdx >= 0 ? openIdx : 1] || "",
            close_time: r[closeIdx >= 0 ? closeIdx : 2] || "",
            phone: r[phoneIdx >= 0 ? phoneIdx : 3] || "",
          }))
          .filter((p) => p.name);
        renderPharmacies();
      }
    }
  }

  // ==================== SUPABASE AUTH & DATA ====================
  function getSb() {
    return window.supabaseClient || null;
  }

  function updateAuthUI() {
    const isLoggedIn = Boolean(currentUser);
    const isAdmin = currentUserRole === "admin";

    const authBtn = document.getElementById("authBtn");
    const headerLogoutBtn = document.getElementById("headerLogoutBtn");
    const headerAdminBtn = document.getElementById("headerAdminBtn");
    const adminEntryCard = document.getElementById("adminEntryCard");
    const statusTitle = document.getElementById("accountStatusTitle");
    const statusSub = document.getElementById("accountStatusSub");
    const roleBadge = document.getElementById("accountRoleBadge");
    const loginBtn = document.getElementById("accountLoginBtn");
    const logoutBtn = document.getElementById("accountLogoutBtn");

    if (authBtn) {
      authBtn.classList.toggle("logged-in", isLoggedIn);
      authBtn.title = isLoggedIn ? `حسابي (${currentUser.email})` : "تسجيل الدخول";
    }
    if (headerLogoutBtn) {
      headerLogoutBtn.classList.toggle("hidden", !isLoggedIn);
    }

    // Strictly hide admin controls for non-admins (User View only)
    if (headerAdminBtn) headerAdminBtn.classList.toggle("hidden", !isAdmin);
    if (adminEntryCard) adminEntryCard.classList.toggle("hidden", !isAdmin);

    if (isAdmin) {
      renderAdminFaresCrud();
      renderAdminAnnouncement();
      renderAdminAmbulance();
    } else {
      const adminTab = document.getElementById("tab-admin");
      if (adminTab && adminTab.classList.contains("active")) {
        switchTab("home");
      }
    }

    if (isLoggedIn) {
      statusTitle.textContent = currentUser.email || "مستخدم مسجل";
      statusSub.textContent = isAdmin ? "وضع المشرف (Admin View)" : "وضع المستخدم (User View)";
      roleBadge.textContent = isAdmin ? "مشرف (Admin)" : "مستخدم";
      roleBadge.className = `role-badge ${isAdmin ? "admin" : "user"}`;
      loginBtn.classList.add("hidden");
      logoutBtn.classList.remove("hidden");
    } else {
      statusTitle.textContent = "دخول المشرفين";
      statusSub.textContent = "تسجيل الدخول مخصص للمشرفين فقط — لا تحتاج للتسجيل إذا كنت مستخدمًا عاديًا";
      roleBadge.classList.add("hidden");
      loginBtn.classList.remove("hidden");
      logoutBtn.classList.add("hidden");
    }
  }

  async function applySession(session) {
    if (session?.user) {
      currentUser = session.user;
      const userEmail = (session.user.email || "").trim().toLowerCase();
      currentUserRole = ADMIN_EMAIL && userEmail === ADMIN_EMAIL.trim().toLowerCase() ? "admin" : "user";
      console.log(
        `[Supabase Auth] user.id: ${session.user.id} | email: ${session.user.email} | view: ${currentUserRole}`
      );
    } else {
      currentUser = null;
      currentUserRole = null;
    }
    updateAuthUI();
  }

  function renderAnnouncement() {
    const annBar = document.getElementById("homeAnnouncementBar");
    const annText = document.getElementById("homeAnnouncementText");
    if (!annBar || !annText) return;

    if (announcementData.is_active && announcementData.text) {
      annText.textContent = announcementData.text;
      annBar.classList.remove("hidden");
    } else {
      annText.textContent = "";
      annBar.classList.add("hidden");
    }
    refreshIcons();
  }

  async function loadSupabaseTables() {
    const sb = getSb();
    if (!sb) return;
    try {
      const [faresRes, annRes, ambRes] = await Promise.all([
        sb.from("fares").select("*"),
        sb.from("site_announcements").select("*").limit(1).maybeSingle(),
        sb.from("ambulance_status").select("*").order("id", { ascending: true }).limit(1).maybeSingle(),
      ]);

      if (!faresRes.error && Array.isArray(faresRes.data)) {
        state.fares = faresRes.data;
        renderFares();
        if (currentUserRole === "admin") renderAdminFaresCrud();
      } else if (faresRes.error) {
        console.warn("fares load error:", faresRes.error.message);
      }

      if (!annRes.error && annRes.data) {
        announcementData = {
          id: annRes.data.id ?? null,
          text: annRes.data.text ?? annRes.data.announcement_text ?? "",
          is_active: Boolean(annRes.data.is_active ?? annRes.data.announcement_active),
        };
        renderAnnouncement();
        if (currentUserRole === "admin") renderAdminAnnouncement();
      } else if (annRes.error) {
        console.warn("site_announcements load error:", annRes.error.message);
      }

      if (!ambRes.error && ambRes.data) {
        const rawAvail = ambRes.data.is_available;
        ambulanceStatus = {
          id: ambRes.data.id ?? 1,
          is_available: rawAvail === true || rawAvail === "true",
          note: ambRes.data.note || "",
        };
        renderAmbulance();
        if (currentUserRole === "admin") renderAdminAmbulance();
      } else {
        if (ambRes.error) {
          console.warn("ambulance_status load error:", ambRes.error.message);
        } else {
          console.warn("ambulance_status: no row found in table");
        }
      }
    } catch (err) {
      console.warn("Supabase fetch failed:", err);
    }
  }

  async function handleLogout() {
    const sb = getSb();
    if (!sb) return;
    await sb.auth.signOut();
    await applySession(null);
    showToast("تم تسجيل الخروج", "info");
  }

  function openLoginModal() {
    document.getElementById("loginError").classList.add("hidden");
    document.getElementById("loginModal").classList.remove("hidden");
  }

  function initAuth() {
    const sb = getSb();

    document.getElementById("authBtn").addEventListener("click", () => {
      if (currentUser) {
        switchTab("more");
      } else {
        openLoginModal();
      }
    });

    document.getElementById("accountLoginBtn").addEventListener("click", openLoginModal);
    document.getElementById("accountLogoutBtn").addEventListener("click", handleLogout);
    document.getElementById("headerLogoutBtn").addEventListener("click", handleLogout);
    document.getElementById("adminLogoutBtn").addEventListener("click", handleLogout);

    document.getElementById("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb) {
        showToast("تعذر الاتصال بـ Supabase", "error");
        return;
      }

      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      const errEl = document.getElementById("loginError");
      const submitBtn = document.getElementById("loginSubmitBtn");

      errEl.classList.add("hidden");
      submitBtn.disabled = true;

      try {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
          errEl.textContent = "بيانات الدخول غير صحيحة أو الحساب غير موجود.";
          errEl.classList.remove("hidden");
          return;
        }

        await applySession(data.session);
        await loadSupabaseTables();
        document.getElementById("loginModal").classList.add("hidden");
        document.getElementById("loginForm").reset();
        showToast(
          currentUserRole === "admin" ? "مرحبًا بك أيها المشرف" : "تم تسجيل الدخول بنجاح",
          "success"
        );
      } catch {
        errEl.textContent = "حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى.";
        errEl.classList.remove("hidden");
      } finally {
        submitBtn.disabled = false;
      }
    });

    if (sb) {
      sb.auth.getSession().then(({ data }) => {
        applySession(data?.session || null);
      });

      sb.auth.onAuthStateChange((_event, session) => {
        applySession(session);
      });
    } else {
      updateAuthUI();
    }
  }

  // ==================== ADMIN SUPABASE CRUD ====================
  function renderAdminFaresCrud() {
    const wrap = document.getElementById("adminFaresCrudList");
    if (!wrap) return;
    if (!state.fares.length) {
      wrap.innerHTML = `<p class="helper-text">لا توجد بيانات أجرة حاليًا.</p>`;
      return;
    }
    wrap.innerHTML = state.fares
      .map((f) => {
        const fromVal = f.from_location || f.origin || f.from_place || "فيشا بنا";
        const toVal = f.to_location || f.destination || f.to_place || "";
        return `
      <div class="admin-crud-item">
        <div class="admin-crud-item-info">
          <strong>${fromVal} ← ${toVal}</strong>
          <span>السعر: ${f.price}${f.updated_at ? " • " + f.updated_at : ""}</span>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="btn-icon-edit edit-fare-btn" data-id="${f.id}" title="تعديل"><i data-lucide="pencil"></i> تعديل</button>
          <button type="button" class="btn-icon-delete delete-fare-btn" data-id="${f.id}" title="حذف"><i data-lucide="trash-2"></i> حذف</button>
        </div>
      </div>
    `;
      })
      .join("");

    wrap.querySelectorAll(".edit-fare-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = state.fares.find((item) => String(item.id) === String(btn.dataset.id));
        if (!f) return;
        editingFareId = f.id;
        document.getElementById("adminFareFrom").value = f.from_location || f.origin || f.from_place || "فيشا بنا";
        document.getElementById("adminFareTo").value = f.to_location || f.destination || f.to_place || "";
        document.getElementById("adminFarePrice").value = f.price || "";
        document.getElementById("adminFareFormTitle").textContent = "تعديل تعريفة الأجرة";
        document.getElementById("adminFareSubmitBtn").textContent = "حفظ التعديل";
        document.getElementById("adminFareCancelBtn").classList.remove("hidden");
      });
    });

    wrap.querySelectorAll(".delete-fare-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (currentUserRole !== "admin") return;
        const sb = getSb();
        if (!sb) return;
        const { error } = await sb.from("fares").delete().eq("id", btn.dataset.id);
        if (error) {
          showToast("تعذر حذف الأجرة: " + error.message, "error");
          return;
        }
        showToast("تم حذف خط الأجرة", "success");
        await loadSupabaseTables();
      });
    });

    refreshIcons();
  }

  function renderAdminDonations() {
    const wrap = document.getElementById("adminDonationsList");
    if (!wrap) return;
    if (!state.donations.length) {
      wrap.innerHTML = `<p class="helper-text">لا توجد تبرعات عينية مسجلة حاليًا.</p>`;
      return;
    }

    const statusMap = {
      pending: { label: "قيد المراجعة", cls: "pending" },
      approved: { label: "مقبول ومنشور", cls: "approved" },
      available: { label: "مقبول ومنشور", cls: "approved" },
      rejected: { label: "مرفوض", cls: "rejected" },
    };

    wrap.innerHTML = state.donations
      .map((d) => {
        const st = statusMap[d.status] || statusMap.pending;
        const imgSrc = d.image_url || (d.image_urls && d.image_urls[0]) || "";
        return `
      <div class="admin-donation-card">
        <div class="admin-donation-top">
          ${imgSrc ? `<img class="admin-donation-thumb" src="${imgSrc}" alt="صورة التبرع" />` : ""}
          <div class="admin-donation-meta">
            <strong>${d.donor_name} • ${d.donor_phone || d.phone || ""}</strong>
            <p>${d.description}</p>
            <span class="donation-status-pill ${st.cls}">${st.label}</span>
            ${d.rejection_reason ? `<p style="color:var(--danger);font-size:0.78rem">سبب الرفض: ${d.rejection_reason}</p>` : ""}
          </div>
        </div>
        <div class="admin-donation-actions">
          <input type="text" class="admin-rejection-input" id="rejectReason-${d.id}" placeholder="سبب الرفض (اختياري عند الرفض)" value="${d.rejection_reason || ""}" />
          <div class="admin-donation-btns">
            <button type="button" class="btn-emerald approve-donation-btn" data-id="${d.id}">
              <i data-lucide="check"></i> موافقة
            </button>
            <button type="button" class="btn-outline-sm reject-donation-btn" style="color:var(--danger);border-color:var(--danger)" data-id="${d.id}">
              <i data-lucide="x"></i> رفض
            </button>
          </div>
        </div>
      </div>
    `;
      })
      .join("");

    wrap.querySelectorAll(".approve-donation-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (currentUserRole !== "admin") return;
        const sb = getSb();
        if (!sb) return;
        const { error } = await sb
          .from("in_kind_donations")
          .update({ status: "approved", rejection_reason: null })
          .eq("id", btn.dataset.id);
        if (error) {
          showToast("تعذر اعتماد التبرع: " + error.message, "error");
          return;
        }
        showToast("تمت الموافقة على التبرع ونشره", "success");
        await loadSupabaseTables();
      });
    });

    wrap.querySelectorAll(".reject-donation-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (currentUserRole !== "admin") return;
        const sb = getSb();
        if (!sb) return;
        const reasonInput = document.getElementById(`rejectReason-${btn.dataset.id}`);
        const rejection_reason = (reasonInput?.value || "").trim() || null;
        const { error } = await sb
          .from("in_kind_donations")
          .update({ status: "rejected", rejection_reason })
          .eq("id", btn.dataset.id);
        if (error) {
          showToast("تعذر رفض التبرع: " + error.message, "error");
          return;
        }
        showToast("تم رفض التبرع", "info");
        await loadSupabaseTables();
      });
    });

    refreshIcons();
  }

  function renderAdminAnnouncement() {
    const annInput = document.getElementById("adminAnnouncementText");
    const annToggle = document.getElementById("adminAnnouncementActive");
    if (!annInput || !annToggle) return;
    annInput.value = announcementData.text || "";
    annToggle.checked = Boolean(announcementData.is_active);
  }

  function updateAdminAmbulanceLabel(isAvail) {
    const label = document.getElementById("adminAmbulanceToggleLabel");
    if (!label) return;
    label.textContent = isAvail ? "الإسعاف متاحة الآن" : "الإسعاف غير متاحة حاليًا";
    label.style.color = isAvail ? "var(--emerald-dark)" : "var(--danger)";
  }

  function renderAdminAmbulance() {
    const toggle = document.getElementById("adminAmbulanceAvailable");
    const noteInput = document.getElementById("adminAmbulanceNote");
    if (!toggle || !noteInput) return;
    toggle.checked = Boolean(ambulanceStatus.is_available);
    noteInput.value = ambulanceStatus.note || "";
    updateAdminAmbulanceLabel(toggle.checked);
  }

  function resetFareForm() {
    editingFareId = null;
    document.getElementById("adminFareForm").reset();
    document.getElementById("adminFareFormTitle").textContent = "إضافة خط / أجرة جديدة";
    document.getElementById("adminFareSubmitBtn").textContent = "إضافة أجرة";
    document.getElementById("adminFareCancelBtn").classList.add("hidden");
  }

  function initAdminCrud() {
    document.querySelectorAll("#adminTabs .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#adminTabs .seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const target = btn.dataset.admintab;
        document.querySelectorAll(".admin-tab-pane").forEach((pane) => {
          const isMatch = pane.id === `adminTab-${target}`;
          pane.classList.toggle("active", isMatch);
          pane.classList.toggle("hidden", !isMatch);
        });
      });
    });

    document.getElementById("adminFareCancelBtn").addEventListener("click", resetFareForm);

    document.getElementById("adminFareForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (currentUserRole !== "admin") return;
      const sb = getSb();
      if (!sb) return;

      const todayStr = new Date().toISOString().split("T")[0];
      const payload = {
        from_location: document.getElementById("adminFareFrom").value.trim(),
        to_location: document.getElementById("adminFareTo").value.trim(),
        price: document.getElementById("adminFarePrice").value.trim(),
        updated_at: todayStr,
      };

      const { error } = editingFareId
        ? await sb.from("fares").update(payload).eq("id", editingFareId)
        : await sb.from("fares").insert(payload);

      if (error) {
        showToast("تعذر حفظ الأجرة: " + error.message, "error");
        return;
      }
      showToast(editingFareId ? "تم تحديث الأجرة" : "تمت إضافة الأجرة", "success");
      resetFareForm();
      await loadSupabaseTables();
    });

    document.getElementById("adminAnnouncementForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (currentUserRole !== "admin") return;
      const sb = getSb();
      if (!sb) return;

      const payload = {
        text: document.getElementById("adminAnnouncementText").value.trim() || "",
        is_active: document.getElementById("adminAnnouncementActive").checked,
      };

      const { error } = announcementData.id !== null && announcementData.id !== undefined
        ? await sb.from("site_announcements").update(payload).eq("id", announcementData.id)
        : await sb.from("site_announcements").insert(payload);

      if (error) {
        showToast("تعذر حفظ الإعلان: " + error.message, "error");
        return;
      }

      showToast("تم حفظ الإعلان بنجاح", "success");
      await loadSupabaseTables();
    });

    const ambToggle = document.getElementById("adminAmbulanceAvailable");
    if (ambToggle) {
      ambToggle.addEventListener("change", () => {
        updateAdminAmbulanceLabel(ambToggle.checked);
      });
    }

    document.getElementById("adminAmbulanceForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (currentUserRole !== "admin") return;
      const sb = getSb();
      if (!sb) return;

      const payload = {
        is_available: document.getElementById("adminAmbulanceAvailable").checked,
        note: document.getElementById("adminAmbulanceNote").value.trim() || null,
      };

      const targetId = ambulanceStatus.id ?? 1;
      const { data: updatedRows, error } = await sb
        .from("ambulance_status")
        .update(payload)
        .eq("id", targetId)
        .select();

      if (error) {
        showToast("تعذر تحديث حالة الإسعاف: " + error.message, "error");
        return;
      }

      if (!updatedRows || updatedRows.length === 0) {
        const { error: upsertErr } = await sb
          .from("ambulance_status")
          .upsert({ id: targetId, ...payload });
        if (upsertErr) {
          showToast("تعذر حفظ حالة الإسعاف: " + upsertErr.message, "error");
          return;
        }
      }

      ambulanceStatus = { id: targetId, ...payload };
      renderAmbulance();
      showToast("تم تحديث حالة الإسعاف بنجاح", "success");
      await loadSupabaseTables();
    });
  }

  function initModals() {
    document.getElementById("notifBellBtn").addEventListener("click", () => {
      renderNotificationsModal();
      document.getElementById("notificationsModal").classList.remove("hidden");
    });

    const openAdminPage = () => {
      if (currentUserRole !== "admin") {
        showToast("هذه اللوحة متاحة للمشرفين فقط", "error");
        return;
      }
      renderAdminFaresCrud();
      renderAdminAnnouncement();
      renderAdminAmbulance();
      switchTab("admin");
    };

    document.getElementById("headerAdminBtn").addEventListener("click", openAdminPage);
    document.getElementById("openAdminModalBtn").addEventListener("click", openAdminPage);

    document.querySelectorAll(".close-modal").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById(btn.dataset.close).classList.add("hidden");
      });
    });
  }

  function initAppInstall() {
    let deferredInstallPrompt = null;
    const installButton = document.getElementById("installAppBtn");
    if (!installButton) return;

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      installButton.classList.remove("hidden");
    });

    installButton.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      installButton.classList.add("hidden");
    });

    window.addEventListener("appinstalled", () => {
      installButton.classList.add("hidden");
      deferredInstallPrompt = null;
      showToast("تم تثبيت التطبيق بنجاح", "success");
    });
  }

  // ==================== BOOTSTRAP ====================
  function init() {
    initNavigation();
    renderBranding();
    renderEventBanner();
    renderPrayerTimesList();
    initPrayerControls();
    initAdhkarChips();
    renderAdhkar();
    renderAmbulance();
    initBloodFilter();
    renderBloodDonors();
    renderPharmacies();
    renderFares();
    initWorkersFilter();
    renderWorkers();
    initCopyButtons();
    initContactForm();
    initModals();
    initAppInstall();
    initAdminCrud();
    initAuth();
    loadCsvData();
    loadSupabaseTables();

    updateClockAndPrayers();
    setInterval(updateClockAndPrayers, 1000);
    refreshIcons();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
