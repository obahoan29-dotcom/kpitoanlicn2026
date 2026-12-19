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

    const isSchoolAdmin = (cur.role === "admin");
    if (!isSchoolAdmin) this.filterDeptId = cur.departmentId;

    const activeDept = depts.find(d => d.id === this.filterDeptId);
    // Đặt tên Modal chuẩn theo yêu cầu: TOÀN TRƯỜNG hoặc TỔ ...
    const modalTitle = (isSchoolAdmin && this.filterDeptId === "ALL")
      ? "TOÀN TRƯỜNG"
      : `TỔ ${(activeDept?.name || this.filterDeptId).toUpperCase()}`;
    document.getElementById("approval-modal-title").innerText = modalTitle;

    const targetUsers = (isSchoolAdmin && this.filterDeptId === "ALL")
      ? users
      : users.filter(u => u.departmentId === this.filterDeptId);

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

      const deptApproved = Boolean(cc.deptApproved || kpi.deptApproved);
      const prinApproved = Boolean(cc.principalApproved || kpi.principalApproved);

      if (deptApproved) cntDeptOk++;
      if (prinApproved) cntPrinOk++;

      // Khóa màu xanh nhỏ ghi rõ ai duyệt
      let lockBadgeHtml = `<span class="pill">⏳ Chưa duyệt</span>`;
      if (deptApproved && prinApproved) {
        lockBadgeHtml = `<span class="green-lock-pill">🔒 Tổ &amp; HT đã duyệt</span>`;
      } else if (prinApproved) {
        lockBadgeHtml = `<span class="green-lock-pill">🔒 HT đã duyệt</span>`;
      } else if (deptApproved) {
        lockBadgeHtml = `<span class="green-lock-pill">🔒 Tổ đã duyệt</span>`;
      }

      // Nút Duyệt / Bỏ duyệt từng hàng
      let actionBtns = "";
      if (isSchoolAdmin) {
        if (!prinApproved) {
          actionBtns += `<button type="button" class="btn btn-glass-emerald btn-xs" onclick="ApprovalDashboard.approveUserBoth('${u.id}')">✅ Duyệt</button>`;
        }
        if (prinApproved || deptApproved) {
          actionBtns += `<button type="button" class="btn btn-glass-rose btn-xs" onclick="ApprovalDashboard.unapproveUserBoth('${u.id}')">🔓 Bỏ duyệt</button>`;
        }
      } else {
        if (!deptApproved) {
          actionBtns += `<button type="button" class="btn btn-glass-emerald btn-xs" onclick="ApprovalDashboard.approveUserBoth('${u.id}')">✅ Duyệt</button>`;
        } else {
          actionBtns += `<button type="button" class="btn btn-glass-rose btn-xs" onclick="ApprovalDashboard.unapproveUserBoth('${u.id}')">🔓 Bỏ duyệt</button>`;
        }
      }

      rowsHtml += `
        <tr>
          <td class="text-center" style="vertical-align:middle"><b>${i + 1}</b></td>
          <td style="vertical-align:middle">
            <button type="button" class="apv-name-btn" title="Bấm vào tên để xem chi tiết 30 - 70 của ${u.fullName}" onclick="ApprovalDashboard.openUserChoiceModal('${u.id}')">${u.fullName}</button>
            <div class="muted" style="font-size:0.8rem;margin-top:3px">
              30đ: <b>${aSelf.toFixed(2)}</b> | 70đ: <b>${sumB.totalB.toFixed(2)}</b> • ${u.jobTitle || "Giáo viên"} (${dName})
            </div>
          </td>
          <td style="vertical-align:middle">
            <div class="btn-group" style="justify-content:space-between">
              <div>${lockBadgeHtml}</div>
              <div class="btn-group">${actionBtns}</div>
            </div>
          </td>
        </tr>`;
    }

    const deptOptions = `<option value="ALL">🏫 TOÀN TRƯỜNG (${users.length} người)</option>` +
      depts.map(d => `<option value="${d.id}" ${this.filterDeptId === d.id ? "selected" : ""}>TỔ ${d.name.toUpperCase()}</option>`).join("");
    const periodOptions = window.APP_CONFIG.PERIODS.map(p =>
      `<option value="${p.id}" ${this.filterPeriodId === p.id ? "selected" : ""}>${p.label}</option>`
    ).join("");

    document.getElementById("approval-dashboard-container").innerHTML = `
      <div class="admin-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px">
        <div class="btn-group">
          ${isSchoolAdmin ? `<label><b>Phạm vi:</b> <select id="apv-dept-sel" class="select-compact" onchange="ApprovalDashboard.onFilterChange()">${deptOptions}</select></label>` : ""}
          <label><b>Quý đánh giá:</b> <select id="apv-period-sel" class="select-compact" onchange="ApprovalDashboard.onFilterChange()">${periodOptions}</select></label>
        </div>
        <div class="btn-group">
          <div class="axis-chip">Tổ đã duyệt: <b>${cntDeptOk}/${targetUsers.length}</b></div>
          <div class="axis-chip ok">HT đã duyệt: <b>${cntPrinOk}/${targetUsers.length}</b></div>
        </div>
      </div>

      <div class="table-scroll">
        <table class="kpi-table">
          <thead>
            <tr>
              <th style="width:65px">STT</th>
              <th>Họ tên <span class="th-note">(Bấm vào tên giáo viên để xem chi tiết 30 - 70)</span></th>
              <th style="width:410px">
                <div>Trạng thái Duyệt &amp; Khóa</div>
                <div class="btn-group" style="justify-content:center;margin-top:5px">
                  <button type="button" class="btn btn-glass-emerald btn-xs" onclick="ApprovalDashboard.bulkApproveAll()">✅ Duyệt tất cả</button>
                  <button type="button" class="btn btn-glass-rose btn-xs" onclick="ApprovalDashboard.bulkUnapproveAll()">🔓 Bỏ duyệt tất cả</button>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || `<tr><td colspan="3" class="text-center">Không có thành viên nào trong danh sách này.</td></tr>`}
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

  // BẤM VÀO TÊN GIÁO VIÊN -> MỞ MODAL "ĐIỀN TIÊU CHÍ CHUNG 30 - KPI CÔNG VIỆC 70" CỦA RIÊNG GIÁO VIÊN ĐÓ
  async openUserChoiceModal(userId) {
    const users = await window.DataService.getUsers();
    const u = users.find(x => x.id === userId);
    if (!u) return;
    window.App.selectedPeriodId = this.filterPeriodId;
    window.CommonCriteria.currentPeriodId = this.filterPeriodId;
    window.ModalKPI.currentPeriodId = this.filterPeriodId;
    await window.App.switchTargetUser(u);
    window.App.closeModal("approval-modal");
    await window.App.openChoiceModal();
  },

  // DUYỆT & KHÓA ĐỒNG THỜI CẢ 30Đ LẪN 70Đ CHO 1 GIÁO VIÊN
  async applyApprovalToUser(userId, approve) {
    const cur = window.App.currentUser;
    const isAdmin = (cur.role === "admin");
    const pid = this.filterPeriodId;

    // 1. Phần 30 điểm (Biểu mẫu 07)
    const cc = await window.DataService.getCommonCriteria(userId, pid);
    cc.self = cc.self || {};
    cc.dept = cc.dept || {};
    cc.principal = cc.principal || {};
    cc.deptRowLocks = cc.deptRowLocks || {};
    cc.prinRowLocks = cc.prinRowLocks || {};

    if (!approve && !isAdmin && cc.principalApproved) {
      window.App.toast("Hồ sơ đã được Hiệu trưởng duyệt, vui lòng nhờ Hiệu trưởng Bỏ duyệt!", "error");
      return false;
    }

    if (approve) {
      window.CommonCriteria.ITEMS.forEach(it => {
        if (cc.self[it.code] === undefined) cc.self[it.code] = it.max;
        if (cc.dept[it.code] === undefined) cc.dept[it.code] = it.max;
        if (cc.principal[it.code] === undefined) cc.principal[it.code] = it.max;
        if (isAdmin) cc.prinRowLocks[it.code] = true;
        else cc.deptRowLocks[it.code] = true;
      });
      if (isAdmin) {
        cc.principalApproved = true;
        cc.principalApprovedBy = cur.fullName;
        cc.principalApprovedAt = new Date().toISOString();
      } else {
        cc.deptApproved = true;
        cc.deptApprovedBy = cur.fullName;
        cc.deptApprovedAt = new Date().toISOString();
      }
    } else {
      if (isAdmin) {
        // Hiệu trưởng / Admin bỏ duyệt -> mở khóa cả HT lẫn Tổ để GV sửa được ngay
        cc.principalApproved = false;
        cc.principalApprovedBy = "";
        cc.deptApproved = false;
        cc.deptApprovedBy = "";
        cc.prinRowLocks = {};
        cc.deptRowLocks = {};
      } else {
        cc.deptApproved = false;
        cc.deptApprovedBy = "";
        cc.deptRowLocks = {};
      }
    }
    await window.DataService.saveCommonCriteria(userId, pid, cc);

    // 2. Phần 70 điểm (Bảng KPI 16 cột)
    const tasks = await window.DataService.getUserTasks(userId);
    const kpi = await window.DataService.getPeriodKPI(userId, pid);
    kpi.entries = kpi.entries || {};

    if (!approve && !isAdmin && kpi.principalApproved) {
      window.App.toast("KPI 70đ đã được Hiệu trưởng duyệt, vui lòng nhờ Hiệu trưởng Bỏ duyệt!", "error");
      return false;
    }

    tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      kpi.entries[key] = kpi.entries[key] || {
        slMult: 90, slFracs: [{ num: "", den: "" }],
        clMult: 90, clFracs: [{ num: "", den: "" }],
        tdMult: 90, tdFracs: [{ num: "", den: "" }],
        storageLoc: t.storageNote || "",
        evidences: []
      };
      if (approve) {
        if (isAdmin) kpi.entries[key].prinLocked = true;
        else kpi.entries[key].deptLocked = true;
      } else {
        if (isAdmin) {
          kpi.entries[key].prinLocked = false;
          kpi.entries[key].deptLocked = false;
        } else {
          kpi.entries[key].deptLocked = false;
        }
      }
    });

    if (approve) {
      if (isAdmin) {
        kpi.principalApproved = true;
        kpi.principalApprovedBy = cur.fullName;
      } else {
        kpi.deptApproved = true;
        kpi.deptApprovedBy = cur.fullName;
      }
    } else {
      if (isAdmin) {
        kpi.principalApproved = false;
        kpi.principalApprovedBy = "";
        kpi.deptApproved = false;
        kpi.deptApprovedBy = "";
      } else {
        kpi.deptApproved = false;
        kpi.deptApprovedBy = "";
      }
    }

    const sumB = window.KPICalculator.summarizePeriod(tasks, kpi.entries);
    kpi.totalB = sumB.totalB;
    kpi.totalBDept = sumB.totalBDept;
    kpi.totalBPrin = sumB.totalBPrin;
    kpi.byAxis = sumB.byAxis;
    kpi.updatedAt = new Date().toISOString();
    await window.DataService.savePeriodKPI(userId, pid, kpi);

    return true;
  },

  async approveUserBoth(userId) {
    const ok = await this.applyApprovalToUser(userId, true);
    if (ok) {
      window.App.toast("🔒 Đã duyệt & khóa cả Phần 30đ và 70đ!", "success");
      await this.render();
      window.App.refreshChoiceScores();
    }
  },

  async unapproveUserBoth(userId) {
    const ok = await this.applyApprovalToUser(userId, false);
    if (ok) {
      window.App.toast("🔓 Đã bỏ duyệt & mở khóa cho giáo viên sửa lại!", "success");
      await this.render();
      window.App.refreshChoiceScores();
    }
  },

  async bulkApproveAll() {
    const cur = window.App.currentUser;
    const users = await window.DataService.getUsers();
    const targetUsers = (cur.role === "admin" && this.filterDeptId === "ALL")
      ? users
      : users.filter(u => u.departmentId === (cur.role === "admin" ? this.filterDeptId : cur.departmentId));

    if (!targetUsers.length) return;
    if (!confirm(`Xác nhận DUYỆT TẤT CẢ (${targetUsers.length} thành viên) cho cả Phần 30đ và 70đ?`)) return;

    for (const u of targetUsers) {
      await this.applyApprovalToUser(u.id, true);
    }
    window.App.toast(`🔒 Đã duyệt tất cả ${targetUsers.length} hồ sơ!`, "success");
    await this.render();
    window.App.refreshChoiceScores();
  },

  async bulkUnapproveAll() {
    const cur = window.App.currentUser;
    const users = await window.DataService.getUsers();
    const targetUsers = (cur.role === "admin" && this.filterDeptId === "ALL")
      ? users
      : users.filter(u => u.departmentId === (cur.role === "admin" ? this.filterDeptId : cur.departmentId));

    if (!targetUsers.length) return;
    if (!confirm(`Xác nhận BỎ DUYỆT TẤT CẢ (${targetUsers.length} thành viên) để mở khóa sửa lại?`)) return;

    for (const u of targetUsers) {
      await this.applyApprovalToUser(u.id, false);
    }
    window.App.toast(`🔓 Đã bỏ duyệt tất cả ${targetUsers.length} hồ sơ!`, "success");
    await this.render();
    window.App.refreshChoiceScores();
  }
};
