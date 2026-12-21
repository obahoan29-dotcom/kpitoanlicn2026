window.ModalKPI = {
  HIDDEN_COLS_KEY: "YKB_KPI_HIDDEN_COLS_V2",
  HINTS_COLLAPSED_KEY: "YKB_KPI_HINTS_COLLAPSED",
  DEFAULT_HIDDEN_COLS: [2],

  currentPeriodId: null,
  tasks: [],
  entries: {},
  adminHints: {},
  commonCriteriaCache: null,
  periodMeta: { deptApproved: false, principalApproved: false },
  isPeriodLockedForUser: false,
  hiddenCols: new Set([2]),
  hintsCollapsed: false,
  activeAxisFilter: "ALL",
  searchQuery: "",
  guideOpen: false,
  fontScalePct: 120,
  tableScheme: "light",
  _autoSaveTimer: null,
  _saveFlashTimer: null,
  _pendingHintSync: false,
  _dirty: false,
  _unloadBound: false,
  _resizeBound: false,
  _dndGuardBound: false,

  COLUMNS_META: [
    { idx: 1, label: "STT" },
    { idx: 2, label: "Trục" },
    { idx: 3, label: "Mã SP" },
    { idx: 4, label: "Nhiệm vụ" },
    { idx: 5, label: "Sản phẩm đầu ra" },
    { idx: 6, label: "Số lượng, ĐVT" },
    { idx: 7, label: "SL, CL, Tiến độ" },
    { idx: 8, label: "Đ.giao" },
    { idx: 9, label: "Kết quả và căn cứ chấm (Từ C10)" },
    { idx: 10, label: "Phân loại kết quả (Gợi ý & Nhập)" },
    { idx: 11, label: "Mức chấm (Chi tiết phân số)" },
    { idx: 12, label: "Mức chấm (%)" },
    { idx: 13, label: "Đóng góp KPI" },
    { idx: 14, label: "KPI tổng hợp" },
    { idx: 15, label: "Điểm đạt (Tự/Tổ/HT)" },
    { idx: 16, label: "Minh chứng / Nơi lưu" }
  ],

  SUB_META: [
    { key: "sl", label: "SL", weight: 20, cls: "sub-tag-sl" },
    { key: "cl", label: "CL", weight: 65, cls: "sub-tag-cl" },
    { key: "td", label: "TĐ", weight: 15, cls: "sub-tag-td" }
  ],

  initDropdown() {
    this.currentPeriodId = this.currentPeriodId || window.APP_CONFIG.getCurrentQuarterInfo().periodId;
    const savedScale = parseInt(localStorage.getItem("YKB_KPI_FONT_PCT") || "120", 10);
    if (!isNaN(savedScale) && savedScale >= 85 && savedScale <= 170) this.fontScalePct = savedScale;
    this.tableScheme = localStorage.getItem("YKB_KPI_TABLE_SCHEME") || "light";

    // Khôi phục danh sách cột ẩn/hiện cá nhân từ localStorage (mặc định chỉ ẩn Cột 2)
    try {
      const savedCols = JSON.parse(localStorage.getItem(this.HIDDEN_COLS_KEY) || "null");
      if (Array.isArray(savedCols)) {
        this.hiddenCols = new Set(savedCols.map(Number).filter(n => n >= 1 && n <= 16));
      } else {
        this.hiddenCols = new Set(this.DEFAULT_HIDDEN_COLS);
      }
    } catch (_) {
      this.hiddenCols = new Set(this.DEFAULT_HIDDEN_COLS);
    }

    this.hintsCollapsed = localStorage.getItem(this.HINTS_COLLAPSED_KEY) === "1";

    const btn = document.getElementById("btn-kpi-dropdown");
    const menu = document.getElementById("kpi-period-dropdown");
    btn?.addEventListener("click", async (e) => {
      e.stopPropagation();
      document.getElementById("col-toggle-menu")?.classList.add("hidden");
      document.getElementById("kpi-guide-dropdown")?.classList.add("hidden");
      await this.renderDropdownMenu();
      const rect = btn.getBoundingClientRect();
      menu.style.left = Math.min(rect.left, window.innerWidth - 330) + "px";
      menu.style.top = (rect.bottom + 4) + "px";
      menu.classList.toggle("hidden");
    });

    const colBtn = document.getElementById("btn-col-toggle");
    const colMenu = document.getElementById("col-toggle-menu");
    colBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      document.getElementById("kpi-period-dropdown")?.classList.add("hidden");
      document.getElementById("kpi-guide-dropdown")?.classList.add("hidden");
      this.renderColToggleMenu();
      const rect = colBtn.getBoundingClientRect();
      colMenu.style.left = Math.min(rect.left, window.innerWidth - 275) + "px";
      colMenu.style.top = (rect.bottom + 4) + "px";
      colMenu.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
      if (menu && !menu.contains(e.target) && e.target !== btn) menu.classList.add("hidden");
      if (colMenu && !colMenu.contains(e.target) && e.target !== colBtn) colMenu.classList.add("hidden");
    });

    // Chặn trình duyệt mở file ra tab khác nếu người dùng kéo thả hơi lệch ngoài ô Cột 16
    if (!this._dndGuardBound) {
      this._dndGuardBound = true;
      const kpiModal = document.getElementById("kpi-modal");
      kpiModal?.addEventListener("dragover", (e) => {
        if (!e.target.closest(".ev-drop-td")) {
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = "none";
        }
      });
      kpiModal?.addEventListener("drop", (e) => {
        if (!e.target.closest(".ev-drop-td")) {
          e.preventDefault();
        }
      });
    }

    if (!this._unloadBound) {
      this._unloadBound = true;
      window.addEventListener("beforeunload", () => this.flushAutoSave());
    }
    if (!this._resizeBound) {
      this._resizeBound = true;
      window.addEventListener("resize", () => this.fitColumnsToModal());
    }

    this.initColumnResizers();
    this.applyFontScale();
    this.applyTableScheme();
    this.applyHintsCollapse(false);
  },

  applyFontScale() {
    const tbl = document.getElementById("kpi-14-table");
    const px = (15 * this.fontScalePct / 100).toFixed(1);
    if (tbl) tbl.style.setProperty("--kpi-fs", `${px}px`);
    const pill = document.getElementById("kpi-font-pct");
    if (pill) pill.innerText = `${this.fontScalePct}%`;
  },

  adjustFontSize(dir) {
    this.fontScalePct = Math.max(85, Math.min(170, this.fontScalePct + (dir * 10)));
    localStorage.setItem("YKB_KPI_FONT_PCT", String(this.fontScalePct));
    this.applyFontScale();
    requestAnimationFrame(() => {
      this.autoGrowAll();
      this.fitColumnsToModal();
    });
  },

  applyTableScheme() {
    const modal = document.getElementById("kpi-modal");
    const btn = document.getElementById("btn-kpi-table-scheme");
    const isDarkTbl = this.tableScheme === "dark";
    modal?.classList.toggle("kpi-scheme-dark", isDarkTbl);
    if (btn) btn.innerText = isDarkTbl ? "🎨 Bảng: Tối" : "🎨 Nền bảng";
  },

  toggleTableScheme() {
    this.tableScheme = (this.tableScheme === "dark") ? "light" : "dark";
    localStorage.setItem("YKB_KPI_TABLE_SCHEME", this.tableScheme);
    this.applyTableScheme();
  },

  toggleHintsCollapse() {
    this.hintsCollapsed = !this.hintsCollapsed;
    localStorage.setItem(this.HINTS_COLLAPSED_KEY, this.hintsCollapsed ? "1" : "0");
    this.applyHintsCollapse(true);
  },

  applyHintsCollapse(refit = true) {
    const tbl = document.getElementById("kpi-14-table");
    const btn = document.getElementById("btn-toggle-c10-hints");
    if (tbl) tbl.classList.toggle("kpi-hints-collapsed", this.hintsCollapsed);
    if (btn) {
      btn.innerText = this.hintsCollapsed ? "🔼 Mở rộng gợi ý" : "🔽 Thu gọn gợi ý";
      btn.classList.toggle("is-collapsed", this.hintsCollapsed);
    }
    if (refit) {
      requestAnimationFrame(() => {
        this.autoGrowAll();
        this.fitColumnsToModal();
      });
    }
  },

  setAxisFilter(axisId) {
    this.activeAxisFilter = (this.activeAxisFilter === axisId && axisId !== "ALL") ? "ALL" : axisId;
    this.applyTaskFilter();
    this.updateAxisFilterChipsUI();
  },

  onSearchInput(val) {
    this.searchQuery = String(val || "");
    this.applyTaskFilter();
  },

  clearFilters() {
    this.activeAxisFilter = "ALL";
    this.searchQuery = "";
    const inp = document.getElementById("kpi-search-input");
    if (inp) inp.value = "";
    this.applyTaskFilter();
    this.updateAxisFilterChipsUI();
  },

  updateAxisFilterChipsUI() {
    document.querySelectorAll("#kpi-modal-axis-bar .axis-filter-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.axis === this.activeAxisFilter);
    });
  },

  applyTaskFilter() {
    const q = window.DataService.removeAccents(this.searchQuery);
    const axis = this.activeAxisFilter || "ALL";
    const rows = document.querySelectorAll("#kpi-14-tbody tr[data-idx]");
    const visibleIdx = new Set();

    this.tasks.forEach((t, idx) => {
      const matchAxis = (axis === "ALL") || (t.axis === axis);
      let matchQuery = true;
      if (q) {
        const hay = window.DataService.removeAccents(`${t.code || ""} ${t.task || ""} ${t.output || ""} ${t.axis || ""}`);
        matchQuery = hay.includes(q);
      }
      if (matchAxis && matchQuery) visibleIdx.add(idx);
    });

    rows.forEach(tr => {
      const idx = Number(tr.dataset.idx);
      tr.classList.toggle("kpi-row-filtered-out", !visibleIdx.has(idx));
    });

    const isFiltered = (axis !== "ALL") || Boolean(q);
    document.getElementById("kpi-search-clear")?.classList.toggle("hidden", !isFiltered);
    const countEl = document.getElementById("kpi-filter-count");
    if (countEl) {
      countEl.innerText = isFiltered
        ? `Hiện ${visibleIdx.size}/${this.tasks.length} việc`
        : `${this.tasks.length} đầu việc`;
    }
    this.updateAxisFilterChipsUI();
    requestAnimationFrame(() => {
      this.autoGrowAll();
      this.fitColumnsToModal();
    });
  },

  fitColumnsToModal() {
    const wrap = document.getElementById("kpi-table-scroll-wrap");
    const tbl = document.getElementById("kpi-14-table");
    if (!wrap || !tbl) return;
    tbl.style.zoom = "1";
    const wrapW = wrap.clientWidth;
    const tblW = tbl.scrollWidth;
    if (wrapW > 300 && tblW > wrapW + 2) {
      const ratio = Math.max(0.62, (wrapW - 4) / tblW);
      tbl.style.zoom = ratio.toFixed(3);
    }
  },

  setAutoSaveLabel(txt) {
    const el = document.getElementById("kpi-autosave-status");
    if (el) el.innerText = txt;
  },

  flashSaveButtons(savedTextTop = "✅ Đã lưu KPI!", savedTextBottom = "✅ Đã lưu toàn bộ KPI!") {
    const topBtn = document.getElementById("btn-kpi-save-top");
    const botBtn = document.getElementById("btn-kpi-save-bottom");
    if (this._saveFlashTimer) clearTimeout(this._saveFlashTimer);

    if (topBtn) {
      topBtn.innerText = savedTextTop;
      topBtn.classList.add("is-saved-flash");
    }
    if (botBtn) {
      botBtn.innerText = savedTextBottom;
      botBtn.classList.add("is-saved-flash");
    }

    this._saveFlashTimer = setTimeout(() => {
      this._saveFlashTimer = null;
      if (topBtn) {
        topBtn.innerText = "💾 Lưu KPI";
        topBtn.classList.remove("is-saved-flash");
      }
      if (botBtn) {
        botBtn.innerText = "💾 Lưu toàn bộ KPI";
        botBtn.classList.remove("is-saved-flash");
      }
    }, 2200);
  },

  scheduleAutoSave(opts = {}) {
    this._dirty = true;
    this.setAutoSaveLabel("⏳ Đang lưu...");
    if (opts.syncHints) this._pendingHintSync = true;
    if (this._autoSaveTimer) clearTimeout(this._autoSaveTimer);
    this._autoSaveTimer = setTimeout(() => {
      this._autoSaveTimer = null;
      this.persistKpiData(false);
    }, 450);
  },

  async flushAutoSave() {
    if (this._autoSaveTimer) {
      clearTimeout(this._autoSaveTimer);
      this._autoSaveTimer = null;
    }
    if (this._dirty) {
      await this.persistKpiData(false);
    }
  },

  async persistKpiData(showToast = false) {
    const userId = window.App?.targetUser?.id;
    const periodId = this.currentPeriodId;
    if (!userId || !periodId) {
      if (showToast) window.App?.toast("⚠️ Chưa xác định được hồ sơ hoặc kỳ đánh giá!", "error");
      return false;
    }
    if (!this.isAdminUser() && this.isPeriodLockedForUser) {
      this._dirty = false;
      if (showToast) window.App?.toast("🔒 Kỳ này đã bị Admin khóa!", "error");
      return false;
    }

    if (this._pendingHintSync && this.isAdminUser()) {
      this._pendingHintSync = false;
      window.DataService.saveKpiHints(this.adminHints);
    }

    const sum = this.recalcSummary();
    const tasksSnap = this.tasks;
    const entriesSnap = this.entries;
    const metaSnap = { ...this.periodMeta };

    await Promise.all([
      window.DataService.saveUserTasks(userId, tasksSnap),
      window.DataService.savePeriodKPI(userId, periodId, {
        entries: entriesSnap,
        totalB: sum.totalB,
        totalBDept: sum.totalBDept,
        totalBPrin: sum.totalBPrin,
        byAxis: sum.byAxis,
        ...metaSnap,
        updatedAt: new Date().toISOString()
      })
    ]);
    this._dirty = false;
    const timeStr = new Date().toLocaleTimeString("vi-VN", { hour12: false });
    this.setAutoSaveLabel(showToast ? `✅ Đã lưu lúc ${timeStr}` : "✅ Đã tự động lưu");

    if (showToast) {
      this.flashSaveButtons();
      window.App.toast(`✅ Đã lưu KPI thành công (${timeStr})!`, "success");
      window.App.refreshChoiceScores?.();
      if (window.YearlySummary && !document.getElementById("yearly-modal")?.classList.contains("hidden")) {
        window.YearlySummary.render();
      }
    }
    return true;
  },

  renderColToggleMenu() {
    const menu = document.getElementById("col-toggle-menu");
    menu.innerHTML = `<div class="dropdown-group-label">Ẩn / Hiện 16 cột (Tự nhớ theo máy)</div>` +
      this.COLUMNS_META.map(c => `
        <label class="col-toggle-item">
          <input type="checkbox" ${!this.hiddenCols.has(c.idx) ? "checked" : ""} onchange="ModalKPI.toggleColumn(${c.idx}, this.checked)" />
          <span>[${c.idx}] ${c.label}</span>
        </label>
      `).join("") +
      `<div style="padding:6px 4px 2px;border-top:1px dashed #cbd5e1;margin-top:4px">
         <button type="button" class="btn btn-glass-blue btn-xs" style="width:100%;justify-content:center" onclick="ModalKPI.resetDefaultColumns()">↺ Khôi phục mặc định (Chỉ ẩn Cột 2)</button>
       </div>`;
  },

  toggleColumn(colIdx, visible) {
    if (visible) this.hiddenCols.add(colIdx); else this.hiddenCols.delete(colIdx);
    localStorage.setItem(this.HIDDEN_COLS_KEY, JSON.stringify(Array.from(this.hiddenCols)));
    this.applyColumnVisibility();
  },

  resetDefaultColumns() {
    this.hiddenCols = new Set(this.DEFAULT_HIDDEN_COLS);
    localStorage.setItem(this.HIDDEN_COLS_KEY, JSON.stringify(this.DEFAULT_HIDDEN_COLS));
    this.renderColToggleMenu();
    this.applyColumnVisibility();
    window.App.toast("Đã khôi phục mặc định (Chỉ ẩn Cột 2 — Hiện đủ 15 cột còn lại)!", "success");
  },

  applyColumnVisibility() {
    const table = document.getElementById("kpi-14-table");
    if (!table) return;
    for (let c = 1; c <= 16; c++) {
      const hide = this.hiddenCols.has(c);
      table.querySelectorAll(`[data-col="${c}"]`).forEach(el => el.classList.toggle("col-hidden", hide));
    }
    requestAnimationFrame(() => {
      this.autoGrowAll();
      this.fitColumnsToModal();
    });
  },

  initColumnResizers() {
    const table = document.getElementById("kpi-14-table");
    if (!table) return;
    table.querySelectorAll("thead tr:first-child th").forEach(th => {
      if (th.querySelector(".col-resizer")) return;
      const resizer = document.createElement("div");
      resizer.className = "col-resizer";
      th.appendChild(resizer);
      let startX, startW;
      resizer.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        startX = e.pageX; startW = th.offsetWidth;
        const onMove = (ev) => {
          const newW = Math.max(40, startW + (ev.pageX - startX));
          th.style.width = newW + "px"; th.style.minWidth = newW + "px";
        };
        const onUp = () => {
          document.removeEventListener("mousemove", onMove);
          document.removeEventListener("mouseup", onUp);
        };
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
      });
    });
  },

  async renderDropdownMenu() {
    const menu = document.getElementById("kpi-period-dropdown");
    const locks = await window.DataService.getPeriodLocks();
    const groups = {};
    window.APP_CONFIG.PERIODS.forEach(p => { groups[p.group] = groups[p.group] || []; groups[p.group].push(p); });
    let html = "";
    for (const [grpName, items] of Object.entries(groups)) {
      html += `<div class="dropdown-group-label">${grpName}</div>`;
      items.forEach(p => {
        const locked = locks[p.id];
        html += `<button class="dropdown-item" onclick="ModalKPI.open('${p.id}')"><span>${p.label}</span><span class="pill ${locked ? "pill-locked" : "pill-open"}">${locked ? "Khóa" : "Mở"}</span></button>`;
      });
    }
    menu.innerHTML = html;
  },

  isAdminUser() {
    return window.App.currentUser?.role === "admin" && !window.App._guestGuideMode;
  },

  isRowLockedForCurrentUser(e) {
    if (this.isAdminUser()) return false;
    if (this.isPeriodLockedForUser) return true;
    const role = window.App.currentUser?.role;
    const deptLocked = Boolean(e?.deptLocked || this.periodMeta.deptApproved);
    const prinLocked = Boolean(e?.prinLocked || this.periodMeta.principalApproved);
    if (role === "teacher") return deptLocked || prinLocked;
    if (role === "dept_head") return prinLocked;
    return false;
  },

  renderPeriodLockBanner(periodLabel) {
    let banner = document.getElementById("kpi-period-lock-banner");
    const filterBar = document.getElementById("kpi-filter-bar");
    if (!banner && filterBar && filterBar.parentNode) {
      banner = document.createElement("div");
      banner.id = "kpi-period-lock-banner";
      filterBar.parentNode.insertBefore(banner, filterBar);
    }
    if (!banner) return;
    if (this.isPeriodLockedForUser) {
      banner.className = "kpi-lock-alert-banner";
      banner.innerHTML = `🔒 <b>${periodLabel}</b> hiện đang ở trạng thái <b>BỊ ADMIN KHÓA</b> nên giáo viên chỉ được xem, chưa thể nhập Cột 10 / Cột 11.`;
    } else {
      banner.className = "hidden";
      banner.innerHTML = "";
    }
  },

  async open(periodId) {
    const kpiModalEl = document.getElementById("kpi-modal");
    if (kpiModalEl && !kpiModalEl.classList.contains("hidden")) {
      try { await this.flushAutoSave(); } catch (_) {}
    }

    document.getElementById("yearly-modal")?.classList.add("hidden");
    document.getElementById("kpi-period-dropdown")?.classList.add("hidden");
    document.getElementById("col-toggle-menu")?.classList.add("hidden");
    document.getElementById("kpi-guide-dropdown")?.classList.add("hidden");
    this.currentPeriodId = periodId || this.currentPeriodId || window.APP_CONFIG.getCurrentQuarterInfo().periodId;
    const periodObj = window.APP_CONFIG.PERIODS.find(p => p.id === this.currentPeriodId) || window.APP_CONFIG.PERIODS[0];
    const targetUser = window.App.targetUser;
    const locks = await window.DataService.getPeriodLocks();

    this.adminHints = await window.DataService.getKpiHints();
    this.tasks = await window.DataService.getUserTasks(targetUser.id);
    const [saved, savedCommon] = await Promise.all([
      window.DataService.getPeriodKPI(targetUser.id, this.currentPeriodId),
      window.DataService.getCommonCriteria(targetUser.id, this.currentPeriodId)
    ]);
    this.commonCriteriaCache = savedCommon || null;
    this.entries = saved.entries || {};
    this.periodMeta = {
      deptApproved: Boolean(saved.deptApproved),
      deptApprovedBy: saved.deptApprovedBy || "",
      principalApproved: Boolean(saved.principalApproved),
      principalApprovedBy: saved.principalApprovedBy || ""
    };
    this._dirty = false;
    this._pendingHintSync = false;
    this.setAutoSaveLabel("☁️ Tự động lưu");

    this.isPeriodLockedForUser = Boolean(locks[this.currentPeriodId]) && !this.isAdminUser();

    const yearlyBtn = document.getElementById("btn-kpi-yearly");
    if (yearlyBtn) yearlyBtn.classList.toggle("hidden", this.currentPeriodId !== "Q4_T6_2027");

    document.getElementById("kpi-modal-title").innerText = `CHẤM KPI 70Đ — ${periodObj.label}`;
    document.getElementById("kpi-modal-subtitle").innerText =
      `${targetUser.fullName} (${targetUser.jobTitle || "Giáo viên"})${this.periodMeta.principalApproved ? " [🔒 HT đã duyệt]" : this.periodMeta.deptApproved ? " [🔒 Tổ đã duyệt]" : ""}${this.isPeriodLockedForUser ? " [🔒 Kỳ đã khóa]" : ""}`;

    this.renderPeriodLockBanner(periodObj.label);
    document.getElementById("btn-kpi-update-hints")?.classList.toggle("hidden", !this.isAdminUser());

    // Nút AI điền tự động & nút chuyển Key nhanh cho Admin ở tiêu đề Cột 11
    const aiBtn = document.getElementById("btn-ai-autofill");
    if (aiBtn) {
      aiBtn.disabled = !this.isAdminUser() && this.isPeriodLockedForUser;
    }
    const aiSwBtn = document.getElementById("btn-ai-switch-key");
    if (aiSwBtn) {
      aiSwBtn.classList.toggle("hidden", !this.isAdminUser());
      if (this.isAdminUser() && window.GeminiAI) {
        window.GeminiAI.getConfig().then(cfg => window.GeminiAI.updateToolbarSwitchBtn(cfg.activeKeyIndex));
      }
    }

    window.App?.updateAdminOnlyControls?.();
    this.applyFontScale();
    this.applyTableScheme();
    this.applyHintsCollapse(false);
    this.renderApprovalBar();
    this.renderTable();
    this.applyTaskFilter();
    kpiModalEl.classList.remove("hidden");
    this.applyColumnVisibility();
  },

  renderApprovalBar() {
    const bar = document.getElementById("kpi-approval-bar");
    if (!bar) return;
    const role = window.App.currentUser.role;
    if (role === "teacher") {
      bar.innerHTML = "";
      return;
    }
    let html = "";
    if (role === "dept_head" || role === "admin") {
      html += `<button type="button" class="btn btn-xs ${this.periodMeta.deptApproved ? "btn-outline" : "btn-glass-emerald"}" onclick="ModalKPI.toggleApproval('dept')">${this.periodMeta.deptApproved ? "🔓 Bỏ duyệt tất cả (Tổ)" : "✅ Duyệt tất cả (Tổ)"}</button>`;
    }
    if (role === "admin") {
      html += `<button type="button" class="btn btn-xs ${this.periodMeta.principalApproved ? "btn-outline" : "btn-glass-blue"}" onclick="ModalKPI.toggleApproval('principal')">${this.periodMeta.principalApproved ? "🔓 Bỏ duyệt tất cả (HT)" : "✅ Duyệt tất cả (HT)"}</button>`;
    }
    bar.innerHTML = html;
  },

  async toggleRowLock(idx, level) {
    const role = window.App.currentUser?.role;
    if (level === "dept" && role !== "dept_head" && role !== "admin") return;
    if (level === "principal" && role !== "admin") return;

    const t = this.tasks[idx];
    if (!t) return;
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);

    if (level === "dept" && (e.prinLocked || this.periodMeta.principalApproved) && role !== "admin") {
      return window.App.toast("Hàng này đã được Hiệu trưởng duyệt, Tổ không thể mở khóa!", "error");
    }

    if (level === "dept") {
      e.deptLocked = !e.deptLocked;
      e.deptLockedBy = e.deptLocked ? window.App.currentUser.fullName : "";
      if (!e.deptLocked) this.periodMeta.deptApproved = false;
    } else {
      e.prinLocked = !e.prinLocked;
      e.prinLockedBy = e.prinLocked ? window.App.currentUser.fullName : "";
      if (!e.prinLocked) this.periodMeta.principalApproved = false;
    }

    await this.persistKpiData(false);
    const isNowLocked = level === "dept" ? e.deptLocked : e.prinLocked;
    window.App.toast(isNowLocked ? `🔒 Đã duyệt hàng ${idx + 1}!` : `🔓 Đã bỏ duyệt hàng ${idx + 1}!`, "success");
    this.renderApprovalBar();
    this.renderTable();
    this.applyTaskFilter();
    this.applyColumnVisibility();
    window.App.refreshChoiceScores();
  },

  async toggleApproval(level) {
    const role = window.App.currentUser.role;
    if (level === "dept" && role !== "dept_head" && role !== "admin") return;
    if (level === "principal" && role !== "admin") return;
    if (level === "dept" && this.periodMeta.principalApproved && role !== "admin") {
      return window.App.toast("Hiệu trưởng đã duyệt, Tổ không thể bỏ duyệt!", "error");
    }

    if (level === "dept") {
      const next = !this.periodMeta.deptApproved;
      this.periodMeta.deptApproved = next;
      this.periodMeta.deptApprovedBy = next ? window.App.currentUser.fullName : "";
      this.tasks.forEach((t, idx) => {
        const key = t.code || `ROW_${idx}`;
        const e = this.ensureEntryNormalized(key, t.storageNote);
        e.deptLocked = next;
      });
    } else {
      const next = !this.periodMeta.principalApproved;
      this.periodMeta.principalApproved = next;
      this.periodMeta.principalApprovedBy = next ? window.App.currentUser.fullName : "";
      if (!next) {
        this.periodMeta.deptApproved = false;
        this.periodMeta.deptApprovedBy = "";
      }
      this.tasks.forEach((t, idx) => {
        const key = t.code || `ROW_${idx}`;
        const e = this.ensureEntryNormalized(key, t.storageNote);
        e.prinLocked = next;
        if (!next) e.deptLocked = false;
      });
    }

    await this.persistKpiData(false);
    window.App.toast("Đã cập nhật trạng thái duyệt KPI 70đ!", "success");
    await this.open(this.currentPeriodId);
    window.App.refreshChoiceScores();
  },

  async updateAdminHints(showToast = true) {
    if (!this.isAdminUser()) return;
    const hints = { ...this.adminHints };
    this.tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = this.entries[key] || {};
      hints[idx] = hints[idx] || {};

      this.SUB_META.forEach(sub => {
        const admEl = document.querySelector(`.hint-admin-inp[data-idx="${idx}"][data-sub="${sub.key}"]`);
        if (admEl) hints[idx][sub.key] = admEl.value;

        const mult = Number(e[sub.key + "Mult"] ?? 90);
        const fracs = Array.isArray(e[sub.key + "Fracs"]) ? e[sub.key + "Fracs"] : [];
        const formulaText = window.KPICalculator.formatFractionsFormula(mult, fracs);
        if (formulaText) {
          hints[idx][sub.key + "Formula"] = {
            mult,
            fracs: JSON.parse(JSON.stringify(fracs)),
            text: formulaText
          };
        }
      });
    });
    this.adminHints = hints;
    this._pendingHintSync = false;
    await window.DataService.saveKpiHints(hints);
    if (showToast) {
      window.App.toast("📢 Đã đồng bộ gợi ý!", "success");
    }
  },

  // Đổ kết quả AI từ Hàng 2 trở đi vào Cột 9, 10, 11 và tính lại Cột 12–15
  applyAiAutoFillRows(aiItems = []) {
    if (!Array.isArray(aiItems) || !aiItems.length) return 0;
    let applied = 0;

    aiItems.forEach(item => {
      if (!item || item.rowIndex === undefined) return;
      const idx = Number(item.rowIndex);
      if (isNaN(idx) || idx < 1 || idx >= this.tasks.length) return;

      const t = this.tasks[idx];
      const key = t.code || `ROW_${idx}`;
      const e = this.ensureEntryNormalized(key, t.storageNote);
      if (this.isRowLockedForCurrentUser(e)) return;

      e._edited = e._edited || {};

      if (item.slHint !== undefined) {
        e.slHint = String(item.slHint || "").trim();
        e._edited.slHint = true;
      }
      if (item.clHint !== undefined) {
        e.clHint = String(item.clHint || "").trim();
        e._edited.clHint = true;
      }
      if (item.tdHint !== undefined) {
        e.tdHint = String(item.tdHint || "").trim();
        e._edited.tdHint = true;
      }

      e.slMult = Number(item.slMult) >= 100 ? 100 : (Number(item.slMult) || 90);
      e.clMult = Number(item.clMult) >= 100 ? 100 : (Number(item.clMult) || 90);
      e.tdMult = Number(item.tdMult) >= 100 ? 100 : (Number(item.tdMult) || 90);

      if (window.GeminiAI?.normalizeFracsFromAi) {
        e.slFracs = window.GeminiAI.normalizeFracsFromAi(item.slFracs, e.slMult);
        e.clFracs = window.GeminiAI.normalizeFracsFromAi(item.clFracs, e.clMult);
        e.tdFracs = window.GeminiAI.normalizeFracsFromAi(item.tdFracs, e.tdMult);
      }

      e._edited.slFracs = true;
      e._edited.clFracs = true;
      e._edited.tdFracs = true;

      delete e.manualScore;
      const m = window.KPICalculator.calcEntryMetrics(t.points, e);
      if (!e.deptScoreManual) e.deptScore = m.score;
      if (!e.prinScoreManual) e.prinScore = e.deptScore !== undefined ? e.deptScore : m.score;

      applied++;
    });

    if (applied > 0) {
      this.renderTable();
      this.applyTaskFilter();
      this.applyColumnVisibility();
      this.scheduleAutoSave();
    }
    return applied;
  },

  async close() {
    document.getElementById("kpi-modal")?.classList.add("hidden");
    document.getElementById("kpi-period-dropdown")?.classList.add("hidden");
    document.getElementById("col-toggle-menu")?.classList.add("hidden");
    document.getElementById("kpi-guide-dropdown")?.classList.add("hidden");
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    const guideIframe = document.getElementById("kpi-guide-iframe");
    if (guideIframe) guideIframe.style.pointerEvents = "auto";
    try {
      await this.flushAutoSave();
    } catch (err) {
      console.warn("Lỗi lưu nền khi đóng bảng KPI:", err);
    }
  },

  addRow() {
    if (!this.isAdminUser() && (this.isPeriodLockedForUser || this.periodMeta.deptApproved || this.periodMeta.principalApproved)) {
      return window.App.toast("Bảng đã khóa duyệt, không thể thêm dòng!", "error");
    }
    this.tasks.push({
      axis: "T1", code: `CV.${this.tasks.length + 1}`, isFocus: false,
      task: "Nhiệm vụ mới", output: "", qtyUnit: "", qualityProgress: "", points: 0, storageNote: ""
    });
    this.activeAxisFilter = "ALL";
    this.renderTable();
    this.applyTaskFilter();
    this.applyColumnVisibility();
    this.scheduleAutoSave();
    requestAnimationFrame(() => {
      const tbody = document.getElementById("kpi-14-tbody");
      tbody?.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  },

  // Mở sâu hơn phần có chữ đúng 1 dòng (1 dòng chữ -> 2 dòng, 3 dòng chữ -> 4 dòng)
  autoGrow(el) {
    if (!el || el.offsetParent === null) return;
    const cs = getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize || "16") * 1.42) || 22;
    const bt = parseFloat(cs.borderTopWidth) || 0;
    const bb = parseFloat(cs.borderBottomWidth) || 0;
    el.style.minHeight = "0px";
    el.style.height = "1px";
    const targetH = Math.ceil(el.scrollHeight + lh + bt + bb);
    el.style.height = targetH + "px";
    el.style.minHeight = targetH + "px";
  },

  autoFitNumInput(el, minPx = 24) {
    if (!el) return;
    const len = String(el.value || "").length;
    el.style.width = Math.max(minPx, len * 8 + 8) + "px";
  },

  autoGrowAll() {
    document.querySelectorAll("#kpi-14-tbody textarea.auto-grow").forEach(el => this.autoGrow(el));
    document.querySelectorAll("#kpi-14-tbody .frac-num, #kpi-14-tbody .frac-den").forEach(el => this.autoFitNumInput(el, 24));
    document.querySelectorAll("#kpi-14-tbody .formula-mult-inp").forEach(el => this.autoFitNumInput(el, 28));
  },

  markEdited(el, key, fieldTag) {
    if (!el) return;
    const td = el.closest("td");
    if (td) td.classList.add("cell-edited");
    el.classList.add("cell-edited-input");
    if (key && fieldTag) {
      this.entries[key] = this.entries[key] || this.createDefaultEntry("");
      this.entries[key]._edited = this.entries[key]._edited || {};
      this.entries[key]._edited[fieldTag] = true;
    }
  },

  edCls(e, tag) { return (e?._edited && e._edited[tag]) ? "cell-edited" : ""; },
  edInpCls(e, tag) { return (e?._edited && e._edited[tag]) ? "cell-edited-input" : ""; },

  createDefaultEntry(storageNote = "") {
    return {
      slMult: 90, slFracs: [{ num: "", den: "" }],
      clMult: 90, clFracs: [{ num: "", den: "" }],
      tdMult: 90, tdFracs: [{ num: "", den: "" }],
      storageLoc: storageNote || "",
      evidences: [],
      deptLocked: false,
      prinLocked: false
    };
  },

  ensureEntryNormalized(key, storageNote = "") {
    if (!this.entries[key]) {
      this.entries[key] = this.createDefaultEntry(storageNote);
    }
    const e = this.entries[key];
    ["sl", "cl", "td"].forEach(sub => {
      if (e[sub + "Mult"] === undefined) e[sub + "Mult"] = 90;
      if (!Array.isArray(e[sub + "Fracs"]) || !e[sub + "Fracs"].length) {
        if (Array.isArray(e[sub + "Boxes"]) && e[sub + "Boxes"].length) {
          const converted = [];
          e[sub + "Boxes"].forEach(raw => {
            const s = String(raw ?? "").trim();
            if (!s || s === "0") return;
            if (s.includes("/")) {
              const p = s.split("/");
              converted.push({ num: p[0].trim(), den: (p[1] || "1").trim() });
            } else {
              const v = window.KPICalculator.parseFormulaTerm(s);
              if (v > 0) converted.push({ num: String(window.KPICalculator.round2(v)), den: "1" });
            }
          });
          converted.push({ num: "", den: "" });
          e[sub + "Fracs"] = converted;
        } else if (e[sub] !== undefined && e[sub] !== null && Number(e[sub]) > 0) {
          e[sub + "Mult"] = Number(e[sub]) >= 100 ? 100 : 90;
          const ratio = window.KPICalculator.round2(Number(e[sub]) / e[sub + "Mult"]);
          e[sub + "Fracs"] = [{ num: String(ratio), den: "1" }, { num: "", den: "" }];
        } else {
          e[sub + "Fracs"] = [{ num: "", den: "" }];
        }
      }
      const arr = e[sub + "Fracs"];
      const last = arr[arr.length - 1];
      if (last && String(last.num ?? "").trim() !== "" && String(last.den ?? "").trim() !== "" && parseFloat(last.num) > 0 && parseFloat(last.den) > 0) {
        arr.push({ num: "", den: "" });
      }
    });
    return e;
  },

  buildCol9MergedHtml(idx, e) {
    const getLine = (subKey, lbl) => {
      const teacherTxt = String(e[subKey + "Hint"] ?? "").trim();
      const val = teacherTxt || "-";
      return `<div class="col9-item"><b>${lbl}:</b> ${this.esc(val)}</div>`;
    };
    return `${getLine("sl", "SL")}${getLine("cl", "CL")}${getLine("td", "TĐ")}`;
  },

  updateCol9Merged(idx) {
    const t = this.tasks[idx];
    if (!t) return;
    const key = t.code || `ROW_${idx}`;
    const e = this.entries[key] || {};
    const el = document.getElementById(`c9-${idx}`);
    if (el) el.innerHTML = this.buildCol9MergedHtml(idx, e);
  },

  renderFracItemHtml(idx, subKey, fIdx, fr, isTrail, rowDis) {
    const nW = Math.max(24, String(fr.num || "").length * 8 + 8);
    const dW = Math.max(24, String(fr.den || "").length * 8 + 8);
    const w = Math.max(nW, dW);
    return `
      <div class="frac-item ${isTrail ? "frac-item-trail" : ""}" data-fidx="${fIdx}">
        <input type="text" inputmode="decimal" class="frac-num" style="width:${w}px" value="${this.esc(fr.num)}" ${rowDis} oninput="ModalKPI.onFracInput(this, ${idx}, '${subKey}', ${fIdx}, 'num')" />
        <div class="frac-bar"></div>
        <input type="text" inputmode="decimal" class="frac-den" style="width:${w}px" value="${this.esc(fr.den)}" ${rowDis} oninput="ModalKPI.onFracInput(this, ${idx}, '${subKey}', ${fIdx}, 'den')" />
      </div>`;
  },

  renderFormulaHintHtml(idx, subKey, adminFormulaObj, rowLockedForUser) {
    if (!adminFormulaObj) return "";
    const mult = Number(adminFormulaObj.mult ?? 90);
    const validFracs = (Array.isArray(adminFormulaObj.fracs) ? adminFormulaObj.fracs : []).filter(fr => {
      if (!fr) return false;
      const nStr = String(fr.num ?? "").trim();
      const dStr = String(fr.den ?? "").trim();
      const n = parseFloat(nStr);
      const d = parseFloat(dStr);
      return nStr !== "" && dStr !== "" && !isNaN(n) && !isNaN(d) && d > 0 && n >= 0;
    });

    let formulaHtml = "";
    if (validFracs.length) {
      const fracsHtml = validFracs.map((f, i) => `
        ${i > 0 ? `<span>+</span>` : ""}
        <span class="hint-frac">
          <span class="hint-frac-num">${this.esc(f.num)}</span>
          <span class="hint-frac-den">${this.esc(f.den)}</span>
        </span>
      `).join("");
      formulaHtml = `
        <span class="hint-formula-inline">
          <span>${mult}%×(</span>${fracsHtml}<span>)/${validFracs.length}</span>
        </span>`;
    } else if (adminFormulaObj.text) {
      formulaHtml = `<span class="hint-admin-text" style="font-size:10.5px;color:#64748b"><i>${this.esc(adminFormulaObj.text)}</i></span>`;
    } else {
      return "";
    }

    return `
      <div class="hint-admin-view hint-admin-col11">
        <span style="display:flex;align-items:center;gap:2px;flex-wrap:nowrap">
          <span style="font-size:10px;color:#94a3b8">💡</span>
          ${formulaHtml}
        </span>
        ${rowLockedForUser ? "" : `<button type="button" class="hint-copy-btn" title="Chép phân số gợi ý" onclick="ModalKPI.copyAdminFormula(${idx}, '${subKey}')">📋 Chép</button>`}
      </div>`;
  },

  renderTable() {
    const tbody = document.getElementById("kpi-14-tbody");
    const role = window.App.currentUser.role;
    const isAdmin = this.isAdminUser();
    const isReviewer = (role === "admin" || role === "dept_head");

    if (!this.tasks.length) {
      tbody.innerHTML = `<tr><td colspan="17" class="text-center" style="padding:28px;font-size:1.05rem">
        Chưa có đầu việc cho tài khoản này. Hãy bấm <b>📤 Tải Biểu mẫu 02</b> hoặc chọn <b>-- Mẫu QĐ 195 --</b> trên thanh công cụ để hiển thị bảng 16 cột!
      </td></tr>`;
      this.recalcSummary();
      return;
    }

    tbody.innerHTML = this.tasks.map((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = this.ensureEntryNormalized(key, t.storageNote);
      const rowLockedForUser = this.isRowLockedForCurrentUser(e);
      const rowDis = rowLockedForUser ? "disabled" : "";
      const isDeptLockedRow = Boolean(e.deptLocked || this.periodMeta.deptApproved);
      const isPrinLockedRow = Boolean(e.prinLocked || this.periodMeta.principalApproved);
      const anyLockIcon = isPrinLockedRow || isDeptLockedRow;

      const canEditDeptScore = isAdmin || (role === "dept_head" && !isPrinLockedRow && !this.isPeriodLockedForUser);
      const canEditPrinScore = isAdmin;

      const metrics = window.KPICalculator.calcEntryMetrics(t.points, e);
      const selfScore = e.manualScore !== undefined ? Number(e.manualScore) : metrics.score;
      const deptScore = e.deptScore !== undefined ? Number(e.deptScore) : selfScore;
      const prinScore = e.prinScore !== undefined ? Number(e.prinScore) : deptScore;
      const stripeCls = (idx % 2 === 0) ? "kpi-task-even" : "kpi-task-odd";

      return this.SUB_META.map((sub, subIdx) => {
        const isFirst = subIdx === 0;
        const isLast = subIdx === 2;
        const rowClasses = [stripeCls, isLast ? "kpi-sub-last" : ""].filter(Boolean).join(" ");

        const adminHintVal = (this.adminHints[idx] && this.adminHints[idx][sub.key]) || "";
        const teacherVal = e[sub.key + "Hint"] ?? "";

        const col10LayerHtml = isAdmin
          ? `<div class="col10-stack col10-box col10-box-${sub.key}">
               <div class="col10-head">
                 <span class="sub-tag ${sub.cls}">${sub.label}</span>
                 <span class="hint-collapsed-note hidden">💡 Gợi ý (đang thu gọn)</span>
                 <textarea class="hint-admin-inp auto-grow" data-idx="${idx}" data-sub="${sub.key}" rows="1" placeholder="Gợi ý ${sub.label} chung (tự đồng bộ)..." oninput="ModalKPI.autoGrow(this);ModalKPI.onAdminHintInput(this, ${idx}, '${sub.key}')">${this.esc(adminHintVal)}</textarea>
               </div>
               <textarea class="hint-teacher-inp auto-grow" id="ht-${idx}-${sub.key}" rows="1" placeholder="Nội dung ${sub.label} của hồ sơ..." oninput="ModalKPI.autoGrow(this);ModalKPI.onTeacherHintInput(this, ${idx}, '${sub.key}')">${this.esc(teacherVal)}</textarea>
             </div>`
          : `<div class="col10-stack col10-box col10-box-${sub.key}">
               <div class="col10-head">
                 <span class="sub-tag ${sub.cls}">${sub.label}</span>
                 ${adminHintVal
                   ? `<div class="hint-admin-view">
                        <span class="hint-admin-text">💡 <i>${this.esc(adminHintVal)}</i></span>
                        ${rowLockedForUser ? "" : `<button type="button" class="hint-copy-btn" title="Chép gợi ý xuống ô nhập" onclick="ModalKPI.copyAdminHint(${idx}, '${sub.key}')">📋 Chép</button>`}
                      </div>`
                   : `<span class="muted hint-empty-note" style="font-size:12px;font-style:italic">Chưa có gợi ý Admin</span>`}
               </div>
               <textarea class="hint-teacher-inp auto-grow" id="ht-${idx}-${sub.key}" rows="1" ${rowDis} placeholder="Nhập nội dung ${sub.label} của bạn..." oninput="ModalKPI.autoGrow(this);ModalKPI.onTeacherHintInput(this, ${idx}, '${sub.key}')">${this.esc(teacherVal)}</textarea>
             </div>`;

        const multVal = Number(e[sub.key + "Mult"] ?? 90);
        const fracsArr = e[sub.key + "Fracs"] || [{ num: "", den: "" }];
        const dynRes = window.KPICalculator.calcDynamicFractions(multVal, fracsArr);
        const subPct = metrics[sub.key + "Pct"];
        const subContrib = metrics[sub.key + "Contrib"];

        const adminFormulaObj = this.adminHints[idx] && this.adminHints[idx][sub.key + "Formula"];
        const formulaHintHtml = (!isAdmin && adminFormulaObj)
          ? this.renderFormulaHintHtml(idx, sub.key, adminFormulaObj, rowLockedForUser)
          : "";

        const fracsHtml = fracsArr.map((fr, fIdx) => {
          const isTrail = (fIdx === fracsArr.length - 1) && (String(fr.num ?? "").trim() === "" || String(fr.den ?? "").trim() === "");
          return `${fIdx > 0 ? `<span class="frac-plus">+</span>` : ""}${this.renderFracItemHtml(idx, sub.key, fIdx, fr, isTrail, rowDis)}`;
        }).join("");

        const lockBadgeHtml = anyLockIcon
          ? `<div class="green-lock-badge" title="Đã duyệt & khóa">🔒 ${isPrinLockedRow ? "HT" : "Tổ"}</div>`
          : "";

        const deptLockBtnHtml = (role === "dept_head" || isAdmin)
          ? `<button type="button" class="btn-row-lock ${isDeptLockedRow ? "is-locked" : ""}" onclick="ModalKPI.toggleRowLock(${idx}, 'dept')">${isDeptLockedRow ? "🔒 Tổ (Bỏ)" : "🔓 Duyệt Tổ"}</button>`
          : "";

        const prinLockBtnHtml = isAdmin
          ? `<button type="button" class="btn-row-lock ${isPrinLockedRow ? "is-locked" : ""}" onclick="ModalKPI.toggleRowLock(${idx}, 'principal')">${isPrinLockedRow ? "🔒 HT (Bỏ)" : "🔓 Duyệt HT"}</button>`
          : "";

        const teacherLockStatus = (!isReviewer && anyLockIcon)
          ? `<div class="green-lock-badge">🔒 ${isPrinLockedRow && isDeptLockedRow ? "Tổ & HT" : isPrinLockedRow ? "HT đã duyệt" : "Tổ đã duyệt"}</div>`
          : "";

        const safeKey = this.safeId(key);

        return `
          <tr class="${rowClasses}" ${isFirst ? `data-task-main="${idx}"` : ""} data-idx="${idx}" data-key="${this.esc(key)}">
            ${isFirst ? `
              <td rowspan="3" data-col="1" class="text-center ${anyLockIcon ? "row-locked-cell-green" : ""} ${this.edCls(e, 'stt')}">
                <input type="text" class="cell-edit text-center inp-stt ${this.edInpCls(e, 'stt')}" value="${t.customStt || (idx + 1)}" ${rowDis} oninput="ModalKPI.onTaskFieldChange(this, ${idx}, 'customStt', 'stt')" />
                ${lockBadgeHtml}
              </td>
              <td rowspan="3" data-col="2" class="${this.edCls(e, 'axis')}">
                <select class="cell-edit inp-axis ${this.edInpCls(e, 'axis')}" ${rowDis} onchange="ModalKPI.onTaskFieldChange(this, ${idx}, 'axis', 'axis')">
                  ${window.APP_CONFIG.AXES.map(a => `<option value="${a.id}" ${t.axis === a.id ? "selected" : ""}>${a.id}</option>`).join("")}
                </select>
              </td>
              <td rowspan="3" data-col="3" class="${this.edCls(e, 'code')}">
                <input type="text" class="cell-edit inp-code ${this.edInpCls(e, 'code')}" style="font-weight:800;height:auto;min-height:0" value="${this.esc(t.code)}" ${rowDis} oninput="ModalKPI.onTaskFieldChange(this, ${idx}, 'code', 'code')" />
                <label style="font-size:12px;display:flex;align-items:center;gap:4px;margin-top:2px">
                  <input type="checkbox" ${t.isFocus ? "checked" : ""} ${rowDis} onchange="ModalKPI.onFocusChange(this, ${idx}, this.checked)" /> (*)
                </label>
              </td>
              <td rowspan="3" data-col="4" class="${this.edCls(e, 'task')}">
                <textarea rows="1" class="cell-edit auto-grow ${this.edInpCls(e, 'task')}" ${rowDis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'task', 'task')">${this.esc(t.task)}</textarea>
              </td>
              <td rowspan="3" data-col="5" class="${this.edCls(e, 'output')}">
                <textarea rows="1" class="cell-edit auto-grow ${this.edInpCls(e, 'output')}" ${rowDis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'output', 'output')">${this.esc(t.output)}</textarea>
              </td>
              <td rowspan="3" data-col="6" class="${this.edCls(e, 'qtyUnit')}">
                <textarea rows="1" class="cell-edit auto-grow ${this.edInpCls(e, 'qtyUnit')}" ${rowDis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'qtyUnit', 'qtyUnit')">${this.esc(t.qtyUnit)}</textarea>
              </td>
              <td rowspan="3" data-col="7" class="${this.edCls(e, 'qualityProgress')}">
                <textarea rows="1" class="cell-edit auto-grow ${this.edInpCls(e, 'qualityProgress')}" ${rowDis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'qualityProgress', 'qualityProgress')">${this.esc(t.qualityProgress)}</textarea>
              </td>
              <td rowspan="3" data-col="8" class="col8-td text-center ${this.edCls(e, 'points')}">
                <input type="number" step="0.25" class="cell-edit text-center inp-pts ${this.edInpCls(e, 'points')}" style="font-weight:800" value="${Number(t.points)}" ${rowDis} oninput="ModalKPI.onPtsChange(this, ${idx})" />
              </td>
              <td rowspan="3" data-col="9">
                <div class="col9-merged-box" id="c9-${idx}">${this.buildCol9MergedHtml(idx, e)}</div>
              </td>
            ` : ""}

            <td data-col="10" class="subrow-cell ${anyLockIcon ? "row-locked-cell-green" : ""} ${this.edCls(e, sub.key + 'Hint')}">
              ${col10LayerHtml}
            </td>

            <td data-col="11" class="subrow-cell ${anyLockIcon ? "row-locked-cell-green" : ""} ${this.edCls(e, sub.key + 'Fracs')}">
              <div class="col11-stack">
                ${formulaHintHtml}
                <div class="formula-wrap">
                  <span class="formula-lbl">${sub.label}(${sub.weight}%):</span>
                  <input type="text" inputmode="decimal" class="formula-mult-inp" id="fmult-${idx}-${sub.key}" value="${multVal}" ${rowDis} oninput="ModalKPI.onMultInput(this, ${idx}, '${sub.key}')" />
                  <button type="button" class="formula-mult-sel" ${rowDis} title="Đổi nhanh 90% ↔ 100%" onclick="ModalKPI.toggleMult90100(${idx}, '${sub.key}')">%⇄</button>
                  <span>×(</span>
                  <span class="formula-boxes" id="fboxes-${idx}-${sub.key}">${fracsHtml}</span>
                  <span>)</span>
                  <span class="formula-div" id="fdiv-${idx}-${sub.key}">/${dynRes.count}</span>
                </div>
              </div>
            </td>

            <td data-col="12" class="subrow-cell text-center">
              <span class="calc-val-pill" style="color:#1d4ed8" id="c12-${idx}-${sub.key}">${subPct.toFixed(2)}%</span>
            </td>

            <td data-col="13" class="subrow-cell text-center">
              <span class="calc-val-pill" style="color:#0369a1" id="c13-${idx}-${sub.key}">${subContrib.toFixed(2)}%</span>
            </td>

            ${isFirst ? `
              <td rowspan="3" data-col="14" class="text-center" style="vertical-align:middle">
                <span class="calc-val-pill" style="color:#1e3a8a;background:#dbeafe" id="c14-${idx}">${metrics.kpiTotal.toFixed(2)}%</span>
              </td>

              <td rowspan="3" data-col="15" class="col15-td text-center ${anyLockIcon ? "row-locked-cell-green" : ""}" style="vertical-align:middle">
                <div class="score-15-wrap">
                  <div class="score-15-main" id="c15-self-${idx}">${selfScore.toFixed(2)}</div>
                  <div class="score-15-sub">
                    <span>Tổ:</span>
                    <input type="number" step="0.01" min="0" max="${Number(t.points)}" id="c15-dept-${idx}" value="${deptScore.toFixed(2)}" ${canEditDeptScore ? "" : "disabled"} oninput="ModalKPI.onOrgScoreInput(this, ${idx}, 'deptScore')" />
                  </div>
                  ${deptLockBtnHtml}
                  <div class="score-15-sub">
                    <span>HT:</span>
                    <input type="number" step="0.01" min="0" max="${Number(t.points)}" id="c15-prin-${idx}" value="${prinScore.toFixed(2)}" ${canEditPrinScore ? "" : "disabled"} oninput="ModalKPI.onOrgScoreInput(this, ${idx}, 'prinScore')" />
                  </div>
                  ${prinLockBtnHtml}
                  ${teacherLockStatus}
                </div>
              </td>

              <td rowspan="3" data-col="16" class="ev-drop-td ${this.edCls(e, 'ev')}"
                  ondragenter="ModalKPI.onEvDragEnter(event, this)"
                  ondragover="ModalKPI.onEvDragOver(event, this)"
                  ondragleave="ModalKPI.onEvDragLeave(event, this)"
                  ondrop="ModalKPI.onEvDrop(event, this, '${this.esc(key)}')">
                <div class="ev-upload-cell">
                  <label class="btn btn-file ev-up-btn ${rowLockedForUser ? "hidden" : ""}" title="Bấm chọn hoặc Kéo-Thả Ảnh, Video, PDF, Word, Excel vào khung nét đứt bên dưới">
                    📎 Up minh chứng
                    <input type="file" id="ev-inp-${safeKey}" multiple accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx" hidden onchange="ModalKPI.handleUpload(this, '${this.esc(key)}')" />
                  </label>
                  <div class="ev-drop-zone ${rowLockedForUser ? "hidden" : ""}"
                       title="Kéo thả file từ máy tính vào đây hoặc bấm để chọn file"
                       onclick="document.getElementById('ev-inp-${safeKey}')?.click()">
                    📥 Kéo &amp; thả file vào đây
                  </div>
                  <div class="ev-progress-wrap hidden" id="ev-prog-${safeKey}">
                    <div class="ev-progress-track">
                      <div class="ev-progress-bar" id="ev-prog-bar-${safeKey}" style="width:0%"></div>
                    </div>
                    <span class="ev-progress-pct" id="ev-prog-pct-${safeKey}">0%</span>
                  </div>
                  <div class="ev-thumb-list" id="ev-list-${safeKey}">${this.renderEvChips(key, e.evidences || [], rowLockedForUser)}</div>
                </div>
              </td>
              <td rowspan="3" data-col="16" class="${this.edCls(e, 'loc')}">
                <textarea rows="1" class="cell-edit auto-grow inp-loc ${this.edInpCls(e, 'loc')}" ${rowDis} placeholder="Nơi lưu trữ..." oninput="ModalKPI.autoGrow(this);ModalKPI.onLocChange(this, '${this.esc(key)}', this.value)">${this.esc(e.storageLoc || "")}</textarea>
              </td>
            ` : ""}
          </tr>`;
      }).join("");
    }).join("");

    this.recalcSummary();
  },

  onAdminHintInput(el, idx, subKey) {
    this.adminHints[idx] = this.adminHints[idx] || {};
    this.adminHints[idx][subKey] = el.value;
    this.scheduleAutoSave({ syncHints: true });
  },

  onTeacherHintInput(el, idx, subKey) {
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    e[subKey + "Hint"] = el.value;
    this.markEdited(el, key, subKey + "Hint");
    this.updateCol9Merged(idx);
    this.scheduleAutoSave();
  },

  copyAdminHint(idx, subKey) {
    const t = this.tasks[idx];
    const e = this.entries[t?.code || `ROW_${idx}`];
    if (this.isRowLockedForCurrentUser(e)) return;
    const hintVal = (this.adminHints[idx] && this.adminHints[idx][subKey]) || "";
    const inp = document.getElementById(`ht-${idx}-${subKey}`);
    if (inp) {
      inp.value = hintVal;
      this.autoGrow(inp);
      this.onTeacherHintInput(inp, idx, subKey);
      inp.focus();
    }
  },

  copyAdminFormula(idx, subKey) {
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    if (this.isRowLockedForCurrentUser(e)) return;
    const adminF = this.adminHints[idx] && this.adminHints[idx][subKey + "Formula"];
    if (!adminF) return;
    e[subKey + "Mult"] = adminF.mult ?? 90;
    e[subKey + "Fracs"] = JSON.parse(JSON.stringify(adminF.fracs || [{ num: "", den: "" }]));
    this.renderTable();
    this.applyTaskFilter();
    this.applyColumnVisibility();
    this.scheduleAutoSave();
  },

  onFracInput(inputEl, idx, subKey, fIdx, part) {
    const clean = inputEl.value.replace(/,/g, ".").replace(/[^0-9.]/g, "");
    if (clean !== inputEl.value) inputEl.value = clean;

    this.autoFitNumInput(inputEl, 24);

    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    const arr = e[subKey + "Fracs"];
    arr[fIdx] = arr[fIdx] || { num: "", den: "" };
    arr[fIdx][part] = clean;

    const fr = arr[fIdx];
    const nStr = String(fr.num ?? "").trim();
    const dStr = String(fr.den ?? "").trim();
    const n = parseFloat(nStr);
    const d = parseFloat(dStr);
    const fracBox = inputEl.closest(".frac-item");

    if (nStr !== "" && dStr !== "" && !isNaN(n) && !isNaN(d) && d > 0 && n >= 0) {
      fracBox?.classList.remove("frac-item-trail");
    } else {
      fracBox?.classList.add("frac-item-trail");
    }

    if (fIdx === arr.length - 1 && nStr !== "" && dStr !== "" && !isNaN(n) && !isNaN(d) && n > 0 && d > 0) {
      const nextIdx = arr.length;
      arr.push({ num: "", den: "" });
      const wrap = document.getElementById(`fboxes-${idx}-${subKey}`);
      if (wrap) {
        wrap.insertAdjacentHTML(
          "beforeend",
          `<span class="frac-plus">+</span>${this.renderFracItemHtml(idx, subKey, nextIdx, { num: "", den: "" }, true, "")}`
        );
      }
      this.fitColumnsToModal();
    }

    this.markEdited(inputEl, key, subKey + "Fracs");
    this.updateRowCalculatedCells(idx);

    if (this.isAdminUser()) {
      this.stageAdminSingleFormulaHint(idx, subKey, e);
      this.scheduleAutoSave({ syncHints: true });
    } else {
      this.scheduleAutoSave();
    }
  },

  stageAdminSingleFormulaHint(idx, subKey, e) {
    const mult = Number(e[subKey + "Mult"] ?? 90);
    const fracs = e[subKey + "Fracs"] || [];
    const text = window.KPICalculator.formatFractionsFormula(mult, fracs);
    this.adminHints[idx] = this.adminHints[idx] || {};
    if (text) {
      this.adminHints[idx][subKey + "Formula"] = {
        mult,
        fracs: JSON.parse(JSON.stringify(fracs)),
        text
      };
    } else {
      delete this.adminHints[idx][subKey + "Formula"];
    }
  },

  onMultInput(inputEl, idx, subKey) {
    const clean = inputEl.value.replace(/,/g, ".").replace(/[^0-9.]/g, "");
    if (clean !== inputEl.value) inputEl.value = clean;
    this.autoFitNumInput(inputEl, 28);
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    e[subKey + "Mult"] = parseFloat(clean) || 0;
    this.markEdited(inputEl, key, subKey + "Fracs");
    this.updateRowCalculatedCells(idx);
    if (this.isAdminUser()) {
      this.stageAdminSingleFormulaHint(idx, subKey, e);
      this.scheduleAutoSave({ syncHints: true });
    } else {
      this.scheduleAutoSave();
    }
  },

  toggleMult90100(idx, subKey) {
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    if (this.isRowLockedForCurrentUser(e)) return;
    const cur = Number(e[subKey + "Mult"] ?? 90);
    const next = cur >= 100 ? 90 : 100;
    e[subKey + "Mult"] = next;
    const inp = document.getElementById(`fmult-${idx}-${subKey}`);
    if (inp) {
      inp.value = next;
      this.autoFitNumInput(inp, 28);
    }
    this.markEdited(inp, key, subKey + "Fracs");
    this.updateRowCalculatedCells(idx);
    if (this.isAdminUser()) {
      this.stageAdminSingleFormulaHint(idx, subKey, e);
      this.scheduleAutoSave({ syncHints: true });
    } else {
      this.scheduleAutoSave();
    }
  },

  updateRowCalculatedCells(idx) {
    const t = this.tasks[idx];
    if (!t) return;
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    delete e.manualScore;

    const metrics = window.KPICalculator.calcEntryMetrics(t.points, e);

    this.SUB_META.forEach(sub => {
      const dyn = window.KPICalculator.calcDynamicFractions(e[sub.key + "Mult"], e[sub.key + "Fracs"]);
      const divEl = document.getElementById(`fdiv-${idx}-${sub.key}`);
      if (divEl) divEl.innerText = `/${dyn.count}`;
      const c12 = document.getElementById(`c12-${idx}-${sub.key}`);
      if (c12) c12.innerText = `${metrics[sub.key + "Pct"].toFixed(2)}%`;
      const c13 = document.getElementById(`c13-${idx}-${sub.key}`);
      if (c13) c13.innerText = `${metrics[sub.key + "Contrib"].toFixed(2)}%`;
    });

    const c14 = document.getElementById(`c14-${idx}`);
    if (c14) c14.innerText = `${metrics.kpiTotal.toFixed(2)}%`;

    const c15Self = document.getElementById(`c15-self-${idx}`);
    if (c15Self) c15Self.innerText = metrics.score.toFixed(2);

    if (!e.deptScoreManual) {
      e.deptScore = metrics.score;
      const dInp = document.getElementById(`c15-dept-${idx}`);
      if (dInp) dInp.value = metrics.score.toFixed(2);
    }
    if (!e.prinScoreManual) {
      const baseForPrin = e.deptScore !== undefined ? e.deptScore : metrics.score;
      e.prinScore = baseForPrin;
      const pInp = document.getElementById(`c15-prin-${idx}`);
      if (pInp) pInp.value = Number(baseForPrin).toFixed(2);
    }

    this.recalcSummary();
  },

  onOrgScoreInput(inp, idx, field) {
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    const val = parseFloat(inp.value) || 0;
    e[field] = val;
    e[field + "Manual"] = true;
    this.markEdited(inp, key, field);
    this.recalcSummary();
    this.scheduleAutoSave();
  },

  onTaskFieldChange(el, idx, field, tag) {
    const oldCode = this.tasks[idx].code;
    this.tasks[idx][field] = el.value;
    let key = oldCode || `ROW_${idx}`;
    if (field === "code" && oldCode !== el.value) {
      const newCode = el.value.trim() || `ROW_${idx}`;
      if (this.entries[oldCode]) { this.entries[newCode] = this.entries[oldCode]; delete this.entries[oldCode]; }
      document.querySelectorAll(`#kpi-14-tbody tr[data-idx="${idx}"]`).forEach(r => { r.dataset.key = newCode; });
      key = newCode;
    }
    this.markEdited(el, key, tag || field);
    this.recalcSummary();
    this.scheduleAutoSave();
  },

  onFocusChange(el, idx, checked) {
    this.tasks[idx].isFocus = checked;
    const key = this.tasks[idx].code || `ROW_${idx}`;
    this.markEdited(el, key, "code");
    this.recalcSummary();
    this.scheduleAutoSave();
  },

  onPtsChange(el, idx) {
    this.tasks[idx].points = parseFloat(el.value) || 0;
    const key = this.tasks[idx].code || `ROW_${idx}`;
    this.markEdited(el, key, "points");
    this.updateRowCalculatedCells(idx);
    this.scheduleAutoSave();
  },

  getEvIcon(ev) {
    const m = String(ev.mimeType || "").toLowerCase();
    const n = String(ev.name || "").toLowerCase();
    if (ev.previewUrl) return `<img src="${ev.previewUrl}" alt="mc" />`;
    if (m.startsWith("video/") || /\.(mp4|mov|webm|avi|mkv)$/i.test(n)) return "🎬";
    if (m === "application/pdf" || /\.pdf$/i.test(n)) return "📕";
    if (m.includes("word") || /\.(doc|docx)$/i.test(n)) return "📝";
    if (m.includes("sheet") || m.includes("excel") || /\.(xls|xlsx)$/i.test(n)) return "📊";
    if (m.startsWith("image/")) return "🖼️";
    return "📎";
  },

  renderEvChips(key, list, isLockedRow = false) {
    return list.map((ev, i) => {
      const thumb = this.getEvIcon(ev);
      const cloudMark = ev.driveUrl ? `<span title="Đã lưu lên Google Drive" style="font-size:10px">☁️</span>` : "";
      const delBtn = isLockedRow ? "" : `<button type="button" onclick="event.stopPropagation();ModalKPI.removeEv('${this.esc(key)}', ${i})" style="border:none;background:none;color:#dc2626;cursor:pointer;font-weight:700">✕</button>`;
      return `<div class="ev-chip" title="${this.esc(ev.name)}" onclick="ModalKPI.previewEv('${this.esc(key)}', ${i})">${thumb}<span>${this.esc(ev.name.slice(0, 8))}</span>${cloudMark}${delBtn}</div>`;
    }).join("");
  },

  async previewEv(key, idx) {
    const ev = this.entries[key]?.evidences?.[idx];
    if (!ev) return;
    const url = await window.StorageDual.resolveEvidenceUrl(ev);
    window.App.openEvidenceModal(ev.name, url, ev.mimeType || "", ev);
  },

  onLocChange(el, key, val) {
    const e = this.ensureEntryNormalized(key);
    e.storageLoc = val;
    this.markEdited(el, key, "loc");
    this.scheduleAutoSave();
  },

  setUploadProgress(safeKey, pct, show = true, done = false) {
    const wrap = document.getElementById(`ev-prog-${safeKey}`);
    const bar = document.getElementById(`ev-prog-bar-${safeKey}`);
    const txt = document.getElementById(`ev-prog-pct-${safeKey}`);
    if (!wrap || !bar || !txt) return;
    wrap.classList.toggle("hidden", !show);
    const val = Math.max(0, Math.min(100, Math.round(pct)));
    bar.style.width = `${val}%`;
    txt.innerText = done ? `${val}% ✓` : `${val}%`;
  },

  onEvDragEnter(e, tdEl) {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    tdEl?.classList.add("ev-drag-over");
  },

  onEvDragOver(e, tdEl) {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    tdEl?.classList.add("ev-drag-over");
  },

  onEvDragLeave(e, tdEl) {
    if (tdEl && e.relatedTarget && tdEl.contains(e.relatedTarget)) return;
    tdEl?.classList.remove("ev-drag-over");
  },

  async onEvDrop(e, tdEl, key) {
    e.preventDefault();
    e.stopPropagation();
    tdEl?.classList.remove("ev-drag-over");
    const entry = this.entries[key];
    if (this.isRowLockedForCurrentUser(entry)) {
      return window.App.toast("🔒 Dòng này đã khóa duyệt, không thể tải lên minh chứng!", "error");
    }
    const files = Array.from(e.dataTransfer?.files || []);
    if (!files.length) return;
    await this.uploadFilesForKey(files, key, tdEl, null);
  },

  async handleUpload(fileInput, key) {
    const files = Array.from(fileInput.files || []);
    if (!files.length) return;
    await this.uploadFilesForKey(files, key, fileInput.closest("td"), fileInput);
  },

  async uploadFilesForKey(files, key, tdEl, fileInput = null) {
    const safeKey = this.safeId(key);
    const targetUser = window.App.targetUser;
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === targetUser.departmentId)?.name || "Chung";

    this.setUploadProgress(safeKey, 3, true, false);
    window.App.toast(`⏳ Đang nén ảnh & tải lên ${files.length} minh chứng...`, "");
    const e = this.ensureEntryNormalized(key);
    let driveCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const ev = await window.StorageDual.uploadEvidence(f, {
          schoolYear: window.APP_CONFIG.SCHOOL_YEAR,
          department: deptName,
          fullName: targetUser.fullName,
          username: targetUser.username,
          periodId: this.currentPeriodId,
          taskCode: key
        }, (filePct) => {
          const overall = ((i + filePct / 100) / files.length) * 95;
          this.setUploadProgress(safeKey, overall, true, false);
        });
        if (ev.driveUrl) driveCount++;
        e.evidences.push(ev);
      }

      this.setUploadProgress(safeKey, 98, true, false);
      const rowLocked = this.isRowLockedForCurrentUser(e);
      const listEl = document.getElementById(`ev-list-${safeKey}`);
      if (listEl) listEl.innerHTML = this.renderEvChips(key, e.evidences, rowLocked);
      if (tdEl) this.markEdited(tdEl, key, "ev");
      await this.persistKpiData(false);

      this.setUploadProgress(safeKey, 100, true, true);
      setTimeout(() => this.setUploadProgress(safeKey, 0, false, false), 1600);

      window.App.toast(
        driveCount > 0
          ? `✅ Đã lưu & đẩy ${driveCount}/${files.length} file lên Drive!`
          : "✅ Đã lưu minh chứng!",
        "success"
      );
    } catch (err) {
      this.setUploadProgress(safeKey, 0, false, false);
      window.App.toast("❌ Lỗi upload minh chứng: " + (err.message || err), "error");
    } finally {
      if (fileInput) fileInput.value = "";
    }
  },

  async removeEv(key, idx) {
    const e = this.entries[key];
    if (!e || this.isRowLockedForCurrentUser(e)) return;
    const removed = e.evidences.splice(idx, 1)[0];
    if (removed?.driveFileId && window.StorageDual?.trashDriveFile) {
      window.StorageDual.trashDriveFile(removed.driveFileId);
    }
    document.getElementById(`ev-list-${this.safeId(key)}`).innerHTML = this.renderEvChips(key, e.evidences, false);
    this.scheduleAutoSave();
  },

  async quickFillAll(pct) {
    if (!this.isAdminUser() && this.isPeriodLockedForUser) {
      return window.App.toast("Kỳ này đã bị khóa!", "error");
    }
    const mult = Number(pct) >= 100 ? 100 : 90;
    if (mult === 100) {
      if (!confirm("Bạn có chắc chắn chọn Hoàn thành xuất sắc nhiệm vụ không?")) return;
    }

    let skipped = 0;
    this.tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = this.ensureEntryNormalized(key, t.storageNote);
      if (this.isRowLockedForCurrentUser(e)) { skipped++; return; }
      e.slMult = mult; e.slFracs = [{ num: "1", den: "1" }, { num: "", den: "" }];
      e.clMult = mult; e.clFracs = [{ num: "1", den: "1" }, { num: "", den: "" }];
      e.tdMult = mult; e.tdFracs = [{ num: "1", den: "1" }, { num: "", den: "" }];
      delete e.manualScore;
      delete e.deptScoreManual;
      delete e.prinScoreManual;
      const m = window.KPICalculator.calcEntryMetrics(t.points, e);
      e.deptScore = m.score;
      e.prinScore = m.score;
    });
    if (this.isAdminUser()) {
      await this.updateAdminHints(false);
    }
    this.renderTable();
    this.applyTaskFilter();
    this.applyColumnVisibility();
    await this.persistKpiData(false);
    if (skipped > 0) window.App.toast(`Đã điền nhanh các dòng chưa khóa (bỏ qua ${skipped} dòng đã khóa 🔒).`, "");
  },

  getSavedCommonScores() {
    const cc = this.commonCriteriaCache;
    if (!cc) return { hasData: false, aScore: 0, a1Score: 0 };
    const hasData = Boolean(
      Object.keys(cc.self || {}).length > 0 ||
      Object.keys(cc.dept || {}).length > 0 ||
      Object.keys(cc.principal || {}).length > 0 ||
      cc.deptApproved ||
      cc.principalApproved
    );
    if (!hasData) return { hasData: false, aScore: 0, a1Score: 0 };

    const col = cc.principalApproved ? "principal" : (cc.deptApproved ? "dept" : "self");
    const items = window.CommonCriteria?.ITEMS || [];
    let aScore = 0, a1Score = 0;
    items.forEach(it => {
      const raw = (cc[col] && cc[col][it.code] !== undefined && cc[col][it.code] !== "")
        ? cc[col][it.code]
        : (cc.dept && cc.dept[it.code] !== undefined && cc.dept[it.code] !== "")
          ? cc.dept[it.code]
          : (cc.self && cc.self[it.code] !== undefined && cc.self[it.code] !== "")
            ? cc.self[it.code]
            : it.max;
      const v = Number(raw) || 0;
      aScore += v;
      if (it.group === "A1") a1Score += v;
    });
    return {
      hasData: true,
      aScore: window.KPICalculator.round2(aScore),
      a1Score: window.KPICalculator.round2(a1Score)
    };
  },

  renderTotalTfoot(totalCol8, totalB, totalBDept, totalBPrin) {
    const tfoot = document.getElementById("kpi-14-tfoot");
    if (!tfoot) return;

    const h = (c) => this.hiddenCols.has(c) ? "col-hidden" : "";
    const isExact70 = Math.abs(totalCol8 - 70) < 0.01;
    const col8Warn = isExact70
      ? `<div class="tfoot-col8-warn" style="color:#059669">70đ✅</div>`
      : `<div class="tfoot-col8-warn" style="color:#dc2626">!=70⚠️</div>`;

    tfoot.innerHTML = `
      <tr class="kpi-total-tfoot-row">
        <td data-col="1" class="${h(1)} tfoot-no-inner-border text-center">Σ</td>
        <td data-col="2" class="${h(2)} tfoot-no-inner-border"></td>
        <td data-col="3" class="${h(3)} tfoot-no-inner-border"></td>
        <td data-col="4" class="${h(4)} tfoot-no-inner-border" style="font-size:15.5px;text-align:right;padding-right:12px">Tổng:</td>
        <td data-col="5" class="${h(5)} tfoot-no-inner-border"></td>
        <td data-col="6" class="${h(6)} tfoot-no-inner-border"></td>
        <td data-col="7" class="${h(7)} tfoot-no-inner-border"></td>
        <td data-col="8" class="${h(8)} col8-td text-center">
          <div class="tfoot-col8-val">${totalCol8.toFixed(2)}</div>
          ${col8Warn}
        </td>
        <td data-col="9" class="${h(9)}"></td>
        <td data-col="10" class="${h(10)} tfoot-no-inner-border muted" style="font-size:12.5px">Tổng hợp điểm giao (C8) &amp; điểm đạt (C15)</td>
        <td data-col="11" class="${h(11)} tfoot-no-inner-border"></td>
        <td data-col="12" class="${h(12)} tfoot-no-inner-border"></td>
        <td data-col="13" class="${h(13)} tfoot-no-inner-border"></td>
        <td data-col="14" class="${h(14)} text-center" style="font-size:13.5px">
          ${totalCol8 > 0 ? ((totalB / totalCol8) * 100).toFixed(2) + "%" : "—"}
        </td>
        <td data-col="15" class="${h(15)} col15-td">
          <div class="tfoot-col15-grid">
            <div class="tfoot-col15-line"><span>Tự:</span><b style="color:#059669">${totalB.toFixed(2)}</b></div>
            <div class="tfoot-col15-line"><span>Tổ:</span><b style="color:#1d4ed8">${totalBDept.toFixed(2)}</b></div>
            <div class="tfoot-col15-line"><span>HT:</span><b style="color:#7c3aed">${totalBPrin.toFixed(2)}</b></div>
          </div>
        </td>
        <td data-col="16" class="${h(16)} tfoot-no-inner-border"></td>
        <td data-col="16" class="${h(16)} tfoot-no-inner-border"></td>
      </tr>`;
  },

  recalcSummary() {
    const byAxis = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    let totalCol8 = 0, totalB = 0, totalBDept = 0, totalBPrin = 0, exceedCount = 0;
    let focusAllOk = this.tasks.length > 0;

    this.tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = this.entries[key];
      const metrics = window.KPICalculator.calcEntryMetrics(t.points, e);
      const selfSc = (e && e.manualScore !== undefined) ? Number(e.manualScore) : metrics.score;
      const deptSc = (e && e.deptScore !== undefined) ? Number(e.deptScore) : selfSc;
      const prinSc = (e && e.prinScore !== undefined) ? Number(e.prinScore) : deptSc;

      totalCol8 = window.KPICalculator.round2(totalCol8 + (Number(t.points) || 0));
      if (byAxis[t.axis] !== undefined) byAxis[t.axis] = window.KPICalculator.round2(byAxis[t.axis] + selfSc);
      totalB = window.KPICalculator.round2(totalB + selfSc);
      totalBDept = window.KPICalculator.round2(totalBDept + deptSc);
      totalBPrin = window.KPICalculator.round2(totalBPrin + prinSc);
      if (metrics.kpiTotal >= 96) exceedCount++;
      if (t.isFocus && metrics.kpiTotal < 85) focusAllOk = false;
    });

    const axisBar = document.getElementById("kpi-modal-axis-bar");
    if (axisBar) {
      axisBar.innerHTML =
        `<button type="button" data-axis="ALL" class="axis-chip axis-filter-btn ${this.activeAxisFilter === "ALL" ? "is-active" : ""}" onclick="ModalKPI.setAxisFilter('ALL')">Tất cả (${this.tasks.length})</button>` +
        window.APP_CONFIG.AXES.map(a =>
          `<button type="button" data-axis="${a.id}" class="axis-chip axis-filter-btn ${this.activeAxisFilter === a.id ? "is-active" : ""}" title="Bấm để lọc chỉ xem đầu việc thuộc trục ${a.id}" onclick="ModalKPI.setAxisFilter('${a.id}')">${a.id}: <b>${byAxis[a.id].toFixed(2)}</b>/${a.maxPoints}đ</button>`
        ).join("");
    }

    const aInfo = this.getSavedCommonScores();
    const activeB = this.periodMeta.principalApproved ? totalBPrin : (this.periodMeta.deptApproved ? totalBDept : totalB);
    const total100 = window.KPICalculator.round2(aInfo.aScore + activeB);
    const exceedPct = this.tasks.length ? window.KPICalculator.round2((exceedCount / this.tasks.length) * 100) : 0;

    const rank = window.KPICalculator.classifyRank({
      total: total100,
      A: aInfo.aScore,
      A1Score: aInfo.a1Score,
      focusCompleted: focusAllOk,
      exceedPct,
      hasFailedQuarter: total100 < 50
    });

    let rankLabel = rank;
    let rankCls = "is-good";
    if (rank === "Hoàn thành xuất sắc nhiệm vụ") {
      rankLabel = "🌟 Xuất sắc";
      rankCls = "is-xs";
    } else if (total100 >= 90) {
      const missing = [];
      if (!aInfo.hasData) missing.push("chưa chấm 30đ");
      else if (aInfo.aScore < 27 || aInfo.a1Score < 10) missing.push("A < 27đ hoặc A1 < 10đ");
      if (!focusAllOk) missing.push("chưa đủ 100% mục tiêu (*)");
      if (exceedPct < 30) missing.push(`thiếu ≥30% việc vượt (${exceedCount}/${this.tasks.length} = ${exceedPct}%)`);
      rankLabel = `Tốt (Thiếu ${missing.join(", ")} để lên Xuất sắc)`;
      rankCls = "is-warn";
    } else if (rank === "Hoàn thành tốt nhiệm vụ") {
      rankLabel = `Tốt${!aInfo.hasData ? " (Chưa chấm 30đ)" : ""}`;
      rankCls = "is-good";
    } else {
      rankCls = "is-warn";
    }

    const totalsEl = document.getElementById("kpi-modal-totals");
    if (totalsEl) {
      totalsEl.innerHTML =
        `<span>Giao (C8): <span style="color:${Math.abs(totalCol8 - 70) < 0.01 ? "#059669" : "#dc2626"}">${totalCol8.toFixed(2)}</span>/70</span>` +
        `<span>| Tự: <span style="color:#059669">${totalB.toFixed(2)}</span> • Tổ: <span style="color:#1d4ed8">${totalBDept.toFixed(2)}</span> • HT: <span style="color:#7c3aed">${totalBPrin.toFixed(2)}</span></span>` +
        `<span class="kpi-rank-pill ${rankCls}" title="Tổng dự kiến = Điểm A (30đ) + Điểm B (70đ) | Vượt mục tiêu: ${exceedCount}/${this.tasks.length} (${exceedPct}%)">🎯 A (${aInfo.aScore.toFixed(2)}) + B (${activeB.toFixed(2)}) = <b>${total100.toFixed(2)}/100</b> → ${rankLabel}</span>`;
    }

    this.renderTotalTfoot(totalCol8, totalB, totalBDept, totalBPrin);
    return { byAxis, totalCol8, totalB, totalBDept, totalBPrin, exceedCount };
  },

  async savePeriodKPI() {
    if (!this.isAdminUser() && this.isPeriodLockedForUser) {
      return window.App.toast("🔒 Kỳ này đã bị Admin khóa!", "error");
    }
    if (this._autoSaveTimer) {
      clearTimeout(this._autoSaveTimer);
      this._autoSaveTimer = null;
    }

    const topBtn = document.getElementById("btn-kpi-save-top");
    const botBtn = document.getElementById("btn-kpi-save-bottom");
    if (topBtn) topBtn.innerText = "⏳ Đang lưu...";
    if (botBtn) botBtn.innerText = "⏳ Đang lưu...";
    this.setAutoSaveLabel("⏳ Đang lưu KPI...");

    try {
      if (this.isAdminUser()) {
        await this.updateAdminHints(false);
      }
      await this.persistKpiData(true);
    } catch (err) {
      if (topBtn) topBtn.innerText = "💾 Lưu KPI";
      if (botBtn) botBtn.innerText = "💾 Lưu toàn bộ KPI";
      this.setAutoSaveLabel("⚠️ Lỗi lưu");
      window.App.toast("❌ Lỗi khi lưu KPI: " + (err.message || err), "error");
    }
  },

  safeId(str) { return String(str).replace(/[^a-zA-Z0-9_-]/g, "_"); },
  esc(str) { return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
};
