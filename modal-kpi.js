window.ModalKPI = {
  currentPeriodId: "T12_2026",
  tasks: [],
  entries: {},
  periodMeta: { deptApproved: false, principalApproved: false },
  isLocked: false,
  ratioTarget: null,
  // Mặc định mở ra tự động ẩn các cột 2 (Trục), 5 (Sản phẩm đầu ra), 7 (SL, CL, Tiến độ)
  hiddenCols: new Set([2, 5, 7]),
  guideOpen: false,
  guideTab: "file8",

  COLUMNS_META: [
    { idx: 1, label: "STT" }, { idx: 2, label: "Trục" }, { idx: 3, label: "Mã SP" },
    { idx: 4, label: "Nhiệm vụ" }, { idx: 5, label: "Sản phẩm đầu ra" },
    { idx: 6, label: "Số lượng, ĐVT" }, { idx: 7, label: "SL, CL, Tiến độ" },
    { idx: 8, label: "Điểm giao" }, { idx: 9, label: "SL (%) - 20%" },
    { idx: 10, label: "CL (%) - 65%" }, { idx: 11, label: "TĐ (%) - 15%" },
    { idx: 12, label: "KPI (%)" }, { idx: 13, label: "Điểm đạt" },
    { idx: 14, label: "Minh chứng / Nơi lưu" }
  ],

  initDropdown() {
    const btn = document.getElementById("btn-kpi-dropdown");
    const menu = document.getElementById("kpi-period-dropdown");
    btn?.addEventListener("click", async (e) => {
      e.stopPropagation();
      await this.renderDropdownMenu();
      const rect = btn.getBoundingClientRect();
      menu.style.left = rect.left + "px";
      menu.style.top = (rect.bottom + 4) + "px";
      menu.classList.toggle("hidden");
    });

    const colBtn = document.getElementById("btn-col-toggle");
    const colMenu = document.getElementById("col-toggle-menu");
    colBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.renderColToggleMenu();
      const rect = colBtn.getBoundingClientRect();
      colMenu.style.left = rect.left + "px";
      colMenu.style.top = (rect.bottom + 4) + "px";
      colMenu.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
      if (menu && !menu.contains(e.target) && e.target !== btn) menu.classList.add("hidden");
      if (colMenu && !colMenu.contains(e.target) && e.target !== colBtn) colMenu.classList.add("hidden");
    });

    ["ratio-done", "ratio-total", "ratio-base"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", () => this.updateRatioPreview());
    });

    this.initColumnResizers();
  },

  renderColToggleMenu() {
    const menu = document.getElementById("col-toggle-menu");
    menu.innerHTML = `<div class="dropdown-group-label">Ẩn / Hiện 14 cột (Mặc định ẩn 2, 5, 7)</div>` +
      this.COLUMNS_META.map(c => `
        <label class="col-toggle-item">
          <input type="checkbox" ${!this.hiddenCols.has(c.idx) ? "checked" : ""} onchange="ModalKPI.toggleColumn(${c.idx}, this.checked)" />
          <span>[${c.idx}] ${c.label}</span>
        </label>
      `).join("");
  },

  toggleColumn(colIdx, visible) {
    if (visible) this.hiddenCols.delete(colIdx); else this.hiddenCols.add(colIdx);
    this.applyColumnVisibility();
  },

  applyColumnVisibility() {
    const table = document.getElementById("kpi-14-table");
    if (!table) return;
    for (let c = 1; c <= 14; c++) {
      const hide = this.hiddenCols.has(c);
      table.querySelectorAll(`[data-col="${c}"]`).forEach(el => el.classList.toggle("col-hidden", hide));
    }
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

  toggleGuidePane() {
    this.guideOpen = !this.guideOpen;
    document.getElementById("kpi-guide-pane").classList.toggle("hidden", !this.guideOpen);
    if (this.guideOpen) this.switchGuideTab(this.guideTab);
  },

  switchGuideTab(tab) {
    this.guideTab = tab;
    document.querySelectorAll(".guide-tab-btn").forEach(b => b.classList.toggle("active-tab", b.dataset.gtab === tab));
    document.getElementById("kpi-guide-content").innerHTML = window.GuidesData.renderGuideHtml(tab);
  },

  loadPdfIntoGuide(input) {
    const file = input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    document.getElementById("pdf-viewer-frame-wrap").innerHTML = `<iframe src="${url}" style="width:100%;height:100%;border:none;border-radius:6px"></iframe>`;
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

  async open(periodId) {
    document.getElementById("kpi-period-dropdown")?.classList.add("hidden");
    this.currentPeriodId = periodId || this.currentPeriodId || "T12_2026";
    const periodObj = window.APP_CONFIG.PERIODS.find(p => p.id === this.currentPeriodId) || window.APP_CONFIG.PERIODS[1];
    const targetUser = window.App.targetUser;
    const role = window.App.currentUser.role;
    const locks = await window.DataService.getPeriodLocks();

    this.tasks = await window.DataService.getUserTasks(targetUser.id);
    const saved = await window.DataService.getPeriodKPI(targetUser.id, this.currentPeriodId);
    this.entries = saved.entries || {};
    this.periodMeta = {
      deptApproved: Boolean(saved.deptApproved),
      deptApprovedBy: saved.deptApprovedBy || "",
      principalApproved: Boolean(saved.principalApproved),
      principalApprovedBy: saved.principalApprovedBy || ""
    };

    const lockedByAdmin = Boolean(locks[this.currentPeriodId]) && role !== "admin";
    const lockedByApproval = (role === "teacher" && (this.periodMeta.deptApproved || this.periodMeta.principalApproved))
      || (role === "dept_head" && this.periodMeta.principalApproved);
    this.isLocked = lockedByAdmin || lockedByApproval;

    document.getElementById("kpi-modal-title").innerText = `CHẤM KPI THEO DANH MỤC CÔNG VIỆC ĐƯỢC GIAO — ${periodObj.label}`;
    document.getElementById("kpi-modal-subtitle").innerText =
      `${targetUser.fullName} • ${targetUser.permissionLabel || targetUser.role}${this.periodMeta.principalApproved ? " [HT ĐÃ DUYỆT ✅]" : this.periodMeta.deptApproved ? " [TỔ ĐÃ DUYỆT ✅]" : ""}${lockedByAdmin ? " [ĐÃ KHÓA]" : ""}`;

    this.renderApprovalBar();
    this.renderTable();
    this.applyColumnVisibility();
    document.getElementById("kpi-modal").classList.remove("hidden");
    setTimeout(() => this.autoGrowAll(), 30);
  },

  renderApprovalBar() {
    const bar = document.getElementById("kpi-approval-bar");
    if (!bar) return;
    const role = window.App.currentUser.role;
    let html = "";
    if (role === "dept_head" || role === "admin") {
      html += `<button type="button" class="btn btn-sm ${this.periodMeta.deptApproved ? "btn-outline" : "btn-glass-emerald"}" onclick="ModalKPI.toggleApproval('dept')">${this.periodMeta.deptApproved ? "🔓 Tổ đã duyệt (Mở)" : "✅ Tổ trưởng Duyệt KPI"}</button>`;
    }
    if (role === "admin") {
      html += `<button type="button" class="btn btn-sm ${this.periodMeta.principalApproved ? "btn-outline" : "btn-glass-blue"}" onclick="ModalKPI.toggleApproval('principal')">${this.periodMeta.principalApproved ? "🔓 HT đã duyệt (Mở)" : "✅ Hiệu trưởng Duyệt KPI"}</button>`;
    }
    bar.innerHTML = html;
  },

  async toggleApproval(level) {
    const role = window.App.currentUser.role;
    if (level === "dept" && role !== "dept_head" && role !== "admin") return;
    if (level === "principal" && role !== "admin") return;
    if (level === "dept" && this.periodMeta.principalApproved && role !== "admin") {
      return window.App.toast("Hiệu trưởng đã duyệt, Tổ không thể mở khóa!", "error");
    }

    const sum = this.recalcSummary();
    if (level === "dept") {
      this.periodMeta.deptApproved = !this.periodMeta.deptApproved;
      this.periodMeta.deptApprovedBy = this.periodMeta.deptApproved ? window.App.currentUser.fullName : "";
    } else {
      this.periodMeta.principalApproved = !this.periodMeta.principalApproved;
      this.periodMeta.principalApprovedBy = this.periodMeta.principalApproved ? window.App.currentUser.fullName : "";
    }

    await window.DataService.saveUserTasks(window.App.targetUser.id, this.tasks);
    await window.DataService.savePeriodKPI(window.App.targetUser.id, this.currentPeriodId, {
      entries: this.entries,
      totalB: sum.totalB,
      byAxis: sum.byAxis,
      ...this.periodMeta,
      updatedAt: new Date().toISOString()
    });
    window.App.toast("Đã cập nhật trạng thái duyệt KPI 70đ!", "success");
    await this.open(this.currentPeriodId);
    window.App.refreshChoiceScores();
  },

  close() {
    document.getElementById("kpi-modal").classList.add("hidden");
  },

  addRow() {
    if (this.isLocked) return window.App.toast("Bảng đã khóa duyệt, không thể thêm dòng!", "error");
    this.tasks.push({
      axis: "T1", code: `CV.${this.tasks.length + 1}`, isFocus: false,
      task: "Nhiệm vụ mới", output: "", qtyUnit: "", qualityProgress: "", points: 0, storageNote: ""
    });
    this.renderTable();
    this.applyColumnVisibility();
    setTimeout(() => this.autoGrowAll(), 20);
  },

  autoGrow(el) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = (el.scrollHeight + 4) + "px";
  },

  autoGrowAll() {
    document.querySelectorAll("#kpi-14-tbody textarea.auto-grow").forEach(el => this.autoGrow(el));
  },

  markEdited(el, key, fieldTag) {
    if (!el) return;
    const td = el.closest("td");
    if (td) td.classList.add("cell-edited");
    el.classList.add("cell-edited-input");
    if (key && fieldTag) {
      this.entries[key] = this.entries[key] || { sl: 90, cl: 90, td: 90, evidences: [] };
      this.entries[key]._edited = this.entries[key]._edited || {};
      this.entries[key]._edited[fieldTag] = true;
    }
  },

  edCls(e, tag) {
    return (e?._edited && e._edited[tag]) ? "cell-edited" : "";
  },
  edInpCls(e, tag) {
    return (e?._edited && e._edited[tag]) ? "cell-edited-input" : "";
  },

  renderTable() {
    const tbody = document.getElementById("kpi-14-tbody");
    const dis = this.isLocked ? "disabled" : "";

    if (!this.tasks.length) {
      tbody.innerHTML = `<tr><td colspan="15" class="text-center" style="padding:28px;font-size:1.05rem">
        Chưa có đầu việc cho tài khoản này. Hãy bấm <b>📤 Upload File mẫu 02</b> hoặc chọn <b>-- Mẫu QĐ 195 --</b> trên thanh công cụ để hiển thị bảng 14 cột!
      </td></tr>`;
      this.recalcSummary();
      return;
    }

    tbody.innerHTML = this.tasks.map((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = this.entries[key] || { sl: 90, cl: 90, td: 90, storageLoc: t.storageNote || "", evidences: [] };
      const calc = window.KPICalculator.calcRow(t.points, e.sl, e.cl, e.td);
      const kpiVal = e.manualKpi !== undefined ? Number(e.manualKpi) : calc.kpi;
      const scoreVal = e.manualScore !== undefined ? Number(e.manualScore) : calc.score;

      return `
        <tr data-idx="${idx}" data-key="${this.esc(key)}">
          <td data-col="1" class="text-center ${this.edCls(e, 'stt')}">
            <input type="text" class="cell-edit text-center inp-stt ${this.edInpCls(e, 'stt')}" value="${t.customStt || (idx + 1)}" ${dis} oninput="ModalKPI.onTaskFieldChange(this, ${idx}, 'customStt', 'stt')" />
          </td>

          <td data-col="2" class="${this.edCls(e, 'axis')}">
            <select class="cell-edit inp-axis ${this.edInpCls(e, 'axis')}" ${dis} onchange="ModalKPI.onTaskFieldChange(this, ${idx}, 'axis', 'axis')">
              ${window.APP_CONFIG.AXES.map(a => `<option value="${a.id}" ${t.axis === a.id ? "selected" : ""}>${a.id}</option>`).join("")}
            </select>
          </td>

          <td data-col="3" class="${this.edCls(e, 'code')}">
            <input type="text" class="cell-edit inp-code ${this.edInpCls(e, 'code')}" style="font-weight:700" value="${this.esc(t.code)}" ${dis} oninput="ModalKPI.onTaskFieldChange(this, ${idx}, 'code', 'code')" />
            <label style="font-size:0.8rem;display:flex;align-items:center;gap:4px;margin-top:2px">
              <input type="checkbox" ${t.isFocus ? "checked" : ""} ${dis} onchange="ModalKPI.onFocusChange(this, ${idx}, this.checked)" /> (*)
            </label>
          </td>

          <td data-col="4" class="${this.edCls(e, 'task')}"><textarea class="cell-edit auto-grow ${this.edInpCls(e, 'task')}" ${dis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'task', 'task')">${this.esc(t.task)}</textarea></td>

          <td data-col="5" class="${this.edCls(e, 'output')}"><textarea class="cell-edit auto-grow ${this.edInpCls(e, 'output')}" ${dis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'output', 'output')">${this.esc(t.output)}</textarea></td>

          <td data-col="6" class="${this.edCls(e, 'qtyUnit')}"><textarea class="cell-edit auto-grow ${this.edInpCls(e, 'qtyUnit')}" ${dis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'qtyUnit', 'qtyUnit')">${this.esc(t.qtyUnit)}</textarea></td>

          <td data-col="7" class="${this.edCls(e, 'qualityProgress')}"><textarea class="cell-edit auto-grow ${this.edInpCls(e, 'qualityProgress')}" ${dis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'qualityProgress', 'qualityProgress')">${this.esc(t.qualityProgress)}</textarea></td>

          <td data-col="8" class="text-center ${this.edCls(e, 'points')}">
            <input type="number" step="0.25" class="cell-edit text-center inp-pts ${this.edInpCls(e, 'points')}" style="font-weight:700" value="${Number(t.points)}" ${dis} oninput="ModalKPI.onPtsChange(this, ${idx})" />
          </td>

          <td data-col="9" class="text-center ${this.edCls(e, 'sl')}">
            <input type="number" step="0.01" min="0" max="100" class="pct-input inp-sl ${this.edInpCls(e, 'sl')}" value="${e.sl}" ${dis} oninput="ModalKPI.onRowChange(this, 'sl')" />
            <div class="preset-mini">
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-sl',90,'sl')">Đạt</button>
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-sl',100,'sl')">Vượt</button>
              <button type="button" ${dis} title="Tính tỉ lệ" onclick="ModalKPI.openRatio(this,'.inp-sl','sl')">📐</button>
            </div>
          </td>

          <td data-col="10" class="text-center ${this.edCls(e, 'cl')}">
            <input type="number" step="0.01" min="0" max="100" class="pct-input inp-cl ${this.edInpCls(e, 'cl')}" value="${e.cl}" ${dis} oninput="ModalKPI.onRowChange(this, 'cl')" />
            <div class="preset-mini">
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-cl',90,'cl')">Đạt</button>
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-cl',100,'cl')">Vượt</button>
              <button type="button" ${dis} title="Tính tỉ lệ" onclick="ModalKPI.openRatio(this,'.inp-cl','cl')">📐</button>
            </div>
          </td>

          <td data-col="11" class="text-center ${this.edCls(e, 'td')}">
            <input type="number" step="0.01" min="0" max="100" class="pct-input inp-td ${this.edInpCls(e, 'td')}" value="${e.td}" ${dis} oninput="ModalKPI.onRowChange(this, 'td')" />
            <div class="preset-mini">
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-td',90,'td')">Đạt</button>
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-td',100,'td')">Vượt</button>
              <button type="button" ${dis} title="Tính tỉ lệ" onclick="ModalKPI.openRatio(this,'.inp-td','td')">📐</button>
            </div>
          </td>

          <td data-col="12" class="text-center ${this.edCls(e, 'kpi')}">
            <input type="number" step="0.01" class="pct-compact inp-kpi ${this.edInpCls(e, 'kpi')}" style="color:#1d4ed8" value="${kpiVal.toFixed(2)}" ${dis} oninput="ModalKPI.onManualKpiChange(this, ${idx})" />
          </td>

          <td data-col="13" class="text-center ${this.edCls(e, 'score')}">
            <input type="number" step="0.01" class="pct-compact inp-score ${this.edInpCls(e, 'score')}" style="color:#059669" value="${scoreVal.toFixed(2)}" ${dis} oninput="ModalKPI.onManualScoreChange(this)" />
          </td>

          <td data-col="14" class="${this.edCls(e, 'ev')}">
            <div class="ev-upload-cell">
              <label class="btn btn-file ev-up-btn ${this.isLocked ? "hidden" : ""}">
                📷 Up ảnh
                <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" hidden onchange="ModalKPI.handleUpload(this, '${this.esc(key)}')" />
              </label>
              <div class="ev-thumb-list" id="ev-list-${this.safeId(key)}">${this.renderEvChips(key, e.evidences || [])}</div>
            </div>
          </td>

          <td data-col="14" class="${this.edCls(e, 'loc')}">
            <textarea class="cell-edit auto-grow inp-loc ${this.edInpCls(e, 'loc')}" ${dis} placeholder="Nơi lưu trữ..." oninput="ModalKPI.autoGrow(this);ModalKPI.onLocChange(this, '${this.esc(key)}', this.value)">${this.esc(e.storageLoc || "")}</textarea>
          </td>
        </tr>`;
    }).join("");

    this.recalcSummary();
  },

  onTaskFieldChange(el, idx, field, tag) {
    const tr = el.closest("tr");
    const oldCode = this.tasks[idx].code;
    this.tasks[idx][field] = el.value;
    let key = tr.dataset.key;
    if (field === "code" && oldCode !== el.value) {
      const newCode = el.value.trim();
      if (this.entries[oldCode]) { this.entries[newCode] = this.entries[oldCode]; delete this.entries[oldCode]; }
      tr.dataset.key = newCode;
      key = newCode;
    }
    this.markEdited(el, key, tag || field);
    this.recalcSummary();
  },

  onFocusChange(el, idx, checked) {
    this.tasks[idx].isFocus = checked;
    this.markEdited(el, el.closest("tr").dataset.key, "code");
    this.recalcSummary();
  },

  onPtsChange(el, idx) {
    this.tasks[idx].points = parseFloat(el.value) || 0;
    this.onRowChange(el, "points");
  },

  onRowChange(input, tag) {
    const tr = input.closest("tr");
    const idx = parseInt(tr.dataset.idx, 10);
    const key = tr.dataset.key;
    const pts = Number(this.tasks[idx].points || 0);
    const sl = parseFloat(tr.querySelector(".inp-sl").value) || 0;
    const cl = parseFloat(tr.querySelector(".inp-cl").value) || 0;
    const td = parseFloat(tr.querySelector(".inp-td").value) || 0;

    const calc = window.KPICalculator.calcRow(pts, sl, cl, td);
    tr.querySelector(".inp-kpi").value = calc.kpi.toFixed(2);
    tr.querySelector(".inp-score").value = calc.score.toFixed(2);

    this.entries[key] = this.entries[key] || { evidences: [], storageLoc: tr.querySelector(".inp-loc").value };
    this.entries[key].sl = sl; this.entries[key].cl = cl; this.entries[key].td = td;
    delete this.entries[key].manualKpi; delete this.entries[key].manualScore;

    this.markEdited(input, key, tag || "sl");
    this.recalcSummary();
  },

  onManualKpiChange(input, idx) {
    const tr = input.closest("tr");
    const key = tr.dataset.key;
    const kpi = parseFloat(input.value) || 0;
    const pts = Number(this.tasks[idx].points || 0);
    const score = window.KPICalculator.round2(pts * kpi / 100);
    tr.querySelector(".inp-score").value = score.toFixed(2);
    this.entries[key] = this.entries[key] || { sl: 90, cl: 90, td: 90, evidences: [] };
    this.entries[key].manualKpi = kpi; this.entries[key].manualScore = score;
    this.markEdited(input, key, "kpi");
    this.recalcSummary();
  },

  onManualScoreChange(input) {
    const tr = input.closest("tr");
    const key = tr.dataset.key;
    const score = parseFloat(input.value) || 0;
    this.entries[key] = this.entries[key] || { sl: 90, cl: 90, td: 90, evidences: [] };
    this.entries[key].manualScore = score;
    this.markEdited(input, key, "score");
    this.recalcSummary();
  },

  renderEvChips(key, list) {
    return list.map((ev, i) => {
      const thumb = ev.previewUrl ? `<img src="${ev.previewUrl}" alt="mc" />` : (ev.mimeType?.startsWith("image/") ? "🖼️" : "📎");
      const delBtn = this.isLocked ? "" : `<button type="button" onclick="event.stopPropagation();ModalKPI.removeEv('${this.esc(key)}', ${i})" style="border:none;background:none;color:#dc2626;cursor:pointer;font-weight:700">✕</button>`;
      return `<div class="ev-chip" onclick="ModalKPI.previewEv('${this.esc(key)}', ${i})">${thumb}<span>${this.esc(ev.name.slice(0, 8))}</span>${delBtn}</div>`;
    }).join("");
  },

  async previewEv(key, idx) {
    const ev = this.entries[key]?.evidences?.[idx];
    if (!ev) return;
    const url = await window.StorageDual.resolveEvidenceUrl(ev);
    window.App.openEvidenceModal(ev.name, url, ev.mimeType || "");
  },

  setCell(btn, selector, val, tag) {
    const inp = btn.closest("tr").querySelector(selector);
    inp.value = val;
    this.onRowChange(inp, tag);
  },

  openRatio(btn, selector, tag) {
    this.ratioTarget = btn.closest("tr").querySelector(selector);
    this.ratioTargetTag = tag;
    this.updateRatioPreview();
    document.getElementById("ratio-modal").classList.remove("hidden");
  },

  updateRatioPreview() {
    const done = parseFloat(document.getElementById("ratio-done").value) || 0;
    const tot = parseFloat(document.getElementById("ratio-total").value) || 1;
    const base = parseFloat(document.getElementById("ratio-base").value) || 90;
    const res = window.KPICalculator.round2(base * Math.min(1, done / tot));
    document.getElementById("ratio-preview").innerText = `Kết quả: ${res.toFixed(2)}%`;
    return res;
  },

  applyRatio() {
    if (this.ratioTarget) {
      this.ratioTarget.value = this.updateRatioPreview();
      this.onRowChange(this.ratioTarget, this.ratioTargetTag);
    }
    document.getElementById("ratio-modal").classList.add("hidden");
  },

  onLocChange(el, key, val) {
    this.entries[key] = this.entries[key] || { sl: 90, cl: 90, td: 90, evidences: [] };
    this.entries[key].storageLoc = val;
    this.markEdited(el, key, "loc");
  },

  async handleUpload(fileInput, key) {
    const files = Array.from(fileInput.files || []);
    if (!files.length) return;
    const targetUser = window.App.targetUser;
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === targetUser.departmentId)?.name || "Chung";

    window.App.toast("Đang nén & lưu minh chứng...", "");
    this.entries[key] = this.entries[key] || { sl: 90, cl: 90, td: 90, storageLoc: "", evidences: [] };
    for (const f of files) {
      const ev = await window.StorageDual.uploadEvidence(f, {
        schoolYear: window.APP_CONFIG.SCHOOL_YEAR, department: deptName,
        fullName: targetUser.fullName, username: targetUser.username,
        periodId: this.currentPeriodId, taskCode: key
      });
      this.entries[key].evidences.push(ev);
    }
    document.getElementById(`ev-list-${this.safeId(key)}`).innerHTML = this.renderEvChips(key, this.entries[key].evidences);
    this.markEdited(fileInput.closest("td"), key, "ev");
    fileInput.value = "";
    window.App.toast("Đã lưu minh chứng!", "success");
  },

  removeEv(key, idx) {
    this.entries[key].evidences.splice(idx, 1);
    document.getElementById(`ev-list-${this.safeId(key)}`).innerHTML = this.renderEvChips(key, this.entries[key].evidences);
  },

  quickFillAll(pct) {
    if (this.isLocked) return window.App.toast("Kỳ này đã bị khóa hoặc đã duyệt!", "error");
    this.tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      this.entries[key] = this.entries[key] || { storageLoc: t.storageNote || "", evidences: [] };
      this.entries[key].sl = pct; this.entries[key].cl = pct; this.entries[key].td = pct;
      delete this.entries[key].manualKpi; delete this.entries[key].manualScore;
    });
    this.renderTable();
    this.applyColumnVisibility();
    setTimeout(() => this.autoGrowAll(), 20);
  },

  recalcSummary() {
    const byAxis = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    let totalB = 0, exceedCount = 0;
    document.querySelectorAll("#kpi-14-tbody tr[data-idx]").forEach(tr => {
      const idx = parseInt(tr.dataset.idx, 10);
      const t = this.tasks[idx];
      if (!t) return;
      const sc = parseFloat(tr.querySelector(".inp-score")?.value) || 0;
      const kpi = parseFloat(tr.querySelector(".inp-kpi")?.value) || 0;
      if (byAxis[t.axis] !== undefined) byAxis[t.axis] = window.KPICalculator.round2(byAxis[t.axis] + sc);
      totalB = window.KPICalculator.round2(totalB + sc);
      if (kpi >= 96) exceedCount++;
    });

    document.getElementById("kpi-modal-axis-bar").innerHTML =
      window.APP_CONFIG.AXES.map(a => `<div class="axis-chip">${a.id}: <b>${byAxis[a.id].toFixed(2)}</b>/${a.maxPoints}đ</div>`).join("");
    document.getElementById("kpi-modal-totals").innerHTML =
      `Tổng điểm Phần B: <span style="color:#059669;font-size:1.1rem">${totalB.toFixed(2)} / 70,00 điểm</span> &nbsp;|&nbsp; Mức Vượt: ${exceedCount}/${this.tasks.length} việc`;
    return { byAxis, totalB, exceedCount };
  },

  async savePeriodKPI() {
    if (this.isLocked) return window.App.toast("Kỳ này đã bị khóa hoặc đã duyệt!", "error");
    const sum = this.recalcSummary();
    await window.DataService.saveUserTasks(window.App.targetUser.id, this.tasks);
    await window.DataService.savePeriodKPI(window.App.targetUser.id, this.currentPeriodId, {
      entries: this.entries,
      totalB: sum.totalB,
      byAxis: sum.byAxis,
      ...this.periodMeta,
      updatedAt: new Date().toISOString()
    });
    window.App.toast(`Đã lưu bảng 14 cột (${sum.totalB.toFixed(2)}/70đ)!`, "success");
    window.App.refreshChoiceScores();
    if (window.YearlySummary && !document.getElementById("yearly-modal").classList.contains("hidden")) {
      window.YearlySummary.render();
    }
  },

  safeId(str) { return String(str).replace(/[^a-zA-Z0-9_-]/g, "_"); },
  esc(str) { return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
};
