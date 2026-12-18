window.DataService = {
  supabase: null,
  isCloudMode: false,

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
    const KEY = "YKB_KPI_DB_V2";
    if (localStorage.getItem(KEY)) return;
    const db = {
      settings: {
        topBannerUrl: "",
        coverPhotoUrl: "",
        schoolBgUrl: ""
      },
      departments: window.APP_CONFIG.DEPARTMENTS,
      users: [
        { id: "u_admin", username: "admin", passwordHash: "123456", fullName: "Quản trị viên Tối cao", birthYear: 1982, degree: "ThS", hsl: "4,68", role: "admin", jobTitle: "Quản trị viên Hệ thống", departmentId: "TO_VP", emulation: "CSTĐ", mustChangePassword: false, isActive: true },
        { id: "u_ht", username: "hieutruong", passwordHash: "123456", fullName: "Nguyễn Chí Thanh", birthYear: 1976, degree: "ThS", hsl: "5,42", role: "admin", jobTitle: "Hiệu trưởng – VCQL 01/GD-THPT (bậc 4)", departmentId: "BGH", emulation: "CSTĐ", mustChangePassword: false, isActive: true },
        { id: "u_hoan", username: "hoanpc", passwordHash: "123456", fullName: "Phạm Công Hoan", birthYear: 1984, degree: "Tiến sĩ (TS)", hsl: "4,68 (PC chức vụ 0,15)", role: "dept_head", jobTitle: "Tổ phó – VCQL 04/GD-THPT (bậc 4)", departmentId: "TO_TOAN_LY_CN", emulation: "CSTĐ (Năm trước: LĐTT)", mustChangePassword: false, isActive: true, assignmentNote: "Tổ phó chuyên môn; dạy Toán các lớp 11A, 11C, 11E, 10P; dạy HĐTNHN lớp 11A, 11C; bồi dưỡng HSG Toán lớp 11 (17 tiết/tuần gồm quy đổi)." },
        { id: "u_quyen", username: "quyenh", passwordHash: "123456", fullName: "Hà Thị Tố Quyên", birthYear: 1981, degree: "Thạc sĩ", hsl: "4,98", role: "dept_head", jobTitle: "Tổ trưởng – VCQL 03/GD-THPT (bậc 4)", departmentId: "TO_TOAN_LY_CN", emulation: "CSTĐ", mustChangePassword: false, isActive: true },
        { id: "u_nva", username: "nguyenvana", passwordHash: "123456", fullName: "Nguyễn Văn A", birthYear: 1985, degree: "Đại học", hsl: "4,00", role: "teacher", jobTitle: "Giáo viên THPT, bậc 4 (CMNV 01/GD-THPT)", departmentId: "TO_TOAN_LY_CN", emulation: "LĐTT", mustChangePassword: false, isActive: true, assignmentNote: "Dạy Vật lí các lớp 10A, 10B, 12A; chủ nhiệm 10A; phụ trách đội tuyển HSG Vật lí lớp 12." }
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

  getLocalDB() {
    return JSON.parse(localStorage.getItem("YKB_KPI_DB_V2") || "{}");
  },
  saveLocalDB(db) {
    localStorage.setItem("YKB_KPI_DB_V2", JSON.stringify(db));
  },

  async login(username, password) {
    const cleanUser = username.trim().toLowerCase();
    if (this.isCloudMode) {
      const email = cleanUser.includes("@") ? cleanUser : `${cleanUser}@${window.APP_CONFIG.INTERNAL_EMAIL_DOMAIN}`;
      const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error("Sai mã đăng nhập hoặc mật khẩu!");
      const { data: prof } = await this.supabase.from("profiles").select("*").eq("id", data.user.id).single();
      if (!prof || !prof.is_active) throw new Error("Tài khoản đã bị khóa!");
      return this.mapCloudProfile(prof);
    } else {
      const db = this.getLocalDB();
      const user = (db.users || []).find(u => u.username.toLowerCase() === cleanUser);
      if (!user || user.passwordHash !== password) throw new Error("Sai mã đăng nhập hoặc mật khẩu!");
      if (!user.isActive) throw new Error("Tài khoản đang bị tạm khóa!");
      return user;
    }
  },

  mapCloudProfile(p) {
    return {
      id: p.id, username: p.username, fullName: p.full_name, birthYear: p.birth_year,
      degree: p.degree, hsl: p.hsl, role: p.role, jobTitle: p.job_title,
      departmentId: p.department_id, emulation: p.emulation,
      mustChangePassword: p.must_change_password, isActive: p.is_active,
      assignmentNote: p.assignment_note || ""
    };
  },

  async changePassword(userId, newPassword) {
    if (this.isCloudMode) {
      const { error } = await this.supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      await this.supabase.from("profiles").update({ must_change_password: false }).eq("id", userId);
    } else {
      const db = this.getLocalDB();
      const idx = db.users.findIndex(u => u.id === userId);
      if (idx >= 0) {
        db.users[idx].passwordHash = newPassword;
        db.users[idx].mustChangePassword = false;
        this.saveLocalDB(db);
      }
    }
  },

  async getUsers() {
    if (this.isCloudMode) {
      const { data } = await this.supabase.from("profiles").select("*").order("full_name");
      return (data || []).map(p => this.mapCloudProfile(p));
    }
    return this.getLocalDB().users || [];
  },

  async getDepartments() {
    if (this.isCloudMode) {
      const { data } = await this.supabase.from("departments").select("*");
      return data || window.APP_CONFIG.DEPARTMENTS;
    }
    return this.getLocalDB().departments || window.APP_CONFIG.DEPARTMENTS;
  },

  async getSettings() {
    if (this.isCloudMode) {
      const { data } = await this.supabase.from("school_settings").select("*").eq("id", 1).single();
      return data || {};
    }
    return this.getLocalDB().settings || {};
  },

  async saveVisualSettings(patch) {
    if (this.isCloudMode) {
      await this.supabase.from("school_settings").upsert({ id: 1, ...patch });
    } else {
      const db = this.getLocalDB();
      db.settings = { ...(db.settings || {}), ...patch };
      this.saveLocalDB(db);
    }
  },

  async getUserTasks(userId) {
    if (this.isCloudMode) {
      const { data } = await this.supabase.from("user_tasks").select("tasks").eq("user_id", userId).single();
      return data?.tasks || [];
    }
    const db = this.getLocalDB();
    return (db.tasksByUser && db.tasksByUser[userId]) || [];
  },

  async saveUserTasks(userId, tasks) {
    if (this.isCloudMode) {
      await this.supabase.from("user_tasks").upsert({ user_id: userId, tasks, updated_at: new Date().toISOString() });
    } else {
      const db = this.getLocalDB();
      db.tasksByUser = db.tasksByUser || {};
      db.tasksByUser[userId] = tasks;
      this.saveLocalDB(db);
    }
  },

  async getPeriodKPI(userId, periodId) {
    if (this.isCloudMode) {
      const { data } = await this.supabase.from("kpi_submissions").select("*").eq("user_id", userId).eq("period_id", periodId).single();
      return data ? { entries: data.entries || {}, note: data.note || "" } : { entries: {}, note: "" };
    }
    const db = this.getLocalDB();
    return (db.kpiSubmissions && db.kpiSubmissions[`${userId}__${periodId}`]) || { entries: {}, note: "" };
  },

  async savePeriodKPI(userId, periodId, payload) {
    if (this.isCloudMode) {
      await this.supabase.from("kpi_submissions").upsert({
        user_id: userId, period_id: periodId, entries: payload.entries,
        total_b: payload.totalB || 0, updated_at: new Date().toISOString()
      }, { onConflict: "user_id,period_id" });
    } else {
      const db = this.getLocalDB();
      db.kpiSubmissions = db.kpiSubmissions || {};
      db.kpiSubmissions[`${userId}__${periodId}`] = payload;
      this.saveLocalDB(db);
    }
  },

  async getCommonCriteria(userId, periodId) {
    if (this.isCloudMode) {
      const { data } = await this.supabase.from("common_criteria_scores").select("*").eq("user_id", userId).eq("period_id", periodId).single();
      return data?.scores || { self: {}, dept: {}, principal: {}, reason: "" };
    }
    const db = this.getLocalDB();
    return (db.commonCriteria && db.commonCriteria[`${userId}__${periodId}`]) || { self: {}, dept: {}, principal: {}, reason: "" };
  },

  async saveCommonCriteria(userId, periodId, scores) {
    if (this.isCloudMode) {
      await this.supabase.from("common_criteria_scores").upsert({
        user_id: userId, period_id: periodId, scores, updated_at: new Date().toISOString()
      }, { onConflict: "user_id,period_id" });
    } else {
      const db = this.getLocalDB();
      db.commonCriteria = db.commonCriteria || {};
      db.commonCriteria[`${userId}__${periodId}`] = scores;
      this.saveLocalDB(db);
    }
  },

  async getYearlyRemarks(userId) {
    if (this.isCloudMode) {
      const { data } = await this.supabase.from("yearly_remarks").select("*").eq("user_id", userId).single();
      return data || {};
    }
    return (this.getLocalDB().yearlyRemarks || {})[userId] || {};
  },

  async saveYearlyRemarks(userId, remarks) {
    if (this.isCloudMode) {
      await this.supabase.from("yearly_remarks").upsert({ user_id: userId, ...remarks });
    } else {
      const db = this.getLocalDB();
      db.yearlyRemarks = db.yearlyRemarks || {};
      db.yearlyRemarks[userId] = remarks;
      this.saveLocalDB(db);
    }
  },

  async getPeriodLocks() {
    if (this.isCloudMode) {
      const { data } = await this.supabase.from("kpi_periods").select("id,status");
      const map = {};
      (data || []).forEach(p => { map[p.id] = p.status === "locked"; });
      return map;
    }
    return this.getLocalDB().periodLocks || {};
  },

  async togglePeriodLock(periodId, locked) {
    if (this.isCloudMode) {
      await this.supabase.from("kpi_periods").upsert({ id: periodId, status: locked ? "locked" : "open" });
    } else {
      const db = this.getLocalDB();
      db.periodLocks = db.periodLocks || {};
      db.periodLocks[periodId] = locked;
      this.saveLocalDB(db);
    }
  },

  async exportFullBackupJSON() {
    const payload = !this.isCloudMode ? this.getLocalDB() : { exportedAt: new Date().toISOString(), user: window.App.targetUser };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `DuPhong_KPI_YKB_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.App.toast("Đã xuất file JSON dự phòng toàn trường!", "success");
  },

  async importFullBackupJSON(file) {
    const data = JSON.parse(await file.text());
    if (!this.isCloudMode && data.users && data.tasksByUser) {
      this.saveLocalDB(data);
      window.App.toast("Đã khôi phục toàn bộ CSDL từ file JSON!", "success");
      location.reload();
    }
  }
};
