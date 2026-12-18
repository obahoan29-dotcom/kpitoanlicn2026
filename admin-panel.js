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
              <button class="btn btn-warning btn-sm" onclick="AdminPanel.resetPassword('${u.id}','${u.username}')">🔑 Cấp lại MK</button>
              <button class="btn btn-outline btn-sm" onclick="AdminPanel.toggleUserActive('${u.id}', ${!u.isActive})">${u.isActive ? "Khóa" : "Mở"}</button>
            </div>
          </td>
        </tr>`;
    }).join("");

    const periodLockRows = window.APP_CONFIG.PERIODS.map(p => {
      const locked = Boolean(locks[p.id]);
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px dashed #cbd5e1;gap:8px">
          <span style="font-size:0.84rem">${p.label}</span>
          <button class="btn btn-sm ${locked ? "btn-danger" : "btn-success"}" onclick="AdminPanel.toggleLock('${p.id}', ${!locked})">
            ${locked ? "🔒 Đang khóa" : "🔓 Đang mở"}
          </button>
        </div>`;
    }).join("");

    document.getElementById("admin-panel-container").innerHTML = `
      <div class="admin-grid">
        <div class="admin-card">
          <h3>🖼️ Phông nền Trường THPT Yên Khánh B</h3>
          <p class="muted">Upload ảnh trường để làm phông nền trang nhã cho toàn bộ web.</p>
          <div class="btn-group" style="margin-top:12px">
            <label class="btn btn-primary btn-file">
              📤 Upload ảnh nền trường
              <input type="file" accept="image/*" hidden onchange="AdminPanel.uploadSchoolBg(this)" />
            </label>
            <button class="btn btn-outline" onclick="AdminPanel.clearSchoolBg()">Xóa nền mặc định</button>
          </div>
          <hr style="margin:14px 0;border:none;border-top:1px solid #cbd5e1" />
          <p class="muted"><b>Trạng thái máy chủ:</b> ${window.DataService.isCloudMode ? "☁️ Đã kết nối Supabase Cloud" : "🟢 Đang chạy độc lập tại máy (LocalStorage + IndexedDB)"}</p>
        </div>

        <div class="admin-card">
          <h3>👤 Tạo tài khoản / Nhập danh sách 80 GV</h3>
          <form id="admin-create-user-form" class="form-stack" style="margin-top:8px">
            <input type="text" id="adm-u-name" placeholder="Mã đăng nhập (vd: lannt)" required />
            <input type="text" id="adm-u-full" placeholder="Họ và tên đầy đủ" required />
            <select id="adm-u-dept">
              ${depts.map(d => `<option value="${d.id}">${d.name}</option>`).join("")}
            </select>
            <select id="adm-u-role">
              <option value="teacher">Giáo viên / Nhân viên (teacher)</option>
              <option value="dept_head">Tổ trưởng / Tổ phó (dept_head)</option>
              <option value="admin">Quản trị viên / BGH (admin)</option>
            </select>
            <input type="text" id="adm-u-job" placeholder="Vị trí việc làm (vd: GV THPT bậc 4)" />
            <button type="submit" class="btn btn-success">+ Tạo tài khoản (MK mặc định: 123456)</button>
          </form>
          <div style="margin-top:10px">
            <label class="btn btn-accent btn-file">
              📊 Nhập hàng loạt từ Excel (Cột: username, fullName, deptId, role, jobTitle)
              <input type="file" accept=".xlsx,.xls,.csv" hidden onchange="AdminPanel.importUsersExcel(this)" />
            </label>
          </div>
        </div>

        <div class="admin-card" style="max-height:390px;overflow:auto">
          <h3>🔒 Quản lý đóng / mở các kỳ KPI</h3>
          ${periodLockRows}
        </div>
      </div>

      <div class="table-scroll">
        <table class="kpi-table">
          <thead>
            <tr><th>STT</th><th>Mã ĐN</th><th>Họ tên</th><th>Tổ chuyên môn</th><th>Quyền</th><th>Vị trí việc làm</th><th>Trạng thái</th><th>Thao tác Admin</th></tr>
          </thead>
          <tbody>${userRows}</tbody>
        </table>
      </div>`;

    document.getElementById("admin-create-user-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.createSingleUser();
    });
  },

  async uploadSchoolBg(inp) {
    const file = inp.files[0];
    if (!file) return;
    const compressed = await window.StorageDual.compressImage(file, 1440, 0.72);
    let url = await window.StorageDual.uploadToCloudinary(compressed);
    if (!url) url = await window.StorageDual.fileToBase64(compressed);
    await window.DataService.saveSchoolBg(url);
    window.App.applySchoolBg(url);
    window.App.toast("Đã cập nhật ảnh phông nền trường!", "success");
    inp.value = "";
  },

  async clearSchoolBg() {
    await window.DataService.saveSchoolBg("");
    window.App.applySchoolBg("");
    window.App.toast("Đã khôi phục phông nền mặc định!", "success");
  },

  async createSingleUser() {
    const payload = {
      username: document.getElementById("adm-u-name").value.trim().toLowerCase(),
      fullName: document.getElementById("adm-u-full").value.trim(),
      departmentId: document.getElementById("adm-u-dept").value,
      role: document.getElementById("adm-u-role").value,
      jobTitle: document.getElementById("adm-u-job").value.trim()
    };

    if (window.DataService.isCloudMode) {
      const { data: { session } } = await window.DataService.supabase.auth.getSession();
      const res = await fetch(window.APP_CONFIG.ADMIN_API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: "create_user", ...payload })
      });
      const r = await res.json();
      if (!res.ok) return window.App.toast(r.error || "Lỗi tạo user", "error");
    } else {
      const db = window.DataService.getLocalDB();
      if (db.users.some(u => u.username === payload.username)) {
        return window.App.toast("Mã đăng nhập đã tồn tại!", "error");
      }
      db.users.push({
        id: "u_" + Date.now(), ...payload, passwordHash: "123456",
        mustChangePassword: true, isActive: true
      });
      window.DataService.saveLocalDB(db);
    }
    window.App.toast(`Đã tạo tài khoản ${payload.username} (MK tạm: 123456)!`, "success");
    this.render();
    window.App.populateTargetUserDropdown();
  },

  async importUsersExcel(inp) {
    const file = inp.files[0];
    if (!file) return;
    const wb = XLSX.read(await file.arrayBuffer());
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    if (!window.DataService.isCloudMode) {
      const db = window.DataService.getLocalDB();
      let added = 0;
      rows.forEach((r, i) => {
        const un = String(r.username || "").trim().toLowerCase();
        if (un && !db.users.some(u => u.username === un)) {
          db.users.push({
            id: "u_imp_" + Date.now() + "_" + i,
            username: un, fullName: r.fullName || un,
            departmentId: r.deptId || "TO_TOAN_LY",
            role: r.role || "teacher", jobTitle: r.jobTitle || "Giáo viên THPT",
            passwordHash: "123456", mustChangePassword: true, isActive: true
          });
          added++;
        }
      });
      window.DataService.saveLocalDB(db);
      window.App.toast(`Đã nạp ${added} tài khoản mới từ Excel!`, "success");
      this.render();
      window.App.populateTargetUserDropdown();
    } else {
      const { data: { session } } = await window.DataService.supabase.auth.getSession();
      await fetch(window.APP_CONFIG.ADMIN_API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: "bulk_create", users: rows })
      });
      this.render();
    }
    inp.value = "";
  },

  async resetPassword(userId, username) {
    const tempPw = Math.random().toString(36).slice(-6);
    if (window.DataService.isCloudMode) {
      const { data: { session } } = await window.DataService.supabase.auth.getSession();
      await fetch(window.APP_CONFIG.ADMIN_API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: "reset_password", userId, newPassword: tempPw })
      });
    } else {
      const db = window.DataService.getLocalDB();
      const u = db.users.find(x => x.id === userId);
      if (u) { u.passwordHash = tempPw; u.mustChangePassword = true; }
      window.DataService.saveLocalDB(db);
    }
    alert(`Đã cấp lại mật khẩu tạm cho [${username}]: ${tempPw}\n(Viên chức sẽ được yêu cầu đổi mật khẩu ngay khi đăng nhập)`);
  },

  async toggleUserActive(userId, active) {
    if (!window.DataService.isCloudMode) {
      const db = window.DataService.getLocalDB();
      const u = db.users.find(x => x.id === userId);
      if (u) u.isActive = active;
      window.DataService.saveLocalDB(db);
    } else {
      await window.DataService.supabase.from("profiles").update({ is_active: active }).eq("id", userId);
    }
    this.render();
  },

  async toggleLock(periodId, lock) {
    await window.DataService.togglePeriodLock(periodId, lock);
    this.render();
  }
};
