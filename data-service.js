window.DataService = {
  supabase: null,
  isCloudMode: false,
  cloudReady: false,
  _cloudBootFailed: false,
  _cloudBootPromise: null,
  _memDB: null,
  _visualDirtyInSession: false,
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

  attachCloudLate() {
    if (this.isCloudMode || this._cloudBootPromise) return;
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = window.APP_CONFIG || {};
    if (SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase) {
      this.supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      this.isCloudMode = true;
      this.refreshSyncBar();
      this._cloudBootPromise = this._bootstrapCloud();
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

  async ensureCloudReady(timeoutMs = 2200) {
    if (this.isCloudMode && this._cloudBootPromise && !this.cloudReady && !this._cloudBootFailed) {
      await Promise.race([
        this._cloudBootPromise,
        new Promise(res => setTimeout(res, timeoutMs))
      ]);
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
      window.App?.onCloudSynced?.();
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
      username: String(r.username || "").trim().toLowerCase(),
      passwordHash: r.password_hash ?? "123456",
      fullName: r.full_name || r.username,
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
    await this.getSettings();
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
      top_banner_url: s.topBannerUrl && s.topBannerUrl !== "__LOCAL_VAULT__" ? s.topBannerUrl : "",
      cover_photo_url: s.coverPhotoUrl && s.coverPhotoUrl !== "__LOCAL_VAULT__" ? s.coverPhotoUrl : "",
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

    if (db.portalNews && Array.isArray(db.portalNews.blocks)) {
      try {
        await this.supabase.from("kpi_portal_articles").upsert({
          id: 1,
          payload: db.portalNews,
          updated_at: new Date().toISOString()
        });
      } catch (e) {
        console.warn("Bảng kpi_portal_articles chưa tạo trên Supabase:", e);
      }
    }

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
    if (Array.isArray(dRes.data) && dRes.data.length > 0) {
      db.departments = dRes.data.map(r => this.rowToDept(r));
    }
    if (Array.isArray(uRes.data) && uRes.data.length > 0) {
      db.users = uRes.data.map(r => this.rowToUser(r));
    }

    if (sRes.data) {
      const oldS = db.settings || {};
      const nextTop = this._visualDirtyInSession
        ? (oldS.topBannerUrl || sRes.data.top_banner_url || "")
        : (sRes.data.top_banner_url || (oldS._localOnlyVisual ? oldS.topBannerUrl : "") || "");
      const nextCover = this._visualDirtyInSession
        ? (oldS.coverPhotoUrl || sRes.data.cover_photo_url || "")
        : (sRes.data.cover_photo_url || (oldS._localOnlyVisual ? oldS.coverPhotoUrl : "") || "");

      const nextGuides = sRes.data.guide_pdfs || {};
      if (window.LocalVault) {
        if (nextTop && nextTop !== "__LOCAL_VAULT__" && nextTop.startsWith("data:")) {
          await window.LocalVault.putVisual("__visual_topBannerUrl", nextTop).catch(() => {});
        }
        if (nextCover && nextCover !== "__LOCAL_VAULT__" && nextCover.startsWith("data:")) {
          await window.LocalVault.putVisual("__visual_coverPhotoUrl", nextCover).catch(() => {});
        }
        for (const [gId, gMeta] of Object.entries(nextGuides)) {
          if (gMeta?.inlineDataUrl && gMeta.inlineDataUrl !== "__LOCAL_VAULT__" && gMeta.inlineDataUrl.startsWith("data:")) {
            await window.LocalVault.putVisual(`__guide_inline_${gId}`, gMeta.inlineDataUrl).catch(() => {});
          }
        }
      }

      db.settings = {
        topBannerUrl: nextTop,
        coverPhotoUrl: nextCover,
        _localOnlyVisual: this._visualDirtyInSession ? Boolean(oldS._localOnlyVisual) : false,
        gasDriveWebhookUrl: sRes.data.gas_drive_webhook_url || "",
        kpiHints: sRes.data.kpi_hints || {},
        guidePdfs: nextGuides
      };

      db.periodLocks = sRes.data.period_locks || {};
      if (db.settings.gasDriveWebhookUrl) {
        window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL = db.settings.gasDriveWebhookUrl;
      }
    }

    db.tasksByUser = db.tasksByUser || {};
    (tRes.data || []).forEach(r => { db.tasksByUser[r.user_id] = r.tasks || []; });

    db.kpiSubmissions = db.kpiSubmissions || {};
    (kRes.data || []).forEach(r => { db.kpiSubmissions[r.key] = r.payload || {}; });

    db.commonCriteria = db.commonCriteria || {};
    (cRes.data || []).forEach(r => { db.commonCriteria[r.key] = r.payload || {}; });

    db.yearlyRemarks = db.yearlyRemarks || {};
    (rRes.data || []).forEach(r => { db.yearlyRemarks[r.user_id] = r.remarks || {}; });

    try {
      const pnRes = await this.supabase.from("kpi_portal_articles").select("*").eq("id", 1).maybeSingle();
      if (!pnRes.error && pnRes.data?.payload && Array.isArray(pnRes.data.payload.blocks)) {
        db.portalNews = pnRes.data.payload;
      }
    } catch (e) {
      console.warn("Bỏ qua tải kpi_portal_articles:", e);
    }

    this.saveLocalDB(db);
    if (showToast) window.App?.toast("🔄 Đã tải dữ liệu mới nhất từ máy chủ!", "success");
  },

  _syncCloudBackground(promise) {
    if (!promise || typeof promise.then !== "function") return;
    Promise.resolve(promise).then(
      (res) => {
        if (res?.error) console.warn("Background cloud sync error:", res.error);
      },
      (err) => console.warn("Background cloud sync warning:", err)
    );
  },

  async _syncSettingsRow(returnResult = false) {
    if (!this.cloudReady || !this.supabase) return { synced: false };
    const db = this.getLocalDB();
    const s = db.settings || {};
    const payload = {
      id: 1,
      top_banner_url: s.topBannerUrl && s.topBannerUrl !== "__LOCAL_VAULT__" ? s.topBannerUrl : "",
      cover_photo_url: s.coverPhotoUrl && s.coverPhotoUrl !== "__LOCAL_VAULT__" ? s.coverPhotoUrl : "",
      gas_drive_webhook_url: s.gasDriveWebhookUrl || "",
      kpi_hints: s.kpiHints || {},
      guide_pdfs: s.guidePdfs || {},
      period_locks: db.periodLocks || {},
      updated_at: new Date().toISOString()
    };
    if (returnResult) {
      const { error } = await this.supabase.from("kpi_app_settings").upsert(payload);
      if (error) {
        console.warn("Sync kpi_app_settings error:", error);
        return { synced: false, error };
      }
      return { synced: true };
    }
    this._syncCloudBackground(this.supabase.from("kpi_app_settings").upsert(payload));
    return { synced: true };
  },

  async getPortalNews() {
    const db = this.getLocalDB();
    return db.portalNews || null;
  },

  async savePortalNews(portalNewsData, showToastMsg = false) {
    const db = this.getLocalDB();
    db.portalNews = portalNewsData;
    this.saveLocalDB(db);

    if (this.cloudReady && this.supabase) {
      const { error } = await this.supabase.from("kpi_portal_articles").upsert({
        id: 1,
        payload: portalNewsData,
        updated_at: new Date().toISOString()
      });
      if (error) {
        console.warn("Sync kpi_portal_articles error:", error);
        window.App?.toast(
          "⚠️ Đã lưu tại máy! Hãy chạy 2 dòng SQL tạo bảng kpi_portal_articles trên Supabase để đồng bộ cho toàn trường.",
          "error"
        );
        return { synced: false, error };
      }
      if (showToastMsg) {
        window.App?.toast("✅ Đã lưu & đồng bộ Báo Dân Trí lên Supabase cho toàn trường!", "success");
      }
      return { synced: true };
    }

    if (showToastMsg) {
      window.App?.toast("✅ Đã lưu bài viết Báo Dân Trí tại máy!", "success");
    }
    return { synced: false };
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
      yearlyRemarks: {},
      portalNews: null
    };
    this._memDB = db;
    localStorage.setItem(KEY, JSON.stringify(db));
  },

  getLocalDB() {
    if (this._memDB) return this._memDB;
    try {
      this._memDB = JSON.parse(localStorage.getItem("YKB_KPI_DB_V3") || "{}");
    } catch (_) {
      this._memDB = {};
    }
    return this._memDB;
  },

  saveLocalDB(db) {
    this._memDB = db;
    let payloadToStore = db;
    if (window.LocalVault && db?.settings) {
      const slimGuidePdfs = {};
      let hasSlimChange = false;
      for (const [gId, gMeta] of Object.entries(db.settings.guidePdfs || {})) {
        if (gMeta && String(gMeta.inlineDataUrl || "").startsWith("data:")) {
          slimGuidePdfs[gId] = { ...gMeta, inlineDataUrl: "__LOCAL_VAULT__" };
          hasSlimChange = true;
        } else {
          slimGuidePdfs[gId] = gMeta;
        }
      }

      const hasTop = String(db.settings.topBannerUrl || "").startsWith("data:");
      const hasCover = String(db.settings.coverPhotoUrl || "").startsWith("data:");
      if (hasTop || hasCover || hasSlimChange) {
        payloadToStore = {
          ...db,
          settings: {
            ...db.settings,
            topBannerUrl: hasTop ? "__LOCAL_VAULT__" : db.settings.topBannerUrl,
            coverPhotoUrl: hasCover ? "__LOCAL_VAULT__" : db.settings.coverPhotoUrl,
            guidePdfs: hasSlimChange ? slimGuidePdfs : db.settings.guidePdfs
          }
        };
      }
    }
    try {
      localStorage.setItem("YKB_KPI_DB_V3", JSON.stringify(payloadToStore));
    } catch (err) {
      console.warn("Lỗi ghi localStorage:", err);
    }
  },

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
    while (existingUsers.some(u => String(u.username || "").toLowerCase() === candidate)) {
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
    if (cur && cur.role === "admin" && String(cur.passwordHash ?? "") === String(inputPw ?? "")) return true;
    const supreme = (db.users || []).find(u => u.username === "admin" || u.isSupremeAdmin);
    return Boolean(supreme && String(supreme.passwordHash ?? "") === String(inputPw ?? ""));
  },

  async createUser(userObj) {
    const db = this.getLocalDB();
    db.users = db.users || [];
    db.users.push(userObj);
    this.saveLocalDB(db);
    if (this.cloudReady && this.supabase) {
      await this.supabase.from("kpi_users").upsert(this.userToRow(userObj));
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
    const updated = { ...db.users[idx], ...patch };
    db.users[idx] = updated;
    this.saveLocalDB(db);

    if (window.App?.currentUser?.id === userId) window.App.currentUser = { ...updated };
    if (window.App?.targetUser?.id === userId) window.App.targetUser = { ...updated };

    if (this.cloudReady && this.supabase) {
      const { error } = await this.supabase.from("kpi_users").upsert(this.userToRow(updated));
      if (error) console.warn("Sync user update error:", error);
    }
    return updated;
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
      this._syncCloudBackground(this.supabase.from("kpi_departments").upsert(this.deptToRow(newDept, db.departments.length)));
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
        this._syncCloudBackground(this.supabase.from("kpi_departments").upsert(this.deptToRow(db.departments[idx], idx + 1)));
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
      this._syncCloudBackground(this.supabase.from("kpi_users").update({ department_id: fallbackDeptId }).eq("department_id", deptId));
      this._syncCloudBackground(this.supabase.from("kpi_departments").delete().eq("id", deptId));
    }
  },

  async getKpiHints() {
    const s = await this.getSettings();
    return s.kpiHints || {};
  },

  async saveKpiHints(hintsMap) {
    const db = this.getLocalDB();
    db.settings = db.settings || {};
    const existingGemini = db.settings.kpiHints?.__geminiConfig;
    const nextHints = { ...(hintsMap || {}) };
    if (existingGemini && !nextHints.__geminiConfig) {
      nextHints.__geminiConfig = existingGemini;
    }
    db.settings.kpiHints = nextHints;
    this.saveLocalDB(db);
    this._syncSettingsRow();
  },

  async getGeminiConfig() {
    const s = await this.getSettings();
    const raw = s?.kpiHints?.__geminiConfig || {};
    const keys = Array.isArray(raw.keys) ? [raw.keys[0] || "", raw.keys[1] || "", raw.keys[2] || ""] : ["", "", ""];
    const keyStatuses = Array.isArray(raw.keyStatuses) ? [raw.keyStatuses[0] || "", raw.keyStatuses[1] || "", raw.keyStatuses[2] || ""] : ["", "", ""];
    return {
      prompt: String(raw.prompt || ""),
      keys,
      activeKeyIndex: Math.min(2, Math.max(0, Number(raw.activeKeyIndex || 0))),
      keyStatuses,
      model: String(raw.model || "gemini-3.5-flash-lite")
    };
  },

  async saveGeminiConfig(patch) {
    const cur = await this.getGeminiConfig();
    const next = { ...cur, ...(patch || {}) };
    if (Array.isArray(next.keys)) {
      next.keys = [0, 1, 2].map(i => String(next.keys[i] || "").trim());
    }
    const db = this.getLocalDB();
    db.settings = db.settings || {};
    db.settings.kpiHints = { ...(db.settings.kpiHints || {}), __geminiConfig: next };
    this.saveLocalDB(db);
    return await this._syncSettingsRow(true);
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

    if (window.LocalVault && meta?.inlineDataUrl && meta.inlineDataUrl.startsWith("data:")) {
      await window.LocalVault.putVisual(`__guide_inline_${guideId}`, meta.inlineDataUrl).catch(() => {});
    }

    this.saveLocalDB(db);
    return await this._syncSettingsRow(true);
  },

  async saveGasDriveWebhookUrl(url) {
    const clean = String(url || "").trim();
    const db = this.getLocalDB();
    db.settings = db.settings || {};
    db.settings.gasDriveWebhookUrl = clean;
    this.saveLocalDB(db);
    window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL = clean;
    return await this._syncSettingsRow(true);
  },

  async resetUserPasswordToDefault(userId) {
    return await this.updateUser(userId, {
      passwordHash: this.DEFAULT_PASSWORD,
      mustChangePassword: true
    });
  },

  async login(username, password) {
    await this.ensureCloudReady(2200);
    const cleanUser = String(username || "").trim().toLowerCase();
    const cleanPw = String(password ?? "");
    let users = await this.getUsers();
    if (!users.length) {
      localStorage.removeItem("YKB_KPI_DB_V3");
      this._memDB = null;
      this.seedDemoLocal();
      users = await this.getUsers();
    }
    const depts = await this.getDepartments();
    const user = users.find(u => String(u.username || "").trim().toLowerCase() === cleanUser);
    if (!user || String(user.passwordHash ?? "") !== cleanPw) {
      throw new Error("Sai tên đăng nhập hoặc mật khẩu!");
    }
    if (!user.isActive) throw new Error("Tài khoản đang bị tạm khóa!");
    const dept = depts.find(d => d.id === user.departmentId);
    if (dept?.locked && user.role !== "admin") {
      throw new Error(`Tổ "${dept.name}" hiện đang bị Admin khóa!`);
    }
    return user;
  },

  async changePassword(userId, newPassword) {
    return await this.updateUser(userId, { passwordHash: newPassword, mustChangePassword: false });
  },

  async getUsers() { return this.getLocalDB().users || []; },

  async getDepartments() {
    const list = this.getLocalDB().departments || window.APP_CONFIG.DEPARTMENTS;
    return list.filter(d => String(d.name || "").trim().toUpperCase() !== "T");
  },

  async getSettings() {
    const db = this.getLocalDB();
    db.settings = db.settings || {};
    const s = db.settings;
    if (window.LocalVault) {
      if (s.topBannerUrl === "__LOCAL_VAULT__") {
        const rec = await window.LocalVault.getFile("__visual_topBannerUrl");
        s.topBannerUrl = rec?.dataUrl || "";
      }
      if (s.coverPhotoUrl === "__LOCAL_VAULT__") {
        const rec = await window.LocalVault.getFile("__visual_coverPhotoUrl");
        s.coverPhotoUrl = rec?.dataUrl || "";
      }
      for (const [gId, gMeta] of Object.entries(s.guidePdfs || {})) {
        if (gMeta && gMeta.inlineDataUrl === "__LOCAL_VAULT__") {
          const rec = await window.LocalVault.getFile(`__guide_inline_${gId}`);
          gMeta.inlineDataUrl = rec?.dataUrl || "";
        }
      }
    }
    return s;
  },

  async saveVisualSettings(patch) {
    const db = this.getLocalDB();
    db.settings = { ...(db.settings || {}), ...patch };

    if (window.LocalVault) {
      for (const k of ["topBannerUrl", "coverPhotoUrl"]) {
        if (Object.prototype.hasOwnProperty.call(patch, k)) {
          if (patch[k]) {
            await window.LocalVault.putVisual(`__visual_${k}`, patch[k]).catch(() => {});
          } else {
            await window.LocalVault.removeVisual(`__visual_${k}`).catch(() => {});
          }
        }
      }
    }

    this.saveLocalDB(db);
    const syncRes = await this._syncSettingsRow(true);
    if (!syncRes.synced && (patch.topBannerUrl || patch.coverPhotoUrl)) {
      db.settings._localOnlyVisual = true;
      this.saveLocalDB(db);
    } else if (syncRes.synced) {
      db.settings._localOnlyVisual = false;
      this.saveLocalDB(db);
    }
    return syncRes;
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
    if (this.cloudReady && this.supabase) {
      this._syncCloudBackground(
        this.supabase.from("kpi_user_tasks").upsert({
          user_id: userId, tasks, updated_at: new Date().toISOString()
        })
      );
    }
  },

  async getPeriodKPI(userId, periodId) {
    const key = `${userId}__${periodId}`;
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
      this._syncCloudBackground(
        this.supabase.from("kpi_period_entries").upsert({
          key, user_id: userId, period_id: periodId, payload, updated_at: new Date().toISOString()
        })
      );
    }
  },

  async getCommonCriteria(userId, periodId) {
    const key = `${userId}__${periodId}`;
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
      this._syncCloudBackground(
        this.supabase.from("kpi_common_entries").upsert({
          key, user_id: userId, period_id: periodId, payload: scores, updated_at: new Date().toISOString()
        })
      );
    }
  },

  async getYearlyRemarks(userId) {
    return (this.getLocalDB().yearlyRemarks || {})[userId] || {};
  },

  async saveYearlyRemarks(userId, remarks) {
    const db = this.getLocalDB();
    db.yearlyRemarks = db.yearlyRemarks || {};
    db.yearlyRemarks[userId] = remarks;
    this.saveLocalDB(db);
    if (this.cloudReady && this.supabase) {
      this._syncCloudBackground(
        this.supabase.from("kpi_yearly_remarks").upsert({
          user_id: userId, remarks, updated_at: new Date().toISOString()
        })
      );
    }
  },

  async getPeriodLocks() {
    return this.getLocalDB().periodLocks || {};
  },

  async togglePeriodLock(periodId, locked) {
    const db = this.getLocalDB();
    db.periodLocks = db.periodLocks || {};
    db.periodLocks[periodId] = locked;
    this.saveLocalDB(db);
    this._syncSettingsRow();
  },

  _dataUrlToUint8(dataUrl) {
    const base64 = String(dataUrl || "").split(",")[1] || "";
    const bin = atob(base64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  },

  _blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  },

  async exportUserBackupZip(userId) {
    const db = this.getLocalDB();
    const user = (db.users || []).find(u => u.id === userId);
    if (!user) throw new Error("Không tìm thấy hồ sơ giáo viên!");

    const kpiSubmissions = {};
    const commonCriteria = {};
    Object.entries(db.kpiSubmissions || {}).forEach(([k, v]) => {
      if (k.startsWith(userId + "__")) kpiSubmissions[k] = v;
    });
    Object.entries(db.commonCriteria || {}).forEach(([k, v]) => {
      if (k.startsWith(userId + "__")) commonCriteria[k] = v;
    });

    const vaultManifest = {};
    const vaultBlobs = [];
    if (window.LocalVault) {
      for (const kpiObj of Object.values(kpiSubmissions)) {
        for (const entry of Object.values(kpiObj?.entries || {})) {
          for (const ev of (entry?.evidences || [])) {
            if (ev?.localVaultId && !vaultManifest[ev.localVaultId]) {
              const rec = await window.LocalVault.getFile(ev.localVaultId);
              if (rec?.dataUrl) {
                const safeName = String(ev.name || rec.name || "file").replace(/[\\/:*?"<>|]/g, "_");
                const zipPath = `minh_chung/${ev.localVaultId}__${safeName}`;
                vaultManifest[ev.localVaultId] = {
                  id: ev.localVaultId,
                  name: rec.name || ev.name,
                  type: rec.type || ev.mimeType || "application/octet-stream",
                  zipPath
                };
                vaultBlobs.push({ zipPath, dataUrl: rec.dataUrl });
              }
            }
          }
        }
      }
    }

    const payload = {
      backup_meta: {
        scope: "user",
        version: "2.0",
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        exportedAt: new Date().toISOString()
      },
      profile: {
        fullName: user.fullName,
        jobTitle: user.jobTitle,
        birthYear: user.birthYear,
        degree: user.degree,
        hsl: user.hsl,
        emulation: user.emulation,
        assignmentNote: user.assignmentNote
      },
      tasks: (db.tasksByUser || {})[userId] || [],
      kpiSubmissions,
      commonCriteria,
      yearlyRemarks: (db.yearlyRemarks || {})[userId] || {},
      vaultManifest
    };

    const dateTag = new Date().toISOString().slice(0, 10);
    if (typeof window.JSZip !== "undefined") {
      const zip = new window.JSZip();
      zip.file("backup_ca_nhan.json", JSON.stringify(payload, null, 2));
      for (const vf of vaultBlobs) {
        zip.file(vf.zipPath, this._dataUrlToUint8(vf.dataUrl));
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `Backup_KPI_${user.username}_${dateTag}.zip`;
      a.click();
      window.App?.toast(`✅ Đã tải Backup (${vaultBlobs.length} minh chứng đính kèm)!`, "success");
    } else {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `Backup_KPI_${user.username}_${dateTag}.json`;
      a.click();
      window.App?.toast("✅ Đã tải Backup JSON cá nhân!", "success");
    }
  },

  async importUserBackupFile(file, expectedUser) {
    let payload = null;
    let zip = null;
    const isZip = /\.zip$/i.test(file.name);

    if (isZip) {
      if (typeof window.JSZip === "undefined") throw new Error("Chưa tải được thư viện giải nén ZIP!");
      zip = await window.JSZip.loadAsync(file);
      const jsonFile = zip.file("backup_ca_nhan.json") || zip.file(/\.json$/i)[0];
      if (!jsonFile) throw new Error("File ZIP không chứa dữ liệu backup_ca_nhan.json!");
      payload = JSON.parse(await jsonFile.async("string"));
    } else {
      payload = JSON.parse(await file.text());
    }

    if (!payload?.backup_meta || payload.backup_meta.scope !== "user") {
      throw new Error("Đây không phải file Backup cá nhân (30–70) hợp lệ!");
    }

    const meta = payload.backup_meta;
    if (meta.username && expectedUser.username && meta.username !== expectedUser.username) {
      if (!confirm(`⚠️ File backup này của [${meta.fullName} (${meta.username})]. Bạn có chắc muốn nạp dữ liệu vào hồ sơ [${expectedUser.fullName}] không?`)) {
        return false;
      }
    }

    if (zip && window.LocalVault && payload.vaultManifest) {
      for (const item of Object.values(payload.vaultManifest)) {
        const zEntry = zip.file(item.zipPath);
        if (zEntry) {
          const ab = await zEntry.async("blob");
          const typedBlob = new Blob([ab], { type: item.type || "application/octet-stream" });
          const dataUrl = await this._blobToDataUrl(typedBlob);
          await window.LocalVault.putRecord({
            id: item.id,
            name: item.name,
            type: item.type,
            dataUrl,
            createdAt: new Date().toISOString()
          });
        }
      }
    }

    const db = this.getLocalDB();
    const targetId = expectedUser.id;

    if (payload.profile) {
      await this.updateUser(targetId, {
        birthYear: payload.profile.birthYear ?? expectedUser.birthYear,
        degree: payload.profile.degree ?? expectedUser.degree,
        hsl: payload.profile.hsl ?? expectedUser.hsl,
        emulation: payload.profile.emulation ?? expectedUser.emulation,
        assignmentNote: payload.profile.assignmentNote ?? expectedUser.assignmentNote
      });
    }

    if (Array.isArray(payload.tasks)) {
      await this.saveUserTasks(targetId, payload.tasks);
    }

    db.kpiSubmissions = db.kpiSubmissions || {};
    for (const [oldKey, val] of Object.entries(payload.kpiSubmissions || {})) {
      const periodId = oldKey.split("__").slice(1).join("__");
      if (periodId) await this.savePeriodKPI(targetId, periodId, val);
    }

    db.commonCriteria = db.commonCriteria || {};
    for (const [oldKey, val] of Object.entries(payload.commonCriteria || {})) {
      const periodId = oldKey.split("__").slice(1).join("__");
      if (periodId) await this.saveCommonCriteria(targetId, periodId, val);
    }

    if (payload.yearlyRemarks) {
      await this.saveYearlyRemarks(targetId, payload.yearlyRemarks);
    }

    return true;
  },

  async exportSchoolBackupZip() {
    await this.getSettings();
    const db = this.getLocalDB();
    const vaultManifest = {};
    const vaultBlobs = [];

    const collectVaultId = async (id, fallbackName = "file", fallbackMime = "application/octet-stream") => {
      if (!id || vaultManifest[id] || !window.LocalVault) return;
      const rec = await window.LocalVault.getFile(id);
      if (rec?.dataUrl) {
        const safeName = String(rec.name || fallbackName).replace(/[\\/:*?"<>|]/g, "_");
        const zipPath = `vault_files/${id}__${safeName}`;
        vaultManifest[id] = { id, name: rec.name || fallbackName, type: rec.type || fallbackMime, zipPath };
        vaultBlobs.push({ zipPath, dataUrl: rec.dataUrl });
      }
    };

    for (const kpiObj of Object.values(db.kpiSubmissions || {})) {
      for (const entry of Object.values(kpiObj?.entries || {})) {
        for (const ev of (entry?.evidences || [])) {
          await collectVaultId(ev?.localVaultId, ev?.name, ev?.mimeType);
        }
      }
    }
    for (const gMeta of Object.values(db.settings?.guidePdfs || {})) {
      await collectVaultId(gMeta?.localVaultId, gMeta?.fileName, gMeta?.mimeType);
    }
    for (const u of (db.users || [])) {
      await collectVaultId(u?.guidePdf?.localVaultId, u?.guidePdf?.fileName, u?.guidePdf?.mimeType);
    }
    for (const blk of (db.portalNews?.blocks || [])) {
      for (const art of (blk.articles || [])) {
        await collectVaultId(art?.cover?.localVaultId, "cover.jpg", "image/jpeg");
        for (const att of (art?.attachments || [])) {
          await collectVaultId(att?.localVaultId, att?.name, att?.mimeType);
        }
      }
    }

    const fullPayload = {
      backup_meta: {
        scope: "school",
        version: "2.0",
        school: window.APP_CONFIG.SCHOOL_NAME,
        exportedAt: new Date().toISOString()
      },
      db,
      vaultManifest
    };

    const dateTag = new Date().toISOString().slice(0, 10);
    if (typeof window.JSZip !== "undefined") {
      const zip = new window.JSZip();
      zip.file("backup_toan_truong.json", JSON.stringify(fullPayload, null, 2));
      for (const vf of vaultBlobs) {
        zip.file(vf.zipPath, this._dataUrlToUint8(vf.dataUrl));
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `Backup_KPI_ToanTruong_YKB_${dateTag}.zip`;
      a.click();
      window.App?.toast(`✅ Đã tải Backup Toàn trường (${vaultBlobs.length} tệp đính kèm)!`, "success");
    } else {
      await this.exportFullBackupJSON();
    }
  },

  async importSchoolBackupFile(file) {
    let rawObj = null;
    let zip = null;
    if (/\.zip$/i.test(file.name)) {
      if (typeof window.JSZip === "undefined") throw new Error("Chưa tải được thư viện giải nén ZIP!");
      zip = await window.JSZip.loadAsync(file);
      const jf = zip.file("backup_toan_truong.json") || zip.file(/\.json$/i)[0];
      if (!jf) throw new Error("File ZIP không có backup_toan_truong.json!");
      rawObj = JSON.parse(await jf.async("string"));
    } else {
      rawObj = JSON.parse(await file.text());
    }

    const dbData = (rawObj?.backup_meta?.scope === "school" && rawObj.db) ? rawObj.db : rawObj;
    if (!dbData?.users || !dbData?.tasksByUser) {
      throw new Error("File không đúng định dạng Backup Toàn trường!");
    }

    if (zip && window.LocalVault && rawObj?.vaultManifest) {
      for (const item of Object.values(rawObj.vaultManifest)) {
        const zEntry = zip.file(item.zipPath);
        if (zEntry) {
          const ab = await zEntry.async("blob");
          const dataUrl = await this._blobToDataUrl(new Blob([ab], { type: item.type || "application/octet-stream" }));
          await window.LocalVault.putRecord({
            id: item.id,
            name: item.name,
            type: item.type,
            dataUrl,
            createdAt: new Date().toISOString()
          });
        }
      }
    }

    if (window.LocalVault && dbData.settings) {
      if (String(dbData.settings.topBannerUrl || "").startsWith("data:")) {
        await window.LocalVault.putVisual("__visual_topBannerUrl", dbData.settings.topBannerUrl).catch(() => {});
      }
      if (String(dbData.settings.coverPhotoUrl || "").startsWith("data:")) {
        await window.LocalVault.putVisual("__visual_coverPhotoUrl", dbData.settings.coverPhotoUrl).catch(() => {});
      }
    }

    this.saveLocalDB(dbData);
    if (this.cloudReady && this.supabase) {
      await this.pushLocalDbToCloud(false);
    }
    return true;
  },

  async exportFullBackupJSON() {
    if (window.App?.currentUser?.role !== "admin" || window.App?._guestGuideMode) {
      window.App?.toast("⛔ Chỉ Quản trị viên (Admin) mới có quyền Lưu JSON dự phòng!", "error");
      return;
    }
    await this.getSettings();
    const payload = this.getLocalDB();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `DuPhong_KPI_YKB_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.App.toast("Đã xuất file JSON dự phòng!", "success");
  },

  async importFullBackupJSON(file) {
    if (window.App?.currentUser?.role !== "admin" || window.App?._guestGuideMode) {
      window.App?.toast("⛔ Chỉ Quản trị viên (Admin) mới có quyền Nạp JSON!", "error");
      return;
    }
    await this.importSchoolBackupFile(file);
    window.App.toast("✅ Đã khôi phục dữ liệu toàn trường!", "success");
    location.reload();
  }
};
