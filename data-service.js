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
    }
  },

  seedDemoLocal() {
    const KEY = "YKB_KPI_DB_V3";
    if (localStorage.getItem(KEY)) return;
    const db = {
      settings: { topBannerUrl: "", coverPhotoUrl: "" },
      departments: window.APP_CONFIG.DEPARTMENTS,
      users: [
        { id: "u_admin", username: "admin", passwordHash: "123456", fullName: "Quản trị viên Tối cao", birthYear: 1982, degree: "ThS", hsl: "4,68", role: "admin", isSupremeAdmin: true, permissionLabel: "Tối cao", departmentId: "TO_VP", emulation: "CSTĐ", mustChangePassword: false, isActive: true },
        { id: "u_ht", username: "thanhnc2026", passwordHash: "123456", fullName: "Nguyễn Chí Thanh", birthYear: 1976, degree: "ThS", hsl: "5,42", role: "admin", isPrincipal: true, permissionLabel: "Cao (Ban Giám hiệu)", departmentId: "BGH", emulation: "CSTĐ", mustChangePassword: false, isActive: true },
        { id: "u_hoan", username: "hoanpc2026", passwordHash: "123456", fullName: "Phạm Công Hoan", birthYear: 1984, degree: "Tiến sĩ (TS)", hsl: "4,68 (PC chức vụ 0,15)", role: "dept_head", permissionLabel: "Tổ Toán – Lý – CN (Quản lý tổ)", departmentId: "TO_TOAN_LY_CN", emulation: "CSTĐ", mustChangePassword: false, isActive: true, assignmentNote: "Tổ phó chuyên môn; dạy Toán các lớp 11A, 11C, 11E, 10P; dạy HĐTNHN lớp 11A, 11C; bồi dưỡng HSG Toán lớp 11." },
        { id: "u_quyen", username: "quyenhtt2026", passwordHash: "123456", fullName: "Hà Thị Tố Quyên", birthYear: 1981, degree: "Thạc sĩ", hsl: "4,98", role: "dept_head", permissionLabel: "Tổ Toán – Lý – CN (Quản lý tổ)", departmentId: "TO_TOAN_LY_CN", emulation: "CSTĐ", mustChangePassword: false, isActive: true },
        { id: "u_nva", username: "anv2026", passwordHash: "123456", fullName: "Nguyễn Văn A", birthYear: 1985, degree: "Đại học", hsl: "4,00", role: "teacher", permissionLabel: "Tổ Toán – Lý – CN", departmentId: "TO_TOAN_LY_CN", emulation: "LĐTT", mustChangePassword: true, isActive: true, assignmentNote: "Dạy Vật lí 10A, 10B, 12A; chủ nhiệm 10A; bồi dưỡng HSG Vật lí 12." }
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

  // Bỏ dấu tiếng Việt & tự sinh tên đăng nhập: "Phạm Công Hoan" -> "hoanpc2026"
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
    const base = `${firstName}${initials}2026`;
    let candidate = base;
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
  async getDepartments() { return this.getLocalDB().departments || window.APP_CONFIG.DEPARTMENTS; },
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
