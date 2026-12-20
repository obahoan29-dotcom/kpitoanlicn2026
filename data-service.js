window.DataService = {
  supabase: null,
  isCloudMode: false,
  DEFAULT_PASSWORD: "123456",

  init() {
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = window.APP_CONFIG;
    if (SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase) {
      this.supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      this.isCloudMode = true;
    } else {
      this.isCloudMode = false;
      this.seedDemoLocal();
      this.cleanupAndHydrateLocal();
    }
  },

  cleanupAndHydrateLocal() {
    const db = this.getLocalDB();
    let changed = false;

    // Tự động xóa tổ tên là "T" (do tồn dư trước đó) nhưng vẫn giữ nguyên các tổ khác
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
          if (removedIds.has(u.departmentId)) {
            u.departmentId = fallbackDeptId;
          }
        });
        changed = true;
      }
    }

    // Đồng bộ URL Google Apps Script đã lưu vào APP_CONFIG (nếu Admin đã dán)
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
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^a-zA-Z0-9\s]/g, " ")
      .trim()
      .toLowerCase();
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

  async updateUser(userId, patch) {
    const db = this.getLocalDB();
    const idx = (db.users || []).findIndex(u => u.id === userId);
    if (idx < 0) return null;
    db.users[idx] = { ...db.users[idx], ...patch };
    this.saveLocalDB(db);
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
  },

  async addDepartment(name, icon = "🏫") {
    const cleanName = String(name || "").trim();
    if (!cleanName) return null;
    const db = this.getLocalDB();
    db.departments = db.departments || JSON.parse(JSON.stringify(window.APP_CONFIG.DEPARTMENTS));
    const slug = this.removeAccents(cleanName).replace(/\s+/g, "_").toUpperCase();
    let id = `TO_${slug || Date.now()}`;
    if (db.departments.some(d => d.id === id)) id = `${id}_${Date.now()}`;
    const newDept = { id, name: cleanName, icon, highlight: "normal", locked: false };
    db.departments.push(newDept);
    this.saveLocalDB(db);
    return newDept;
  },

  async updateDepartment(deptId, patch) {
    const db = this.getLocalDB();
    db.departments = db.departments || JSON.parse(JSON.stringify(window.APP_CONFIG.DEPARTMENTS));
    const idx = db.departments.findIndex(d => d.id === deptId);
    if (idx >= 0) {
      db.departments[idx] = { ...db.departments[idx], ...patch };
      this.saveLocalDB(db);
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
  },

  async saveGasDriveWebhookUrl(url) {
    const clean = String(url || "").trim();
    const db = this.getLocalDB();
    db.settings = db.settings || {};
    db.settings.gasDriveWebhookUrl = clean;
    this.saveLocalDB(db);
    window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL = clean;
  },

  async resetUserPasswordToDefault(userId) {
    const db = this.getLocalDB();
    const u = (db.users || []).find(x => x.id === userId);
    if (!u) return null;
    u.passwordHash = this.DEFAULT_PASSWORD;
    u.mustChangePassword = true;
    this.saveLocalDB(db);
    return u;
  },

  async login(username, password) {
    const cleanUser = username.trim().toLowerCase();
    const db = this.getLocalDB();
    const user = (db.users || []).find(u => u.username.toLowerCase() === cleanUser);
    if (!user || user.passwordHash !== password) throw new Error("Sai tên đăng nhập hoặc mật khẩu!");
    if (!user.isActive) throw new Error("Tài khoản đang bị tạm khóa!");
    const dept = (db.departments || window.APP_CONFIG.DEPARTMENTS).find(d => d.id === user.departmentId);
    if (dept?.locked && user.role !== "admin") {
      throw new Error(`Tổ "${dept.name}" hiện đang bị Admin khóa!`);
    }
    return user;
  },

  async changePassword(userId, newPassword) {
    const db = this.getLocalDB();
    const idx = db.users.findIndex(u => u.id === userId);
    if (idx >= 0) {
      db.users[idx].passwordHash = newPassword;
      db.users[idx].mustChangePassword = false;
      this.saveLocalDB(db);
    }
  },

  async getUsers() { return this.getLocalDB().users || []; },
  async getDepartments() {
    const list = this.getLocalDB().departments || window.APP_CONFIG.DEPARTMENTS;
    return list.filter(d => String(d.name || "").trim().toUpperCase() !== "T");
  },
  async getSettings() { return this.getLocalDB().settings || {}; },

  async saveVisualSettings(patch) {
    const db = this.getLocalDB();
    db.settings = { ...(db.settings || {}), ...patch };
    this.saveLocalDB(db);
  },

  async getUserTasks(userId) {
    const db = this.getLocalDB();
    return (db.tasksByUser && db.tasksByUser[userId]) || [];
  },

  async saveUserTasks(userId, tasks) {
    const db = this.getLocalDB();
    db.tasksByUser = db.tasksByUser || {};
    db.tasksByUser[userId] = tasks;
    this.saveLocalDB(db);
  },

  async getPeriodKPI(userId, periodId) {
    const db = this.getLocalDB();
    return (db.kpiSubmissions && db.kpiSubmissions[`${userId}__${periodId}`]) || { entries: {}, note: "" };
  },

  async savePeriodKPI(userId, periodId, payload) {
    const db = this.getLocalDB();
    db.kpiSubmissions = db.kpiSubmissions || {};
    db.kpiSubmissions[`${userId}__${periodId}`] = payload;
    this.saveLocalDB(db);
  },

  async getCommonCriteria(userId, periodId) {
    const db = this.getLocalDB();
    return (db.commonCriteria && db.commonCriteria[`${userId}__${periodId}`]) || {
      self: {}, dept: {}, principal: {},
      deptApproved: false, deptApprovedBy: "", deptApprovedAt: "",
      principalApproved: false, principalApprovedBy: "", principalApprovedAt: "",
      reason: ""
    };
  },

  async saveCommonCriteria(userId, periodId, scores) {
    const db = this.getLocalDB();
    db.commonCriteria = db.commonCriteria || {};
    db.commonCriteria[`${userId}__${periodId}`] = scores;
    this.saveLocalDB(db);
  },

  async getYearlyRemarks(userId) { return (this.getLocalDB().yearlyRemarks || {})[userId] || {}; },
  async saveYearlyRemarks(userId, remarks) {
    const db = this.getLocalDB();
    db.yearlyRemarks = db.yearlyRemarks || {};
    db.yearlyRemarks[userId] = remarks;
    this.saveLocalDB(db);
  },

  async getPeriodLocks() { return this.getLocalDB().periodLocks || {}; },
  async togglePeriodLock(periodId, locked) {
    const db = this.getLocalDB();
    db.periodLocks = db.periodLocks || {};
    db.periodLocks[periodId] = locked;
    this.saveLocalDB(db);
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
      window.App.toast("Đã khôi phục dữ liệu từ JSON!", "success");
      location.reload();
    }
  }
};
