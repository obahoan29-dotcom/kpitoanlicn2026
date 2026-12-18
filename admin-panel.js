window.AdminPanel = {
  async render() {
    if (window.App.currentUser?.role !== "admin") return;
    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    const locks = await window.DataService.getPeriodLocks();

    const userRows = users.map((u, i) => {
      const dName = depts.find(d => d.id === u.departmentId)?.name || u.departmentId;
      return `
        <tr>
          <td style="text-align:center">${i + 1}</td>
          <td><b>${u.username}</b></td>
          <td>${u.fullName}</td>
          <td>${dName}</td>
          <td><span class="pill">${u.role}</span></td>
          <td>${u.jobTitle || ""}</td>
          <td><span class="pill ${u.isActive ? "pill-open" : "pill-locked"}">${u.isActive ? "Hoạt động" : "Đã khóa"}</span></td>
          <td>
            <div class="btn-group">
              <button class="btn btn-warning btn-xs" onclick="AdminPanel.resetPassword('${u.id}','${u.username}')">🔑 Cấp lại MK</button>
              <button class="btn btn-outline btn-xs" onclick="AdminPanel.toggleUserActive('${u.id}', ${!u.isActive})">${u.isActive ? "Khóa" : "Mở"}</button>
            </div>
          </td>
        </tr>`;
    }).join("");

    const periodLockRows = window.APP_CONFIG.PERIODS.map(p => {
      const locked = Boolean(locks[p.id]);
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px dashed #cbd5e1;gap:8px">
          <span style="font-size:0.82rem">${p.label}</span>
          <button class="btn btn-xs ${locked ? "btn-danger" : "btn-success"}" onclick="AdminPanel.toggleLock('${p.id}', ${!locked})">
            ${locked ? "🔒 Khóa" : "🔓 Mở"}
          </button>
        </div>`;
    }).join("");

    document.getElementById("admin-panel-container").innerHTML = `
      <div class="admin-grid">
        <div class="admin-card">
          <h3>🖼️ Đổi Banner Top &amp; Ảnh Bìa Trường</h3>
          <div style="margin-bottom:10px;padding:8px;background:#eff6ff;border-radius:8px;font-size:0.82rem">
            <b>1. Banner trên cùng (Header):</b> Gợi ý kích thước <code>1600 × 220 px</code> (tỉ lệ ngang rộng ~7:1).<br/>
            <div class="btn-group" style="margin-top:6px">
              <label class="btn btn-primary btn-xs btn-file">📤 Upload Banner Top <input type="file" accept="image/*" hidden onchange="AdminPanel.uploadVisual(this, 'topBannerUrl', 1600)" /></label>
              <button class="btn btn-outline btn-xs" onclick="AdminPanel.resetVisual('topBannerUrl')">Mặc định</button>
            </div>
          </div>

          <div style="padding:8px;background:#ecfdf5;border-radius:8px;font-size:0.82rem">
            <b>2. Ảnh bìa Hội đồng sư phạm (Trang chủ):</b> Gợi ý kích thước <code>1400 × 420 px</code> (tỉ lệ ~3.3:1).<br/>
            <div class="btn-group" style="margin-top:6px">
              <label class="btn btn-success btn-xs btn-file">📤 Upload Ảnh Bìa Trường <input type="file" accept="image/*" hidden onchange="AdminPanel.uploadVisual(this, 'coverPhotoUrl', 1400)" /></label>
              <button class="btn btn-outline btn-xs" onclick="AdminPanel.resetVisual('coverPhotoUrl')">Mặc định</button>
            </div>
          </div>
        </div>

        <div class="admin-card">
          <h3>👤 Tạo tài khoản / Nhập danh sách 80 GV</h3>
          <form id="admin-create-user-form" class="form-stack" style="margin-top:6px;gap:8px">
            <input type="text" id="adm-u-name" placeholder="Mã đăng nhập (vd: lannt)" required />
            <input type="text" id="adm-u-full" placeholder="Họ và tên đầy đủ" required />
            <select id="adm-u-dept">${depts.map(d => `<option value="${d.id}">${d.name}</option>`).join("")}</select>
            <select id="adm-u-role">
              <option value="teacher">Giáo viên / Nhân viên (teacher)</option>
              <option value="dept_head">Tổ trưởng / Tổ phó (dept_head)</option>
              <option value="admin">Quản trị viên / BGH (admin)</option>
            </select>
            <input type="text" id="adm-u-job" placeholder="Vị trí việc làm (vd: GV THPT bậc 4)" />
            <button type="submit" class="btn btn-success btn-sm">+ Tạo tài khoản (MK: 123456)</button>
          </form>
          <div style="margin-top:8px">
            <label class="btn btn-accent btn-xs btn-file">📊 Nhập từ Excel (username, fullName, deptId, role, jobTitle) <input type="file" accept=".xlsx,.xls,.csv" hidden onchange="AdminPanel.importUsersExcel(this)" /></label>
          </div>
        </div>

        <div class="admin-card" style="max-height:340px;overflow:auto">
          <h3>🔒 Đóng / Mở các kỳ KPI</h3>
          ${periodLockRows}
        </div>
      </div>

      <div class="table-scroll">
        <table class="kpi-table">
          <thead><tr><th>STT</th><th>Mã ĐN</th><th>Họ tên</th><th>Đơn vị / Tổ</th><th>Quyền</th><th>Vị trí việc làm</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>${userRows}</tbody>
        </table>
      </div>`;

    document.getElementById("admin-create-user-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.createSingleUser();
    });
  },

  async uploadVisual(inp, fieldKey, maxW) {
    const file = inp.files[0];
    if (!file) return;
    const compressed = await window.StorageDual.compressImage(file, maxW, 0.78);
    let url = await window.StorageDual.uploadToCloudinary(compressed);
    if (!url) url = await window.StorageDual.fileToBase64(compressed);
    await window.DataService.saveVisualSettings({ [fieldKey]: url });
    await window.App.applyVisuals();
    window.App.toast("Đã cập nhật hình ảnh mới!", "success");
    inp.value = "";
  },

  async resetVisual(fieldKey) {
    await window.DataService.saveVisualSettings({ [fieldKey]: "" });
    await window.App.applyVisuals();
    window.App.toast("Đã khôi phục ảnh mặc định!", "success");
  },

  async createSingleUser() {
    const payload = {
      username: document.getElementById("adm-u-name").value.trim().toLowerCase(),
      fullName: document.getElementById("adm-u-full").value.trim(),
      departmentId: document.getElementById("adm-u-dept").value,
      role: document.getElementById("adm-u-role").value,
      jobTitle: document.getElementById("adm-u-job").value.trim()
    };
    const db = window.DataService.getLocalDB();
    if (db.users.some(u => u.username === payload.username)) return window.App.toast("Mã đăng nhập đã tồn tại!", "error");
    db.users.push({ id: "u_" + Date.now(), ...payload, passwordHash: "123456", mustChangePassword: true, isActive: true });
    window.DataService.saveLocalDB(db);
    window.App.toast(`Đã tạo tài khoản ${payload.username} (MK: 123456)!`, "success");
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
      const un = String(r.username || "").trim().toLowerCase();
      if (un && !db.users.some(u => u.username === un)) {
        db.users.push({
          id: "u_imp_" + Date.now() + "_" + i, username: un, fullName: r.fullName || un,
          departmentId: r.deptId || "TO_TOAN_LY_CN", role: r.role || "teacher",
          jobTitle: r.jobTitle || "Giáo viên THPT", passwordHash: "123456", mustChangePassword: true, isActive: true
        });
        added++;
      }
    });
    window.DataService.saveLocalDB(db);
    window.App.toast(`Đã nạp ${added} tài khoản từ Excel!`, "success");
    this.render();
    window.App.renderPortalDepts();
    inp.value = "";
  },

  async resetPassword(userId, username) {
    const tempPw = Math.random().toString(36).slice(-6);
    const db = window.DataService.getLocalDB();
    const u = db.users.find(x => x.id === userId);
    if (u) { u.passwordHash = tempPw; u.mustChangePassword = true; }
    window.DataService.saveLocalDB(db);
    alert(`Mật khẩu tạm mới cho [${username}]: ${tempPw}`);
  },

  async toggleUserActive(userId, active) {
    const db = window.DataService.getLocalDB();
    const u = db.users.find(x => x.id === userId);
    if (u) u.isActive = active;
    window.DataService.saveLocalDB(db);
    this.render();
  },

  async toggleLock(periodId, lock) {
    await window.DataService.togglePeriodLock(periodId, lock);
    this.render();
  }
};
