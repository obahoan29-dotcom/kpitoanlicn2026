window.App = {
  currentUser: null,
  targetUser: null,
  selectedQuarterId: "Q2",
  selectedPeriodId: "Q2_T12_2026_02_2027",
  selectedDeptId: null,
  coverVisible: true,
  openedViaAdminBtn: false,
  pendingAdminAddDeptId: null,
  _guestGuideMode: false,
  _inited: false,

  async init() {
    if (this._inited) return;
    this._inited = true;

    this.initTheme();
    window.DataService.init();

    const curQ = window.APP_CONFIG.getCurrentQuarterInfo();
    this.selectedQuarterId = curQ.quarterId;
    this.selectedPeriodId = curQ.periodId;
    if (window.CommonCriteria) window.CommonCriteria.currentPeriodId = curQ.periodId;
    if (window.ModalKPI) window.ModalKPI.currentPeriodId = curQ.periodId;
    if (window.ApprovalDashboard) window.ApprovalDashboard.filterPeriodId = curQ.periodId;

    document.getElementById("login-form")?.addEventListener("submit", (e) => this.handleLogin(e));
    document.getElementById("force-pw-form")?.addEventListener("submit", (e) => this.handleForcePassword(e));
    document.getElementById("profile-form")?.addEventListener("submit", (e) => this.saveProfileModal(e));

    document.addEventListener("click", (e) => {
      const tm = document.getElementById("theme-picker-menu");
      const tb = document.getElementById("btn-theme-toggle");
      if (tm && !tm.contains(e.target) && e.target !== tb && !tb?.contains(e.target)) {
        tm.classList.add("hidden");
      }
    });

    this.updateAdminOnlyControls();
    this.applyVisuals();
    this.renderPortalQuarters();
    this.renderPortalDepts();

    const choicePeriodSel = document.getElementById("choice-period-select");
    if (choicePeriodSel) {
      choicePeriodSel.innerHTML = window.APP_CONFIG.PERIODS.map(p => `<option value="${p.id}">${p.label}</option>`).join("");
      choicePeriodSel.value = this.selectedPeriodId;
      choicePeriodSel.addEventListener("change", (e) => {
        this.selectedPeriodId = e.target.value;
        if (window.CommonCriteria) window.CommonCriteria.currentPeriodId = e.target.value;
        if (window.ModalKPI) window.ModalKPI.currentPeriodId = e.target.value;
        this.refreshChoiceScores();
      });
    }

    try { window.File1Importer?.init(); } catch (e) { console.warn(e); }
    try { window.ModalKPI?.initDropdown(); } catch (e) { console.warn(e); }
    try { window.CommonCriteria?.init(); } catch (e) { console.warn(e); }
    try { window.PdfGuideViewer?.init(); } catch (e) { console.warn(e); }
    try { window.AdminPanel?.bindForms?.(); } catch (e) { console.warn(e); }
    try { window.AdminPanel?.initViewKpiDropdown?.(); } catch (e) { console.warn(e); }
    try {
      window.PortalNews?.init?.();
      window.PortalNews?.render?.();
    } catch (e) { console.warn(e); }
  },

  isAdminSession() {
    return Boolean(this.currentUser && this.currentUser.role === "admin" && !this._guestGuideMode);
  },

  updateAdminOnlyControls() {
    const isAdm = this.isAdminSession();
    document.getElementById("portal-json-backup-group")?.classList.toggle("hidden", !isAdm);
    document.getElementById("btn-kpi-save-json")?.classList.toggle("hidden", !isAdm);
  },

  initTheme() {
    const mode = localStorage.getItem("YKB_THEME") || "dark";
    this.setTheme(mode, false);
  },

  setTheme(mode = "dark", showToast = true) {
    const valid = ["dark", "colorful", "light"].includes(mode) ? mode : "dark";
    document.body.classList.remove("dark-mode", "colorful-mode");
    if (valid === "dark") document.body.classList.add("dark-mode");
    if (valid === "colorful") document.body.classList.add("colorful-mode");

    localStorage.setItem("YKB_THEME", valid);
    const labels = {
      dark: "🎨 Giao diện hiển thị: Nền tối ▾",
      colorful: "🎨 Giao diện hiển thị: Nhiều màu sắc ▾",
      light: "🎨 Giao diện hiển thị: Nền sáng ▾"
    };
    const btn = document.getElementById("btn-theme-toggle");
    if (btn) btn.innerText = labels[valid];
    document.getElementById("theme-picker-menu")?.classList.add("hidden");
    if (showToast) {
      const names = { dark: "🌙 Chế độ Nền tối", colorful: "🌈 Chế độ Nhiều màu sắc", light: "☀️ Chế độ Nền sáng" };
      this.toast(`Đã chuyển sang ${names[valid]}`, "success");
    }
  },

  toggleThemeMenu(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById("theme-picker-menu");
    const btn = document.getElementById("btn-theme-toggle");
    if (!menu || !btn) return;
    const cur = localStorage.getItem("YKB_THEME") || "dark";
    menu.innerHTML = `
      <div class="dropdown-group-label">Chọn Giao diện hiển thị (Toàn web &amp; mọi Modal)</div>
      <button type="button" class="dropdown-item" onclick="App.setTheme('dark')">
        <span>🌙 <b>Nền tối</b> (Mặc định dịu mắt)</span><span>${cur === "dark" ? "✅" : ""}</span>
      </button>
      <button type="button" class="dropdown-item" onclick="App.setTheme('colorful')">
        <span>🌈 <b>Nhiều màu sắc đẹp mắt</b></span><span>${cur === "colorful" ? "✅" : ""}</span>
      </button>
      <button type="button" class="dropdown-item" onclick="App.setTheme('light')">
        <span>☀️ <b>Nền sáng</b> (Truyền thống)</span><span>${cur === "light" ? "✅" : ""}</span>
      </button>`;
    const rect = btn.getBoundingClientRect();
    menu.style.left = Math.min(rect.left, window.innerWidth - 250) + "px";
    menu.style.top = (rect.bottom + 4) + "px";
    menu.classList.toggle("hidden");
  },

  toggleTheme() {
    const cur = localStorage.getItem("YKB_THEME") || "dark";
    const next = cur === "dark" ? "colorful" : cur === "colorful" ? "light" : "dark";
    this.setTheme(next, true);
  },

  togglePwVis(inputId, btnEl) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    const isPw = inp.type === "password";
    inp.type = isPw ? "text" : "password";
    if (btnEl) btnEl.innerText = isPw ? "🙈" : "👁️";
  },

  async onCloudSynced() {
    await this.applyVisuals();
    await window.PortalNews?.render?.();
    if (!this.currentUser) {
      await this.renderPortalDepts();
    } else {
      await this.populateTargetUserDropdown();
      if (!document.getElementById("choice-modal")?.classList.contains("hidden")) {
        await this.refreshChoiceScores();
      }
    }
  },

  async applyVisuals() {
    const s = await window.DataService.getSettings();
    const bannerEl = document.getElementById("portal-top-banner");
    const coverEl = document.getElementById("portal-cover-img");
    if (bannerEl) bannerEl.style.backgroundImage = `url('${s.topBannerUrl || window.APP_CONFIG.DEFAULT_BANNER_IMG}')`;
    if (coverEl) {
      coverEl.onerror = () => {
        if (coverEl.src !== window.APP_CONFIG.DEFAULT_COVER_IMG) {
          coverEl.src = window.APP_CONFIG.DEFAULT_COVER_IMG;
        }
      };
      coverEl.src = s.coverPhotoUrl || window.APP_CONFIG.DEFAULT_COVER_IMG;
    }
  },

  toggleCoverPhoto() {
    this.coverVisible = !this.coverVisible;
    document.getElementById("portal-cover-box")?.classList.toggle("hidden", !this.coverVisible);
  },

  closeModal(id) {
    document.getElementById(id)?.classList.add("hidden");
    document.getElementById("admin-view-kpi-menu")?.classList.add("hidden");
    document.getElementById("adm-job-floating-dd")?.remove();
  },

  renderPortalQuarters() {
    const wrap = document.getElementById("portal-quarters-grid");
    wrap.innerHTML = window.APP_CONFIG.QUARTERS.map(q => `
      <button class="quarter-card ${q.id === this.selectedQuarterId ? "active" : ""}" onclick="App.selectQuarter('${q.id}','${q.defaultPeriodId}')">
        <div class="q-title">${q.title}</div><div class="q-sub">${q.sub}</div>
      </button>`).join("");
    const activeQ = window.APP_CONFIG.QUARTERS.find(x => x.id === this.selectedQuarterId);
    document.getElementById("working-quarter-pill").innerText = `Đang làm việc: ${activeQ.title} (${activeQ.sub})`;
  },

  selectQuarter(qId, periodId) {
    this.selectedQuarterId = qId;
    this.selectedPeriodId = periodId;
    if (window.CommonCriteria) window.CommonCriteria.currentPeriodId = periodId;
    if (window.ModalKPI) window.ModalKPI.currentPeriodId = periodId;
    if (window.ApprovalDashboard) window.ApprovalDashboard.filterPeriodId = periodId;
    this.renderPortalQuarters();
  },

  async renderPortalDepts() {
    const [depts, users] = await Promise.all([
      window.DataService.getDepartments(),
      window.DataService.getUsers()
    ]);
    const countMap = {};
    users.forEach(u => { countMap[u.departmentId] = (countMap[u.departmentId] || 0) + 1; });

    document.getElementById("total-members-pill").innerText = `Tổng toàn trường: ${users.length} thành viên (hỗ trợ 80+ TV)`;

    const grid = document.getElementById("portal-depts-grid");
    if (this.selectedDeptId) {
      const activeDept = depts.find(d => d.id === this.selectedDeptId);
      if (!activeDept || activeDept.locked) this.selectedDeptId = null;
    }

    grid.innerHTML = depts.map((d, idx) => {
      const count = countMap[d.id] || 0;
      const locked = Boolean(d.locked);
      const toneCls = d.highlight === "gold"
        ? "dept-gold dept-tone-0"
        : d.highlight === "blue"
          ? "dept-blue dept-tone-1"
          : `dept-tone-${(idx % 7) + 1}`;
      const cls = [
        toneCls,
        this.selectedDeptId === d.id && !locked ? "dept-selected" : "",
        locked ? "dept-locked" : ""
      ].join(" ");
      return `<button type="button" data-dept-id="${d.id}" class="dept-card ${cls}" onclick="App.selectPortalDept('${d.id}')">
        <div class="dept-name">${locked ? "🔒" : (d.icon || "🏫")} ${d.name}</div>
        <div class="dept-count">${count} thành viên</div>
        ${locked ? `<div class="dept-lock-badge">🔒 Tổ đã bị khóa</div>` : ""}
      </button>`;
    }).join("");

    if (this.selectedDeptId) {
      this.insertInlineDeptDrawer(this.selectedDeptId, depts, users);
    }
  },

  insertInlineDeptDrawer(deptId, depts, users) {
    const grid = document.getElementById("portal-depts-grid");
    document.getElementById("dept-members-drawer")?.remove();
    const dept = depts.find(d => d.id === deptId);
    if (!dept || dept.locked || !grid) return;

    const cards = Array.from(grid.querySelectorAll(".dept-card"));
    const selectedBtn = cards.find(c => c.dataset.deptId === deptId);
    if (!selectedBtn) return;

    const selTop = selectedBtn.getBoundingClientRect().top;
    let lastInRow = selectedBtn;
    for (const c of cards) {
      if (Math.abs(c.getBoundingClientRect().top - selTop) < 10) {
        lastInRow = c;
      }
    }

    const deptUsers = users.filter(u => u.departmentId === deptId);
    const rowsHtml = deptUsers.length
      ? deptUsers.map((u, idx) => `
          <tr class="dept-member-row" onclick="App.openMemberLoginModal('${u.id}')">
            <td class="text-center"><b>${idx + 1}</b></td>
            <td><b style="font-size:0.98rem">${u.fullName}</b></td>
            <td>${u.jobTitle || "Giáo viên"}</td>
            <td>${u.permissionLabel || "Thành viên Tổ"}</td>
            <td><code><b>${u.username}</b></code></td>
            <td>${[u.degree || "", u.hsl ? "HSL " + u.hsl : ""].filter(Boolean).join(" • ") || "—"}</td>
            <td class="text-center">
              <span class="pill ${u.isActive ? "pill-open" : "pill-locked"}">${u.isActive ? "🔓 Đăng nhập ➜" : "🔒 Đã khóa"}</span>
            </td>
          </tr>`).join("")
      : `<tr><td colspan="7" class="text-center muted" style="padding:14px">Tổ <b>${dept.name}</b> chưa có thành viên nào. Admin có thể bấm nút <b>➕ Thêm Giáo viên vào Tổ này</b>.</td></tr>`;

    const drawer = document.createElement("div");
    drawer.id = "dept-members-drawer";
    drawer.className = "dept-members-drawer";
    drawer.innerHTML = `
      <div class="dept-drawer-header">
        <div>
          <b style="font-size:1.08rem;color:#1e3a8a">👥 Danh sách thành viên — ${dept.icon || "🏫"} ${dept.name} (${deptUsers.length} người)</b>
          <div class="muted" style="font-size:0.84rem">Bấm vào dòng họ tên của bạn để mở màn hình đăng nhập</div>
        </div>
        <div class="btn-group">
          <button type="button" class="btn btn-glass-emerald btn-xs" onclick="App.openSupremeAddTeacher('${deptId}')">➕ Thêm Giáo viên vào Tổ này</button>
          <button type="button" class="btn btn-outline btn-xs" onclick="App.selectPortalDept('${deptId}')">Thu gọn ▲</button>
        </div>
      </div>
      <div class="table-scroll">
        <table class="dept-member-table">
          <thead>
            <tr>
              <th style="width:52px;text-align:center">1. STT</th>
              <th>2. Họ và tên</th>
              <th>3. Chức vụ</th>
              <th>4. Vai trò / Thành viên tổ</th>
              <th>5. Mã ĐN</th>
              <th>6. Trình độ / HSL</th>
              <th style="width:145px;text-align:center">7. Đăng nhập</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;

    lastInRow.insertAdjacentElement("afterend", drawer);

    requestAnimationFrame(() => {
      selectedBtn.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  },

  async selectPortalDept(deptId) {
    const [depts, users] = await Promise.all([
      window.DataService.getDepartments(),
      window.DataService.getUsers()
    ]);
    const dept = depts.find(d => d.id === deptId);
    if (!dept) return;
    if (dept.locked) {
      this.selectedDeptId = null;
      document.getElementById("dept-members-drawer")?.remove();
      return this.toast(`🔒 Tổ "${dept.name}" đang bị Admin khóa, không thể đăng nhập!`, "error");
    }

    if (this.selectedDeptId === deptId) {
      this.selectedDeptId = null;
      document.getElementById("dept-members-drawer")?.remove();
      document.querySelectorAll("#portal-depts-grid .dept-card.dept-selected").forEach(el => el.classList.remove("dept-selected"));
      return;
    }

    this.selectedDeptId = deptId;
    document.querySelectorAll("#portal-depts-grid .dept-card").forEach(el => {
      el.classList.toggle("dept-selected", el.dataset.deptId === deptId);
    });
    this.insertInlineDeptDrawer(deptId, depts, users);
  },

  async openMemberLoginModal(userId) {
    this.openedViaAdminBtn = false;
    this._guestGuideMode = false;
    const users = await window.DataService.getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) return;
    const depts = await window.DataService.getDepartments();
    const dept = depts.find(d => d.id === user.departmentId);
    if (dept?.locked && user.role !== "admin") {
      return this.toast(`🔒 Tổ "${dept.name}" đang bị Admin khóa!`, "error");
    }

    document.getElementById("login-modal-title").innerText = `🔐 Đăng nhập — ${user.fullName}`;
    document.getElementById("login-error").classList.add("hidden");
    document.getElementById("dept-member-quick-list").innerHTML = `
      <div class="adm-subbox-blue" style="font-size:0.88rem">
        <div><b>Họ và tên:</b> ${user.fullName} &nbsp;|&nbsp; <b>Chức danh:</b> ${user.jobTitle || "Giáo viên"}</div>
        <div><b>Đơn vị:</b> ${dept?.name || ""} &nbsp;|&nbsp; <b>Quyền:</b> ${user.permissionLabel || user.role}</div>
        <div style="font-size:0.8rem;margin-top:3px;opacity:0.9">Nhập mật khẩu do Admin cấp (Tài khoản mới/reset mặc định: <code>123456</code>).</div>
      </div>`;

    document.getElementById("login-username").value = user.username;
    const pwInp = document.getElementById("login-password");
    pwInp.value = "";
    pwInp.type = "password";
    document.getElementById("dept-login-modal").classList.remove("hidden");
    setTimeout(() => pwInp.focus(), 40);
  },

  async openDeptLogin(mode) {
    this.openedViaAdminBtn = (mode === "ADMIN_SUPREME");
    this._guestGuideMode = false;
    const users = await window.DataService.getUsers();
    const adminUsers = users.filter(u =>
      u.role === "admin" && !u.isPrincipal && String(u.username || "").toLowerCase() !== "thanhnc2026"
    );

    document.getElementById("login-modal-title").innerText = "👑 Đăng nhập Quản trị viên Tối cao";
    document.getElementById("login-error").classList.add("hidden");

    const quickList = document.getElementById("dept-member-quick-list");
    quickList.innerHTML = `<div class="muted" style="margin-bottom:6px">Chọn tài khoản Quản trị viên Tối cao:</div><div class="quick-login-grid">` +
      adminUsers.map(u => `<button type="button" class="btn btn-outline btn-xs" onclick="App.quickFillLogin('${u.username}')">👑 ${u.fullName} (${u.username})</button>`).join("") + `</div>`;
    if (adminUsers[0]) this.quickFillLogin(adminUsers[0].username);

    document.getElementById("dept-login-modal").classList.remove("hidden");
    setTimeout(() => document.getElementById("login-password").focus(), 40);
  },

  openSupremeAdmin() {
    this.pendingAdminAddDeptId = null;
    if (this.currentUser?.role === "admin" && !this._guestGuideMode) {
      this.openSubModal("admin-modal");
    } else {
      this.openDeptLogin("ADMIN_SUPREME");
    }
  },

  openSupremeAddTeacher(deptId = null) {
    this.pendingAdminAddDeptId = deptId;
    if (this.currentUser?.role === "admin" && !this._guestGuideMode) {
      this.openSubModal("admin-modal").then(() => {
        window.AdminPanel.openAddUserModal(deptId);
      });
    } else {
      this.toast("Vui lòng đăng nhập tài khoản Admin Tối cao để thêm Giáo viên!", "");
      this.openDeptLogin("ADMIN_SUPREME");
    }
  },

  async openHomepageNewsEditor() {
    this.closeModal("admin-modal");
    this.closeModal("choice-modal");
    if (window.PortalNews) {
      window.PortalNews.adminEditEnabled = true;
      await window.PortalNews.render();
    }
    const sec = document.getElementById("portal-news-section");
    if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
  },

  openGuideOnly() {
    if (!this.currentUser) {
      this._guestGuideMode = true;
      this.currentUser = { id: "u_hoan", username: "hoanpc2026", fullName: "Phạm Công Hoan", role: "dept_head", departmentId: "TO_TOAN_LY_CN", permissionLabel: "Toán – Lý – CN (Quản lý tổ)" };
      this.targetUser = this.currentUser;
    }
    this.updateAdminOnlyControls();
    this.populateTargetUserDropdown().then(() => {
      window.ModalKPI.open(this.selectedPeriodId).then(() => {
        window.PdfGuideViewer?.openDocument("guide_8", "split");
      });
    });
  },

  quickFillLogin(username) {
    document.getElementById("login-username").value = username;
    const pwInp = document.getElementById("login-password");
    pwInp.value = "";
    pwInp.type = "password";
    pwInp.focus();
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
      this._guestGuideMode = false;
      this.currentUser = { ...user };
      this.targetUser = { ...user };
      this.closeModal("dept-login-modal");
      window.DataService.refreshSyncBar();
      window.PortalNews?.render?.();

      if (user.mustChangePassword) {
        this.updateAdminOnlyControls();
        this.openForcePasswordModal(true);
      } else {
        await this.enterMainFlow();
      }
    } catch (err) {
      errBox.innerText = err.message;
      errBox.classList.remove("hidden");
    }
  },

  openForcePasswordModal(isForcedFirstLogin = false) {
    const p1 = document.getElementById("new-pw-1");
    const p2 = document.getElementById("new-pw-2");
    p1.value = ""; p1.type = "password";
    p2.value = ""; p2.type = "password";
    document.querySelectorAll("#force-pw-modal .pw-eye-btn").forEach(b => { b.innerText = "👁️"; });
    document.getElementById("force-pw-err").classList.add("hidden");
    const reasonBox = document.getElementById("force-pw-reason");
    if (isForcedFirstLogin) {
      reasonBox.innerHTML = "⚠️ Đây là lần đăng nhập đầu tiên hoặc mật khẩu vừa được Admin cấp/reset lại. Bạn <b>bắt buộc phải đổi mật khẩu mới (≥ 6 ký tự)</b> trước khi vào hệ thống!";
      reasonBox.classList.remove("hidden");
    } else {
      reasonBox.classList.add("hidden");
    }
    document.getElementById("force-pw-modal").classList.remove("hidden");
    setTimeout(() => p1.focus(), 50);
  },

  openChangePw() { this.openForcePasswordModal(false); },

  async openProfileModal() {
    const u = this.targetUser || this.currentUser;
    if (!u) return;
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === u.departmentId)?.name || "";

    document.getElementById("prof-user-header").innerHTML =
      `👤 Đang cập nhật lý lịch cho: <b>${u.fullName}</b> (${u.username}) • Chức danh: <b>${u.jobTitle || "Giáo viên"}</b> • Tổ: <b>${deptName}</b>`;
    document.getElementById("prof-birth-year").value = u.birthYear || "";
    document.getElementById("prof-degree").value = u.degree || "";
    document.getElementById("prof-hsl").value = u.hsl || "";
    document.getElementById("prof-emulation").value = u.emulation || "";
    document.getElementById("prof-assignment").value = u.assignmentNote || "";

    document.getElementById("profile-modal").classList.remove("hidden");
    setTimeout(() => document.getElementById("prof-birth-year").focus(), 40);
  },

  async saveProfileData(showToast = true) {
    const u = this.targetUser || this.currentUser;
    if (!u) return;
    const birthRaw = document.getElementById("prof-birth-year")?.value.trim();
    const patch = {
      birthYear: birthRaw ? Number(birthRaw) : null,
      degree: document.getElementById("prof-degree")?.value.trim() || "",
      hsl: document.getElementById("prof-hsl")?.value.trim() || "",
      emulation: document.getElementById("prof-emulation")?.value.trim() || "",
      assignmentNote: document.getElementById("prof-assignment")?.value.trim() || ""
    };
    const updated = await window.DataService.updateUser(u.id, patch);
    if (updated) {
      if (this.targetUser?.id === u.id) this.targetUser = { ...updated };
      if (this.currentUser?.id === u.id) this.currentUser = { ...updated };
    }
    if (showToast) {
      await this.refreshChoiceScores();
      this.toast("✅ Đã lưu", "success");
    }
  },

  async saveProfileModal(e) {
    e.preventDefault();
    this.closeModal("profile-modal");
    try {
      await this.saveProfileData(true);
    } catch (err) {
      console.warn(err);
    }
  },

  async closeProfileModal() {
    this.closeModal("profile-modal");
    try {
      await this.saveProfileData(false);
      await this.refreshChoiceScores();
    } catch (err) {
      console.warn("Lỗi lưu hồ sơ nền:", err);
    }
  },

  cancelForcePassword() {
    this.closeModal("force-pw-modal");
    if (this.currentUser?.mustChangePassword) {
      this.currentUser = null;
      this.targetUser = null;
      this.updateAdminOnlyControls();
      window.DataService.refreshSyncBar();
      window.PortalNews?.render?.();
      this.toast("Bạn chưa đổi mật khẩu nên hệ thống đã quay lại trang chủ.", "");
    }
  },

  async handleForcePassword(e) {
    e.preventDefault();
    const errEl = document.getElementById("force-pw-err");
    errEl.classList.add("hidden");

    const p1 = String(document.getElementById("new-pw-1").value || "");
    const p2 = String(document.getElementById("new-pw-2").value || "");
    if (p1.length < 6) {
      errEl.innerText = "Mật khẩu mới phải có tối thiểu 6 ký tự!";
      return errEl.classList.remove("hidden");
    }
    if (/\s/.test(p1)) {
      errEl.innerText = "Mật khẩu không được chứa dấu cách!";
      return errEl.classList.remove("hidden");
    }
    if (p1 !== p2) {
      errEl.innerText = "Hai mật khẩu nhập lại không khớp!";
      return errEl.classList.remove("hidden");
    }
    if (this.currentUser?.mustChangePassword && p1 === window.DataService.DEFAULT_PASSWORD) {
      errEl.innerText = `Vui lòng đặt mật khẩu mới khác mật khẩu mặc định (${window.DataService.DEFAULT_PASSWORD})!`;
      return errEl.classList.remove("hidden");
    }

    const btn = document.getElementById("btn-save-new-pw");
    if (btn) btn.disabled = true;
    try {
      await window.DataService.changePassword(this.currentUser.id, p1);
      this.currentUser.passwordHash = p1;
      this.currentUser.mustChangePassword = false;
      if (this.targetUser?.id === this.currentUser.id) {
        this.targetUser.passwordHash = p1;
        this.targetUser.mustChangePassword = false;
      }

      this.closeModal("force-pw-modal");
      this.toast("✅ Đã lưu mật khẩu mới!", "success");

      const inChoice = !document.getElementById("choice-modal").classList.contains("hidden");
      const inKpi = !document.getElementById("kpi-modal").classList.contains("hidden");
      const inAdmin = !document.getElementById("admin-modal").classList.contains("hidden");
      if (!inChoice && !inKpi && !inAdmin) {
        await this.enterMainFlow();
      }
    } catch (err) {
      errEl.innerText = "Lỗi lưu mật khẩu: " + (err.message || err);
      errEl.classList.remove("hidden");
    } finally {
      if (btn) btn.disabled = false;
    }
  },

  async downloadUserBackup() {
    const u = this.targetUser || this.currentUser;
    if (!u) return;
    try {
      await window.DataService.exportUserBackupZip(u.id);
    } catch (err) {
      this.toast("❌ Lỗi tạo Backup: " + (err.message || err), "error");
    }
  },

  async restoreUserBackup(inp) {
    const file = inp.files?.[0];
    if (!file) return;
    const u = this.targetUser || this.currentUser;
    if (!u) return;
    try {
      this.toast("⏳ Đang khôi phục dữ liệu & minh chứng...", "");
      const ok = await window.DataService.importUserBackupFile(file, u);
      if (ok) {
        await this.refreshChoiceScores();
        this.toast("✅ Đã khôi phục 100% dữ liệu & minh chứng cho " + u.fullName + "!", "success");
      }
    } catch (err) {
      this.toast("❌ Lỗi khôi phục: " + (err.message || err), "error");
    } finally {
      inp.value = "";
    }
  },

  async enterMainFlow() {
    const role = this.currentUser.role;
    const canApprove = (role === "admin" || role === "dept_head");
    window.DataService.refreshSyncBar();
    this.updateAdminOnlyControls();

    document.getElementById("btn-kpi-admin").classList.toggle("hidden", role !== "admin");
    document.getElementById("btn-kpi-update-hints")?.classList.toggle("hidden", role !== "admin");
    document.getElementById("btn-kpi-approval")?.classList.toggle("hidden", !canApprove);
    document.getElementById("choice-btn-admin")?.classList.toggle("hidden", role !== "admin");
    document.getElementById("choice-opt-approve")?.classList.toggle("hidden", !canApprove);

    await this.populateTargetUserDropdown();

    if (this.openedViaAdminBtn && role === "admin") {
      await this.openSubModal("admin-modal");
      if (this.pendingAdminAddDeptId) {
        const dId = this.pendingAdminAddDeptId;
        this.pendingAdminAddDeptId = null;
        window.AdminPanel.openAddUserModal(dId);
      }
      return;
    }

    await this.openChoiceModal();
  },

  async openChoiceModal() {
    const depts = await window.DataService.getDepartments();
    const role = this.currentUser.role;
    const deptName = depts.find(d => d.id === this.currentUser.departmentId)?.name || "";
    const roleDesc = role === "admin"
      ? (this.currentUser.isPrincipal ? "Hiệu trưởng / BGH (Phê duyệt toàn trường)" : (this.currentUser.permissionLabel || "Admin Tối cao"))
      : role === "dept_head"
        ? `Tổ trưởng / Quản lý ${deptName} (Phê duyệt trong tổ)`
        : `${this.currentUser.jobTitle || "Giáo viên"} • ${deptName}`;

    document.getElementById("choice-user-badge").innerHTML =
      `👤 <b>${this.currentUser.fullName}</b> (${this.currentUser.username}) &nbsp;•&nbsp; <span style="color:#60a5fa">${roleDesc}</span>`;

    const opt3 = document.getElementById("choice-opt-approve");
    if (opt3) {
      const canApprove = (role === "admin" || role === "dept_head");
      opt3.classList.toggle("hidden", !canApprove);
      if (canApprove) {
        document.getElementById("choice-opt-approve-title").innerText = (role === "admin")
          ? "3. Duyệt KPI toàn trường"
          : `3. Duyệt KPI Tổ (${deptName})`;
        document.getElementById("choice-opt-approve-desc").innerText = (role === "admin")
          ? "Mở bảng danh sách toàn trường để Duyệt / Bỏ duyệt tất cả hoặc từng giáo viên, bấm vào tên để xem chi tiết 30 - 70"
          : `Mở bảng danh sách giáo viên thuộc Tổ ${deptName} để Duyệt / Bỏ duyệt, xem chi tiết 30 - 70`;
      }
    }

    const sel = document.getElementById("choice-period-select");
    if (sel) sel.value = this.selectedPeriodId;

    await this.refreshChoiceScores();
    document.getElementById("choice-modal").classList.remove("hidden");
  },

  closeChoiceModal() {
    this.closeModal("choice-modal");
    window.PortalNews?.render?.();
  },

  async refreshChoiceScores() {
    if (!this.targetUser) return;
    const pid = this.selectedPeriodId || window.APP_CONFIG.getCurrentQuarterInfo().periodId;
    const cc = await window.DataService.getCommonCriteria(this.targetUser.id, pid);
    const aSelf = window.YearlySummary.calcCommonTotal(cc, "self", "self", "self");
    const aDept = window.YearlySummary.calcCommonTotal(cc, "dept", "dept", "dept");
    const statusA = cc.principalApproved
      ? "🔒 HT đã duyệt"
      : cc.deptApproved
        ? "🔒 Tổ đã duyệt"
        : "⏳ Chưa duyệt";

    const badgeA = document.getElementById("choice-score-a");
    if (badgeA) badgeA.innerHTML = `Hồ sơ: <b>${this.targetUser.fullName}</b> • Tự chấm: <b>${aSelf.toFixed(2)}/30</b> • Tổ: <b>${aDept.toFixed(2)}/30</b> • ${statusA}`;

    const tasks = await window.DataService.getUserTasks(this.targetUser.id);
    const kpiData = await window.DataService.getPeriodKPI(this.targetUser.id, pid);
    const sumB = window.KPICalculator.summarizePeriod(tasks, kpiData.entries || {});
    const statusB = kpiData.principalApproved
      ? "🔒 HT đã duyệt"
      : kpiData.deptApproved
        ? "🔒 Tổ đã duyệt"
        : "⏳ Đang tự chấm";

    const badgeB = document.getElementById("choice-score-b");
    if (badgeB) badgeB.innerHTML = `${tasks.length} đầu việc • Tự: <b>${sumB.totalB.toFixed(2)}/70</b> | Tổ: <b>${sumB.totalBDept.toFixed(2)}</b> | HT: <b>${sumB.totalBPrin.toFixed(2)}</b> • ${statusB}`;

    const apvBadge = document.getElementById("choice-approve-badge");
    if (apvBadge && this.currentUser && (this.currentUser.role === "admin" || this.currentUser.role === "dept_head")) {
      const users = await window.DataService.getUsers();
      const scopeUsers = this.currentUser.role === "admin" ? users : users.filter(u => u.departmentId === this.currentUser.departmentId);
      let done = 0;
      for (const u of scopeUsers) {
        const c = await window.DataService.getCommonCriteria(u.id, pid);
        const k = await window.DataService.getPeriodKPI(u.id, pid);
        const ok = (this.currentUser.role === "admin") ? (c.principalApproved || k.principalApproved) : (c.deptApproved || k.deptApproved);
        if (ok) done++;
      }
      apvBadge.innerHTML = `Đã duyệt: <b>${done}/${scopeUsers.length}</b> thành viên trong kỳ này`;
    }
  },

  async chooseOptionCommon30() {
    window.CommonCriteria.currentPeriodId = this.selectedPeriodId;
    const ccSel = document.getElementById("common-period-select");
    if (ccSel) ccSel.value = this.selectedPeriodId;
    await this.openSubModal("common-modal");
  },

  async chooseOptionKpi70() {
    await window.ModalKPI.open(this.selectedPeriodId);
  },

  async switchCommon30ToKpi() {
    try { await window.CommonCriteria.flushAutoSave?.(); } catch (_) {}
    const pid = window.CommonCriteria.currentPeriodId || this.selectedPeriodId;
    this.selectedPeriodId = pid;
    this.closeModal("common-modal");
    await window.ModalKPI.open(pid);
  },

  async switchKpiToCommon30() {
    try { await window.ModalKPI.flushAutoSave?.(); } catch (_) {}
    const pid = window.ModalKPI.currentPeriodId || this.selectedPeriodId;
    this.selectedPeriodId = pid;
    window.CommonCriteria.currentPeriodId = pid;
    this.closeModal("kpi-modal");
    await this.openSubModal("common-modal");
  },

  async chooseOptionApprove(customDeptId = null) {
    if (!this.currentUser) return;
    window.ApprovalDashboard.filterPeriodId = this.selectedPeriodId;
    if (this.currentUser.role === "admin") {
      window.ApprovalDashboard.filterDeptId = customDeptId || "ALL";
    } else {
      window.ApprovalDashboard.filterDeptId = this.currentUser.departmentId;
    }
    await this.openSubModal("approval-modal");
  },

  async closeCommonModal() {
    this.closeModal("common-modal");
    try {
      await window.CommonCriteria.flushAutoSave?.();
    } catch (err) {
      console.warn("Lỗi lưu nền Tiêu chí chung:", err);
    }
    this.refreshChoiceScores();
  },

  async closeYearlyModal() {
    this.closeModal("yearly-modal");
    try {
      await window.YearlySummary.flushAutoSave?.();
    } catch (err) {
      console.warn("Lỗi lưu nền Tổng hợp năm:", err);
    }
  },

  async backFromMain() {
    document.getElementById("kpi-modal")?.classList.add("hidden");
    document.getElementById("kpi-period-dropdown")?.classList.add("hidden");
    document.getElementById("col-toggle-menu")?.classList.add("hidden");
    document.getElementById("kpi-guide-dropdown")?.classList.add("hidden");
    try {
      await window.ModalKPI.close();
    } catch (err) {
      console.warn("Lỗi đóng bảng KPI:", err);
    }
    if (this._guestGuideMode) {
      this._guestGuideMode = false;
      this.currentUser = null;
      this.targetUser = null;
      this.updateAdminOnlyControls();
      return;
    }
    this.refreshChoiceScores();
  },

  backFromAdmin() {
    this.closeModal("admin-modal");
    document.getElementById("admin-view-kpi-menu")?.classList.add("hidden");
    document.getElementById("adm-job-floating-dd")?.remove();
    if (this.currentUser && !this._guestGuideMode && document.getElementById("choice-modal")?.classList.contains("hidden")) {
      this.openChoiceModal();
    }
  },

  async logoutToPortal() {
    try { await window.ModalKPI.flushAutoSave?.(); } catch (_) {}
    try { await window.CommonCriteria.flushAutoSave?.(); } catch (_) {}
    try { await window.YearlySummary.flushAutoSave?.(); } catch (_) {}
    this.closeModal("choice-modal");
    this.closeModal("profile-modal");
    this.closeModal("kpi-modal");
    this.closeModal("common-modal");
    this.closeModal("yearly-modal");
    this.closeModal("approval-modal");
    this.closeModal("admin-modal");
    this.closeModal("pdf-fullscreen-modal");
    this.closeModal("portal-news-reader-modal");
    this.closeModal("portal-news-editor-modal");
    this._guestGuideMode = false;
    this.currentUser = null;
    this.targetUser = null;
    this.updateAdminOnlyControls();
    window.DataService.refreshSyncBar();
    this.renderPortalDepts();
    window.PortalNews?.render?.();
    this.toast("Đã đăng xuất!", "");
  },

  async openSubModal(id) {
    if (id === "common-modal") await window.CommonCriteria.load();
    if (id === "yearly-modal") await window.YearlySummary.render();
    if (id === "admin-modal") await window.AdminPanel.render();
    if (id === "approval-modal" && window.ApprovalDashboard) await window.ApprovalDashboard.render();
    document.getElementById(id)?.classList.remove("hidden");
  },

  async populateTargetUserDropdown() {
    const role = this.currentUser.role;
    const isReviewer = (role === "admin" || role === "dept_head");
    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();

    const kpiBar = document.getElementById("reviewer-bar");
    const choiceBar = document.getElementById("choice-reviewer-bar");
    const commonBar = document.getElementById("common-reviewer-bar");

    if (!isReviewer) {
      kpiBar?.classList.add("hidden");
      choiceBar?.classList.add("hidden");
      commonBar?.classList.add("hidden");
      return;
    }

    kpiBar?.classList.remove("hidden");
    choiceBar?.classList.remove("hidden");
    commonBar?.classList.remove("hidden");

    const deptFilterEl = document.getElementById("choice-dept-filter");
    if (deptFilterEl) {
      if (role === "admin") {
        deptFilterEl.classList.remove("hidden");
        const curDeptFilter = deptFilterEl.value || "ALL";
        deptFilterEl.innerHTML = `<option value="ALL">🏫 Toàn trường (${depts.length} Tổ)</option>` +
          depts.map(d => `<option value="${d.id}">${d.name}</option>`).join("");
        deptFilterEl.value = curDeptFilter;
        deptFilterEl.onchange = () => this.syncAllTargetDropdowns();
      } else {
        deptFilterEl.classList.add("hidden");
      }
    }

    await this.syncAllTargetDropdowns(users, depts);
  },

  async syncAllTargetDropdowns(preUsers = null, preDepts = null) {
    const role = this.currentUser.role;
    const users = preUsers || await window.DataService.getUsers();
    const depts = preDepts || await window.DataService.getDepartments();
    const deptFilterEl = document.getElementById("choice-dept-filter");
    const selectedDeptFilter = (role === "admin" && deptFilterEl) ? deptFilterEl.value : this.currentUser.departmentId;

    const list = (role === "admin")
      ? (selectedDeptFilter === "ALL" || !selectedDeptFilter ? users : users.filter(u => u.departmentId === selectedDeptFilter))
      : users.filter(u => u.departmentId === this.currentUser.departmentId);

    if (!list.some(u => u.id === this.targetUser?.id)) {
      this.targetUser = list[0] || this.currentUser;
    }

    const optionsHtml = list.map(u => {
      const dName = depts.find(d => d.id === u.departmentId)?.name || "";
      return `<option value="${u.id}" ${u.id === this.targetUser?.id ? "selected" : ""}>${u.fullName} (${u.username}) • ${dName}</option>`;
    }).join("");

    ["target-user-select", "choice-target-select", "common-target-select"].forEach(selId => {
      const sel = document.getElementById(selId);
      if (!sel) return;
      sel.innerHTML = optionsHtml;
      sel.value = this.targetUser?.id || "";
      sel.onchange = async (e) => {
        const picked = users.find(u => u.id === e.target.value) || this.currentUser;
        await this.switchTargetUser(picked);
      };
    });
  },

  async switchTargetUser(user) {
    try { await window.ModalKPI.flushAutoSave?.(); } catch (_) {}
    try { await window.CommonCriteria.flushAutoSave?.(); } catch (_) {}
    try { await window.YearlySummary.flushAutoSave?.(); } catch (_) {}
    this.targetUser = user;
    ["target-user-select", "choice-target-select", "common-target-select"].forEach(selId => {
      const sel = document.getElementById(selId);
      if (sel && Array.from(sel.options).some(o => o.value === user.id)) sel.value = user.id;
    });

    await this.refreshChoiceScores();
    if (!document.getElementById("common-modal").classList.contains("hidden")) {
      await window.CommonCriteria.load();
    }
    if (!document.getElementById("kpi-modal").classList.contains("hidden")) {
      await window.ModalKPI.open(window.ModalKPI.currentPeriodId || this.selectedPeriodId);
    }
    if (!document.getElementById("yearly-modal").classList.contains("hidden")) {
      await window.YearlySummary.render();
    }
  },

  async openEvidenceModal(name, url, mimeType, ev = null) {
    document.getElementById("preview-title").innerText = `Minh chứng: ${name}`;
    const body = document.getElementById("preview-body");
    const lowerName = String(name || "").toLowerCase();
    const lowerMime = String(mimeType || "").toLowerCase();
    const driveView = ev?.drivePreviewUrl || (url && url.includes("drive.google.com") ? window.PdfGuideViewer?.toEmbedDriveUrl(url) : "");

    if (!url) {
      body.innerHTML = `<p class="muted">Không tìm thấy tệp minh chứng.</p>`;
    } else if (lowerMime.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(lowerName) || url.startsWith("data:image")) {
      body.innerHTML = `
        <img src="${url}" style="max-width:100%;max-height:64vh;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,0.18)" />
        <div class="btn-group" style="justify-content:center;margin-top:12px">
          <a class="btn btn-primary btn-sm" href="${url}" download="${name}">⬇️ Tải ảnh</a>
          ${ev?.driveUrl ? `<a class="btn btn-outline btn-sm" href="${ev.driveUrl}" target="_blank">🔗 Mở trên Drive</a>` : ""}
        </div>`;
    } else if (lowerMime.startsWith("video/") || /\.(mp4|mov|webm|avi|mkv)$/i.test(lowerName) || url.startsWith("data:video")) {
      if (url.includes("drive.google.com")) {
        body.innerHTML = `<iframe src="${driveView}" style="width:100%;height:64vh;border:none;border-radius:8px" allow="autoplay"></iframe>`;
      } else {
        body.innerHTML = `
          <video src="${url}" controls style="max-width:100%;max-height:64vh;border-radius:8px;background:#000"></video>
          <div class="btn-group" style="justify-content:center;margin-top:12px">
            <a class="btn btn-primary btn-sm" href="${url}" download="${name}">⬇️ Tải video</a>
            ${ev?.driveUrl ? `<a class="btn btn-outline btn-sm" href="${ev.driveUrl}" target="_blank">🔗 Mở trên Drive</a>` : ""}
          </div>`;
      }
    } else if (lowerMime === "application/pdf" || /\.pdf$/i.test(lowerName) || url.startsWith("data:application/pdf")) {
      let frameSrc = driveView || url;
      if (url.startsWith("data:application/pdf") && window.PdfGuideViewer) {
        frameSrc = window.PdfGuideViewer.dataUrlToBlobUrl(url, "ev_" + name);
      }
      body.innerHTML = `
        <iframe src="${frameSrc}" style="width:100%;height:64vh;border:none;border-radius:8px;background:#525659"></iframe>
        <div class="btn-group" style="justify-content:center;margin-top:10px">
          <a class="btn btn-primary btn-sm" href="${frameSrc}" download="${name}" target="_blank">⬇️ Tải PDF</a>
          ${ev?.driveUrl ? `<a class="btn btn-outline btn-sm" href="${ev.driveUrl}" target="_blank">🔗 Mở trên Drive</a>` : ""}
        </div>`;
    } else if (driveView) {
      body.innerHTML = `
        <iframe src="${driveView}" style="width:100%;height:64vh;border:none;border-radius:8px"></iframe>
        <div class="btn-group" style="justify-content:center;margin-top:10px">
          <a class="btn btn-primary btn-sm" href="${ev?.driveUrl || url}" target="_blank">🔗 Mở trên Google Drive</a>
        </div>`;
    } else if (/\.(docx)$/i.test(lowerName) && url.startsWith("data:") && typeof window.mammoth !== "undefined" && window.PdfGuideViewer) {
      try {
        const blob = window.PdfGuideViewer.dataUrlToBlob(url);
        const res = await window.mammoth.convertToHtml({ arrayBuffer: await blob.arrayBuffer() });
        body.innerHTML = `
          <div style="text-align:left;background:#fff;color:#000;padding:14px;border:1px solid #cbd5e1;border-radius:8px;max-height:58vh;overflow:auto">${res.value}</div>
          <div style="margin-top:10px"><a class="btn btn-primary btn-sm" href="${url}" download="${name}">⬇️ Tải file Word</a></div>`;
      } catch (_) {
        body.innerHTML = `<p>Tệp đính kèm: <b>${name}</b></p><a class="btn btn-primary" href="${url}" download="${name}">⬇️ Tải xuống</a>`;
      }
    } else {
      body.innerHTML = `
        <p>Tệp đính kèm: <b>${name}</b></p>
        <div class="btn-group" style="justify-content:center">
          <a class="btn btn-primary btn-sm" href="${url}" download="${name}" target="_blank">⬇️ Mở / Tải xuống</a>
          ${ev?.driveUrl ? `<a class="btn btn-outline btn-sm" href="${ev.driveUrl}" target="_blank">🔗 Mở trên Drive</a>` : ""}
        </div>`;
    }
    document.getElementById("preview-modal").classList.remove("hidden");
  },

  toast(msg, type = "") {
    const box = document.getElementById("toast-container");
    const div = document.createElement("div");
    div.className = `toast ${type}`; div.innerText = msg;
    box.appendChild(div);
    setTimeout(() => div.remove(), 3500);
  }
};

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", () => window.App.init());
} else {
  window.App.init();
}
