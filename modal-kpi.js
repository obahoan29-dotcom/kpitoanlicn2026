window.ModalKPI = {
  currentPeriodId: null,
  tasks: [],
  entries: {},
  isLocked: false,

  initDropdown() {
    const btn = document.getElementById("btn-kpi-dropdown");
    const menu = document.getElementById("kpi-period-dropdown");

    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await this.renderDropdownMenu();
      menu.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
      if (!menu.contains(e.target) && e.target !== btn) {
        menu.classList.add("hidden");
      }
    });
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
    document.getElementById("kpi-period-dropdown").classList.add("hidden");
    this.currentPeriodId = periodId;
    const periodObj = window.APP_CONFIG.PERIODS.find(p => p.id === periodId);
    const targetUser = window.App.targetUser;
    const locks = await window.DataService.getPeriodLocks();
    this.isLocked = Boolean(locks[periodId]) && window.App.currentUser.role !== "admin";

    this.tasks = await window.DataService.getUserTasks(targetUser.id);
    if (!this.tasks.length) {
      window.App.toast("Viên chức này chưa có Danh mục File 1! Hãy nạp File 1 trước.", "error");
      window.App.switchTab("tab-file1");
      return;
    }

    const saved = await window.DataService.getPeriodKPI(targetUser.id, periodId);
    this.entries = saved.entries || {};

    document.getElementById("kpi-modal-title").innerText = `Biểu mẫu 03 — Nhập KPI: ${periodObj.label}`;
    document.getElementById("kpi-modal-subtitle").innerText =
      `Viên chức: ${targetUser.fullName} | ${targetUser.jobTitle || ""} ${this.isLocked ? " [KỲ ĐÃ KHÓA - CHỈ XEM]" : ""}`;

    this.renderTable();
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
          <td class="col-stt">${idx + 1}</td>
          <td class="col-axis">${this.esc(axisName)}</td>
          <td class="col-code">${t.axis} / ${this.esc(t.code)} ${star}</td>
          <td class="col-task">${this.esc(t.task)}</td>
          <td class="col-output">${this.esc(t.output)}</td>
          <td class="col-qty">${this.esc(t.qtyUnit)}</td>
          <td class="col-req">${this.esc(t.qualityProgress)}</td>
          <td class="col-pts">${Number(t.points).toFixed(2)}</td>

          <!-- Cột 9: SL (%) chiếm 20% -->
          <td class="col-pct">
            <input type="number" step="0.01" min="0" max="100" class="pct-input inp-sl" value="${e.sl}" ${dis} oninput="ModalKPI.onRowChange(this)" />
            <div class="preset-mini">
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-sl',90)">Đạt</button>
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-sl',100)">Vượt</button>
            </div>
          </td>

          <!-- Cột 10: CL (%) chiếm 65% -->
          <td class="col-pct">
            <input type="number" step="0.01" min="0" max="100" class="pct-input inp-cl" value="${e.cl}" ${dis} oninput="ModalKPI.onRowChange(this)" />
            <div class="preset-mini">
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-cl',90)">Đạt</button>
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-cl',100)">Vượt</button>
            </div>
          </td>

          <!-- Cột 11: TĐ (%) chiếm 15% -->
          <td class="col-pct">
            <input type="number" step="0.01" min="0" max="100" class="pct-input inp-td" value="${e.td}" ${dis} oninput="ModalKPI.onRowChange(this)" />
            <div class="preset-mini">
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-td',90)">Đạt</button>
              <button type="button" ${dis} onclick="ModalKPI.setCell(this,'.inp-td',100)">Vượt</button>
            </div>
          </td>

          <!-- Cột 12: KPI (%) -->
          <td class="col-kpi cell-kpi">${calc.kpi.toFixed(2)}%</td>

          <!-- Cột 13: Điểm đạt -->
          <td class="col-score cell-score">${calc.score.toFixed(2)}</td>

          <!-- Cột 14a (Trái): Nút upload ảnh/file -->
          <td class="col-ev-up">
            <label class="btn btn-outline btn-sm btn-file ${this.isLocked ? "hidden" : ""}">
              📷 Upload ảnh/file
              <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" hidden onchange="ModalKPI.handleUpload(this, '${this.esc(key)}')" />
            </label>
            <div class="ev-thumb-list" id="ev-list-${this.safeId(key)}">
              ${this.renderEvChips(key, e.evidences || [])}
            </div>
          </td>

          <!-- Cột 14b (Phải): Ô mô tả nơi lưu ở đâu -->
          <td class="col-ev-loc">
            <textarea rows="3" class="inp-loc" ${dis} placeholder="Mô tả nơi lưu trữ minh chứng..." style="width:100%" oninput="ModalKPI.onLocChange('${this.esc(key)}', this.value)">${this.esc(e.storageLoc || "")}</textarea>
          </td>
        </tr>`;
    }).join("");

    this.recalcSummary();
  },

  renderEvChips(key, list) {
    return list.map((ev, i) => {
      const url = ev.cloudinaryUrl || ev.driveUrl || ev.previewUrl || "#";
      const thumb = (ev.previewUrl && ev.previewUrl.startsWith("data:image")) || (ev.cloudinaryUrl && /\.(jpg|jpeg|png|webp)/i.test(ev.cloudinaryUrl))
        ? `<img src="${url}" alt="mc" />` : "📎";
      const driveBadge = ev.driveUrl ? `<a href="${ev.driveUrl}" target="_blank" title="Xem trên Google Drive">☁️Drive</a>` : "";
      const delBtn = this.isLocked ? "" : `<button type="button" onclick="ModalKPI.removeEv('${this.esc(key)}', ${i})" style="border:none;background:none;color:#dc2626;cursor:pointer">✕</button>`;
      return `<div class="ev-chip">${thumb}<a href="${url}" target="_blank">${this.esc(ev.name.slice(0, 14))}</a>${driveBadge}${delBtn}</div>`;
    }).join("");
  },

  setCell(btn, selector, val) {
    const tr = btn.closest("tr");
    const inp = tr.querySelector(selector);
    inp.value = val;
    this.onRowChange(inp);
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

    window.App.toast("Đang nén & tải minh chứng lên Cloudinary + Google Drive...", "");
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
    window.App.toast("Tải minh chứng hoàn tất!", "success");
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
  },

  recalcSummary() {
    // Đảm bảo entries chứa mọi dòng đang hiển thị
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
      window.APP_CONFIG.AXES.map(a => `<div class="axis-chip">${a.id}: <b>${sum.byAxis[a.id].toFixed(2)}</b> / ${a.maxPoints}đ</div>`).join("");
    document.getElementById("kpi-modal-totals").innerHTML =
      `Tổng điểm Phần B (Nhiệm vụ): <span style="color:#059669;font-size:1.15rem">${sum.totalB.toFixed(2)} / 70,00 điểm</span> &nbsp;|&nbsp; Số công việc đạt mức Vượt: ${sum.exceedCount}/${sum.totalTasks}`;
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
    window.App.toast(`Đã lưu KPI kỳ này (${sum.totalB.toFixed(2)}/70đ)!`, "success");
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