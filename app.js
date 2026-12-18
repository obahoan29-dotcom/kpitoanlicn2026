window.App = {
  currentUser: null,
  targetUser: null,
  selectedQuarterId: "Q2",
  selectedPeriodId: "T12_2026",
  coverVisible: true,

  async init() {
    window.DataService.init();
    await this.applyVisuals();
    this.renderPortalQuarters();
    await this.renderPortalDepts();

    document.getElementById("login-form").addEventListener("submit", (e) => this.handleLogin(e));
    document.getElementById("force-pw-form").addEventListener("submit", (e) => this.handleForcePassword(e));
    document.getElementById("import-json-backup").addEventListener("change", (e) => {
      if (e.target.files[0]) window.DataService.importFullBackupJSON(e.target.files[0]);
      e.target.value = "";
    });

    window.File1Importer.init();
    window.ModalKPI.initDropdown();
    window.CommonCriteria.init();
  },

  async applyVisuals() {
    const s = await window.DataService.getSettings();
    const bannerEl = document.getElementById("portal-top-banner");
    const coverEl = document.getElementById("portal-cover-img");
    if (bannerEl) {
      bannerEl.style.backgroundImage = `url('${s.topBannerUrl || window.APP_CONFIG.DEFAULT_BANNER_IMG}')`;
    }
    if (coverEl) {
      coverEl.src = s.coverPhotoUrl || window.APP_CONFIG.DEFAULT_COVER_IMG;
    }
  },

  toggleCoverPhoto() {
    this.coverVisible = !this.coverVisible;
    document.getElementById("portal-cover-box").classList.toggle("hidden", !this.coverVisible);
    document.getElementById("btn-toggle-cover").innerText = this.coverVisible ? "🔽 Ẩn ảnh bìa trường" : "🔼 Hiện ảnh bìa trường";
  },

  toggleTheme() {
    document.body.classList.toggle("dark-mode");
  },

  renderPortalQuarters() {
    const wrap = document.getElementById("portal-quarters-grid");
    wrap.innerHTML = window.APP_CONFIG.QUARTERS.map(q => `
      <button class="quarter-card ${q.id === this.selectedQuarterId ? "active" : ""}" onclick="App.selectQuarter('${q.id}','${q.defaultPeriodId}')">
        <div class="q-title">${q.title}</div>
        <div class="q-sub">${q.sub}</div>
      </button>
    `).join("");
    const activeQ = window.APP_CONFIG.QUARTERS.find(x => x.id === this.selectedQuarterId);
    document.getElementById("working-quarter-pill").innerText = `Đang làm việc: ${activeQ.title} (${activeQ.sub})`;
  },

  selectQuarter(qId, periodId) {
    this.selectedQuarterId = qId;
    this.selectedPeriodId = periodId;
    this.renderPortalQuarters();
  },

  async renderPortalDepts() {
    const depts = await window.DataService.getDepartments();
    const users = await window.DataService.getUsers();
    document.getElementById("total-members-pill").innerText = `Tổng toàn trường: ${users.length} thành viên (hỗ trợ 80+ TV)`;

    const grid = document.getElementById("portal-depts-grid");
    grid.innerHTML = depts.map(d => {
      const count = users.filter(u => u.departmentId === d.id).length;
      const cls = d.highlight === "gold" ? "dept-gold" : (d.highlight === "blue" ? "dept-blue" : "");
      return `
        <button class="dept-card ${cls}" onclick="App.openDeptLogin('${d.id}')">
          <div class="dept-name">${d.icon || "🏫"} ${d.name}</div>
          <div class="dept-count">${count} TV</div>
        </button>`;
    }).join("");
  },

  async openDeptLogin(deptId) {
    const depts = await window.DataService.getDepartments();
    const users = await window.DataService.getUsers();
    const dept = depts.find(d => d.id === deptId);
    const deptUsers = deptId === "ADMIN_SUPREME" ? users.filter(u => u.role === "admin") : users.filter(u => u.departmentId === deptId);

    document.getElementById("login-modal-title").innerText =
      deptId === "ADMIN_SUPREME" ? "👑 Đăng nhập Quản trị viên Tối cao" : `🔐 Đăng nhập — ${dept?.name || deptId}`;
    document.getElementById("login-error").classList.add("hidden");

    const quickList = document.getElementById("dept-member-quick-list");
    if (deptUsers.length) {
      quickList.innerHTML = `<div class="muted" style="margin-bottom:6px">Chọn nhanh thành viên trong đơn vị (MK mẫu: <code>123456</code>):</div>` +
        `<div class="quick-login-grid">` +
        deptUsers.map(u => `<button type="button" class="btn btn-outline btn-xs" onclick="App.quickFillLogin('${u.username}')">👤 ${u.fullName} (${u.username})</button>`).join("") +
        `</div>`;
      this.quickFillLogin(deptUsers[0].username);
    } else {
      quickList.innerHTML = `<div class="muted">Nhập mã tài khoản do Admin cấp (hoặc chọn mẫu <code>hoanpc</code> / <code>admin</code>, MK <code>123456</code>).</div>`;
      document.getElementById("login-username").value = "";
      document.getElementById("login-password").value = "";
    }

    document.getElementById("dept-login-modal").classList.remove("hidden");
  },

  openSupremeAdmin() {
    if (this.currentUser?.role === "admin") {
      document.getElementById("workspace-modal").classList.remove("hidden");
      this.switchTab("tab-admin");
    } else {
      this.openDeptLogin("ADMIN_SUPREME");
    }
  },

  quickFillLogin(username) {
    document.getElementById("login-username").value = username;
    document.getElementById("login-password").value = "123456";
  },

  async handleLogin(e) {
    e.preventDefault();
    const errBox = document.getElementById("login-error");
    errBox.classList.add("hidden");
    try {
      const user = await window.DataService.login(
        document.getElementById("login-username").value,
        document.getElementById("login-password").value
      );
      this.currentUser = user;
      this.targetUser = user;
      document.getElementById("dept-login-modal").classList.add("hidden");

      if (user.mustChangePassword) {
        document.getElementById("force-pw-modal").classList.remove("hidden");
      } else {
        await this.enterWorkspace();
      }
    } catch (err) {
      errBox.innerText = err.message;
      errBox.classList.remove("hidden");
    }
  },

  openChangePw() {
    document.getElementById("new-pw-1").value = "";
    document.getElementById("new-pw-2").value = "";
    document.getElementById("force-pw-err").classList.add("hidden");
    document.getElementById("force-pw-modal").classList.remove("hidden");
  },

  async handleForcePassword(e) {
    e.preventDefault();
    const p1 = document.getElementById("new-pw-1").value;
    const p2 = document.getElementById("new-pw-2").value;
    const err = document.getElementById("force-pw-err");
    if (p1 !== p2) { err.innerText = "Hai mật khẩu không khớp!"; return err.classList.remove("hidden"); }
    await window.DataService.changePassword(this.currentUser.id, p1);
    this.currentUser.mustChangePassword = false;
    document.getElementById("force-pw-modal").classList.add("hidden");
    this.toast("Đã đổi mật khẩu riêng thành công!", "success");
    if (document.getElementById("workspace-modal").classList.contains("hidden")) {
      await this.enterWorkspace();
    }
  },

  async enterWorkspace() {
    // Mở Modal làm việc phóng 100% toàn màn hình
    document.getElementById("workspace-modal").classList.remove("hidden");
    const roleLabel = { admin: "Admin Tối cao", dept_head: "Tổ trưởng / Tổ phó", teacher: "Giáo viên / Nhân viên" }[this.currentUser.role];
    document.getElementById("user-badge").innerText = `${this.currentUser.fullName} (${this.currentUser.username}) • ${roleLabel}`;
    document.getElementById("btn-admin-tab").classList.toggle("hidden", this.currentUser.role !== "admin");

    await this.populateTargetUserDropdown();
    await this.refreshCurrentView();
    this.switchTab(this.currentUser.role === "admin" && this.currentUser.username === "admin" ? "tab-admin" : "tab-file1");
  },

  closeWorkspace() {
    document.getElementById("workspace-modal").classList.add("hidden");
  },

  async populateTargetUserDropdown() {
    const bar = document.getElementById("reviewer-bar");
    if (this.currentUser.role === "teacher") { bar.classList.add("hidden"); return; }
    bar.classList.remove("hidden");
    const users = await window.DataService.getUsers();
    const list = this.currentUser.role === "admin" ? users : users.filter(u => u.departmentId === this.currentUser.departmentId);
    const sel = document.getElementById("target-user-select");
    sel.innerHTML = list.map(u => `<option value="${u.id}" ${u.id === this.targetUser.id ? "selected" : ""}>${u.fullName} (${u.username}) - ${u.jobTitle || ""}</option>`).join("");
    sel.onchange = async (e) => {
      this.targetUser = list.find(u => u.id === e.target.value) || this.currentUser;
      await this.refreshCurrentView();
    };
  },

  async refreshCurrentView() {
    await window.File1Importer.loadForTargetUser(this.targetUser.id);
    await window.CommonCriteria.load();
    await window.YearlySummary.render();
    if (this.currentUser.role === "admin") await window.AdminPanel.render();
  },

  switchTab(tabId) {
    document.querySelectorAll(".tab-panel").forEach(el => el.classList.add("hidden"));
    document.getElementById(tabId).classList.remove("hidden");
    document.querySelectorAll(".nav-tab-btn").forEach(btn => btn.classList.toggle("active-tab", btn.dataset.tab === tabId));
    if (tabId === "tab-yearly") window.YearlySummary.render();
    if (tabId === "tab-common") window.CommonCriteria.load();
    if (tabId === "tab-admin") window.AdminPanel.render();
  },

  openEvidenceModal(name, url, mimeType) {
    document.getElementById("preview-title").innerText = `Minh chứng: ${name}`;
    const body = document.getElementById("preview-body");
    if (!url) {
      body.innerHTML = `<p class="muted">Không tìm thấy tệp minh chứng trong bộ nhớ máy này.</p>`;
    } else if (mimeType.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif)/i.test(name) || url.startsWith("data:image")) {
      body.innerHTML = `<img src="${url}" style="max-width:100%;max-height:66vh;border-radius:8px" /><br/><br/><a class="btn btn-primary" href="${url}" download="${name}">⬇️ Tải xuống</a>`;
    } else {
      body.innerHTML = `<p>Tệp đính kèm: <b>${name}</b></p><a class="btn btn-primary" href="${url}" download="${name}" target="_blank">⬇️ Mở / Tải xuống</a>`;
    }
    document.getElementById("preview-modal").classList.remove("hidden");
  },

  async resetDemoData() {
    if (!confirm("Khôi phục lại toàn bộ dữ liệu mẫu ban đầu?")) return;
    localStorage.removeItem("YKB_KPI_DB_V2");
    if (window.LocalVault) await window.LocalVault.clearAll();
    location.reload();
  },

  toast(msg, type = "") {
    const box = document.getElementById("toast-container");
    const div = document.createElement("div");
    div.className = `toast ${type}`;
    div.innerText = msg;
    box.appendChild(div);
    setTimeout(() => div.remove(), 3500);
  }
};

window.addEventListener("DOMContentLoaded", () => window.App.init());
