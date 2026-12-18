window.App = {
  currentUser: null,
  targetUser: null,

  async init() {
    window.DataService.init();
    const settings = await window.DataService.getSettings();
    this.applySchoolBg(settings.schoolBgUrl || settings.school_bg_url || "");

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

  applySchoolBg(url) {
    const el = document.getElementById("school-bg-layer");
    el.style.backgroundImage = url ? `url('${url}')` : "linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)";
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

      if (user.mustChangePassword) {
        document.getElementById("force-pw-modal").classList.remove("hidden");
      } else {
        await this.enterApp();
      }
    } catch (err) {
      errBox.innerText = err.message;
      errBox.classList.remove("hidden");
    }
  },

  async handleForcePassword(e) {
    e.preventDefault();
    const p1 = document.getElementById("new-pw-1").value;
    const p2 = document.getElementById("new-pw-2").value;
    const err = document.getElementById("force-pw-err");
    if (p1 !== p2) {
      err.innerText = "Hai mật khẩu không khớp!";
      return err.classList.remove("hidden");
    }
    await window.DataService.changePassword(this.currentUser.id, p1);
    this.currentUser.mustChangePassword = false;
    document.getElementById("force-pw-modal").classList.add("hidden");
    this.toast("Đã đổi mật khẩu riêng thành công!", "success");
    await this.enterApp();
  },

  async enterApp() {
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("main-app").classList.remove("hidden");

    const roleLabel = { admin: "Quản trị viên (BGH)", dept_head: "Tổ trưởng / Tổ phó", teacher: "Giáo viên / Nhân viên" }[this.currentUser.role];
    document.getElementById("user-badge").innerText = `${this.currentUser.fullName} (${this.currentUser.username}) • ${roleLabel}`;

    if (this.currentUser.role === "admin") {
      document.getElementById("btn-admin-tab").classList.remove("hidden");
    } else {
      document.getElementById("btn-admin-tab").classList.add("hidden");
    }

    await this.populateTargetUserDropdown();
    await this.refreshCurrentView();
  },

  async populateTargetUserDropdown() {
    const bar = document.getElementById("reviewer-bar");
    if (this.currentUser.role === "teacher") {
      bar.classList.add("hidden");
      return;
    }
    bar.classList.remove("hidden");
    const users = await window.DataService.getUsers();
    const list = this.currentUser.role === "admin"
      ? users
      : users.filter(u => u.departmentId === this.currentUser.departmentId);

    const sel = document.getElementById("target-user-select");
    sel.innerHTML = list.map(u => `<option value="${u.id}" ${u.id === this.targetUser.id ? "selected" : ""}>${u.fullName} (${u.username}) - ${u.jobTitle || ""}</option>`).join("");
    sel.onchange = async (e) => {
      this.targetUser = list.find(u => u.id === e.target.value) || this.currentUser;
      await this.refreshCurrentView();
    };
    document.getElementById("role-mode-label").innerText = this.currentUser.role === "admin" ? "Quyền Toàn trường" : "Quyền Tổ chuyên môn";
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
    if (tabId === "tab-yearly") window.YearlySummary.render();
    if (tabId === "tab-common") window.CommonCriteria.load();
    if (tabId === "tab-admin") window.AdminPanel.render();
  },

  logout() {
    location.reload();
  },

  toast(msg, type = "") {
    const box = document.getElementById("toast-container");
    const div = document.createElement("div");
    div.className = `toast ${type}`;
    div.innerText = msg;
    box.appendChild(div);
    setTimeout(() => div.remove(), 3800);
  }
};

window.addEventListener("DOMContentLoaded", () => window.App.init());