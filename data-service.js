window.DataService = {
  supabase: null,
  isCloudMode: false,
  cloudReady: false,
  _cloudBootFailed: false,
  _cloudBootPromise: null,
  DEFAULT_PASSWORD: "123456",

  init() {
    this.seedDemoLocal();
    this.cleanupAndHydrateLocal();

    const { SUPABASE_URL, SUPABASE_ANON_KEY } = window.APP_CONFIG;
    if (SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase) {
      this.supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      this.isCloudMode = true;
      this.refreshSyncBar();
      this._cloudBootPromise = this._bootstrapCloud();
    } else {
      this.isCloudMode = false;
      this.refreshSyncBar();
    }
  },

  isSupremeAdminUser() {
    const cur = window.App?.currentUser;
    if (!cur || cur.role !== "admin") return false;
    return Boolean(cur.isSupremeAdmin || cur.permissionLabel === "Tối cao" || cur.username === "admin");
  },

  refreshSyncBar() {
    const isSupreme = this.isSupremeAdminUser();
    if (!this.isCloudMode) {
      this.updateSyncBar(
        isSupreme
          ? "🟢 Chế độ chạy độc lập tại máy (LocalStorage + IndexedDB)"
          : "🟢 Đã đồng bộ dữ liệu tại máy"
      );
      return;
    }
    if (this.cloudReady) {
      this.updateSyncBar(
        isSupreme
          ? "🟢 Đang đồng bộ Cloud Supabase (aduenilnkdtdxcrgiawx.supabase.co) + Google Drive GAS — Dùng chung 80+ GV"
          : "🟢 Đã đồng bộ lên máy chủ (Cloud & Google)"
      );
      return;
    }
    if (this._cloudBootFailed) {
      this.updateSyncBar(
        isSupreme
          ? "⚠️ Chưa tìm thấy bảng kpi_* trên Supabase (chạy schema.sql trong SQL Editor) — Tạm dùng dữ liệu tại máy"
          : "🟡 Đang đồng bộ dữ liệu tại máy (Chờ kết nối máy chủ)"
      );
      return;
    }
    this.updateSyncBar(
      isSupreme
        ? "🟡 Đang kết nối đồng bộ Cloud Supabase..."
        : "🟡 Đang kết nối máy chủ..."
    );
  },

  updateSyncBar(msg) {
    const el = document.querySelector(".sync-bar span");
    if (el) el.innerHTML = msg;
  },

  async ensureCloudReady() {
    if (this.isCloudMode && this._cloudBootPromise) {
      await this._cloudBootPromise;
    }
  },

  async _bootstrapCloud() {
    try {
      const { data: existingUsers, error } = await this.supabase
        .from("kpi_users")
        .select("id")
        .limit(1);

      if (error) throw error;

      if (!existingUsers || existingUsers.length === 0) {
        await this.pushLocalDbToCloud(false);
      } else {
        await this.pullCloudToLocalDb(false);
      }

      this.cleanupAndHydrateLocal();
      this.cloudReady = true;
      this._cloudBootFailed = false;
      this.refreshSyncBar();
    } catch (err) {
      console.warn("Supabase chưa sẵn sàng, tạm dùng dữ liệu tại máy:", err);
      this.cloudReady = false;
      this._cloudBootFailed = true;
      this.refreshSyncBar();
    }
  },

  userToRow(u) {
    return {
      id: u.id,
      username: String(u.username || "").trim().toLowerCase(),
      password_hash: u.passwordHash || "123456",
      full_name: u.fullName || u.username,
      job_title: u.jobTitle || "Giáo viên",
      birth_year: u.birthYear || null,
      degree: u.degree || "",
      hsl: u.hsl || "",
      role: u.role || "teacher",
      is_supreme_admin: Boolean(u.isSupremeAdmin),
      is_principal: Boolean(u.isPrincipal),
      permission_label: u.permissionLabel || "Thành viên Tổ",
      department_id: u.departmentId || null,
      emulation: u.emulation || "",
      assignment_note: u.assignmentNote || "",
      guide_pdf: u.guidePdf || null,
      must_change_password: Boolean(u.mustChangePassword),
      is_active: u.isActive !== false,
      updated_at: new Date().toISOString()
    };
  },

  rowToUser(r) {
    return {
      id: r.id,
      username: r.username,
      passwordHash: r.password_hash,
      fullName: r.full_name,
      jobTitle: r.job_title || "Giáo viên",
      birthYear: r.birth_year,
      degree: r.degree || "",
      hsl: r.hsl || "",
      role: r.role || "teacher",
      isSupremeAdmin: Boolean(r.is_supreme_admin),
      isPrincipal: Boolean(r.is_principal),
      permissionLabel: r.permission_label || "Thành viên Tổ",
      departmentId: r.department_id,
      emulation: r.emulation || "",
      assignmentNote: r.assignment_note || "",
      guidePdf: r.guide_pdf || null,
      mustChangePassword: Boolean(r.must_change_password),
      isActive: r.is_active !== false
    };
  },

  deptToRow(d, idx = 0) {
    return {
      id: d.id,
      name: d.name,
      icon: d.icon || "🏫",
      highlight: d.highlight || "normal",
      locked: Boolean(d.locked),
      sort_order: d.sortOrder ?? idx,
      updated_at: new Date().toISOString()
    };
  },

  rowToDept(r) {
    return {
      id: r.id,
      name: r.name,
      icon: r.icon || "🏫",
      highlight: r.highlight || "normal",
      locked: Boolean(r.locked),
      sortOrder: r.sort_order ?? 0
    };
  },

  async pushLocalDbToCloud(showToast = true) {
    if (!this.supabase) return;
    const db = this.getLocalDB();
    const depts = (db.departments || window.APP_CONFIG.DEPARTMENTS)
      .filter(d => String(d.name || "").trim().toUpperCase() !== "T");

    if (depts.length) {
      const { error } = await this.supabase.from("kpi_departments").upsert(depts.map((d, i) => this.deptToRow(d, i)));
      if (error) throw error;
    }

    const users = db.users || [];
    if (users.length) {
      const { error } = await this.supabase.from("kpi_users").upsert(users.map(u => this.userToRow(u)));
      if (error) throw error;
    }

    const s = db.settings || {};
    const { error: sErr } = await this.supabase.from("kpi_app_settings").upsert({
      id: 1,
      top_banner_url: s.topBannerUrl || "",
      cover_photo_url: s.coverPhotoUrl || "",
      gas_drive_webhook_url: s.gasDriveWebhookUrl || window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL || "",
      kpi_hints: s.kpiHints || {},
      guide_pdfs: s.guidePdfs || {},
      period_locks: db.periodLocks || {},
      updated_at: new Date().toISOString()
    });
    if (sErr) throw sErr;

    const taskRows = Object.entries(db.tasksByUser || {}).map(([user_id, tasks]) => ({
      user_id, tasks, updated_at: new Date().toISOString()
    }));
    if (taskRows.length) await this.supabase.from("kpi_user_tasks").upsert(taskRows);

    const kpiRows = Object.entries(db.kpiSubmissions || {}).map(([key, payload]) => {
      const [user_id, period_id] = key.split("__");
      return { key, user_id, period_id, payload, updated_at: new Date().toISOString() };
    });
    if (kpiRows.length) await this.supabase.from("kpi_period_entries").upsert(kpiRows);

    const ccRows = Object.entries(db.commonCriteria || {}).map(([key, payload]) => {
      const [user_id, period_id] = key.split("__");
      return { key, user_id, period_id, payload, updated_at: new Date().toISOString() };
    });
    if (ccRows.length) await this.supabase.from("kpi_common_entries").upsert(ccRows);

    const remRows = Object.entries(db.yearlyRemarks || {}).map(([user_id, remarks]) => ({
      user_id, remarks, updated_at: new Date().toISOString()
    }));
    if (remRows.length) await this.supabase.from("kpi_yearly_remarks").upsert(remRows);

    this.cloudReady = true;
    this._cloudBootFailed = false;
    this.refreshSyncBar();
    if (showToast) window.App?.toast("☁️ Đã đẩy toàn bộ dữ liệu lên Supabase thành công!", "success");
  },

  async pullCloudToLocalDb(showToast = true) {
    if (!this.supabase) return;
    const [dRes, uRes, sRes, tRes, kRes, cRes, rRes] = await Promise.all([
      this.supabase.from("kpi_departments").select("*").order("sort_order", { ascending: true }),
      this.supabase.from("kpi_users").select("*").order("full_name", { ascending: true }),
      this.supabase.from("kpi_app_settings").select("*").eq("id", 1).maybeSingle(),
      this.supabase.from("kpi_user_tasks").select("*"),
      this.supabase.from("kpi_period_entries").select("*"),
      this.supabase.from("kpi_common_entries").select("*"),
      this.supabase.from("kpi_yearly_remarks").select("*")
    ]);

    if (dRes.error) throw dRes.error;
    if (uRes.error) throw uRes.error;

    const db = this.getLocalDB();
    db.departments = (dRes.data || []).map(r => this.rowToDept(r));
    db.users = (uRes.data || []).map(r => this.rowToUser(r));

    if (sRes.data) {
      db.settings = {
        topBannerUrl: sRes.data.top_banner_url || "",
        coverPhotoUrl: sRes.data.cover_photo_url || "",
        gasDriveWebhookUrl: sRes.data.gas_drive_webhook_url || "",
        kpiHints: sRes.data.kpi_hints || {},
        guidePdfs: sRes.data.guide_pdfs || {}
      };
      db.periodLocks = sRes.data.period_locks || {};
      if (db.settings.gasDriveWebhookUrl) {
        window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL = db.settings.gasDriveWebhookUrl;
      }
    }

    db.tasksByUser = {};
    (tRes.data || []).forEach(r => { db.tasksByUser[r.user_id] = r.tasks || []; });

    db.kpiSubmissions = {};
    (kRes.data || []).forEach(r => { db.kpiSubmissions[r.key] = r.payload || {}; });

    db.commonCriteria = {};
    (cRes.data || []).forEach(r => { db.commonCriteria[r.key] = r.payload || {}; });

    db.yearlyRemarks = {};
    (rRes.data || []).forEach(r => { db.yearlyRemarks[r.user_id] = r.remarks || {}; });

    this.saveLocalDB(db);
    if (showToast) window.App?.toast("🔄 Đã tải dữ liệu mới nhất từ máy chủ!", "success");
  },

  async _syncSettingsRow() {
    if (!this.cloudReady || !this.supabase) return;
    const db = this.getLocalDB();
    const s = db.settings || {};
    await this.supabase.from("kpi_app_settings").upsert({
      id: 1,
      top_banner_url: s.topBannerUrl || "",
      cover_photo_url: s.coverPhotoUrl || "",
      gas_drive_webhook_url: s.gasDriveWebhookUrl || "",
      kpi_hints: s.kpiHints || {},
      guide_pdfs: s.guidePdfs || {},
      period_locks: db.periodLocks || {},
      updated_at: new Date().toISOString()
    });
  },

  cleanupAndHydrateLocal() {
    const db = this.getLocalDB();
    let changed = false;

    if (Array.isArray(db.departments)) {
      const removedIds = new Set();
      const filtered = db.departments.filter(d => {
        const isT = String(d.name || "").trim().toUpperCase() === "T";
        if (isT) removedIds.add(d.id);
        return !isT;
      });
      if (removedIds.size > 0) {
        db.departments = filtered;
        const fallbackDeptId = db.departments[0]?.id || "TO_TOAN_LY_CN";
        (db.users || []).forEach(u => {
          if (removedIds.has(u.departmentId)) u.departmentId = fallbackDeptId;
        });
        changed = true;
      }
    }

    if (db.settings?.gasDriveWebhookUrl) {
      window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL = db.settings.gasDriveWebhookUrl;
    }

    if (changed) this.saveLocalDB(db);
  },

  seedDemoLocal() {
    const KEY = "YKB_KPI_DB_V3";
    if (localStorage.getItem(KEY)) return;
    const db = {
      settings: { topBannerUrl: "", coverPhotoUrl: "", kpiHints: {}, gasDriveWebhookUrl: "", guidePdfs: {} },
      departments: JSON.parse(JSON.stringify(window.APP_CONFIG.DEPARTMENTS)),
      users: [
        { id: "u_admin", username: "admin", passwordHash: "123456", fullName: "Quản trị viên Tối cao", jobTitle: "Giáo viên", birthYear: 1982, degree: "ThS", hsl: "4,68", role: "admin", isSupremeAdmin: true, permissionLabel: "Tối cao", departmentId: "TO_VP", emulation: "CSTĐ", mustChangePassword: false, isActive: true },
        { id: "u_ht", username: "thanhnc2026", passwordHash: "123456", fullName: "Nguyễn Chí Thanh", jobTitle: "Hiệu trưởng", birthYear: 1976, degree: "ThS", hsl: "5,42", role: "admin", isPrincipal: true, permissionLabel: "Cao (BGH)", departmentId: "BGH", emulation: "CSTĐ", mustChangePassword: false, isActive: true },
        { id: "u_hoan", username: "hoanpc2026", passwordHash: "123456", fullName: "Phạm Công Hoan", jobTitle: "Tổ phó", birthYear: 1984, degree: "Tiến sĩ (TS)", hsl: "4,68 (PC chức vụ 0,15)", role: "dept_head", permissionLabel: "Toán – Lý – CN (Quản lý tổ)", departmentId: "TO_TOAN_LY_CN", emulation: "CSTĐ", mustChangePassword: false, isActive: true, assignmentNote: "Tổ phó chuyên môn; dạy Toán các lớp 11A, 11C, 11E, 10P; dạy HĐTNHN lớp 11A, 11C; bồi dưỡng HSG Toán lớp 11." },
        { id: "u_quyen", username: "quyenhtt2026", passwordHash: "123456", fullName: "Hà Thị Tố Quyên", jobTitle: "Tổ trưởng", birthYear: 1981, degree: "Thạc sĩ", hsl: "4,98", role: "dept_head", permissionLabel: "Toán – Lý – CN (Quản lý tổ)", departmentId: "TO_TOAN_LY_CN", emulation: "CSTĐ", mustChangePassword: false, isActive: true },
        { id: "u_nva", username: "anv2026", passwordHash: "123456", fullName: "Nguyễn Văn A", jobTitle: "Giáo viên", birthYear: 1985, degree: "Đại học", hsl: "4,00", role: "teacher", permissionLabel: "Thành viên Tổ", departmentId: "TO_TOAN_LY_CN", emulation: "LĐTT", mustChangePassword: true, isActive: true, assignmentNote: "Dạy Vật lí 10A, 10B, 12A; chủ nhiệm 10A; bồi dưỡng HSG Vật lí 12." }
      ],
      periodLocks: {},
      tasksByUser: {
        u_hoan: window.CatalogTemplates.getTemplate("hoan_tp"),
        u_nva: window.CatalogTemplates.getTemplate("gv_bac4"),
        u_quyen: window.CatalogTemplates.getTemplate("tt_vcql03"),
        u_ht: window.CatalogTemplates.getTemplate("ht_vcql01")
      },
      kpiSubmissions: {},
      commonCriteria: {},
      yearlyRemarks: {}
    };
    localStorage.setItem(KEY, JSON.stringify(db));
  },

  getLocalDB() { return JSON.parse(localStorage.getItem("YKB_KPI_DB_V3") || "{}"); },
  saveLocalDB(db) { localStorage.setItem("YKB_KPI_DB_V3", JSON.stringify(db)); },

  removeAccents(str) {
    return String(str || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d").replace(/Đ/g, "D")
      .replace(/[^a-zA-Z0-9\s]/g, " ").trim().toLowerCase();
  },

  generateUsername(fullName, existingUsers = []) {
    const clean = this.removeAccents(fullName);
    if (!clean) return "";
    const parts = clean.split(/\s+/).filter(Boolean);
    if (!parts.length) return "";
    const firstName = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map(w => w[0]).join("");
    let candidate = `${firstName}${initials}2026`;
    let suffix = 2;
    while (existingUsers.some(u => u.username.toLowerCase() === candidate)) {
      candidate = `${firstName}${initials}${suffix}2026`;
      suffix++;
    }
    return candidate;
  },

  generateRandomPin6() {
    return String(Math.floor(100000 + Math.random() * 900000));
  },

  verifyAdminPassword(inputPw) {
    const db = this.getLocalDB();
    const cur = window.App?.currentUser;
    if (cur && cur.role === "admin" && cur.passwordHash === inputPw) return true;
    const supreme = (db.users || []).find(u => u.username === "admin" || u.isSupremeAdmin);
    return Boolean(supreme && supreme.passwordHash === inputPw);
  },

  async createUser(userObj) {
    const db = this.getLocalDB();
    db.users = db.users || [];
    db.users.push(userObj);
    this.saveLocalDB(db);
    if (this.cloudReady && this.supabase) {
      const { error } = await this.supabase.from("kpi_users").upsert(this.userToRow(userObj));
      if (error) console.warn("Supabase createUser error:", error);
    }
    return userObj;
  },

  async bulkUpsertUsers(newUsers, newTasksMap) {
    const db = this.getLocalDB();
    db.users = db.users || [];
    db.tasksByUser = db.tasksByUser || {};
    newUsers.forEach(u => { db.users.push(u); });
    Object.assign(db.tasksByUser, newTasksMap);
    this.saveLocalDB(db);

    if (this.cloudReady && this.supabase) {
      if (newUsers.length) {
        await this.supabase.from("kpi_users").upsert(newUsers.map(u => this.userToRow(u)));
      }
      const taskRows = Object.entries(newTasksMap).map(([user_id, tasks]) => ({
        user_id, tasks, updated_at: new Date().toISOString()
      }));
      if (taskRows.length) await this.supabase.from("kpi_user_tasks").upsert(taskRows);
    }
  },

  async updateUser(userId, patch) {
    const db = this.getLocalDB();
    const idx = (db.users || []).findIndex(u => u.id === userId);
    if (idx < 0) return null;
    db.users[idx] = { ...db.users[idx], ...patch };
    this.saveLocalDB(db);
    if (this.cloudReady && this.supabase) {
      const { error } = await this.supabase.from("kpi_users").upsert(this.userToRow(db.users[idx]));
      if (error) console.warn("Supabase updateUser error:", error);
    }
    return db.users[idx];
  },

  async deleteUser(userId) {
    const db = this.getLocalDB();
    db.users = (db.users || []).filter(u => u.id !== userId);
    if (db.tasksByUser) delete db.tasksByUser[userId];
    if (db.yearlyRemarks) delete db.yearlyRemarks[userId];
    Object.keys(db.kpiSubmissions || {}).forEach(k => { if (k.startsWith(userId + "__")) delete db.kpiSubmissions[k]; });
    Object.keys(db.commonCriteria || {}).forEach(k => { if (k.startsWith(userId + "__")) delete db.commonCriteria[k]; });
    this.saveLocalDB(db);

    if (this.cloudReady && this.supabase) {
      await this.supabase.from("kpi_users").delete().eq("id", userId);
    }
  },

  async addDepartment(name, icon = "🏫") {
    const cleanName = String(name || "").trim();
    if (!cleanName) return null;
    const db = this.getLocalDB();
    db.departments = db.departments || JSON.parse(JSON.stringify(window.APP_CONFIG.DEPARTMENTS));
    const slug = this.removeAccents(cleanName).replace(/\s+/g, "_").toUpperCase();
    let id = `TO_${slug || Date.now()}`;
    if (db.departments.some(d => d.id === id)) id = `${id}_${Date.now()}`;
    const newDept = { id, name: cleanName, icon, highlight: "normal", locked: false, sortOrder: db.departments.length + 1 };
    db.departments.push(newDept);
    this.saveLocalDB(db);
    if (this.cloudReady && this.supabase) {
      await this.supabase.from("kpi_departments").upsert(this.deptToRow(newDept, db.departments.length));
    }
    return newDept;
  },

  async updateDepartment(deptId, patch) {
    const db = this.getLocalDB();
    db.departments = db.departments || JSON.parse(JSON.stringify(window.APP_CONFIG.DEPARTMENTS));
    const idx = db.departments.findIndex(d => d.id === deptId);
    if (idx >= 0) {
      db.departments[idx] = { ...db.departments[idx], ...patch };
      this.saveLocalDB(db);
      if (this.cloudReady && this.supabase) {
        await this.supabase.from("kpi_departments").upsert(this.deptToRow(db.departments[idx], idx + 1));
      }
      return db.departments[idx];
    }
    return null;
  },

  async deleteDepartment(deptId) {
    const db = this.getLocalDB();
    db.departments = (db.departments || []).filter(d => d.id !== deptId);
    const fallbackDeptId = db.departments[0]?.id || "TO_VP";
    (db.users || []).forEach(u => {
      if (u.departmentId === deptId) u.departmentId = fallbackDeptId;
    });
    this.saveLocalDB(db);

    if (this.cloudReady && this.supabase) {
      await this.supabase.from("kpi_users").update({ department_id: fallbackDeptId }).eq("department_id", deptId);
      await this.supabase.from("kpi_departments").delete().eq("id", deptId);
    }
  },

  async getKpiHints() {
    const s = await this.getSettings();
    return s.kpiHints || {};
  },

  async saveKpiHints(hintsMap) {
    const db = this.getLocalDB();
    db.settings = db.settings || {};
    db.settings.kpiHints = hintsMap;
    this.saveLocalDB(db);
    await this._syncSettingsRow();
  },

  async getGuidePdfsMap() {
    const s = await this.getSettings();
    return s.guidePdfs || {};
  },

  async saveGuidePdfMeta(guideId, meta) {
    const db = this.getLocalDB();
    db.settings = db.settings || {};
    db.settings.guidePdfs = db.settings.guidePdfs || {};
    db.settings.guidePdfs[guideId] = { ...(db.settings.guidePdfs[guideId] || {}), ...meta };
    this.saveLocalDB(db);
    await this._syncSettingsRow();
  },

  async saveGasDriveWebhookUrl(url) {
    const clean = String(url || "").trim();
    const db = this.getLocalDB();
    db.settings = db.settings || {};
    db.settings.gasDriveWebhookUrl = clean;
    this.saveLocalDB(db);
    window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL = clean;
    await this._syncSettingsRow();
  },

  async resetUserPasswordToDefault(userId) {
    return await this.updateUser(userId, {
      passwordHash: this.DEFAULT_PASSWORD,
      mustChangePassword: true
    });
  },

  async login(username, password) {
    await this.ensureCloudReady();
    const cleanUser = username.trim().toLowerCase();
    const users = await this.getUsers();
    const depts = await this.getDepartments();
    const user = users.find(u => u.username.toLowerCase() === cleanUser);
    if (!user || user.passwordHash !== password) throw new Error("Sai tên đăng nhập hoặc mật khẩu!");
    if (!user.isActive) throw new Error("Tài khoản đang bị tạm khóa!");
    const dept = depts.find(d => d.id === user.departmentId);
    if (dept?.locked && user.role !== "admin") {
      throw new Error(`Tổ "${dept.name}" hiện đang bị Admin khóa!`);
    }
    return user;
  },

  async changePassword(userId, newPassword) {
    await this.updateUser(userId, { passwordHash: newPassword, mustChangePassword: false });
  },

  async getUsers() {
    await this.ensureCloudReady();
    if (this.cloudReady && this.supabase) {
      const { data, error } = await this.supabase.from("kpi_users").select("*").order("full_name", { ascending: true });
      if (!error && Array.isArray(data)) {
        const mapped = data.map(r => this.rowToUser(r));
        const db = this.getLocalDB();
        db.users = mapped;
        this.saveLocalDB(db);
        return mapped;
      }
    }
    return this.getLocalDB().users || [];
  },

  async getDepartments() {
    await this.ensureCloudReady();
    if (this.cloudReady && this.supabase) {
      const { data, error } = await this.supabase.from("kpi_departments").select("*").order("sort_order", { ascending: true });
      if (!error && Array.isArray(data)) {
        const mapped = data.map(r => this.rowToDept(r)).filter(d => String(d.name || "").trim().toUpperCase() !== "T");
        const db = this.getLocalDB();
        db.departments = mapped;
        this.saveLocalDB(db);
        return mapped;
      }
    }
    const list = this.getLocalDB().departments || window.APP_CONFIG.DEPARTMENTS;
    return list.filter(d => String(d.name || "").trim().toUpperCase() !== "T");
  },

  async getSettings() {
    await this.ensureCloudReady();
    if (this.cloudReady && this.supabase) {
      const { data, error } = await this.supabase.from("kpi_app_settings").select("*").eq("id", 1).maybeSingle();
      if (!error && data) {
        const db = this.getLocalDB();
        db.settings = {
          topBannerUrl: data.top_banner_url || "",
          coverPhotoUrl: data.cover_photo_url || "",
          gasDriveWebhookUrl: data.gas_drive_webhook_url || "",
          kpiHints: data.kpi_hints || {},
          guidePdfs: data.guide_pdfs || {}
        };
        db.periodLocks = data.period_locks || {};
        this.saveLocalDB(db);
        if (db.settings.gasDriveWebhookUrl) {
          window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL = db.settings.gasDriveWebhookUrl;
        }
        return db.settings;
      }
    }
    return this.getLocalDB().settings || {};
  },

  async saveVisualSettings(patch) {
    const db = this.getLocalDB();
    db.settings = { ...(db.settings || {}), ...patch };
    this.saveLocalDB(db);
    await this._syncSettingsRow();
  },

  async getUserTasks(userId) {
    await this.ensureCloudReady();
    if (this.cloudReady && this.supabase) {
      const { data, error } = await this.supabase.from("kpi_user_tasks").select("tasks").eq("user_id", userId).maybeSingle();
      if (!error && data) {
        const db = this.getLocalDB();
        db.tasksByUser = db.tasksByUser || {};
        db.tasksByUser[userId] = data.tasks || [];
        this.saveLocalDB(db);
        return data.tasks || [];
      }
    }
    const db = this.getLocalDB();
    return (db.tasksByUser && db.tasksByUser[userId]) || [];
  },

  async saveUserTasks(userId, tasks) {
    const db = this.getLocalDB();
    db.tasksByUser = db.tasksByUser || {};
    db.tasksByUser[userId] = tasks;
    this.saveLocalDB(db);
    if (this.cloudReady && this.supabase) {
      await this.supabase.from("kpi_user_tasks").upsert({
        user_id: userId, tasks, updated_at: new Date().toISOString()
      });
    }
  },

  async getPeriodKPI(userId, periodId) {
    await this.ensureCloudReady();
    const key = `${userId}__${periodId}`;
    if (this.cloudReady && this.supabase) {
      const { data, error } = await this.supabase.from("kpi_period_entries").select("payload").eq("key", key).maybeSingle();
      if (!error && data) {
        const db = this.getLocalDB();
        db.kpiSubmissions = db.kpiSubmissions || {};
        db.kpiSubmissions[key] = data.payload || { entries: {}, note: "" };
        this.saveLocalDB(db);
        return db.kpiSubmissions[key];
      }
    }
    const db = this.getLocalDB();
    return (db.kpiSubmissions && db.kpiSubmissions[key]) || { entries: {}, note: "" };
  },

  async savePeriodKPI(userId, periodId, payload) {
    const key = `${userId}__${periodId}`;
    const db = this.getLocalDB();
    db.kpiSubmissions = db.kpiSubmissions || {};
    db.kpiSubmissions[key] = payload;
    this.saveLocalDB(db);
    if (this.cloudReady && this.supabase) {
      await this.supabase.from("kpi_period_entries").upsert({
        key, user_id: userId, period_id: periodId, payload, updated_at: new Date().toISOString()
      });
    }
  },

  async getCommonCriteria(userId, periodId) {
    await this.ensureCloudReady();
    const key = `${userId}__${periodId}`;
    if (this.cloudReady && this.supabase) {
      const { data, error } = await this.supabase.from("kpi_common_entries").select("payload").eq("key", key).maybeSingle();
      if (!error && data) {
        const db = this.getLocalDB();
        db.commonCriteria = db.commonCriteria || {};
        db.commonCriteria[key] = data.payload || {};
        this.saveLocalDB(db);
        return db.commonCriteria[key];
      }
    }
    const db = this.getLocalDB();
    return (db.commonCriteria && db.commonCriteria[key]) || {
      self: {}, dept: {}, principal: {},
      deptApproved: false, deptApprovedBy: "", deptApprovedAt: "",
      principalApproved: false, principalApprovedBy: "", principalApprovedAt: "",
      reason: ""
    };
  },

  async saveCommonCriteria(userId, periodId, scores) {
    const key = `${userId}__${periodId}`;
    const db = this.getLocalDB();
    db.commonCriteria = db.commonCriteria || {};
    db.commonCriteria[key] = scores;
    this.saveLocalDB(db);
    if (this.cloudReady && this.supabase) {
      await this.supabase.from("kpi_common_entries").upsert({
        key, user_id: userId, period_id: periodId, payload: scores, updated_at: new Date().toISOString()
      });
    }
  },

  async getYearlyRemarks(userId) {
    await this.ensureCloudReady();
    if (this.cloudReady && this.supabase) {
      const { data, error } = await this.supabase.from("kpi_yearly_remarks").select("remarks").eq("user_id", userId).maybeSingle();
      if (!error && data) {
        const db = this.getLocalDB();
        db.yearlyRemarks = db.yearlyRemarks || {};
        db.yearlyRemarks[userId] = data.remarks || {};
        this.saveLocalDB(db);
        return db.yearlyRemarks[userId];
      }
    }
    return (this.getLocalDB().yearlyRemarks || {})[userId] || {};
  },

  async saveYearlyRemarks(userId, remarks) {
    const db = this.getLocalDB();
    db.yearlyRemarks = db.yearlyRemarks || {};
    db.yearlyRemarks[userId] = remarks;
    this.saveLocalDB(db);
    if (this.cloudReady && this.supabase) {
      await this.supabase.from("kpi_yearly_remarks").upsert({
        user_id: userId, remarks, updated_at: new Date().toISOString()
      });
    }
  },

  async getPeriodLocks() {
    await this.getSettings();
    return this.getLocalDB().periodLocks || {};
  },

  async togglePeriodLock(periodId, locked) {
    const db = this.getLocalDB();
    db.periodLocks = db.periodLocks || {};
    db.periodLocks[periodId] = locked;
    this.saveLocalDB(db);
    await this._syncSettingsRow();
  },

  async exportFullBackupJSON() {
    const payload = this.getLocalDB();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `DuPhong_KPI_YKB_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.App.toast("Đã xuất file JSON dự phòng!", "success");
  },

  async importFullBackupJSON(file) {
    const data = JSON.parse(await file.text());
    if (data.users && data.tasksByUser) {
      this.saveLocalDB(data);
      if (this.cloudReady && this.supabase) {
        await this.pushLocalDbToCloud(false);
      }
      window.App.toast("Đã khôi phục dữ liệu từ JSON!", "success");
      location.reload();
    }
  }
};
