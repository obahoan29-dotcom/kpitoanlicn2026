window.CommonCriteria = {
  ITEMS: [
    // Nhóm 1 (A1) - 10,00 điểm
    { group: "A1", code: "1.a", title: "Chủ trương, pháp luật (Chấp hành đường lối, chủ trương, chính sách, pháp luật)", max: 1.0 },
    { group: "A1", code: "1.b", title: "Lập trường, đạo đức, lối sống lành mạnh", max: 1.0 },
    { group: "A1", code: "1.c", title: "Đạo đức nghề nghiệp; trung thực, khách quan, công bằng", max: 1.0 },
    { group: "A1", code: "1.d", title: "Phòng, chống tiêu cực, tham nhũng, lãng phí, vụ lợi", max: 1.0 },
    { group: "A1", code: "1.đ", title: "Đoàn kết, hợp tác trong công tác, xây dựng môi trường chuyên nghiệp", max: 1.0 },
    { group: "A1", code: "1.e", title: "Tinh thần tự phê bình và phê bình, chủ động khắc phục khuyết điểm", max: 1.0 },
    { group: "A1", code: "1.g", title: "Chấp hành sự phân công của tổ chức, thực hiện đầy đủ chức trách", max: 1.0 },
    { group: "A1", code: "1.h", title: "Thực hiện quy chế, nội quy cơ quan, đơn vị", max: 1.0 },
    { group: "A1", code: "1.i", title: "Kê khai và công khai tài sản, thu nhập theo quy định (khi thuộc diện)", max: 1.0 },
    { group: "A1", code: "1.k", title: "Báo cáo đầy đủ, trung thực, chính xác, khách quan với cấp trên", max: 1.0 },
    // Nhóm 2 (A2) - 15,00 điểm
    { group: "A2", code: "2a.1", title: "Kiến thức chuyên sâu, quy định pháp luật, quy trình nghiệp vụ", max: 2.0 },
    { group: "A2", code: "2a.2", title: "Thường xuyên cập nhật kiến thức mới, nghiên cứu, vận dụng sáng tạo", max: 2.0 },
    { group: "A2", code: "2a.3", title: "Kỹ năng làm việc độc lập, làm việc nhóm, sử dụng thành thạo CNTT", max: 1.0 },
    { group: "A2", code: "2b.1", title: "Khả năng thực hiện nhiệm vụ thường xuyên theo kế hoạch định kỳ", max: 1.5 },
    { group: "A2", code: "2b.2", title: "Khả năng xử lý nhiệm vụ đột xuất, phản ứng nhanh, chính xác", max: 1.5 },
    { group: "A2", code: "2c.1", title: "Tinh thần chủ động, trách nhiệm trong nghiên cứu, đề xuất, tham mưu", max: 1.5 },
    { group: "A2", code: "2c.2", title: "Tích cực ứng dụng công nghệ mới, cầu thị, phối hợp tốt", max: 1.5 },
    { group: "A2", code: "2d.1", title: "Thái độ phục vụ chuẩn mực, công bằng, minh bạch", max: 2.0 },
    { group: "A2", code: "2d.2", title: "Tinh thần hợp tác, phối hợp tốt với đồng nghiệp và đơn vị liên quan", max: 2.0 },
    // Nhóm 3 (A3) - 5,00 điểm
    { group: "A3", code: "3.a", title: "Có sản phẩm, giải pháp đột phá, sáng tạo đem lại hiệu quả thiết thực", max: 2.0 },
    { group: "A3", code: "3.b", title: "Chịu trách nhiệm trước kết quả công việc, chủ động khắc phục sai sót", max: 2.0 },
    { group: "A3", code: "3.c", title: "Chủ động đưa ra quyết định trong thẩm quyền, tiên phong nhiệm vụ mới", max: 1.0 }
  ],

  currentPeriodId: null,
  _autoSaveTimer: null,
  _dirty: false,
  _unloadBound: false,
  data: {
    self: {}, dept: {}, principal: {},
    deptApproved: false, principalApproved: false,
    deptRowLocks: {}, prinRowLocks: {},
    reason: ""
  },

  init() {
    this.currentPeriodId = this.currentPeriodId || window.APP_CONFIG.getCurrentQuarterInfo().periodId;
    const sel = document.getElementById("common-period-select");
    if (!sel) return;
    sel.innerHTML = window.APP_CONFIG.PERIODS.map(p => `<option value="${p.id}">${p.label}</option>`).join("");
    sel.value = this.currentPeriodId;
    sel.addEventListener("change", async (e) => {
      await this.flushAutoSave();
      this.currentPeriodId = e.target.value;
      this.load();
    });
    if (!this._unloadBound) {
      this._unloadBound = true;
      window.addEventListener("beforeunload", () => this.flushAutoSave());
    }
  },

  setAutoSaveLabel(txt) {
    const el = document.getElementById("cc-autosave-status");
    if (el) el.innerText = txt;
  },

  scheduleAutoSave() {
    this._dirty = true;
    this.setAutoSaveLabel("⏳ Đang lưu...");
    if (this._autoSaveTimer) clearTimeout(this._autoSaveTimer);
    this._autoSaveTimer = setTimeout(() => {
      this._autoSaveTimer = null;
      this.persistData(false);
    }, 450);
  },

  async flushAutoSave() {
    if (this._autoSaveTimer) {
      clearTimeout(this._autoSaveTimer);
      this._autoSaveTimer = null;
    }
    if (this._dirty) {
      await this.persistData(false);
    }
  },

  async persistData(showToast = false) {
    if (!window.App?.targetUser || !this.currentPeriodId) return;
    this.collectInputs();
    await window.DataService.saveCommonCriteria(window.App.targetUser.id, this.currentPeriodId, this.data);
    this._dirty = false;
    this.setAutoSaveLabel("✅ Đã tự động lưu");
    if (showToast) {
      this.render();
      window.App.refreshChoiceScores();
      window.App.toast("✅ Đã lưu", "success");
      if (window.YearlySummary && !document.getElementById("yearly-modal").classList.contains("hidden")) {
        window.YearlySummary.render();
      }
    }
  },

  async load() {
    if (!window.App.targetUser) return;
    this.currentPeriodId = this.currentPeriodId || window.APP_CONFIG.getCurrentQuarterInfo().periodId;
    this.data = await window.DataService.getCommonCriteria(window.App.targetUser.id, this.currentPeriodId);
    this.data.self = this.data.self || {};
    this.data.dept = this.data.dept || {};
    this.data.principal = this.data.principal || {};
    this.data.deptRowLocks = this.data.deptRowLocks || {};
    this.data.prinRowLocks = this.data.prinRowLocks || {};
    this._dirty = false;
    this.setAutoSaveLabel("☁️ Tự động lưu");
    const sel = document.getElementById("common-period-select");
    if (sel) sel.value = this.currentPeriodId;
    this.render();
  },

  isRowDeptLocked(code) {
    return Boolean(this.data.deptApproved || (this.data.deptRowLocks && this.data.deptRowLocks[code]));
  },

  isRowPrinLocked(code) {
    return Boolean(this.data.principalApproved || (this.data.prinRowLocks && this.data.prinRowLocks[code]));
  },

  fillMaxSelf() {
    const role = window.App.currentUser.role;
    const isAdmin = (role === "admin");
    let skipped = 0;
    this.ITEMS.forEach(it => {
      if (!isAdmin && (this.isRowDeptLocked(it.code) || this.isRowPrinLocked(it.code))) {
        skipped++;
        return;
      }
      this.data.self[it.code] = it.max;
    });
    this.render();
    this.scheduleAutoSave();
    if (skipped > 0) window.App.toast(`Đã điền tối đa các dòng đang mở (bỏ qua ${skipped} dòng đã khóa 🔒).`, "");
  },

  getVal(col, code, max) {
    const v = (this.data[col] || {})[code];
    return (v !== undefined && v !== null && v !== "") ? Number(v) : max;
  },

  sumGroup(col, grp) {
    return window.KPICalculator.round2(
      this.ITEMS.filter(i => i.group === grp).reduce((acc, it) => acc + this.getVal(col, it.code, it.max), 0)
    );
  },

  onCellInput(inp) {
    const col = inp.dataset.col;
    const code = inp.dataset.code;
    const max = parseFloat(inp.max) || 0;
    let val = parseFloat(inp.value);
    if (isNaN(val)) val = 0;
    if (val < 0) val = 0;
    if (val > max) { val = max; inp.value = max; }
    this.data[col] = this.data[col] || {};
    this.data[col][code] = val;
    this.updateTotalsOnly();
    this.scheduleAutoSave();
  },

  updateTotalsOnly() {
    ["A1", "A2", "A3"].forEach(grp => {
      ["self", "dept", "principal"].forEach(col => {
        const el = document.getElementById(`cc-sum-${grp}-${col}`);
        if (el) el.innerText = this.sumGroup(col, grp).toFixed(2);
      });
    });

    ["self", "dept", "principal"].forEach(col => {
      const tot = window.KPICalculator.round2(
        this.sumGroup(col, "A1") + this.sumGroup(col, "A2") + this.sumGroup(col, "A3")
      );
      const totEl = document.getElementById(`cc-total-${col}`);
      if (totEl) totEl.innerText = tot.toFixed(2);
      const chipEl = document.getElementById(`cc-chip-${col}`);
      if (chipEl) chipEl.innerText = tot.toFixed(2);
    });
  },

  collectInputs() {
    document.querySelectorAll(".cc-full-inp").forEach(inp => {
      const col = inp.dataset.col;
      const code = inp.dataset.code;
      this.data[col] = this.data[col] || {};
      this.data[col][code] = parseFloat(inp.value) || 0;
    });
    const rEl = document.getElementById("cc-reason");
    if (rEl) this.data.reason = rEl.value || "";
  },

  async toggleRowLock(code, level) {
    const role = window.App.currentUser.role;
    if (level === "dept" && role !== "dept_head" && role !== "admin") return;
    if (level === "principal" && role !== "admin") return;
    if (level === "dept" && this.isRowPrinLocked(code) && role !== "admin") {
      return window.App.toast("Dòng này Hiệu trưởng đã khóa, Tổ không thể mở!", "error");
    }

    this.collectInputs();
    this.data.deptRowLocks = this.data.deptRowLocks || {};
    this.data.prinRowLocks = this.data.prinRowLocks || {};

    if (level === "dept") {
      const curLocked = this.isRowDeptLocked(code);
      if (curLocked && this.data.deptApproved) {
        this.data.deptApproved = false;
        this.ITEMS.forEach(it => { this.data.deptRowLocks[it.code] = (it.code !== code); });
      } else {
        this.data.deptRowLocks[code] = !curLocked;
      }
    } else {
      const curLocked = this.isRowPrinLocked(code);
      if (curLocked && this.data.principalApproved) {
        this.data.principalApproved = false;
        this.ITEMS.forEach(it => { this.data.prinRowLocks[it.code] = (it.code !== code); });
      } else {
        this.data.prinRowLocks[code] = !curLocked;
      }
    }

    await window.DataService.saveCommonCriteria(window.App.targetUser.id, this.currentPeriodId, this.data);
    this._dirty = false;
    this.render();
    window.App.refreshChoiceScores();
  },

  async toggleDeptApproval() {
    const role = window.App.currentUser.role;
    if (role !== "dept_head" && role !== "admin") return;
    if (this.data.principalApproved && role !== "admin") {
      return window.App.toast("Hiệu trưởng đã duyệt toàn trường, Tổ không thể mở khóa!", "error");
    }
    this.collectInputs();
    this.ITEMS.forEach(it => {
      this.data.self[it.code] = this.getVal("self", it.code, it.max);
      this.data.dept[it.code] = this.getVal("dept", it.code, it.max);
    });

    const nextState = !this.data.deptApproved;
    this.data.deptApproved = nextState;
    this.data.deptApprovedBy = nextState ? window.App.currentUser.fullName : "";
    this.data.deptApprovedAt = nextState ? new Date().toISOString() : "";
    this.data.deptRowLocks = {};
    this.ITEMS.forEach(it => { this.data.deptRowLocks[it.code] = nextState; });

    await window.DataService.saveCommonCriteria(window.App.targetUser.id, this.currentPeriodId, this.data);
    this._dirty = false;
    this.render();
    window.App.refreshChoiceScores();
    window.App.toast(nextState ? "🔒 Tổ đã duyệt & khóa cột Tổ!" : "🔓 Đã mở khóa cột Tổ!", "success");
  },

  async togglePrincipalApproval() {
    if (window.App.currentUser.role !== "admin") return;
    this.collectInputs();
    this.ITEMS.forEach(it => {
      this.data.self[it.code] = this.getVal("self", it.code, it.max);
      this.data.dept[it.code] = this.getVal("dept", it.code, it.max);
      this.data.principal[it.code] = this.getVal("principal", it.code, it.max);
    });

    const nextState = !this.data.principalApproved;
    this.data.principalApproved = nextState;
    this.data.principalApprovedBy = nextState ? window.App.currentUser.fullName : "";
    this.data.principalApprovedAt = nextState ? new Date().toISOString() : "";
    this.data.prinRowLocks = {};
    this.ITEMS.forEach(it => { this.data.prinRowLocks[it.code] = nextState; });

    await window.DataService.saveCommonCriteria(window.App.targetUser.id, this.currentPeriodId, this.data);
    this._dirty = false;
    this.render();
    window.App.refreshChoiceScores();
    window.App.toast(nextState ? "🔒 Hiệu trưởng đã duyệt & khóa!" : "🔓 Đã mở khóa cột Hiệu trưởng!", "success");
  },

  render() {
    const role = window.App.currentUser.role;
    const isAdmin = (role === "admin");
    const isReviewer = (role === "admin" || role === "dept_head");
    const isSelf = window.App.currentUser.id === window.App.targetUser.id;
    const deptApp = Boolean(this.data.deptApproved);
    const prinApp = Boolean(this.data.principalApproved);

    const groups = [
      { id: "A1", label: "Cộng nhóm 1 (Tiêu chí chính trị, đạo đức, lối sống, kỷ luật)", max: 10 },
      { id: "A2", label: "Cộng nhóm 2 (Kiến thức, kỹ năng, năng lực thực hiện nhiệm vụ)", max: 15 },
      { id: "A3", label: "Cộng nhóm 3 (Sáng tạo, đột phá, chịu trách nhiệm)", max: 5 }
    ];

    let rowsHtml = "";
    groups.forEach(grp => {
      const grpItems = this.ITEMS.filter(i => i.group === grp.id);
      grpItems.forEach(it => {
        const s = this.getVal("self", it.code, it.max);
        const d = this.getVal("dept", it.code, it.max);
        const p = this.getVal("principal", it.code, it.max);

        const rowDeptLocked = this.isRowDeptLocked(it.code);
        const rowPrinLocked = this.isRowPrinLocked(it.code);
        const anyRowLocked = rowDeptLocked || rowPrinLocked;

        const canSelf = isAdmin || (isSelf && !anyRowLocked);
        const canDept = isAdmin || ((role === "dept_head" || isSelf) && !anyRowLocked);
        const canPrin = isAdmin || (isSelf && !rowPrinLocked);

        const deptLockCtrl = (role === "dept_head" || isAdmin)
          ? `<button type="button" class="cc-lock-btn" title="${rowDeptLocked ? "Bấm để bỏ duyệt" : "Bấm để duyệt & khóa dòng này"}" onclick="CommonCriteria.toggleRowLock('${it.code}', 'dept')">${rowDeptLocked ? `<span class="green-lock-badge">🔒</span>` : "🔓"}</button>`
          : (rowDeptLocked ? `<span class="green-lock-badge" title="Tổ đã duyệt">🔒</span>` : "");

        const prinLockCtrl = isAdmin
          ? `<button type="button" class="cc-lock-btn" title="${rowPrinLocked ? "Bấm để bỏ duyệt" : "Bấm để HT duyệt & khóa dòng này"}" onclick="CommonCriteria.toggleRowLock('${it.code}', 'principal')">${rowPrinLocked ? `<span class="green-lock-badge">🔒</span>` : "🔓"}</button>`
          : (rowPrinLocked ? `<span class="green-lock-badge" title="Hiệu trưởng đã duyệt">🔒</span>` : "");

        const selfLockMark = (!isAdmin && anyRowLocked)
          ? `<span class="green-lock-badge" title="Đã khóa duyệt">🔒</span>`
          : "";

        rowsHtml += `
          <tr>
            <td class="text-center"><b>${it.code}</b></td>
            <td>${it.title}</td>
            <td class="text-center"><b>${it.max.toFixed(2)}</b></td>
            <td class="cc-score-td">
              <div class="cc-cell-wrap ${!isAdmin && anyRowLocked ? "cc-locked-green" : ""}">
                <input type="number" step="0.25" min="0" max="${it.max}" class="cc-full-inp" data-col="self" data-code="${it.code}" value="${s.toFixed(2)}" ${canSelf ? "" : "disabled"} oninput="CommonCriteria.onCellInput(this)" />
                ${selfLockMark}
              </div>
            </td>
            <td class="cc-score-td">
              <div class="cc-cell-wrap ${rowDeptLocked ? "cc-locked-green" : ""}">
                <input type="number" step="0.25" min="0" max="${it.max}" class="cc-full-inp" data-col="dept" data-code="${it.code}" value="${d.toFixed(2)}" ${canDept ? "" : "disabled"} oninput="CommonCriteria.onCellInput(this)" />
                ${deptLockCtrl}
              </div>
            </td>
            <td class="cc-score-td">
              <div class="cc-cell-wrap ${rowPrinLocked ? "cc-locked-green" : ""}">
                <input type="number" step="0.25" min="0" max="${it.max}" class="cc-full-inp" data-col="principal" data-code="${it.code}" value="${p.toFixed(2)}" ${canPrin ? "" : "disabled"} oninput="CommonCriteria.onCellInput(this)" />
                ${prinLockCtrl}
              </div>
            </td>
          </tr>`;
      });

      rowsHtml += `
        <tr class="cc-group-row">
          <td class="text-center">${grp.id}</td>
          <td>${grp.label}</td>
          <td class="text-center">${grp.max.toFixed(2)}</td>
          <td class="text-center" id="cc-sum-${grp.id}-self">${this.sumGroup("self", grp.id).toFixed(2)}</td>
          <td class="text-center" id="cc-sum-${grp.id}-dept">${this.sumGroup("dept", grp.id).toFixed(2)} ${deptApp ? "🔒" : ""}</td>
          <td class="text-center" id="cc-sum-${grp.id}-principal">${this.sumGroup("principal", grp.id).toFixed(2)} ${prinApp ? "🔒" : ""}</td>
        </tr>`;
    });

    const totalSelf = this.sumGroup("self", "A1") + this.sumGroup("self", "A2") + this.sumGroup("self", "A3");
    const totalDept = this.sumGroup("dept", "A1") + this.sumGroup("dept", "A2") + this.sumGroup("dept", "A3");
    const totalPrin = this.sumGroup("principal", "A1") + this.sumGroup("principal", "A2") + this.sumGroup("principal", "A3");

    const deptApproveBtn = (role === "dept_head" || isAdmin)
      ? `<div style="margin-top:4px"><button type="button" class="btn btn-xs ${deptApp ? "btn-outline" : "btn-success"}" onclick="CommonCriteria.toggleDeptApproval()">${deptApp ? "🔓 Bỏ duyệt cột Tổ" : "✅ Duyệt cột Tổ"}</button></div>`
      : "";
    const prinApproveBtn = isAdmin
      ? `<div style="margin-top:4px"><button type="button" class="btn btn-xs ${prinApp ? "btn-outline" : "btn-success"}" onclick="CommonCriteria.togglePrincipalApproval()">${prinApp ? "🔓 Bỏ duyệt (HT)" : "✅ Duyệt (HT)"}</button></div>`
      : "";

    const u = window.App.targetUser;
    const pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === this.currentPeriodId)?.label || this.currentPeriodId;

    const statusPills = isReviewer
      ? `<div class="btn-group">
           ${deptApp ? `<span class="green-lock-pill">🔒 Tổ đã duyệt (${this.data.deptApprovedBy || "Tổ trưởng"})</span>` : `<span class="pill">⏳ Tổ chưa duyệt</span>`}
           ${prinApp ? `<span class="green-lock-pill">🔒 HT đã duyệt</span>` : `<span class="pill">⏳ HT chưa duyệt</span>`}
         </div>`
      : `<div class="btn-group">
           ${deptApp ? `<span class="green-lock-pill">🔒 Tổ đã duyệt</span>` : ""}
           ${prinApp ? `<span class="green-lock-pill">🔒 HT đã duyệt</span>` : ""}
         </div>`;

    document.getElementById("common-criteria-container").innerHTML = `
      <div class="admin-card" style="margin-bottom:10px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <div>
          <b>CHẤM ĐIỂM TIÊU CHÍ CHUNG 30 ĐIỂM (Biểu mẫu 07 — Phụ lục 5)</b><br/>
          <span class="muted">Họ và tên: <b>${u.fullName}</b> (${u.jobTitle || "Giáo viên"}) • Kỳ: <b>${pLabel}</b> • <i>(Tự động lưu khi nhập hoặc đóng cửa sổ)</i></span>
        </div>
        ${statusPills}
      </div>

      <div class="axis-badges">
        <div class="axis-chip">Tự chấm: <b id="cc-chip-self">${totalSelf.toFixed(2)}</b>/30</div>
        <div class="axis-chip">Tổ đề xuất: <b id="cc-chip-dept">${totalDept.toFixed(2)}</b>/30</div>
        <div class="axis-chip ok">Hiệu trưởng: <b id="cc-chip-principal">${totalPrin.toFixed(2)}</b>/30</div>
      </div>

      <div class="table-scroll">
        <table class="kpi-table cc-table">
          <thead>
            <tr>
              <th style="width:65px">Mã</th>
              <th>Tiêu chí (Đầy đủ nội dung Biểu mẫu 07)</th>
              <th style="width:82px">Tối đa</th>
              <th style="width:125px">Tự chấm</th>
              <th style="width:180px">Tổ (Đơn vị cấu thành)${deptApproveBtn}</th>
              <th style="width:180px">Hiệu trưởng${prinApproveBtn}</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr class="cc-total-row">
              <td class="text-center">A1+A2+A3</td>
              <td>TỔNG ĐIỂM TIÊU CHÍ CHUNG (Chuyển vào Biểu mẫu 01, 03, 04)</td>
              <td class="text-center">30.00</td>
              <td class="text-center" id="cc-total-self">${totalSelf.toFixed(2)}</td>
              <td class="text-center" id="cc-total-dept">${totalDept.toFixed(2)} ${deptApp ? "🔒" : ""}</td>
              <td class="text-center" id="cc-total-principal">${totalPrin.toFixed(2)} ${prinApp ? "🔒" : ""}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style="margin-top:10px">
        <label><b>Căn cứ giải trình khi chấm dưới mức cao nhất:</b></label>
        <textarea id="cc-reason" rows="2" style="width:100%;margin-top:4px" oninput="CommonCriteria.scheduleAutoSave()">${this.data.reason || ""}</textarea>
      </div>`;
  },

  async save() {
    if (this._autoSaveTimer) {
      clearTimeout(this._autoSaveTimer);
      this._autoSaveTimer = null;
    }
    await this.persistData(true);
  }
};
