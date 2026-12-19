window.AdminPanel = {
  showPasswords: true,

  bindCreateUserForm() {
    const form = document.getElementById("admin-create-user-form");
    if (form && !form.dataset.bound) {
      form.dataset.bound = "1";
      form.addEventListener("submit", (e) => { e.preventDefault(); this.createSingleUser(); });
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
  },

  async render() {
    if (window.App.currentUser?.role !== "admin") return;
    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    const locks = await window.DataService.getPeriodLocks();
    const isSupreme = window.App.currentUser.isSupremeAdmin || window.App.currentUser.permissionLabel === "Tối cao" || window.App.currentUser.username === "admin";

    const deptSel = document.getElementById("adm-u-dept");
    if (deptSel) {
      deptSel.innerHTML = depts.map(d => `<option value="${d.id}">${d.name}</option>`).join("");
    }

    const userRows = users.map((u, i) => {
      const dName = depts.find(d => d.id === u.departmentId)?.name || u.departmentId;
      const permDisplay = u.permissionLabel || (u.role === "admin" ? "Tối cao / Hiệu trưởng" : u.role === "dept_head" ? `Quản lý ${dName}` : dName);
      const pwCell = isSupreme
        ? `<td>
            <code>${this.showPasswords ? (u.passwordHash || "123456") : "••••••"}</code>
            ${u.mustChangePassword ? `<span class="pill pill-working" style="margin-left:4px;font-size:0.72rem">Chờ đổi MK</span>` : ""}
           </td>`
        : "";

      return `
        <tr>
          <td style="text-align:center">${i + 1}</td>
          <td><b>${u.username}</b></td>
          <td>${u.fullName}</td>
          <td>${dName}</td>
          <td><span class="pill ${u.role === "admin" ? "pill-working" : "pill-open"}">${permDisplay}</span></td>
          ${pwCell}
          <td><span class="pill ${u.isActive ? "pill-open" : "pill-locked"}">${u.isActive ? "Hoạt động" : "Đã khóa"}</span></td>
          <td>
            <div class="btn-group">
              ${isSupreme ? `<button class="btn btn-outline btn-xs" title="Reset về mặc định 123456 & bắt đổi lại khi đăng nhập" onclick="AdminPanel.resetToDefault('${u.id}','${u.username}')">🔄 Reset mặc định</button>` : ""}
              <button class="btn btn-warning btn-xs" onclick="AdminPanel.resetPassword('${u.id}','${u.username}')">🔑 Cấp MK mới</button>
              <button class="btn btn-outline btn-xs" onclick="AdminPanel.toggleUserActive('${u.id}', ${!u.isActive})">${u.isActive ? "Khóa" : "Mở"}</button>
            </div>
          </td>
        </tr>`;
    }).join("");

    const periodLockRows = window.APP_CONFIG.PERIODS.map(p => {
      const locked = Boolean(locks[p.id]);
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px dashed #cbd5e1;gap:8px">
          <span style="font-size:0.84rem">${p.label}</span>
          <button class="btn btn-xs ${locked ? "btn-danger" : "btn-success"}" onclick="AdminPanel.toggleLock('${p.id}', ${!locked})">
            ${locked ? "🔒 Khóa" : "🔓 Mở"}
          </button>
        </div>`;
    }).join("");

    document.getElementById("admin-panel-container").innerHTML = `
      <div class="admin-grid">
        <div class="admin-card">
          <h3>🖼️ Đổi Banner Top &amp; Ảnh Bìa Trường</h3>
          <div style="margin-bottom:10px;padding:8px;background:#eff6ff;border-radius:8px;font-size:0.84rem">
            <b>1. Banner trên cùng:</b> Gợi ý <code>1600 × 220 px</code><br/>
            <div class="btn-group" style="margin-top:6px">
              <label class="btn btn-primary btn-xs btn-file">📤 Upload Banner Top <input type="file" accept="image/*" hidden onchange="AdminPanel.uploadVisual(this, 'topBannerUrl', 1600)" /></label>
              <button class="btn btn-outline btn-xs" onclick="AdminPanel.resetVisual('topBannerUrl')">Mặc định</button>
            </div>
          </div>
          <div style="padding:8px;background:#ecfdf5;border-radius:8px;font-size:0.84rem">
            <b>2. Ảnh bìa trường:</b> Gợi ý <code>1400 × 420 px</code><br/>
            <div class="btn-group" style="margin-top:6px">
              <label class="btn btn-success btn-xs btn-file">📤 Upload Ảnh Bìa <input type="file" accept="image/*" hidden onchange="AdminPanel.uploadVisual(this, 'coverPhotoUrl', 1400)" /></label>
              <button class="btn btn-outline btn-xs" onclick="AdminPanel.resetVisual('coverPhotoUrl')">Mặc định</button>
            </div>
          </div>
        </div>

        <div class="admin-card">
          <h3>👥 Thêm Giáo viên &amp; Quản lý Mật khẩu</h3>
          <p class="muted">Nhập Họ tên tự sinh mã <code>tenhodem2026</code> và mật khẩu 6 số ngẫu nhiên. Hỗ trợ xem lại &amp; reset về mặc định.</p>
          <div class="btn-group" style="margin-top:10px">
            <button class="btn btn-success btn-sm" onclick="AdminPanel.openAddUserModal()">➕ Thêm Giáo viên mới</button>
            ${isSupreme ? `<button class="btn btn-outline btn-sm" onclick="AdminPanel.toggleShowPasswords()">${this.showPasswords ? "🙈 Ẩn mật khẩu" : "👁️ Hiện mật khẩu"}</button>` : ""}
          </div>
          <div style="margin-top:10px">
            <label class="btn btn-accent btn-xs btn-file">📊 Nhập từ Excel (fullName, deptId, role, username, password) <input type="file" accept=".xlsx,.xls,.csv" hidden onchange="AdminPanel.importUsersExcel(this)" /></label>
          </div>
        </div>

        <div class="admin-card" style="max-height:280px;overflow:auto">
          <h3>🔒 Đóng / Mở các kỳ KPI</h3>
          ${periodLockRows}
        </div>
      </div>

      <div class="table-scroll">
        <table class="kpi-table">
          <thead>
            <tr>
              <th>STT</th><th>Tên ĐN</th><th>Họ tên</th><th>Tổ chuyên môn</th>
              <th>Quyền</th>
              ${isSupreme ? "<th>Mật khẩu</th>" : ""}
              <th>Trạng thái</th><th>Thao tác cấp / Reset MK</th>
            </tr>
          </thead>
          <tbody>${userRows}</tbody>
        </table>
      </div>`;

    this.bindCreateUserForm();
  },

  async openAddUserModal(preselectDeptId = null) {
    const depts = await window.DataService.getDepartments();
    const deptSel = document.getElementById("adm-u-dept");
    if (deptSel) {
      deptSel.innerHTML = depts.map(d => `<option value="${d.id}">${d.name}</option>`).join("");
      if (preselectDeptId) deptSel.value = preselectDeptId;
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
    const perm = document.getElementById("adm-u-perm").value;
    const fullName = document.getElementById("adm-u-full").value.trim();
    const db = window.DataService.getLocalDB();
    const rawUsername = document.getElementById("adm-u-name").value.trim().toLowerCase();
    const username = rawUsername || window.DataService.generateUsername(fullName, db.users || []);
    const passwordHash = document.getElementById("adm-u-pass").value.trim() || window.DataService.generateRandomPin6();

    let role = "teacher", permissionLabel = `Tổ ${deptName}`, isPrincipal = false, isSupremeAdmin = false;
    if (perm === "admin") { role = "admin"; isSupremeAdmin = true; permissionLabel = "Tối cao"; }
    else if (perm === "high") { role = "admin"; isPrincipal = true; permissionLabel = "Cao (Ban Giám hiệu)"; }
    else if (perm === "dept_head") { role = "dept_head"; permissionLabel = `Tổ ${deptName} (Quản lý tổ)`; }

    if ((db.users || []).some(u => u.username.toLowerCase() === username)) {
      return window.App.toast(`Tên đăng nhập "${username}" đã tồn tại!`, "error");
    }

    db.users.push({
      id: "u_" + Date.now(),
      username,
      fullName,
      departmentId: deptId,
      role,
      isPrincipal,
      isSupremeAdmin,
      permissionLabel,
      passwordHash,
      mustChangePassword: true,
      isActive: true
    });
    window.DataService.saveLocalDB(db);

    document.getElementById("admin-add-user-modal").classList.add("hidden");
    window.App.toast(`Đã thêm: ${fullName} | ĐN: ${username} | MK: ${passwordHash}`, "success");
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
      if (un && !db.users.some(u => u.username.toLowerCase() === un)) {
        db.users.push({
          id: "u_imp_" + Date.now() + "_" + i,
          username: un,
          fullName: fullName || un,
          departmentId: r.deptId || "TO_TOAN_LY_CN",
          role: r.role || "teacher",
          isPrincipal: r.role === "admin",
          permissionLabel: r.permissionLabel || "Thành viên Tổ",
          passwordHash: String(r.password || window.DataService.generateRandomPin6()),
          mustChangePassword: true,
          isActive: true
        });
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
    if (u) {
      u.passwordHash = tempPw;
      u.mustChangePassword = true;
    }
    window.DataService.saveLocalDB(db);
    window.App.toast(`Đã cấp MK mới cho ${username}: ${tempPw}`, "success");
    this.render();
  },

  async toggleUserActive(userId, active) {
    const db = window.DataService.getLocalDB();
    const u = db.users.find(x => x.id === userId);
    if (u) u.isActive = active;
    window.DataService.saveLocalDB(db);
    this.render();
    window.App.renderPortalDepts();
  },

  async toggleLock(periodId, lock) {
    await window.DataService.togglePeriodLock(periodId, lock);
    this.render();
  }
};
