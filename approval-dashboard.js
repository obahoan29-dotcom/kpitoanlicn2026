window.ApprovalDashboard = {
  filterDeptId: "ALL",
  filterPeriodId: "Q1_T9_10_11_2026",

  async render() {
    const cur = window.App.currentUser;
    if (!cur || (cur.role !== "admin" && cur.role !== "dept_head")) return;

    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    if (!window.APP_CONFIG.PERIODS.some(p => p.id === this.filterPeriodId)) {
      this.filterPeriodId = window.APP_CONFIG.PERIODS[0].id;
    }

    const isSchoolWide = (cur.role === "admin");
    if (!isSchoolWide) this.filterDeptId = cur.departmentId;

    document.getElementById("approval-modal-title").innerText = isSchoolWide
      ? "✅ Bảng Phê duyệt Toàn trường (Hiệu trưởng / Admin)"
      : `✅ Bảng Phê duyệt trong Tổ (${depts.find(d => d.id === cur.departmentId)?.name || ""})`;

    const targetUsers = isSchoolWide
      ? (this.filterDeptId === "ALL" ? users : users.filter(u => u.departmentId === this.filterDeptId))
      : users.filter(u => u.departmentId === cur.departmentId);

    let rowsHtml = "";
    let cntDeptOk = 0, cntPrinOk = 0;

    for (let i = 0; i < targetUsers.length; i++) {
      const u = targetUsers[i];
      const dName = depts.find(d => d.id === u.departmentId)?.name || "";
      const cc = await window.DataService.getCommonCriteria(u.id, this.filterPeriodId);
      const tasks = await window.DataService.getUserTasks(u.id);
      const kpi = await window.DataService.getPeriodKPI(u.id, this.filterPeriodId);
      const sumB = window.KPICalculator.summarizePeriod(tasks, kpi.entries || {});
      const aSelf = window.YearlySummary.calcCommonTotal(cc, "self", "self", "self");
      const aDept = window.YearlySummary.calcCommonTotal(cc, "dept", "dept", "dept");
      const aPrin = window.YearlySummary.calcCommonTotal(cc, "principal", "principal", "principal");

      if (cc.deptApproved) cntDeptOk++;
      if (cc.principalApproved) cntPrinOk++;

      rowsHtml += `
        <tr>
          <td class="text-center">${i + 1}</td>
          <td><b>${u.fullName}</b><div class="muted" style="font-size:0.8rem">${u.jobTitle || "Giáo viên"} • ${u.username}</div></td>
          <td>${dName}</td>
          <td class="text-center">${aSelf.toFixed(2)} / ${aDept.toFixed(2)} / ${aPrin.toFixed(2)}</td>
          <td class="text-center">${cc.deptApproved ? `<span class="pill pill-open">✅ Đã duyệt</span>` : `<span class="pill">⏳ Chờ tổ</span>`}</td>
          <td class="text-center">${cc.principalApproved ? `<span class="pill pill-open">✅ Đã duyệt</span>` : `<span class="pill">⏳ Chờ HT</span>`}</td>
          <td class="text-center">
            <b>${sumB.totalB.toFixed(2)}</b> / ${sumB.totalBDept.toFixed(2)} / ${sumB.totalBPrin.toFixed(2)}
            <div class="muted" style="font-size:0.78rem">${kpi.principalApproved ? "✅ HT duyệt 70đ" : kpi.deptApproved ? "✅ Tổ duyệt 70đ" : "⏳ Chưa duyệt 70đ"}</div>
          </td>
          <td>
            <div class="btn-group">
              <button class="btn btn-glass-blue btn-xs" onclick="ApprovalDashboard.openUserCommon('${u.id}')">📋 BM 07 (30đ)</button>
              <button class="btn btn-glass-cyan btn-xs" onclick="ApprovalDashboard.openUserKpi('${u.id}')">📝 KPI (70đ)</button>
              ${!cc.deptApproved && (cur.role === "dept_head" || isSchoolWide)
                ? `<button class="btn btn-glass-emerald btn-xs" onclick="ApprovalDashboard.quickApproveCommon('${u.id}','dept')">✅ Tổ duyệt 30đ</button>` : ""}
              ${!cc.principalApproved && isSchoolWide
                ? `<button class="btn btn-glass-emerald btn-xs" onclick="ApprovalDashboard.quickApproveCommon('${u.id}','principal')">✅ HT duyệt 30đ</button>` : ""}
            </div>
          </td>
        </tr>`;
    }

    const deptOptions = `<option value="ALL">🏫 Toàn trường (${users.length} người)</option>` +
      depts.map(d => `<option value="${d.id}" ${this.filterDeptId === d.id ? "selected" : ""}>${d.name}</option>`).join("");
    const periodOptions = window.APP_CONFIG.PERIODS.map(p =>
      `<option value="${p.id}" ${this.filterPeriodId === p.id ? "selected" : ""}>${p.label}</option>`
    ).join("");

    document.getElementById("approval-dashboard-container").innerHTML = `
      <div class="admin-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px">
        <div class="btn-group">
          ${isSchoolWide ? `<label><b>Lọc Tổ:</b> <select id="apv-dept-sel" class="select-compact" onchange="ApprovalDashboard.onFilterChange()">${deptOptions}</select></label>` : ""}
          <label><b>Quý đánh giá:</b> <select id="apv-period-sel" class="select-compact" onchange="ApprovalDashboard.onFilterChange()">${periodOptions}</select></label>
        </div>
        <div class="btn-group">
          <div class="axis-chip">Tổ đã duyệt: <b>${cntDeptOk}/${targetUsers.length}</b></div>
          <div class="axis-chip ok">Hiệu trưởng đã duyệt: <b>${cntPrinOk}/${targetUsers.length}</b></div>
          ${(cur.role === "dept_head" || isSchoolWide) ? `<button class="btn btn-glass-emerald btn-xs" onclick="ApprovalDashboard.bulkApprove('dept')">⚡ Duyệt nhanh tất cả Tổ (30đ)</button>` : ""}
          ${isSchoolWide ? `<button class="btn btn-glass-blue btn-xs" onclick="ApprovalDashboard.bulkApprove('principal')">⚡ HT duyệt tất cả danh sách (30đ)</button>` : ""}
        </div>
      </div>

      <div class="table-scroll">
        <table class="kpi-table">
          <thead>
            <tr>
              <th style="width:48px">STT</th>
              <th>Giáo viên / Chức danh</th>
              <th>Tổ chuyên môn</th>
              <th>Điểm A (Tự / Tổ / HT)</th>
              <th>Trạng thái Tổ</th>
              <th>Trạng thái HT</th>
              <th>Điểm B (Tự / Tổ / HT)</th>
              <th style="width:330px">Thao tác kiểm tra &amp; Phê duyệt</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || `<tr><td colspan="8" class="text-center">Không có thành viên nào trong bộ lọc này.</td></tr>`}
          </tbody>
        </table>
      </div>`;
  },

  onFilterChange() {
    const dSel = document.getElementById("apv-dept-sel");
    const pSel = document.getElementById("apv-period-sel");
    if (dSel) this.filterDeptId = dSel.value;
    if (pSel) this.filterPeriodId = pSel.value;
    this.render();
  },

  async exportCurrentFilterZip() {
    const cur = window.App.currentUser;
    if (!cur) return;
    if (cur.role === "admin" && this.filterDeptId === "ALL") {
      await window.ExportWordND233.exportBatchZip("school", null, this.filterPeriodId);
    } else {
      const deptId = cur.role === "admin" ? this.filterDeptId : cur.departmentId;
      await window.ExportWordND233.exportBatchZip("dept", deptId, this.filterPeriodId);
    }
  },

  async openUserCommon(userId) {
    const users = await window.DataService.getUsers();
    const u = users.find(x => x.id === userId);
    if (!u) return;
    await window.App.switchTargetUser(u);
    window.CommonCriteria.currentPeriodId = this.filterPeriodId;
    const ccSel = document.getElementById("common-period-select");
    if (ccSel) ccSel.value = this.filterPeriodId;
    await window.App.openSubModal("common-modal");
  },

  async openUserKpi(userId) {
    const users = await window.DataService.getUsers();
    const u = users.find(x => x.id === userId);
    if (!u) return;
    await window.App.switchTargetUser(u);
    await window.ModalKPI.open(this.filterPeriodId);
  },

  async quickApproveCommon(userId, level) {
    const cur = window.App.currentUser;
    const cc = await window.DataService.getCommonCriteria(userId, this.filterPeriodId);
    cc.self = cc.self || {};
    cc.dept = cc.dept || {};
    cc.principal = cc.principal || {};

    window.CommonCriteria.ITEMS.forEach(it => {
      if (cc.self[it.code] === undefined) cc.self[it.code] = it.max;
      if (cc.dept[it.code] === undefined) cc.dept[it.code] = it.max;
      if (cc.principal[it.code] === undefined) cc.principal[it.code] = it.max;
    });

    if (level === "dept") {
      cc.deptApproved = true;
      cc.deptApprovedBy = cur.fullName;
      cc.deptApprovedAt = new Date().toISOString();
    } else if (level === "principal") {
      cc.principalApproved = true;
      cc.principalApprovedBy = cur.fullName;
      cc.principalApprovedAt = new Date().toISOString();
    }

    await window.DataService.saveCommonCriteria(userId, this.filterPeriodId, cc);
    window.App.toast("Đã duyệt nhanh Biểu mẫu 07!", "success");
    await this.render();
    window.App.refreshChoiceScores();
  },

  async bulkApprove(level) {
    const cur = window.App.currentUser;
    const isSchoolWide = (cur.role === "admin");
    if (level === "principal" && !isSchoolWide) return;
    if (!confirm(`Xác nhận duyệt nhanh toàn bộ danh sách đang lọc (${level === "dept" ? "cấp Tổ" : "cấp Hiệu trưởng"})?`)) return;

    const users = await window.DataService.getUsers();
    const targetUsers = isSchoolWide
      ? (this.filterDeptId === "ALL" ? users : users.filter(u => u.departmentId === this.filterDeptId))
      : users.filter(u => u.departmentId === cur.departmentId);

    for (const u of targetUsers) {
      const cc = await window.DataService.getCommonCriteria(u.id, this.filterPeriodId);
      cc.self = cc.self || {};
      cc.dept = cc.dept || {};
      cc.principal = cc.principal || {};
      window.CommonCriteria.ITEMS.forEach(it => {
        if (cc.self[it.code] === undefined) cc.self[it.code] = it.max;
        if (cc.dept[it.code] === undefined) cc.dept[it.code] = it.max;
        if (cc.principal[it.code] === undefined) cc.principal[it.code] = it.max;
      });
      if (level === "dept" && !cc.deptApproved) {
        cc.deptApproved = true;
        cc.deptApprovedBy = cur.fullName;
        cc.deptApprovedAt = new Date().toISOString();
      }
      if (level === "principal" && !cc.principalApproved) {
        cc.principalApproved = true;
        cc.principalApprovedBy = cur.fullName;
        cc.principalApprovedAt = new Date().toISOString();
      }
      await window.DataService.saveCommonCriteria(u.id, this.filterPeriodId, cc);
    }

    window.App.toast(`Đã duyệt xong ${targetUsers.length} hồ sơ!`, "success");
    await this.render();
    window.App.refreshChoiceScores();
  }
};
