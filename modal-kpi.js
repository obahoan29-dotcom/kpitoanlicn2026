window.ModalKPI = {
  currentPeriodId: null,
  tasks: [],
  entries: {},
  isLocked: false,
  ratioTarget: null,
  hiddenCols: new Set(),
  guideOpen: false,
  guideTab: "file8",

  COLUMNS_META: [
    { idx: 1, label: "STT" },
    { idx: 2, label: "Trục" },
    { idx: 3, label: "Mã sản phẩm" },
    { idx: 4, label: "Nhiệm vụ" },
    { idx: 5, label: "Sản phẩm đầu ra" },
    { idx: 6, label: "Số lượng, ĐVT" },
    { idx: 7, label: "SL, CL, Tiến độ" },
    { idx: 8, label: "Điểm giao" },
    { idx: 9, label: "SL (%) - 20%" },
    { idx: 10, label: "CL (%) - 65%" },
    { idx: 11, label: "TĐ (%) - 15%" },
    { idx: 12, label: "KPI (%)" },
    { idx: 13, label: "Điểm đạt" },
    { idx: 14, label: "Minh chứng / Nơi lưu" }
  ],

  initDropdown() {
    const btn = document.getElementById("btn-kpi-dropdown");
    const menu = document.getElementById("kpi-period-dropdown");
    btn?.addEventListener("click", async (e) => {
      e.stopPropagation();
      await this.renderDropdownMenu();
      menu.classList.toggle("hidden");
    });

    const colBtn = document.getElementById("btn-col-toggle");
    const colMenu = document.getElementById("col-toggle-menu");
    colBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.renderColToggleMenu();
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
    menu.innerHTML = `<div class="dropdown-group-label">Ẩn / Hiện 14 cột</div>` +
      this.COLUMNS_META.map(c => `
        <label class="col-toggle-item">
          <input type="checkbox" ${!this.hiddenCols.has(c.idx) ? "checked" : ""} onchange="ModalKPI.toggleColumn(${c.idx}, this.checked)" />
          <span>[${c.idx}] ${c.label}</span>
        </label>
      `).join("");
  },

  toggleColumn(colIdx, visible) {
    if (visible) this.hiddenCols.delete(colIdx);
    else this.hiddenCols.add(colIdx);
    this.applyColumnVisibility();
  },

  applyColumnVisibility() {
    const table = document.getElementById("kpi-14-table");
    if (!table) return;
    for (let c = 1; c <= 14; c++) {
      const hide = this.hiddenCols.has(c);
      table.querySelectorAll(`[data-col="${c}"]`).forEach(el => {
        el.classList.toggle("col-hidden", hide);
      });
    }
  },

  initColumnResizers() {
    const table = document.getElementById("kpi-14-table");
    if (!table) return;
    table.querySelectorAll("thead tr:first-child th").forEach(th => {
      if (th.querySelector(".col-resizer")) return;
      const resizer = document.createElement("div");
      resizer.className = "col-resizer";
      resizer.title = "Kéo để tăng/giảm độ rộng cột";
      th.appendChild(resizer);

      let startX, startW;
      resizer.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        startX = e.pageX;
        startW = th.offsetWidth;
        const onMove = (ev) => {
          const newW = Math.max(36, startW + (ev.pageX - startX));
          th.style.width = newW + "px";
          th.style.minWidth = newW + "px";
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
    const pane = document.getElementById("kpi-guide-pane");
    pane.classList.toggle("hidden", !this.guideOpen);
    if (this.guideOpen) this.switchGuideTab(this.guideTab);
  },

  switchGuideTab(tab) {
    this.guideTab = tab;
    document.querySelectorAll(".guide-tab-btn").forEach(b => {
      b.classList.toggle("active-tab", b.dataset.gtab === tab);
    });
    document.getElementById("kpi-guide-content").innerHTML = window.GuidesData.renderGuideHtml(tab);
  },

  loadPdfIntoGuide(input) {
    const file = input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    document.getElementById("pdf-viewer-frame-wrap").innerHTML =
      `<iframe src="${url}" style="width:100%;height:100%;border:none;border-radius:6px"></iframe>`;
  },

  async renderDropdownMenu() {
    const menu = document.getElementById("kpi-period-dropdown");
    const locks = await window.DataService.getPeriodLocks();
    const groups = {};
    window.APP_CONFIG.PERIODS.forEach(p => {
      groups[p.group] = groups[p.group] || [];
      groups[p.group].push(p);
    });

    let html = "";
    for (const [grpName, items] of Object.entries(groups)) {
      html += `<div class="dropdown-group-label">${grpName}</div>`;
      items.forEach(p => {
        const locked = locks[p.id];
        html += `
          <button class="dropdown-item" onclick="ModalKPI.open('${p.id}')">
            <span>${p.label}</span>
            <span class="pill ${locked ? "pill-locked" : "pill-open"}">${locked ? "Đã khóa" : "Mở"}</span>
          </button>`;
      });
    }
    menu.innerHTML = html;
  },

  async open(periodId) {
    document.getElementById("kpi-period-dropdown")?.classList.add("hidden");
    this.currentPeriodId = periodId;
    const periodObj = window.APP_CONFIG.PERIODS.find(p => p.id === periodId) || window.APP_CONFIG.PERIODS[1];
    const targetUser = window.App.targetUser;
    const locks = await window.DataService.getPeriodLocks();
    this.isLocked = Boolean(locks[periodId]) && window.App.currentUser.role !== "admin";

    this.tasks = await window.DataService.getUserTasks(targetUser.id);
    if (!this.tasks.length) {
      window.App.toast("Chưa có File mẫu 02! Hãy Upload File mẫu 02 hoặc chọn mẫu QĐ 195.", "error");
      window.App.switchTab("tab-file1");
      return;
    }

    const saved = await window.DataService.getPeriodKPI(targetUser.id, periodId);
    this.entries = saved.entries || {};

    document.getElementById("kpi-modal-title").innerText = `Biểu mẫu 03 — Bảng KPI 14 cột: ${periodObj.label}`;
    document.getElementById("kpi-modal-subtitle").innerText =
      `Viên chức: ${targetUser.fullName} | ${targetUser.jobTitle || ""} ${this.isLocked ? " [KỲ ĐÃ KHÓA]" : ""}`;

    this.renderTable();
    this.applyColumnVisibility();
    document.getElementById("kpi-modal").classList.remove("hidden");
  },

  close() {
    document.getElementById("kpi-modal").classList.add("hidden");
  },

  getAxisFullName(axisId) {
    return window.APP_CONFIG.AXES.find(a => a.id === axisId)?.name || axisId;
  },

  renderTable() {
    const tbody = document.getElementById("kpi-14-tbody");
    const dis = this.isLocked ? "disabled" : "";

    tbody.innerHTML = this.tasks.map((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = this.entries[key] || { sl: 90, cl: 90, td: 90, storageLoc: t.storageNote || "", evidences: [] };
      const calc = window.KPICalculator.calcRow(t.points, e.sl, e.cl, e.td);
      const axisName = this.getAxisFullName(t.axis);
      const star = t.isFocus ? `<span title="Mục tiêu trọng tâm" style="color:#dc2626">(*)</span>` : "";

      return `
        <tr data-key="${this.esc(key)}" data-pts="${t.points}" data-axis="${t.axis}">
          <td data-col="1" class="text-center">${idx + 1}</td>
          <td data-col="2">${this.esc(axisName)}</td>
          <td data-col="3"><b>${t.axis} / ${this.esc(t.code)}</b> ${star}</td>
          <td data-col="4">${this.esc(t.task)}</td>
          <td data-col="5">${this.esc(t.output)}</td>
          <td data-col="6">${this.esc(t.qtyUnit)}</td>
          <td data-col="7">${this.esc(t.qualityProgress)}</td>
          <td data-col="8" class="text-center"><b>${Number(t.points).toFixed(2)}</b></td>

          <td data-col="9" class="text-center">
            <input type="number" step="0.01" min="0" max="100" class="pct-input inp-sl" value="${e.sl}" ${dis} oninput="ModalKPI.onRowChange(this)" />
            <div class="preset-mini">
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-sl',90)">Đạt</button>
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-sl',100)">Vượt</button>
              <button type="button" ${dis} title="Tính tỉ lệ a/b" onclick="ModalKPI.openRatio(this,'.inp-sl')">📐</button>
            </div>
          </td>

          <td data-col="10" class="text-center">
            <input type="number" step="0.01" min="0" max="100" class="pct-input inp-cl" value="${e.cl}" ${dis} oninput="ModalKPI.onRowChange(this)" />
            <div class="preset-mini">
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-cl',90)">Đạt</button>
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-cl',100)">Vượt</button>
              <button type="button" ${dis} title="Tính tỉ lệ a/b" onclick="ModalKPI.openRatio(this,'.inp-cl')">📐</button>
            </div>
          </td>

          <td data-col="11" class="text-center">
            <input type="number" step="0.01" min="0" max="100" class="pct-input inp-td" value="${e.td}" ${dis} oninput="ModalKPI.onRowChange(this)" />
            <div class="preset-mini">
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-td',90)">Đạt</button>
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-td',100)">Vượt</button>
              <button type="button" ${dis} title="Tính tỉ lệ a/b" onclick="ModalKPI.openRatio(this,'.inp-td')">📐</button>
            </div>
          </td>

          <td data-col="12" class="text-center cell-kpi" style="color:#1d4ed8;font-weight:700">${calc.kpi.toFixed(2)}%</td>
          <td data-col="13" class="text-center cell-score" style="color:#059669;font-weight:800">${calc.score.toFixed(2)}</td>

          <td data-col="14">
            <label class="btn btn-outline btn-xs btn-file ${this.isLocked ? "hidden" : ""}">
              📷 Up ảnh
              <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" hidden onchange="ModalKPI.handleUpload(this, '${this.esc(key)}')" />
            </label>
            <div class="ev-thumb-list" id="ev-list-${this.safeId(key)}">
              ${this.renderEvChips(key, e.evidences || [])}
            </div>
          </td>

          <td data-col="14">
            <textarea rows="3" class="inp-loc" ${dis} placeholder="Nơi lưu trữ..." style="width:100%" oninput="ModalKPI.onLocChange('${this.esc(key)}', this.value)">${this.esc(e.storageLoc || "")}</textarea>
          </td>
        </tr>`;
    }).join("");

    this.recalcSummary();
  },

  renderEvChips(key, list) {
    return list.map((ev, i) => {
      const thumb = ev.previewUrl ? `<img src="${ev.previewUrl}" alt="mc" />` : (ev.mimeType?.startsWith("image/") ? "🖼️" : "📎");
      const delBtn = this.isLocked ? "" : `<button type="button" onclick="event.stopPropagation();ModalKPI.removeEv('${this.esc(key)}', ${i})" style="border:none;background:none;color:#dc2626;cursor:pointer;font-weight:700">✕</button>`;
      return `<div class="ev-chip" onclick="ModalKPI.previewEv('${this.esc(key)}', ${i})">${thumb}<span>${this.esc(ev.name.slice(0, 10))}</span>${delBtn}</div>`;
    }).join("");
  },

  async previewEv(key, idx) {
    const ev = this.entries[key]?.evidences?.[idx];
    if (!ev) return;
    const url = await window.StorageDual.resolveEvidenceUrl(ev);
    window.App.openEvidenceModal(ev.name, url, ev.mimeType || "");
  },

  setCell(btn, selector, val) {
    const tr = btn.closest("tr");
    const inp = tr.querySelector(selector);
    inp.value = val;
    this.onRowChange(inp);
  },

  openRatio(btn, selector) {
    const tr = btn.closest("tr");
    this.ratioTarget = tr.querySelector(selector);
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
      this.onRowChange(this.ratioTarget);
    }
    document.getElementById("ratio-modal").classList.add("hidden");
  },

  onRowChange(input) {
    const tr = input.closest("tr");
    const key = tr.dataset.key;
    const pts = parseFloat(tr.dataset.pts) || 0;
    const sl = parseFloat(tr.querySelector(".inp-sl").value) || 0;
    const cl = parseFloat(tr.querySelector(".inp-cl").value) || 0;
    const td = parseFloat(tr.querySelector(".inp-td").value) || 0;

    const calc = window.KPICalculator.calcRow(pts, sl, cl, td);
    tr.querySelector(".cell-kpi").innerText = `${calc.kpi.toFixed(2)}%`;
    tr.querySelector(".cell-score").innerText = calc.score.toFixed(2);

    this.entries[key] = this.entries[key] || { evidences: [], storageLoc: tr.querySelector(".inp-loc").value };
    this.entries[key].sl = sl;
    this.entries[key].cl = cl;
    this.entries[key].td = td;
    this.recalcSummary();
  },

  onLocChange(key, val) {
    this.entries[key] = this.entries[key] || { sl: 90, cl: 90, td: 90, evidences: [] };
    this.entries[key].storageLoc = val;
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
        schoolYear: window.APP_CONFIG.SCHOOL_YEAR,
        department: deptName,
        fullName: targetUser.fullName,
        username: targetUser.username,
        periodId: this.currentPeriodId,
        taskCode: key
      });
      this.entries[key].evidences.push(ev);
    }
    document.getElementById(`ev-list-${this.safeId(key)}`).innerHTML = this.renderEvChips(key, this.entries[key].evidences);
    fileInput.value = "";
    window.App.toast("Đã lưu minh chứng!", "success");
  },

  removeEv(key, idx) {
    this.entries[key].evidences.splice(idx, 1);
    document.getElementById(`ev-list-${this.safeId(key)}`).innerHTML = this.renderEvChips(key, this.entries[key].evidences);
  },

  quickFillAll(pct) {
    if (this.isLocked) return;
    this.tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      this.entries[key] = this.entries[key] || { storageLoc: t.storageNote || "", evidences: [] };
      this.entries[key].sl = pct;
      this.entries[key].cl = pct;
      this.entries[key].td = pct;
    });
    this.renderTable();
    this.applyColumnVisibility();
  },

  recalcSummary() {
    document.querySelectorAll("#kpi-14-tbody tr").forEach(tr => {
      const key = tr.dataset.key;
      if (!this.entries[key]) {
        this.entries[key] = {
          sl: parseFloat(tr.querySelector(".inp-sl").value) || 0,
          cl: parseFloat(tr.querySelector(".inp-cl").value) || 0,
          td: parseFloat(tr.querySelector(".inp-td").value) || 0,
          storageLoc: tr.querySelector(".inp-loc").value,
          evidences: []
        };
      }
    });
    const sum = window.KPICalculator.summarizePeriod(this.tasks, this.entries);
    document.getElementById("kpi-modal-axis-bar").innerHTML =
      window.APP_CONFIG.AXES.map(a => `<div class="axis-chip">${a.id}: <b>${sum.byAxis[a.id].toFixed(2)}</b>/${a.maxPoints}đ</div>`).join("");
    document.getElementById("kpi-modal-totals").innerHTML =
      `Tổng Phần B: <span style="color:#059669;font-size:1.05rem">${sum.totalB.toFixed(2)} / 70,00 điểm</span> | Vượt: ${sum.exceedCount}/${sum.totalTasks} việc`;
    return sum;
  },

  async savePeriodKPI() {
    if (this.isLocked) return window.App.toast("Kỳ này đã bị khóa!", "error");
    const sum = this.recalcSummary();
    await window.DataService.savePeriodKPI(window.App.targetUser.id, this.currentPeriodId, {
      entries: this.entries,
      totalB: sum.totalB,
      byAxis: sum.byAxis,
      updatedAt: new Date().toISOString()
    });
    window.App.toast(`Đã lưu KPI (${sum.totalB.toFixed(2)}/70đ)!`, "success");
    window.YearlySummary.render();
  },

  exportPeriodJSON() {
    const sum = this.recalcSummary();
    const blob = new Blob([JSON.stringify({
      user: window.App.targetUser.username,
      periodId: this.currentPeriodId,
      summary: sum,
      entries: this.entries
    }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `KPI_${window.App.targetUser.username}_${this.currentPeriodId}.json`;
    a.click();
  },

  safeId(str) { return String(str).replace(/[^a-zA-Z0-9_-]/g, "_"); },
  esc(str) { return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
};
