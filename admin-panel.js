window.AdminPanel = {
  showPasswords: true,
  pendingDeleteAction: null,

  initViewKpiDropdown() {
    const btn = document.getElementById("btn-admin-view-kpi");
    const menu = document.getElementById("admin-view-kpi-menu");
    if (!btn || !menu || btn.dataset.bound) return;
    btn.dataset.bound = "1";

    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const depts = await window.DataService.getDepartments();
      const users = await window.DataService.getUsers();
      menu.innerHTML = `
        <div class="dropdown-group-label">Chọn phạm vi xem &amp; duyệt KPI</div>
        <button type="button" class="dropdown-item" onclick="AdminPanel.openApprovalScope('ALL')">
          <span><b>🏫 TOÀN TRƯỜNG</b></span>
          <span class="pill pill-open">${users.length} người</span>
        </button>
        <div class="dropdown-group-label">Hoặc chọn theo từng Tổ</div>
        ${depts.map(d => {
          const cnt = users.filter(u => u.departmentId === d.id).length;
          return `
            <button type="button" class="dropdown-item" onclick="AdminPanel.openApprovalScope('${d.id}')">
              <span>${d.icon || "🏫"} TỔ ${d.name.toUpperCase()}</span>
              <span class="pill">${cnt} TV</span>
            </button>`;
        }).join("")}
      `;
      const rect = btn.getBoundingClientRect();
      menu.style.left = Math.min(rect.left, window.innerWidth - 280) + "px";
      menu.style.top = (rect.bottom + 4) + "px";
      menu.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
      if (!menu.contains(e.target) && e.target !== btn) {
        menu.classList.add("hidden");
      }
    });
  },

  async openApprovalScope(deptId) {
    document.getElementById("admin-view-kpi-menu")?.classList.add("hidden");
    window.App.closeModal("admin-modal");
    if (document.getElementById("choice-modal").classList.contains("hidden")) {
      await window.App.openChoiceModal();
    }
    window.ApprovalDashboard.filterDeptId = deptId || "ALL";
    window.ApprovalDashboard.filterPeriodId = window.App.selectedPeriodId || window.APP_CONFIG.getCurrentQuarterInfo().periodId;
    await window.App.openSubModal("approval-modal");
  },

  bindForms() {
    const form = document.getElementById("admin-create-user-form");
    if (form && !form.dataset.bound) {
      form.dataset.bound = "1";
      form.addEventListener("submit", (e) => { e.preventDefault(); this.createSingleUser(); });
    }

    const delForm = document.getElementById("admin-delete-confirm-form");
    if (delForm && !delForm.dataset.bound) {
      delForm.dataset.bound = "1";
      delForm.addEventListener("submit", (e) => { e.preventDefault(); this.confirmDeleteWithPassword(); });
    }

    const fullInp = document.getElementById("adm-u-full");
    const nameInp = document.getElementById("adm-u-name");
    if (fullInp && nameInp && !fullInp.dataset.boundAuto) {
      fullInp.dataset.boundAuto = "1";
      nameInp.addEventListener("input", () => {
        nameInp.dataset.manual = nameInp.value.trim() ? "1" : "";
      });
      fullInp.addEventListener("input", async () => {
        if (nameInp.dataset.manual === "1") return;
        const users = await window.DataService.getUsers();
        nameInp.value = window.DataService.generateUsername(fullInp.value, users);
      });
    }

    document.addEventListener("click", (e) => {
      const dd = document.getElementById("adm-job-floating-dd");
      if (dd && !dd.contains(e.target) && !e.target.classList.contains("adm-dd-btn")) {
        dd.remove();
      }
    });
  },

  async render() {
    if (window.App.currentUser?.role !== "admin") return;
    this.initViewKpiDropdown();

    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    const locks = await window.DataService.getPeriodLocks();
    const isSupreme = window.App.currentUser.isSupremeAdmin || window.App.currentUser.permissionLabel === "Tối cao" || window.App.currentUser.username === "admin";

    const deptRows = depts.map((d, i) => `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td><input type="text" class="adm-inline-inp" value="${this.esc(d.name)}" onchange="AdminPanel.renameDept('${d.id}', this.value)" /></td>
        <td class="text-center"><span class="pill ${d.locked ? "pill-locked" : "pill-open"}">${d.locked ? "🔒 Đã khóa" : "🔓 Đang mở"}</span></td>
        <td class="text-center">
          <button type="button" class="btn btn-xs ${d.locked ? "btn-success" : "btn-danger"}" onclick="AdminPanel.toggleDeptLock('${d.id}', ${!d.locked})">
            ${d.locked ? "🔓 Mở tổ" : "🔒 Khóa tổ"}
          </button>
        </td>
      </tr>
    `).join("");

    const userRows = users.map((u, i) => {
      const isRootAdmin = (u.username.toLowerCase() === "admin" || u.id === "u_admin");
      const userDept = depts.find(d => d.id === u.departmentId);
      const deptName = userDept?.name || u.departmentId;

      const deptSelectHtml = `
        <select class="adm-inline-sel" onchange="AdminPanel.onUserDeptChange('${u.id}', this.value)">
          ${depts.map(d => `<option value="${d.id}" ${u.departmentId === d.id ? "selected" : ""}>${d.name}</option>`).join("")}
        </select>`;

      const permCode = (u.role === "admin" && (u.isSupremeAdmin || u.permissionLabel === "Tối cao"))
        ? "admin"
        : (u.role === "admin")
          ? "high"
          : (u.role === "dept_head")
            ? "dept_head"
            : "teacher";

      const permSelectHtml = `
        <select class="adm-inline-sel" onchange="AdminPanel.onUserPermChange('${u.id}', this.value)" ${isRootAdmin ? "disabled" : ""}>
          <option value="teacher" ${permCode === "teacher" ? "selected" : ""}>Thành viên Tổ (Giáo viên/NV)</option>
          <option value="dept_head" ${permCode === "dept_head" ? "selected" : ""}>${deptName} (Quản lý tổ)</option>
          <option value="high" ${permCode === "high" ? "selected" : ""}>Cao (BGH)</option>
          <option value="admin" ${permCode === "admin" ? "selected" : ""}>Tối cao</option>
        </select>`;

      const jobVal = u.jobTitle || "Giáo viên";
      const jobComboHtml = `
        <div class="adm-combo">
          <input type="text" class="adm-inline-inp" value="${this.esc(jobVal)}" onchange="AdminPanel.onUserJobTitleChange('${u.id}', this.value)" />
          <button type="button" class="adm-dd-btn" title="Chọn nhanh 12 chức danh" onclick="AdminPanel.openJobDropdown(this, '${u.id}')">▾</button>
        </div>`;

      const pwCell = isSupreme
        ? `<td>
            <div style="display:flex;align-items:center;gap:4px">
              <input type="${this.showPasswords ? "text" : "password"}" class="adm-inline-inp" style="width:92px;font-family:monospace" value="${this.esc(u.passwordHash || "123456")}" onchange="AdminPanel.onUserPasswordChange('${u.id}', this.value)" />
              ${u.mustChangePassword ? `<span class="pill pill-working" style="font-size:0.7rem">Chờ đổi</span>` : ""}
            </div>
           </td>`
        : "";

      const deleteCell = isRootAdmin
        ? `<td class="text-center"><span class="pill">Mặc định</span></td>`
        : `<td class="text-center"><button type="button" class="btn btn-danger btn-xs" onclick="AdminPanel.requestDeleteUser('${u.id}','${this.esc(u.fullName)}','${this.esc(u.username)}')">🗑️ Xóa</button></td>`;

      return `
        <tr>
          <td class="text-center">${i + 1}</td>
          <td><input type="text" class="adm-inline-inp" style="font-weight:700" value="${this.esc(u.username)}" ${isRootAdmin ? "disabled" : ""} onchange="AdminPanel.onUserUsernameChange('${u.id}', this.value)" /></td>
          <td><input type="text" class="adm-inline-inp" value="${this.esc(u.fullName)}" onchange="AdminPanel.onUserFullNameChange('${u.id}', this.value)" /></td>
          <td>${jobComboHtml}</td>
          <td>${deptSelectHtml}</td>
          <td>${permSelectHtml}</td>
          ${pwCell}
          <td class="text-center">
            <button type="button" class="btn btn-xs ${u.isActive ? "btn-success" : "btn-outline"}" ${isRootAdmin ? "disabled" : ""} onclick="AdminPanel.toggleUserActive('${u.id}', ${!u.isActive})">
              ${u.isActive ? "Hoạt động" : "Đã khóa"}
            </button>
          </td>
          <td>
            <div class="btn-group">
              ${isSupreme ? `<button type="button" class="btn btn-outline btn-xs" onclick="AdminPanel.resetToDefault('${u.id}','${u.username}')">🔄 Reset mặc định</button>` : ""}
              <button type="button" class="btn btn-warning btn-xs" onclick="AdminPanel.resetPassword('${u.id}','${u.username}')">🔑 Cấp MK</button>
            </div>
          </td>
          ${deleteCell}
        </tr>`;
    }).join("");

    const periodLockRows = window.APP_CONFIG.PERIODS.map(p => {
      const locked = Boolean(locks[p.id]);
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px dashed #cbd5e1;gap:6px;flex-wrap:wrap">
          <div style="font-size:0.82rem;flex:1;min-width:140px">
            <div><b>${p.quarter}:</b> <span class="pill ${locked ? "pill-locked" : "pill-open"}">${locked ? "🔒 Đã khóa" : "🔓 Đang mở"}</span></div>
          </div>
          <button class="btn btn-xs ${locked ? "btn-success" : "btn-outline"}" onclick="AdminPanel.toggleLock('${p.id}', ${!locked})">
            ${locked ? "🔓 Mở khóa kỳ" : "🔒 Khóa kỳ"}
          </button>
        </div>`;
    }).join("");

    document.getElementById("admin-panel-container").innerHTML = `
      <div class="admin-grid">
        <div class="admin-card">
          <h3>🏫 Quản lý Tổ (Sửa tên &amp; Khóa/Mở tổ)</h3>
          <div class="table-scroll" style="max-height:230px">
            <table class="kpi-table" style="font-size:0.85rem">
              <thead><tr><th style="width:36px">TT</th><th>Tên Tổ (Bấm để sửa)</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>${deptRows}</tbody>
            </table>
          </div>
        </div>

        <div class="admin-card">
          <h3>🖼️ Đổi Banner Top &amp; Ảnh Bìa Trường</h3>
          <div style="margin-bottom:8px;padding:8px;background:#eff6ff;border-radius:8px;font-size:0.84rem">
            <b>1. Banner trên cùng (1600×220):</b>
            <div class="btn-group" style="margin-top:4px">
              <label class="btn btn-primary btn-xs btn-file">📤 Upload Banner <input type="file" accept="image/*" hidden onchange="AdminPanel.uploadVisual(this, 'topBannerUrl', 1600)" /></label>
              <button class="btn btn-outline btn-xs" onclick="AdminPanel.resetVisual('topBannerUrl')">Mặc định</button>
            </div>
          </div>
          <div style="padding:8px;background:#ecfdf5;border-radius:8px;font-size:0.84rem">
            <b>2. Ảnh bìa trường (1400×420):</b>
            <div class="btn-group" style="margin-top:4px">
              <label class="btn btn-success btn-xs btn-file">📤 Upload Ảnh Bìa <input type="file" accept="image/*" hidden onchange="AdminPanel.uploadVisual(this, 'coverPhotoUrl', 1400)" /></label>
              <button class="btn btn-outline btn-xs" onclick="AdminPanel.resetVisual('coverPhotoUrl')">Mặc định</button>
            </div>
          </div>
        </div>

        <div class="admin-card">
          <h3>👥 Thêm GV &amp; Đóng / Mở 4 Quý KPI</h3>
          <div class="btn-group" style="margin-bottom:8px">
            <button class="btn btn-success btn-sm" onclick="AdminPanel.openAddUserModal()">➕ Thêm Giáo viên mới</button>
            ${isSupreme ? `<button class="btn btn-outline btn-sm" onclick="AdminPanel.toggleShowPasswords()">${this.showPasswords ? "🙈 Ẩn MK" : "👁️ Hiện MK"}</button>` : ""}
          </div>
          <div class="btn-group" style="margin-bottom:8px">
            <label class="btn btn-accent btn-xs btn-file">📊 Nhập từ Excel <input type="file" accept=".xlsx,.xls,.csv" hidden onchange="AdminPanel.importUsersExcel(this)" /></label>
            <button type="button" class="btn btn-glass-emerald btn-xs" onclick="AdminPanel.unlockAllPeriods()">🔓 Mở khóa tất cả 4 Quý</button>
          </div>
          <div style="max-height:150px;overflow:auto">${periodLockRows}</div>
        </div>
      </div>

      <div class="notice-amber" style="margin-bottom:8px">
        ✏️ <b>Chỉnh sửa trực tiếp:</b> Mọi ô (Tên ĐN, Họ tên, Chức Danh, Tổ chuyên môn, Quyền, Mật khẩu) đều có thể bấm chuột vào sửa trực tiếp. Riêng nút <b>Xóa</b> yêu cầu nhập mật khẩu Admin để chống xóa nhầm.
      </div>

      <div class="table-scroll">
        <table class="kpi-table" style="min-width:1280px">
          <thead>
            <tr>
              <th style="width:42px">STT</th>
              <th style="width:125px">Tên ĐN</th>
              <th style="width:165px">Họ tên</th>
              <th style="width:175px">Chức Danh</th>
              <th style="width:165px">Tổ chuyên môn</th>
              <th style="width:195px">Quyền</th>
              ${isSupreme ? `<th style="width:130px">Mật khẩu</th>` : ""}
              <th style="width:95px">Trạng thái</th>
              <th style="width:175px">Cấp / Reset MK</th>
              <th style="width:82px">Xóa hàng</th>
            </tr>
          </thead>
          <tbody>${userRows}</tbody>
        </table>
      </div>`;

    this.bindForms();
  },

  async unlockAllPeriods() {
    for (const p of window.APP_CONFIG.PERIODS) {
      await window.DataService.togglePeriodLock(p.id, false);
    }
    window.App.toast("🔓 Đã mở khóa cả 4 Quý để giáo viên nhập liệu!", "success");
    this.render();
  },

  openJobDropdown(btnEl, userId) {
    document.getElementById("adm-job-floating-dd")?.remove();
    const rect = btnEl.getBoundingClientRect();
    const menu = document.createElement("div");
    menu.id = "adm-job-floating-dd";
    menu.className = "dropdown-menu";
    menu.style.minWidth = "205px";
    menu.style.left = Math.min(rect.left - 140, window.innerWidth - 220) + "px";
    menu.style.top = (rect.bottom + 4) + "px";
    menu.innerHTML = `<div class="dropdown-group-label">Chọn Chức Danh</div>` +
      window.APP_CONFIG.JOB_TITLES.map(jt =>
        `<button type="button" class="dropdown-item" onclick="AdminPanel.pickJobTitle('${userId}','${jt}')">${jt}</button>`
      ).join("");
    document.body.appendChild(menu);
  },

  async pickJobTitle(userId, jobTitle) {
    document.getElementById("adm-job-floating-dd")?.remove();
    await this.onUserJobTitleChange(userId, jobTitle);
    this.render();
  },

  async onUserJobTitleChange(userId, rawVal) {
    const jobTitle = String(rawVal || "").trim() || "Giáo viên";
    await window.DataService.updateUser(userId, { jobTitle });
    window.App.toast(`Đã đổi chức danh thành "${jobTitle}"`, "success");
    const tplKey = window.APP_CONFIG.JOB_TO_TEMPLATE[jobTitle];
    if (tplKey && confirm(`Bạn có muốn nạp lại bộ công việc mẫu QĐ 195 tương ứng với chức danh "${jobTitle}" cho thành viên này không?`)) {
      const tpl = window.CatalogTemplates.getTemplate(tplKey);
      await window.DataService.saveUserTasks(userId, tpl);
      window.App.toast(`Đã nạp ${tpl.length} đầu việc mẫu cho chức danh "${jobTitle}"!`, "success");
    }
    window.App.renderPortalDepts();
  },

  async onUserUsernameChange(userId, rawVal) {
    const username = String(rawVal || "").trim().toLowerCase();
    if (!username) return this.render();
    const users = await window.DataService.getUsers();
    if (users.some(u => u.id !== userId && u.username.toLowerCase() === username)) {
      window.App.toast(`Tên đăng nhập "${username}" đã tồn tại!`, "error");
      return this.render();
    }
    await window.DataService.updateUser(userId, { username });
    window.App.toast(`Đã đổi Tên ĐN thành "${username}"`, "success");
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async onUserFullNameChange(userId, rawVal) {
    const fullName = String(rawVal || "").trim();
    if (!fullName) return this.render();
    await window.DataService.updateUser(userId, { fullName });
    window.App.toast(`Đã cập nhật Họ tên: ${fullName}`, "success");
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async onUserDeptChange(userId, deptId) {
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === deptId)?.name || deptId;
    const users = await window.DataService.getUsers();
    const u = users.find(x => x.id === userId);
    const patch = { departmentId: deptId };
    if (u?.role === "dept_head") {
      patch.permissionLabel = `${deptName} (Quản lý tổ)`;
    }
    await window.DataService.updateUser(userId, patch);
    window.App.toast(`Đã chuyển sang tổ "${deptName}"`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async onUserPermChange(userId, permCode) {
    const users = await window.DataService.getUsers();
    const u = users.find(x => x.id === userId);
    if (!u) return;
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === u.departmentId)?.name || "";
    let patch = {};
    if (permCode === "admin") patch = { role: "admin", isSupremeAdmin: true, isPrincipal: false, permissionLabel: "Tối cao" };
    else if (permCode === "high") patch = { role: "admin", isSupremeAdmin: false, isPrincipal: true, permissionLabel: "Cao (BGH)" };
    else if (permCode === "dept_head") patch = { role: "dept_head", isSupremeAdmin: false, isPrincipal: false, permissionLabel: `${deptName} (Quản lý tổ)` };
    else patch = { role: "teacher", isSupremeAdmin: false, isPrincipal: false, permissionLabel: "Thành viên Tổ" };

    await window.DataService.updateUser(userId, patch);
    window.App.toast(`Đã đổi quyền thành "${patch.permissionLabel}"`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async onUserPasswordChange(userId, newPw) {
    const pw = String(newPw || "").trim();
    if (!pw) return this.render();
    await window.DataService.updateUser(userId, { passwordHash: pw });
    window.App.toast("Đã cập nhật mật khẩu!", "success");
  },

  async renameDept(deptId, rawName) {
    const name = String(rawName || "").trim();
    if (!name) return this.render();
    await window.DataService.updateDepartment(deptId, { name });
    window.App.toast(`Đã đổi tên tổ thành "${name}"`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async toggleDeptLock(deptId, lock) {
    await window.DataService.updateDepartment(deptId, { locked: lock });
    window.App.toast(lock ? "🔒 Đã khóa tổ (GV không thể đăng nhập)!" : "🔓 Đã mở khóa tổ!", "success");
    this.render();
    window.App.renderPortalDepts();
  },

  requestDeleteUser(userId, fullName, username) {
    this.pendingDeleteAction = {
      msg: `Bạn sắp XÓA VĨNH VIỄN thành viên <b>${fullName}</b> (<code>${username}</code>) cùng toàn bộ bài chấm KPI của họ.`,
      fn: async () => {
        await window.DataService.deleteUser(userId);
        window.App.toast(`Đã xóa thành viên ${fullName}!`, "success");
        await this.render();
        await window.App.renderPortalDepts();
        await window.App.populateTargetUserDropdown();
      }
    };
    this.openDeleteConfirmModal();
  },

  requestResetDemo() {
    this.pendingDeleteAction = {
      msg: `Bạn sắp XÓA TOÀN BỘ DỮ LIỆU hiện tại và khôi phục dữ liệu mẫu ban đầu của hệ thống.`,
      fn: async () => {
        localStorage.removeItem("YKB_KPI_DB_V3");
        if (window.LocalVault) await window.LocalVault.clearAll();
        location.reload();
      }
    };
    this.openDeleteConfirmModal();
  },

  openDeleteConfirmModal() {
    if (!this.pendingDeleteAction) return;
    document.getElementById("adm-del-msg").innerHTML = this.pendingDeleteAction.msg;
    document.getElementById("adm-del-pw").value = "";
    document.getElementById("adm-del-err").classList.add("hidden");
    document.getElementById("admin-delete-confirm-modal").classList.remove("hidden");
    setTimeout(() => document.getElementById("adm-del-pw").focus(), 60);
  },

  closeDeleteConfirm() {
    this.pendingDeleteAction = null;
    document.getElementById("admin-delete-confirm-modal").classList.add("hidden");
  },

  async confirmDeleteWithPassword() {
    const pw = document.getElementById("adm-del-pw").value;
    const errBox = document.getElementById("adm-del-err");
    if (!window.DataService.verifyAdminPassword(pw)) {
      errBox.innerText = "Sai mật khẩu Admin! Không thể xóa.";
      errBox.classList.remove("hidden");
      return;
    }
    const action = this.pendingDeleteAction;
    this.closeDeleteConfirm();
    if (action?.fn) await action.fn();
  },

  async openAddUserModal(preselectDeptId = null) {
    const depts = await window.DataService.getDepartments();
    const deptSel = document.getElementById("adm-u-dept");
    if (deptSel) {
      deptSel.innerHTML = depts.map(d => `<option value="${d.id}">${d.name}</option>`).join("");
      if (preselectDeptId) deptSel.value = preselectDeptId;
    }
    const jobSel = document.getElementById("adm-u-job");
    if (jobSel) {
      jobSel.innerHTML = window.APP_CONFIG.JOB_TITLES.map(jt => `<option value="${jt}">${jt}</option>`).join("");
      jobSel.value = "Giáo viên";
    }

    const fullInp = document.getElementById("adm-u-full");
    const nameInp = document.getElementById("adm-u-name");
    const passInp = document.getElementById("adm-u-pass");
    fullInp.value = "";
    nameInp.value = "";
    nameInp.dataset.manual = "";
    passInp.value = window.DataService.generateRandomPin6();
    document.getElementById("adm-u-perm").value = "teacher";

    document.getElementById("admin-add-user-modal").classList.remove("hidden");
    setTimeout(() => fullInp.focus(), 60);
  },

  regeneratePin() {
    document.getElementById("adm-u-pass").value = window.DataService.generateRandomPin6();
  },

  toggleShowPasswords() {
    this.showPasswords = !this.showPasswords;
    this.render();
  },

  async uploadVisual(inp, fieldKey, maxW) {
    const file = inp.files[0];
    if (!file) return;
    const compressed = await window.StorageDual.compressImage(file, maxW, 0.78);
    const url = await window.StorageDual.fileToBase64(compressed);
    await window.DataService.saveVisualSettings({ [fieldKey]: url });
    await window.App.applyVisuals();
    window.App.toast("Đã cập nhật hình ảnh!", "success");
    inp.value = "";
  },

  async resetVisual(fieldKey) {
    await window.DataService.saveVisualSettings({ [fieldKey]: "" });
    await window.App.applyVisuals();
    window.App.toast("Đã khôi phục mặc định!", "success");
  },

  async createSingleUser() {
    const deptSel = document.getElementById("adm-u-dept");
    const deptId = deptSel.value;
    const deptName = deptSel.options[deptSel.selectedIndex]?.text || deptId;
    const jobTitle = document.getElementById("adm-u-job")?.value || "Giáo viên";
    const perm = document.getElementById("adm-u-perm").value;
    const fullName = document.getElementById("adm-u-full").value.trim();
    const db = window.DataService.getLocalDB();
    const rawUsername = document.getElementById("adm-u-name").value.trim().toLowerCase();
    const username = rawUsername || window.DataService.generateUsername(fullName, db.users || []);
    const passwordHash = document.getElementById("adm-u-pass").value.trim() || window.DataService.generateRandomPin6();

    let role = "teacher", permissionLabel = "Thành viên Tổ", isPrincipal = false, isSupremeAdmin = false;
    if (perm === "admin") { role = "admin"; isSupremeAdmin = true; permissionLabel = "Tối cao"; }
    else if (perm === "high") { role = "admin"; isPrincipal = true; permissionLabel = "Cao (BGH)"; }
    else if (perm === "dept_head") { role = "dept_head"; permissionLabel = `${deptName} (Quản lý tổ)`; }

    if ((db.users || []).some(u => u.username.toLowerCase() === username)) {
      return window.App.toast(`Tên đăng nhập "${username}" đã tồn tại!`, "error");
    }

    const newId = "u_" + Date.now();
    db.users.push({
      id: newId, username, fullName, jobTitle, departmentId: deptId,
      role, isPrincipal, isSupremeAdmin, permissionLabel,
      passwordHash, mustChangePassword: true, isActive: true
    });

    const tplKey = window.APP_CONFIG.JOB_TO_TEMPLATE[jobTitle] || "gv_bac4";
    db.tasksByUser = db.tasksByUser || {};
    db.tasksByUser[newId] = window.CatalogTemplates.getTemplate(tplKey);

    window.DataService.saveLocalDB(db);
    document.getElementById("admin-add-user-modal").classList.add("hidden");
    window.App.toast(`Đã thêm: ${fullName} (${jobTitle}) | ĐN: ${username} | MK: ${passwordHash}`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async importUsersExcel(inp) {
    const file = inp.files[0];
    if (!file) return;
    const wb = XLSX.read(await file.arrayBuffer());
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    const db = window.DataService.getLocalDB();
    let added = 0;
    rows.forEach((r, i) => {
      const fullName = String(r.fullName || r.username || "").trim();
      const un = String(r.username || "").trim().toLowerCase() || window.DataService.generateUsername(fullName, db.users || []);
      const jobTitle = String(r.jobTitle || "Giáo viên").trim();
      if (un && !db.users.some(u => u.username.toLowerCase() === un)) {
        const uid = "u_imp_" + Date.now() + "_" + i;
        db.users.push({
          id: uid, username: un, fullName: fullName || un, jobTitle,
          departmentId: r.deptId || "TO_TOAN_LY_CN", role: r.role || "teacher",
          isPrincipal: r.role === "admin", permissionLabel: r.permissionLabel || "Thành viên Tổ",
          passwordHash: String(r.password || window.DataService.generateRandomPin6()),
          mustChangePassword: true, isActive: true
        });
        const tplKey = window.APP_CONFIG.JOB_TO_TEMPLATE[jobTitle] || "gv_bac4";
        db.tasksByUser = db.tasksByUser || {};
        db.tasksByUser[uid] = window.CatalogTemplates.getTemplate(tplKey);
        added++;
      }
    });
    window.DataService.saveLocalDB(db);
    window.App.toast(`Đã nạp ${added} tài khoản!`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
    inp.value = "";
  },

  async resetToDefault(userId, username) {
    if (!confirm(`Reset mật khẩu của [${username}] về mặc định (${window.DataService.DEFAULT_PASSWORD}) và yêu cầu đổi mật khẩu khi đăng nhập lại?`)) return;
    await window.DataService.resetUserPasswordToDefault(userId);
    window.App.toast(`Đã reset MK [${username}] về mặc định: ${window.DataService.DEFAULT_PASSWORD}`, "success");
    this.render();
  },

  async resetPassword(userId, username) {
    const tempPw = prompt(`Nhập mật khẩu mới cấp cho [${username}]:`, window.DataService.generateRandomPin6());
    if (!tempPw) return;
    const db = window.DataService.getLocalDB();
    const u = db.users.find(x => x.id === userId);
    if (u) { u.passwordHash = tempPw; u.mustChangePassword = true; }
    window.DataService.saveLocalDB(db);
    window.App.toast(`Đã cấp MK mới cho ${username}: ${tempPw}`, "success");
    this.render();
  },

  async toggleUserActive(userId, active) {
    await window.DataService.updateUser(userId, { isActive: active });
    this.render();
    window.App.renderPortalDepts();
  },

  async toggleLock(periodId, lock) {
    await window.DataService.togglePeriodLock(periodId, lock);
    window.App.toast(lock ? "🔒 Đã khóa kỳ đánh giá!" : "🔓 Đã mở khóa kỳ đánh giá!", "success");
    this.render();
  },

  esc(str) { return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
};
