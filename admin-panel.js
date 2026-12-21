window.AdminPanel = {
  showPasswords: true,
  pendingDeleteAction: null,

  initViewKpiDropdown() {
    const btn = document.getElementById("btn-admin-view-kpi");
    const menu = document.getElementById("admin-view-kpi-menu");
    if (!btn || !menu || btn.dataset.bound) return;
    btn.dataset.bound = "1";

    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const depts = await window.DataService.getDepartments();
      const users = await window.DataService.getUsers();
      menu.innerHTML = `
        <div class="dropdown-group-label">Chọn phạm vi xem &amp; duyệt KPI</div>
        <button type="button" class="dropdown-item" onclick="AdminPanel.openApprovalScope('ALL')">
          <span><b>🏫 TOÀN TRƯỜNG</b></span>
          <span class="pill pill-open">${users.length} người</span>
        </button>
        <div class="dropdown-group-label">Hoặc chọn theo từng Tổ</div>
        ${depts.map(d => {
          const cnt = users.filter(u => u.departmentId === d.id).length;
          return `
            <button type="button" class="dropdown-item" onclick="AdminPanel.openApprovalScope('${d.id}')">
              <span>${d.icon || "🏫"} TỔ ${d.name.toUpperCase()}</span>
              <span class="pill">${cnt} TV</span>
            </button>`;
        }).join("")}
      `;
      const rect = btn.getBoundingClientRect();
      menu.style.left = Math.min(rect.left, window.innerWidth - 280) + "px";
      menu.style.top = (rect.bottom + 4) + "px";
      menu.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
      if (!menu.contains(e.target) && e.target !== btn) {
        menu.classList.add("hidden");
      }
    });
  },

  async openApprovalScope(deptId) {
    document.getElementById("admin-view-kpi-menu")?.classList.add("hidden");
    window.App.closeModal("admin-modal");
    if (document.getElementById("choice-modal").classList.contains("hidden")) {
      await window.App.openChoiceModal();
    }
    window.ApprovalDashboard.filterDeptId = deptId || "ALL";
    window.ApprovalDashboard.filterPeriodId = window.App.selectedPeriodId || window.APP_CONFIG.getCurrentQuarterInfo().periodId;
    await window.App.openSubModal("approval-modal");
  },

  bindForms() {
    const form = document.getElementById("admin-create-user-form");
    if (form && !form.dataset.bound) {
      form.dataset.bound = "1";
      form.addEventListener("submit", (e) => { e.preventDefault(); this.createSingleUser(); });
    }

    const delForm = document.getElementById("admin-delete-confirm-form");
    if (delForm && !delForm.dataset.bound) {
      delForm.dataset.bound = "1";
      delForm.addEventListener("submit", (e) => { e.preventDefault(); this.confirmDeleteWithPassword(); });
    }

    const fullInp = document.getElementById("adm-u-full");
    const nameInp = document.getElementById("adm-u-name");
    if (fullInp && nameInp && !fullInp.dataset.boundAuto) {
      fullInp.dataset.boundAuto = "1";
      nameInp.addEventListener("input", () => {
        nameInp.dataset.manual = nameInp.value.trim() ? "1" : "";
      });
      fullInp.addEventListener("input", async () => {
        if (nameInp.dataset.manual === "1") return;
        const users = await window.DataService.getUsers();
        nameInp.value = window.DataService.generateUsername(fullInp.value, users);
      });
    }

    document.addEventListener("click", (e) => {
      const dd = document.getElementById("adm-job-floating-dd");
      if (dd && !dd.contains(e.target) && !e.target.classList.contains("adm-dd-btn")) {
        dd.remove();
      }
    });
  },

  async renderGeminiConfigCardHtml() {
    const cfg = await window.DataService.getGeminiConfig();
    const activeIdx = cfg.activeKeyIndex || 0;
    const keyRowsHtml = [0, 1, 2].map(idx => {
      const val = cfg.keys[idx] || "";
      const st = cfg.keyStatuses?.[idx] || "";
      const isAct = (idx === activeIdx);
      let badge = `<span class="pill" style="font-size:0.72rem">Dự phòng</span>`;
      if (isAct && val) badge = `<span class="pill pill-open" style="font-size:0.72rem">🟢 Đang dùng</span>`;
      else if (st === "quota") badge = `<span class="pill pill-locked" style="font-size:0.72rem">🔴 Hết hạn mức</span>`;
      else if (st === "invalid") badge = `<span class="pill pill-locked" style="font-size:0.72rem">⚠️ Lỗi key</span>`;

      return `
        <div class="adm-key-row ${isAct ? "is-active-key" : ""}">
          <div class="adm-key-head">
            <b>Key ${idx + 1}</b>
            ${badge}
          </div>
          <div class="adm-key-controls">
            <div class="pw-input-wrap" style="flex:1;min-width:150px">
              <input type="password" id="adm-gemini-key-${idx}" value="${this.esc(val)}" placeholder="Dán Gemini API Key ${idx + 1} (AIza...)..." style="font-family:monospace;font-size:0.82rem;padding:5px 30px 5px 7px" />
              <button type="button" class="pw-eye-btn" title="Hiện/Ẩn Key" onclick="App.togglePwVis('adm-gemini-key-${idx}', this)">👁️</button>
            </div>
            <button type="button" class="btn btn-glass-blue btn-xs" onclick="AdminPanel.insertGeminiKey(${idx})" title="Chèn nhanh Gemini Key ${idx + 1}">🔑 Chèn Key ${idx + 1}</button>
            <button type="button" class="btn ${isAct ? "btn-success" : "btn-glass-amber"} btn-xs" onclick="AdminPanel.switchGeminiKey(${idx})" title="Chuyển sang dùng Key ${idx + 1}">${isAct ? "✓ Đang dùng" : "🔄 Dùng Key này"}</button>
            <button type="button" class="btn btn-glass-cyan btn-xs" onclick="AdminPanel.testGeminiKey(${idx})" title="Kiểm tra Key ${idx + 1}">🔌 Test</button>
          </div>
        </div>`;
    }).join("");

    return `
      <div class="admin-card" style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <h3 style="margin:0">🤖 Cấu hình Trợ lý AI Gemini (Dùng cho nút "AI điền tự động" ở Cột 11)</h3>
          <div class="btn-group">
            <span class="pill pill-open" style="font-size:0.78rem">⚡ Tự động chuyển Key khi hết hạn mức (${this.esc(cfg.model || "gemini-3.5-flash-lite")})</span>
            <button type="button" class="btn btn-glass-amber btn-xs" onclick="AdminPanel.switchNextGeminiKey()">🔄 Chuyển Key tiếp theo</button>
          </div>
        </div>

        <div class="adm-gemini-grid">
          <div class="adm-gemini-prompt-col">
            <label style="font-weight:800;font-size:0.86rem;display:block;margin-bottom:4px">
              📝 Ô nhập Prompt ra lệnh làm việc cho Gemini AI (Admin tự nhập):
            </label>
            <textarea id="adm-gemini-prompt" rows="7" style="width:100%;font-size:0.86rem;line-height:1.42" placeholder="Nhập câu lệnh hướng dẫn Gemini (VD: Dựa vào mẫu Hàng 1 và nội dung cột 4, 5, 6, 7 của từng hàng để điền cột 9, 10, 11 từ Hàng 2 trở đi...)...">${this.esc(cfg.prompt)}</textarea>
            <div class="btn-group" style="margin-top:7px">
              <button type="button" class="btn btn-glass-violet btn-xs" onclick="AdminPanel.insertGeminiPromptSample()">📋 Chèn Prompt mẫu gợi ý</button>
              <button type="button" class="btn btn-success btn-xs" onclick="AdminPanel.saveGeminiSettings()">💾 Lưu Prompt &amp; 3 Key AI</button>
            </div>
          </div>

          <div class="adm-gemini-keys-col">
            <div style="font-weight:800;font-size:0.86rem;margin-bottom:6px">
              🔑 3 Nút Chèn &amp; Quản lý Gemini API Keys (Tự nhảy Key 1 → 2 → 3 nếu quá tải):
            </div>
            <div class="adm-keys-stack">${keyRowsHtml}</div>
          </div>
        </div>
      </div>`;
  },

  async saveGeminiSettings(showToast = true) {
    const promptVal = document.getElementById("adm-gemini-prompt")?.value ?? "";
    const keys = [0, 1, 2].map(i => (document.getElementById(`adm-gemini-key-${i}`)?.value || "").trim());
    const res = await window.DataService.saveGeminiConfig({ prompt: promptVal, keys });
    if (showToast) {
      if (window.DataService.cloudReady && res && !res.synced) {
        window.App.toast("⚠️ Đã lưu tại máy nhưng chưa đồng bộ được lên Supabase!", "error");
      } else {
        window.App.toast("✅ Đã lưu Prompt & 3 Gemini Key (đồng bộ toàn trường)!", "success");
      }
    }
  },

  insertGeminiPromptSample() {
    const el = document.getElementById("adm-gemini-prompt");
    if (!el) return;
    if (el.value.trim() && !confirm("Ô Prompt đang có nội dung. Thay bằng Prompt mẫu gợi ý?")) return;
    el.value = window.GeminiAI?.DEFAULT_PROMPT || "";
    el.focus();
  },

  async insertGeminiKey(idx) {
    const inp = document.getElementById(`adm-gemini-key-${idx}`);
    let clip = "";
    try {
      if (navigator.clipboard?.readText) {
        clip = (await navigator.clipboard.readText()).trim();
      }
    } catch (_) {}
    const suggested = (clip && clip.startsWith("AIza")) ? clip : (inp?.value || "");
    const entered = prompt(`Dán Gemini API Key ${idx + 1} (lấy tại aistudio.google.com/api-keys):`, suggested);
    if (entered === null) return;
    const clean = entered.trim();
    if (inp) inp.value = clean;
    await this.saveGeminiSettings(false);
    const curCfg = await window.DataService.getGeminiConfig();
    const statuses = [...(curCfg.keyStatuses || ["", "", ""])];
    statuses[idx] = "";
    await window.DataService.saveGeminiConfig({ keyStatuses: statuses });
    window.App.toast(`✅ Đã chèn & lưu Gemini Key ${idx + 1}!`, "success");
    this.render();
  },

  async switchGeminiKey(idx) {
    await this.saveGeminiSettings(false);
    const cfg = await window.DataService.getGeminiConfig();
    if (!String(cfg.keys?.[idx] || "").trim()) {
      return window.App.toast(`⚠️ Key ${idx + 1} đang trống, hãy bấm "🔑 Chèn Key ${idx + 1}" trước!`, "error");
    }
    await window.DataService.saveGeminiConfig({ activeKeyIndex: idx });
    window.GeminiAI?.updateToolbarSwitchBtn?.(idx);
    window.App.toast(`🔄 Đã chuyển sang sử dụng Gemini Key ${idx + 1}!`, "success");
    this.render();
  },

  async switchNextGeminiKey() {
    await this.saveGeminiSettings(false);
    await window.GeminiAI?.switchNextKey(true);
    this.render();
  },

  async testGeminiKey(idx) {
    await this.saveGeminiSettings(false);
    window.App.toast(`⏳ Đang kiểm tra Gemini Key ${idx + 1}...`, "");
    await window.GeminiAI?.testKey(idx);
    this.render();
  },

  async render() {
    if (window.App.currentUser?.role !== "admin") return;
    this.initViewKpiDropdown();

    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    const locks = await window.DataService.getPeriodLocks();
    const settings = await window.DataService.getSettings();
    const guidePdfsMap = settings.guidePdfs || {};
    const gasUrl = settings.gasDriveWebhookUrl || window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL || "";
    const bannerPreviewUrl = settings.topBannerUrl || "";
    const coverPreviewUrl = settings.coverPhotoUrl || "";
    const isSupreme = window.App.currentUser.isSupremeAdmin || window.App.currentUser.permissionLabel === "Tối cao" || window.App.currentUser.username === "admin";
    const cloudOn = window.DataService.cloudReady;

    const geminiCardHtml = await this.renderGeminiConfigCardHtml();

    const newsManagerHtml = window.PortalNews?.renderAdminMiniManagerHtml
      ? await window.PortalNews.renderAdminMiniManagerHtml()
      : `<div class="notice-amber" style="margin-bottom:10px">⚠️ Chưa nạp được file <code>portal-news.js</code>. Hãy kiểm tra file <code>portal-news.js</code> đã nằm cùng thư mục với <code>index.html</code> chưa.</div>`;

    const cloudBannerText = isSupreme
      ? (cloudOn
          ? `🟢 <b>Đang đồng bộ Cloud Supabase (<code>${this.esc(window.APP_CONFIG.SUPABASE_URL.replace("https://", ""))}</code>) + Google Drive GAS</b> — Dùng chung 80+ GV`
          : `⚠️ <b>Chưa kết nối được bảng Supabase:</b> Hãy chạy file <code>schema.sql</code> trong SQL Editor của Supabase rồi bấm nút Đẩy dữ liệu.`)
      : (cloudOn
          ? `🟢 <b>Đã đồng bộ lên máy chủ (Cloud &amp; Google)</b> — Dùng chung 80+ GV`
          : `🟡 <b>Đang đồng bộ dữ liệu tại máy (Chờ kết nối máy chủ)</b>`);

    const deptRows = depts.map((d, i) => `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td><input type="text" class="adm-inline-inp" value="${this.esc(d.name)}" onchange="AdminPanel.renameDept('${d.id}', this.value)" /></td>
        <td class="text-center"><span class="pill ${d.locked ? "pill-locked" : "pill-open"}">${d.locked ? "🔒 Đã khóa" : "🔓 Đang mở"}</span></td>
        <td class="text-center">
          <div class="btn-group" style="justify-content:center">
            <button type="button" class="btn btn-xs ${d.locked ? "btn-success" : "btn-outline"}" onclick="AdminPanel.toggleDeptLock('${d.id}', ${!d.locked})">
              ${d.locked ? "🔓 Mở" : "🔒 Khóa"}
            </button>
            <button type="button" class="btn btn-xs btn-danger" title="Xóa tổ này" onclick="AdminPanel.requestDeleteDept('${d.id}', '${this.esc(d.name)}')">🗑️</button>
          </div>
        </td>
      </tr>
    `).join("");

    const guideDocsRows = (window.APP_CONFIG.GUIDE_PDFS || []).map(g => {
      const saved = guidePdfsMap[g.id] || {};
      const hasDrive = Boolean(saved.driveUrl || g.driveUrl);
      const hasInline = Boolean(saved.inlineDataUrl || saved.localVaultId);
      const stBadge = hasDrive
        ? `<span class="pill pill-open">✅ Đã lên Drive (${this.esc((saved.fileName || "Link").slice(0, 14))})</span>`
        : hasInline
          ? `<span class="pill pill-open">📄 Đã đồng bộ (${this.esc((saved.fileName || "").slice(0, 14))})</span>`
          : `<span class="pill">⏳ Chờ file / Drive</span>`;
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-bottom:1px dashed #64748b;flex-wrap:wrap">
          <div style="flex:1;min-width:190px;font-size:0.82rem">
            <div><b>${this.esc(g.title)}</b></div>
            <div style="margin-top:2px">${stBadge}</div>
          </div>
          <div class="btn-group">
            <label class="btn btn-glass-blue btn-xs btn-file" title="Upload Word, PDF, Ảnh, Video -> tự đẩy lên Google Drive (tai_lieu_tham_khao) + Supabase">
              📤 Upload File
              <input type="file" accept=".pdf,.doc,.docx,image/*,video/*" hidden onchange="AdminPanel.uploadStandardGuidePdf(this, '${g.id}')" />
            </label>
            <button type="button" class="btn btn-glass-amber btn-xs" onclick="AdminPanel.setGuideDriveLink('${g.id}', '${this.esc(g.title)}')">🔗 Link Drive</button>
            <button type="button" class="btn btn-glass-violet btn-xs" onclick="PdfGuideViewer.openDocument('${g.id}', 'fullscreen')">👁️ Xem</button>
          </div>
        </div>`;
    }).join("");

    const userRows = users.map((u, i) => {
      const isRootAdmin = (u.username.toLowerCase() === "admin" || u.id === "u_admin");
      const userDept = depts.find(d => d.id === u.departmentId);
      const deptName = userDept?.name || u.departmentId;

      const deptSelectHtml = `
        <select class="adm-inline-sel" onchange="AdminPanel.onUserDeptChange('${u.id}', this.value)">
          ${depts.map(d => `<option value="${d.id}" ${u.departmentId === d.id ? "selected" : ""}>${d.name}</option>`).join("")}
        </select>`;

      const permCode = (u.role === "admin" && (u.isSupremeAdmin || u.permissionLabel === "Tối cao"))
        ? "admin"
        : (u.role === "admin")
          ? "high"
          : (u.role === "dept_head")
            ? "dept_head"
            : "teacher";

      const permSelectHtml = `
        <select class="adm-inline-sel" onchange="AdminPanel.onUserPermChange('${u.id}', this.value)" ${isRootAdmin ? "disabled" : ""}>
          <option value="teacher" ${permCode === "teacher" ? "selected" : ""}>Thành viên Tổ (Giáo viên/NV)</option>
          <option value="dept_head" ${permCode === "dept_head" ? "selected" : ""}>${deptName} (Quản lý tổ)</option>
          <option value="high" ${permCode === "high" ? "selected" : ""}>Cao (BGH)</option>
          <option value="admin" ${permCode === "admin" ? "selected" : ""}>Tối cao</option>
        </select>`;

      const jobVal = u.jobTitle || "Giáo viên";
      const jobComboHtml = `
        <div class="adm-combo">
          <input type="text" class="adm-inline-inp" value="${this.esc(jobVal)}" onchange="AdminPanel.onUserJobTitleChange('${u.id}', this.value)" />
          <button type="button" class="adm-dd-btn" title="Chọn nhanh 12 chức danh" onclick="AdminPanel.openJobDropdown(this, '${u.id}')">▾</button>
        </div>`;

      const pwCell = isSupreme
        ? `<td>
            <div style="display:flex;align-items:center;gap:4px">
              <input type="${this.showPasswords ? "text" : "password"}" class="adm-inline-inp" style="width:86px;font-family:monospace" value="${this.esc(u.passwordHash || "123456")}" onchange="AdminPanel.onUserPasswordChange('${u.id}', this.value)" />
              ${u.mustChangePassword ? `<span class="pill pill-working" style="font-size:0.7rem">Chờ đổi</span>` : ""}
            </div>
           </td>`
        : "";

      const uGuide = u.guidePdf;
      const guideCell = `
        <td>
          <div class="btn-group">
            <label class="btn btn-glass-amber btn-xs btn-file" title="Upload Word, PDF, Ảnh, Video hướng dẫn (lên Google Drive: du_lieu_kpi_ykb_tu122026\\tai_lieu_tham_khao)">
              📤 Upload File HD
              <input type="file" accept=".pdf,.doc,.docx,image/*,video/*" hidden onchange="AdminPanel.uploadUserGuidePdf(this, '${u.id}')" />
            </label>
            ${uGuide && (uGuide.localVaultId || uGuide.inlineDataUrl || uGuide.driveUrl)
              ? `<button type="button" class="btn btn-glass-violet btn-xs" title="Xem ${this.esc(uGuide.fileName || "Tài liệu")}" onclick="AdminPanel.previewUserGuidePdf('${u.id}')">👁️</button>`
              : ""}
            ${uGuide?.driveUrl ? `<a class="btn btn-glass-cyan btn-xs" href="${this.esc(uGuide.driveUrl)}" target="_blank" title="Mở file trên Google Drive" style="text-decoration:none">☁️</a>` : ""}
          </div>
          ${uGuide?.fileName ? `<div class="muted" style="font-size:0.72rem;margin-top:2px">${this.esc(uGuide.fileName.slice(0, 22))}</div>` : ""}
        </td>`;

      const deleteCell = isRootAdmin
        ? `<td class="text-center"><span class="pill pill-open">Mặc định</span></td>`
        : `<td class="text-center"><button type="button" class="btn btn-danger btn-xs" onclick="AdminPanel.requestDeleteUser('${u.id}','${this.esc(u.fullName)}','${this.esc(u.username)}')">🗑️ Xóa</button></td>`;

      return `
        <tr>
          <td class="text-center">${i + 1}</td>
          <td><input type="text" class="adm-inline-inp" style="font-weight:700" value="${this.esc(u.username)}" ${isRootAdmin ? "disabled" : ""} onchange="AdminPanel.onUserUsernameChange('${u.id}', this.value)" /></td>
          <td><input type="text" class="adm-inline-inp" value="${this.esc(u.fullName)}" onchange="AdminPanel.onUserFullNameChange('${u.id}', this.value)" /></td>
          <td>${jobComboHtml}</td>
          <td>${deptSelectHtml}</td>
          <td>${permSelectHtml}</td>
          ${pwCell}
          <td class="text-center">
            <button type="button" class="btn btn-xs ${u.isActive ? "btn-success" : "btn-outline"}" ${isRootAdmin ? "disabled" : ""} onclick="AdminPanel.toggleUserActive('${u.id}', ${!u.isActive})">
              ${u.isActive ? "Hoạt động" : "Đã khóa"}
            </button>
          </td>
          ${guideCell}
          <td>
            <div class="btn-group">
              ${isSupreme ? `<button type="button" class="btn btn-glass-cyan btn-xs" onclick="AdminPanel.resetToDefault('${u.id}','${u.username}')">🔄 Reset</button>` : ""}
              <button type="button" class="btn btn-warning btn-xs" onclick="AdminPanel.resetPassword('${u.id}','${u.username}')">🔑 Cấp MK</button>
            </div>
          </td>
          ${deleteCell}
        </tr>`;
    }).join("");

    const periodLockRows = window.APP_CONFIG.PERIODS.map(p => {
      const locked = Boolean(locks[p.id]);
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px dashed #64748b;gap:6px;flex-wrap:wrap">
          <div style="font-size:0.82rem;flex:1;min-width:140px">
            <div><b>${p.quarter}:</b> <span class="pill ${locked ? "pill-locked" : "pill-open"}">${locked ? "🔒 Đã khóa" : "🔓 Đang mở"}</span></div>
          </div>
          <button class="btn btn-xs ${locked ? "btn-success" : "btn-glass-amber"}" onclick="AdminPanel.toggleLock('${p.id}', ${!locked})">
            ${locked ? "🔓 Mở khóa kỳ" : "🔒 Khóa kỳ"}
          </button>
        </div>`;
    }).join("");

    const gasBlockHtml = isSupreme
      ? `<div class="adm-subbox-blue" style="margin-bottom:8px">
           <label style="font-size:0.8rem;font-weight:700;display:block;margin-bottom:3px">🌐 Đường dẫn GAS Web App (Kết nối Google Drive):</label>
           <div style="display:flex;gap:5px;flex-wrap:wrap">
             <input type="url" id="adm-gas-url-inp" value="${this.esc(gasUrl)}" placeholder="https://script.google.com/macros/s/.../exec" style="flex:1;min-width:180px;padding:4px 7px;font-size:0.8rem" />
             <button type="button" class="btn btn-primary btn-xs" onclick="AdminPanel.saveGasUrl()">💾 Lưu GAS</button>
             <button type="button" class="btn btn-glass-emerald btn-xs" onclick="AdminPanel.testGasConnection()">🔌 Kiểm tra GAS</button>
             <button type="button" class="btn btn-glass-amber btn-xs" onclick="AdminPanel.backupToDrive()">☁️ Sao lưu JSON</button>
           </div>
           <div id="adm-gas-status" style="font-size:0.76rem;margin-top:4px;opacity:0.9">
             Đích lưu Admin: <code>tai_lieu_tham_khao</code> | Bài báo: <code>bai_viet_portal</code> | GV: <code>&lt;Tên GV&gt;</code>
           </div>
         </div>`
      : `<div class="adm-subbox-green" style="margin-bottom:8px;font-size:0.82rem">
           ☁️ Tài liệu hướng dẫn được tự động đồng bộ lên máy chủ lưu trữ của nhà trường.
         </div>`;

    document.getElementById("admin-panel-container").innerHTML = `
      <div class="adm-cloud-bar ${cloudOn ? "" : "is-warn"}">
        <div style="font-size:0.88rem">${cloudBannerText}</div>
        <div class="btn-group">
          <button type="button" class="btn btn-glass-violet btn-xs" onclick="App.openHomepageNewsEditor()">📰 Biên tập Báo Dân Trí (Trang chủ)</button>
          ${isSupreme ? `
            <button type="button" class="btn btn-glass-blue btn-xs" onclick="AdminPanel.pushToSupabase()">☁️ Đẩy toàn bộ dữ liệu máy lên Supabase</button>
            <button type="button" class="btn btn-glass-emerald btn-xs" onclick="AdminPanel.pullFromSupabase()">🔄 Tải mới từ Supabase</button>
          ` : `
            <button type="button" class="btn btn-glass-emerald btn-xs" onclick="AdminPanel.pullFromSupabase()">🔄 Làm mới dữ liệu</button>
          `}
        </div>
      </div>

      ${geminiCardHtml}

      ${newsManagerHtml}

      <div class="admin-grid">
        <div class="admin-card">
          <h3>🏫 Quản lý Tổ (Thêm, Sửa, Khóa &amp; Xóa tổ)</h3>
          <div class="table-scroll" style="max-height:200px">
            <table class="kpi-table" style="font-size:0.84rem">
              <thead><tr><th style="width:34px">TT</th><th>Tên Tổ (Bấm sửa)</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>${deptRows}</tbody>
            </table>
          </div>
          <div style="display:flex;gap:6px;margin-top:8px">
            <input type="text" id="adm-new-dept-name" placeholder="Nhập tên tổ mới..." style="flex:1;padding:5px 8px;font-size:0.85rem" />
            <button type="button" class="btn btn-success btn-xs" onclick="AdminPanel.createNewDept()">➕ Thêm Tổ</button>
          </div>
        </div>

        <div class="admin-card">
          <h3>📚 Tài liệu Hướng dẫn &amp; Lưu trữ Cloud</h3>
          ${gasBlockHtml}
          <div style="max-height:200px;overflow:auto">${guideDocsRows}</div>
        </div>

        <div class="admin-card">
          <h3>🖼️ Đổi Banner Top, Ảnh Bìa &amp; 4 Quý KPI</h3>
          <div class="adm-subbox-blue" style="margin-bottom:7px;font-size:0.82rem">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <b>Banner Top:</b>
              ${bannerPreviewUrl ? `<img src="${this.esc(bannerPreviewUrl)}" alt="Banner" style="height:26px;width:72px;object-fit:cover;border-radius:4px;border:1px solid #93c5fd" />` : `<span style="opacity:0.85">Mặc định</span>`}
            </div>
            <div class="btn-group" style="margin-top:4px">
              <label class="btn btn-primary btn-xs btn-file">📤 Upload <input type="file" accept="image/*" hidden onchange="AdminPanel.uploadVisual(this, 'topBannerUrl', 1600)" /></label>
              <button type="button" class="btn btn-glass-violet btn-xs" onclick="AdminPanel.setVisualUrlPrompt('topBannerUrl', 'Banner Top')">🔗 Link URL</button>
              <button type="button" class="btn btn-glass-slate btn-xs" onclick="AdminPanel.resetVisual('topBannerUrl')">Mặc định</button>
            </div>
          </div>
          <div class="adm-subbox-green" style="margin-bottom:8px;font-size:0.82rem">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <b>Ảnh Bìa Trường:</b>
              ${coverPreviewUrl ? `<img src="${this.esc(coverPreviewUrl)}" alt="Ảnh bìa" style="height:26px;width:72px;object-fit:cover;border-radius:4px;border:1px solid #6ee7b7" />` : `<span style="opacity:0.85">Mặc định</span>`}
            </div>
            <div class="btn-group" style="margin-top:4px">
              <label class="btn btn-success btn-xs btn-file">📤 Upload <input type="file" accept="image/*" hidden onchange="AdminPanel.uploadVisual(this, 'coverPhotoUrl', 1400)" /></label>
              <button type="button" class="btn btn-glass-violet btn-xs" onclick="AdminPanel.setVisualUrlPrompt('coverPhotoUrl', 'Ảnh Bìa Trường')">🔗 Link URL</button>
              <button type="button" class="btn btn-glass-slate btn-xs" onclick="AdminPanel.resetVisual('coverPhotoUrl')">Mặc định</button>
            </div>
          </div>
          <div class="btn-group" style="margin-bottom:6px">
            <button class="btn btn-success btn-xs" onclick="AdminPanel.openAddUserModal()">➕ Thêm GV</button>
            ${isSupreme ? `<button class="btn btn-glass-cyan btn-xs" onclick="AdminPanel.toggleShowPasswords()">${this.showPasswords ? "🙈 Ẩn MK" : "👁️ Hiện MK"}</button>` : ""}
            <label class="btn btn-accent btn-xs btn-file">📊 Excel <input type="file" accept=".xlsx,.xls,.csv" hidden onchange="AdminPanel.importUsersExcel(this)" /></label>
            <button type="button" class="btn btn-glass-emerald btn-xs" onclick="AdminPanel.unlockAllPeriods()">🔓 Mở 4 Quý</button>
          </div>
          <div style="max-height:130px;overflow:auto">${periodLockRows}</div>
        </div>
      </div>

      <div class="notice-amber" style="margin-bottom:8px">
        ✏️ <b>Chỉnh sửa trực tiếp &amp; Upload File Hướng dẫn:</b> Bấm trực tiếp vào từng ô để sửa. Cột <b>File HD</b> ngay cạnh mỗi giáo viên cho phép upload <b>Word, PDF, Ảnh, Video</b>.
      </div>

      <div class="table-scroll">
        <table class="kpi-table" style="min-width:1460px">
          <thead>
            <tr>
              <th style="width:40px">STT</th>
              <th style="width:120px">Tên ĐN</th>
              <th style="width:155px">Họ tên</th>
              <th style="width:165px">Chức Danh</th>
              <th style="width:155px">Tổ chuyên môn</th>
              <th style="width:185px">Quyền</th>
              ${isSupreme ? `<th style="width:115px">Mật khẩu</th>` : ""}
              <th style="width:90px">Trạng thái</th>
              <th style="width:185px">File HD (Word/PDF/Ảnh/Video)</th>
              <th style="width:160px">Cấp / Reset MK</th>
              <th style="width:75px">Xóa</th>
            </tr>
          </thead>
          <tbody>${userRows}</tbody>
        </table>
      </div>`;

    this.bindForms();
  },

  async downloadSchoolBackup() {
    try {
      window.App.toast("⏳ Đang đóng gói file Backup Toàn trường (.zip)...", "");
      await window.DataService.exportSchoolBackupZip();
    } catch (err) {
      window.App.toast("❌ Lỗi xuất Backup: " + (err.message || err), "error");
    }
  },

  async restoreSchoolBackup(inp) {
    const file = inp.files?.[0];
    if (!file) return;
    if (!confirm("⚠️ Khôi phục Backup Toàn trường sẽ nạp lại toàn bộ danh sách GV, đầu việc, điểm KPI, ảnh bìa và đồng bộ lên Supabase. Tiếp tục?")) {
      inp.value = "";
      return;
    }
    try {
      window.App.toast("⏳ Đang khôi phục toàn trường & đồng bộ Supabase...", "");
      await window.DataService.importSchoolBackupFile(file);
      window.App.toast("✅ Đã khôi phục 100% dữ liệu toàn trường!", "success");
      setTimeout(() => location.reload(), 600);
    } catch (err) {
      window.App.toast("❌ Lỗi khôi phục: " + (err.message || err), "error");
    } finally {
      inp.value = "";
    }
  },

  async pushToSupabase() {
    if (!confirm("Xác nhận đẩy toàn bộ dữ liệu trên máy hiện tại (Tổ, Giáo viên, Công việc, Điểm KPI, Gợi ý, Prompt/Key AI, Báo Dân Trí) lên Supabase?")) return;
    try {
      await window.DataService.pushLocalDbToCloud(true);
      await this.render();
      await window.App.renderPortalDepts();
      await window.PortalNews?.render?.();
    } catch (err) {
      window.App.toast("❌ Lỗi đẩy Supabase: " + err.message, "error");
    }
  },

  async pullFromSupabase() {
    try {
      await window.DataService.pullCloudToLocalDb(true);
      await this.render();
      await window.App.applyVisuals();
      await window.App.renderPortalDepts();
      await window.App.populateTargetUserDropdown();
      await window.PortalNews?.render?.();
    } catch (err) {
      window.App.toast("❌ Lỗi tải dữ liệu: " + err.message, "error");
    }
  },

  async saveGasUrl() {
    const val = document.getElementById("adm-gas-url-inp")?.value || "";
    await window.DataService.saveGasDriveWebhookUrl(val);
    window.App.toast(val ? "✅ Đã lưu đường dẫn GAS (đồng bộ cho cả trường)!" : "Đã xóa đường dẫn GAS.", "success");
  },

  async testGasConnection() {
    const val = document.getElementById("adm-gas-url-inp")?.value || "";
    await window.DataService.saveGasDriveWebhookUrl(val);
    const statusEl = document.getElementById("adm-gas-status");
    try {
      if (statusEl) statusEl.innerHTML = "⏳ Đang kiểm tra kết nối Google Apps Script...";
      const res = await window.StorageDual.pingGas();
      if (statusEl) {
        statusEl.innerHTML = `✅ Kết nối thành công! <a href="${this.esc(res.referenceUrl)}" target="_blank" style="color:#60a5fa">Mở tai_lieu_tham_khao</a> • <a href="${this.esc(res.evidenceUrl)}" target="_blank" style="color:#34d399">Mở thư mục gốc</a>`;
      }
      window.App.toast("✅ Kết nối GAS Google Drive thành công!", "success");
    } catch (err) {
      if (statusEl) statusEl.innerHTML = `<span style="color:#f87171">❌ Lỗi kết nối GAS: ${this.esc(err.message)}</span>`;
      window.App.toast("❌ Không kết nối được GAS: " + err.message, "error");
    }
  },

  async backupToDrive() {
    const val = document.getElementById("adm-gas-url-inp")?.value || "";
    await window.DataService.saveGasDriveWebhookUrl(val);
    try {
      await window.StorageDual.backupJsonToDrive();
    } catch (err) {
      window.App.toast("❌ Lỗi sao lưu lên Drive: " + err.message, "error");
    }
  },

  async uploadStandardGuidePdf(inp, guideId) {
    const file = inp.files?.[0];
    if (!file) return;
    await window.PdfGuideViewer.uploadPdfAndSave(file, guideId);
    inp.value = "";
    this.render();
  },

  async setGuideDriveLink(guideId, title) {
    const map = await window.DataService.getGuidePdfsMap();
    const cur = map[guideId]?.driveUrl || "";
    const url = prompt(`Dán đường dẫn Google Drive của tài liệu:\n"${title}"`, cur);
    if (url === null) return;
    await window.DataService.saveGuidePdfMeta(guideId, { driveUrl: url.trim() });
    window.App.toast("✅ Đã lưu đường dẫn Google Drive!", "success");
    this.render();
  },

  async uploadUserGuidePdf(inp, userId) {
    const file = inp.files?.[0];
    if (!file) return;
    await window.PdfGuideViewer.uploadPdfAndSave(file, `user_${userId}`);
    inp.value = "";
    this.render();
  },

  async previewUserGuidePdf(userId) {
    const users = await window.DataService.getUsers();
    const u = users.find(x => x.id === userId);
    if (!u || !u.guidePdf) return;
    window.App.targetUser = u;
    await window.PdfGuideViewer.openDocument(`user_${u.id}`, "fullscreen");
  },

  async createNewDept() {
    const inp = document.getElementById("adm-new-dept-name");
    const name = String(inp?.value || "").trim();
    if (!name) return window.App.toast("Vui lòng nhập tên tổ mới!", "error");
    await window.DataService.addDepartment(name);
    window.App.toast(`Đã thêm tổ "${name}"!`, "success");
    await this.render();
    await window.App.renderPortalDepts();
  },

  requestDeleteDept(deptId, deptName) {
    this.pendingDeleteAction = {
      msg: `Bạn sắp XÓA Tổ <b>${deptName}</b>. (Các thành viên nếu có trong tổ này sẽ được tự động chuyển sang tổ đầu tiên để không mất dữ liệu).`,
      fn: async () => {
        await window.DataService.deleteDepartment(deptId);
        window.App.toast(`Đã xóa tổ "${deptName}"!`, "success");
        await this.render();
        await window.App.renderPortalDepts();
        await window.App.populateTargetUserDropdown();
      }
    };
    this.openDeleteConfirmModal();
  },

  async unlockAllPeriods() {
    for (const p of window.APP_CONFIG.PERIODS) {
      await window.DataService.togglePeriodLock(p.id, false);
    }
    window.App.toast("🔓 Đã mở khóa cả 4 Quý để giáo viên nhập liệu!", "success");
    this.render();
  },

  openJobDropdown(btnEl, userId) {
    document.getElementById("adm-job-floating-dd")?.remove();
    const rect = btnEl.getBoundingClientRect();
    const menu = document.createElement("div");
    menu.id = "adm-job-floating-dd";
    menu.className = "dropdown-menu";
    menu.style.minWidth = "205px";
    menu.style.left = Math.min(rect.left - 140, window.innerWidth - 220) + "px";
    menu.style.top = (rect.bottom + 4) + "px";
    menu.innerHTML = `<div class="dropdown-group-label">Chọn Chức Danh</div>` +
      window.APP_CONFIG.JOB_TITLES.map(jt =>
        `<button type="button" class="dropdown-item" onclick="AdminPanel.pickJobTitle('${userId}','${jt}')">${jt}</button>`
      ).join("");
    document.body.appendChild(menu);
  },

  async pickJobTitle(userId, jobTitle) {
    document.getElementById("adm-job-floating-dd")?.remove();
    await this.onUserJobTitleChange(userId, jobTitle);
    this.render();
  },

  async onUserJobTitleChange(userId, rawVal) {
    const jobTitle = String(rawVal || "").trim() || "Giáo viên";
    await window.DataService.updateUser(userId, { jobTitle });
    window.App.toast(`Đã đổi chức danh thành "${jobTitle}"`, "success");
    const tplKey = window.APP_CONFIG.JOB_TO_TEMPLATE[jobTitle];
    if (tplKey && confirm(`Bạn có muốn nạp lại bộ công việc mẫu QĐ 195 tương ứng với chức danh "${jobTitle}" cho thành viên này không?`)) {
      const tpl = window.CatalogTemplates.getTemplate(tplKey);
      await window.DataService.saveUserTasks(userId, tpl);
      window.App.toast(`Đã nạp ${tpl.length} đầu việc mẫu cho chức danh "${jobTitle}"!`, "success");
    }
    window.App.renderPortalDepts();
  },

  async onUserUsernameChange(userId, rawVal) {
    const username = String(rawVal || "").trim().toLowerCase();
    if (!username) return this.render();
    const users = await window.DataService.getUsers();
    if (users.some(u => u.id !== userId && u.username.toLowerCase() === username)) {
      window.App.toast(`Tên đăng nhập "${username}" đã tồn tại!`, "error");
      return this.render();
    }
    await window.DataService.updateUser(userId, { username });
    window.App.toast(`Đã đổi Tên ĐN thành "${username}"`, "success");
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async onUserFullNameChange(userId, rawVal) {
    const fullName = String(rawVal || "").trim();
    if (!fullName) return this.render();
    await window.DataService.updateUser(userId, { fullName });
    window.App.toast(`Đã cập nhật Họ tên: ${fullName}`, "success");
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async onUserDeptChange(userId, deptId) {
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === deptId)?.name || deptId;
    const users = await window.DataService.getUsers();
    const u = users.find(x => x.id === userId);
    const patch = { departmentId: deptId };
    if (u?.role === "dept_head") {
      patch.permissionLabel = `${deptName} (Quản lý tổ)`;
    }
    await window.DataService.updateUser(userId, patch);
    window.App.toast(`Đã chuyển sang tổ "${deptName}"`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async onUserPermChange(userId, permCode) {
    const users = await window.DataService.getUsers();
    const u = users.find(x => x.id === userId);
    if (!u) return;
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === u.departmentId)?.name || "";
    let patch = {};
    if (permCode === "admin") patch = { role: "admin", isSupremeAdmin: true, isPrincipal: false, permissionLabel: "Tối cao" };
    else if (permCode === "high") patch = { role: "admin", isSupremeAdmin: false, isPrincipal: true, permissionLabel: "Cao (BGH)" };
    else if (permCode === "dept_head") patch = { role: "dept_head", isSupremeAdmin: false, isPrincipal: false, permissionLabel: `${deptName} (Quản lý tổ)` };
    else patch = { role: "teacher", isSupremeAdmin: false, isPrincipal: false, permissionLabel: "Thành viên Tổ" };

    await window.DataService.updateUser(userId, patch);
    window.App.toast(`Đã đổi quyền thành "${patch.permissionLabel}"`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async onUserPasswordChange(userId, newPw) {
    const pw = String(newPw || "").trim();
    if (!pw) return this.render();
    await window.DataService.updateUser(userId, { passwordHash: pw });
    window.App.toast("✅ Đã cập nhật mật khẩu!", "success");
  },

  async renameDept(deptId, rawName) {
    const name = String(rawName || "").trim();
    if (!name) return this.render();
    await window.DataService.updateDepartment(deptId, { name });
    window.App.toast(`Đã đổi tên tổ thành "${name}"`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async toggleDeptLock(deptId, lock) {
    await window.DataService.updateDepartment(deptId, { locked: lock });
    window.App.toast(lock ? "🔒 Đã khóa tổ (GV không thể đăng nhập)!" : "🔓 Đã mở khóa tổ!", "success");
    this.render();
    window.App.renderPortalDepts();
  },

  requestDeleteUser(userId, fullName, username) {
    this.pendingDeleteAction = {
      msg: `Bạn sắp XÓA VĨNH VIỄN thành viên <b>${fullName}</b> (<code>${username}</code>) cùng toàn bộ bài chấm KPI của họ.`,
      fn: async () => {
        await window.DataService.deleteUser(userId);
        window.App.toast(`Đã xóa thành viên ${fullName}!`, "success");
        await this.render();
        await window.App.renderPortalDepts();
        await window.App.populateTargetUserDropdown();
      }
    };
    this.openDeleteConfirmModal();
  },

  requestResetDemo() {
    this.pendingDeleteAction = {
      msg: `Bạn sắp XÓA TOÀN BỘ DỮ LIỆU hiện tại và khôi phục dữ liệu mẫu ban đầu của hệ thống.`,
      fn: async () => {
        localStorage.removeItem("YKB_KPI_DB_V3");
        window.DataService.seedDemoLocal();
        if (window.DataService.cloudReady) {
          await window.DataService.pushLocalDbToCloud(false);
        }
        if (window.LocalVault) await window.LocalVault.clearAll();
        location.reload();
      }
    };
    this.openDeleteConfirmModal();
  },

  openDeleteConfirmModal() {
    if (!this.pendingDeleteAction) return;
    document.getElementById("adm-del-msg").innerHTML = this.pendingDeleteAction.msg;
    document.getElementById("adm-del-pw").value = "";
    document.getElementById("adm-del-err").classList.add("hidden");
    document.getElementById("admin-delete-confirm-modal").classList.remove("hidden");
    setTimeout(() => document.getElementById("adm-del-pw").focus(), 60);
  },

  closeDeleteConfirm() {
    this.pendingDeleteAction = null;
    document.getElementById("admin-delete-confirm-modal").classList.add("hidden");
  },

  async confirmDeleteWithPassword() {
    const pw = document.getElementById("adm-del-pw").value;
    const errBox = document.getElementById("adm-del-err");
    if (!window.DataService.verifyAdminPassword(pw)) {
      errBox.innerText = "Sai mật khẩu Admin! Không thể xóa.";
      errBox.classList.remove("hidden");
      return;
    }
    const action = this.pendingDeleteAction;
    this.closeDeleteConfirm();
    if (action?.fn) await action.fn();
  },

  async openAddUserModal(preselectDeptId = null) {
    const depts = await window.DataService.getDepartments();
    const deptSel = document.getElementById("adm-u-dept");
    if (deptSel) {
      deptSel.innerHTML = depts.map(d => `<option value="${d.id}">${d.name}</option>`).join("");
      if (preselectDeptId) deptSel.value = preselectDeptId;
    }
    const jobSel = document.getElementById("adm-u-job");
    if (jobSel) {
      jobSel.innerHTML = window.APP_CONFIG.JOB_TITLES.map(jt => `<option value="${jt}">${jt}</option>`).join("");
      jobSel.value = "Giáo viên";
    }

    const fullInp = document.getElementById("adm-u-full");
    const nameInp = document.getElementById("adm-u-name");
    const passInp = document.getElementById("adm-u-pass");
    fullInp.value = "";
    nameInp.value = "";
    nameInp.dataset.manual = "";
    passInp.value = window.DataService.generateRandomPin6();
    document.getElementById("adm-u-perm").value = "teacher";

    document.getElementById("admin-add-user-modal").classList.remove("hidden");
    setTimeout(() => fullInp.focus(), 60);
  },

  regeneratePin() {
    document.getElementById("adm-u-pass").value = window.DataService.generateRandomPin6();
  },

  toggleShowPasswords() {
    this.showPasswords = !this.showPasswords;
    this.render();
  },

  async uploadVisual(inp, fieldKey, maxW) {
    const file = inp.files?.[0];
    if (!file) return;
    try {
      window.App.toast("⏳ Đang nén và lưu hình ảnh...", "");
      const dataUrl = await window.StorageDual.compressImageToDataUrl(file, maxW, 0.78, 220000);
      window.DataService._visualDirtyInSession = true;
      const syncRes = await window.DataService.saveVisualSettings({ [fieldKey]: dataUrl });

      if (fieldKey === "coverPhotoUrl") {
        window.App.coverVisible = true;
        document.getElementById("portal-cover-box")?.classList.remove("hidden");
      }

      await window.App.applyVisuals();
      await this.render();

      if (window.DataService.cloudReady && syncRes && !syncRes.synced) {
        window.App.toast("⚠️ Đã hiển thị tại máy, nhưng chưa đồng bộ được lên Supabase!", "error");
      } else {
        window.App.toast("✅ Đã lưu & hiển thị hình ảnh ngay lập tức!", "success");
      }
    } catch (err) {
      console.error(err);
      window.App.toast("❌ Lỗi upload ảnh: " + (err.message || err), "error");
    } finally {
      inp.value = "";
    }
  },

  async setVisualUrlPrompt(fieldKey, label) {
    const settings = await window.DataService.getSettings();
    const cur = settings[fieldKey] || "";
    const val = prompt(`Dán đường dẫn ảnh (URL công khai / Supabase Storage / ./cover.jpg) cho ${label}:`, cur && !cur.startsWith("data:") ? cur : "");
    if (val === null) return;
    const clean = val.trim();
    window.DataService._visualDirtyInSession = true;
    await window.DataService.saveVisualSettings({ [fieldKey]: clean });
    if (fieldKey === "coverPhotoUrl") {
      window.App.coverVisible = true;
      document.getElementById("portal-cover-box")?.classList.remove("hidden");
    }
    await window.App.applyVisuals();
    await this.render();
    window.App.toast("✅ Đã cập nhật link hình ảnh!", "success");
  },

  async resetVisual(fieldKey) {
    window.DataService._visualDirtyInSession = true;
    await window.DataService.saveVisualSettings({ [fieldKey]: "" });
    await window.App.applyVisuals();
    await this.render();
    window.App.toast("Đã khôi phục mặc định!", "success");
  },

  async createSingleUser() {
    const deptSel = document.getElementById("adm-u-dept");
    const deptId = deptSel.value;
    const deptName = deptSel.options[deptSel.selectedIndex]?.text || deptId;
    const jobTitle = document.getElementById("adm-u-job")?.value || "Giáo viên";
    const perm = document.getElementById("adm-u-perm").value;
    const fullName = document.getElementById("adm-u-full").value.trim();
    const existing = await window.DataService.getUsers();
    const rawUsername = document.getElementById("adm-u-name").value.trim().toLowerCase();
    const username = rawUsername || window.DataService.generateUsername(fullName, existing);
    const passwordHash = document.getElementById("adm-u-pass").value.trim() || window.DataService.generateRandomPin6();

    let role = "teacher", permissionLabel = "Thành viên Tổ", isPrincipal = false, isSupremeAdmin = false;
    if (perm === "admin") { role = "admin"; isSupremeAdmin = true; permissionLabel = "Tối cao"; }
    else if (perm === "high") { role = "admin"; isPrincipal = true; permissionLabel = "Cao (BGH)"; }
    else if (perm === "dept_head") { role = "dept_head"; permissionLabel = `${deptName} (Quản lý tổ)`; }

    if (existing.some(u => u.username.toLowerCase() === username)) {
      return window.App.toast(`Tên đăng nhập "${username}" đã tồn tại!`, "error");
    }

    const newId = "u_" + Date.now();
    const newUser = {
      id: newId, username, fullName, jobTitle, departmentId: deptId,
      role, isPrincipal, isSupremeAdmin, permissionLabel,
      passwordHash, mustChangePassword: true, isActive: true
    };
    const tplKey = window.APP_CONFIG.JOB_TO_TEMPLATE[jobTitle] || "gv_bac4";

    await window.DataService.createUser(newUser);
    await window.DataService.saveUserTasks(newId, window.CatalogTemplates.getTemplate(tplKey));

    document.getElementById("admin-add-user-modal").classList.add("hidden");
    window.App.toast(`Đã thêm: ${fullName} (${jobTitle}) | ĐN: ${username} | MK: ${passwordHash}`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
  },

  async importUsersExcel(inp) {
    const file = inp.files[0];
    if (!file) return;
    const wb = XLSX.read(await file.arrayBuffer());
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    const existing = await window.DataService.getUsers();
    const newUsers = [];
    const newTasksMap = {};

    rows.forEach((r, i) => {
      const fullName = String(r.fullName || r.username || "").trim();
      const un = String(r.username || "").trim().toLowerCase() || window.DataService.generateUsername(fullName, existing.concat(newUsers));
      const jobTitle = String(r.jobTitle || "Giáo viên").trim();
      if (un && !existing.some(u => u.username.toLowerCase() === un) && !newUsers.some(u => u.username.toLowerCase() === un)) {
        const uid = "u_imp_" + Date.now() + "_" + i;
        newUsers.push({
          id: uid, username: un, fullName: fullName || un, jobTitle,
          departmentId: r.deptId || "TO_TOAN_LY_CN", role: r.role || "teacher",
          isPrincipal: r.role === "admin", permissionLabel: r.permissionLabel || "Thành viên Tổ",
          passwordHash: String(r.password || window.DataService.generateRandomPin6()),
          mustChangePassword: true, isActive: true
        });
        const tplKey = window.APP_CONFIG.JOB_TO_TEMPLATE[jobTitle] || "gv_bac4";
        newTasksMap[uid] = window.CatalogTemplates.getTemplate(tplKey);
      }
    });

    await window.DataService.bulkUpsertUsers(newUsers, newTasksMap);
    window.App.toast(`Đã nạp & đồng bộ ${newUsers.length} tài khoản!`, "success");
    this.render();
    window.App.renderPortalDepts();
    window.App.populateTargetUserDropdown();
    inp.value = "";
  },

  async resetToDefault(userId, username) {
    if (!confirm(`Reset mật khẩu của [${username}] về mặc định (${window.DataService.DEFAULT_PASSWORD}) và yêu cầu đổi mật khẩu khi đăng nhập lại?`)) return;
    await window.DataService.resetUserPasswordToDefault(userId);
    window.App.toast(`Đã reset MK [${username}] về mặc định: ${window.DataService.DEFAULT_PASSWORD}`, "success");
    this.render();
  },

  async resetPassword(userId, username) {
    const tempPw = prompt(`Nhập mật khẩu mới cấp cho [${username}]:`, window.DataService.generateRandomPin6());
    if (!tempPw) return;
    await window.DataService.updateUser(userId, { passwordHash: tempPw, mustChangePassword: true });
    window.App.toast(`Đã cấp MK mới cho ${username}: ${tempPw}`, "success");
    this.render();
  },

  async toggleUserActive(userId, active) {
    await window.DataService.updateUser(userId, { isActive: active });
    this.render();
    window.App.renderPortalDepts();
  },

  async toggleLock(periodId, lock) {
    await window.DataService.togglePeriodLock(periodId, lock);
    window.App.toast(lock ? "🔒 Đã khóa kỳ đánh giá!" : "🔓 Đã mở khóa kỳ đánh giá!", "success");
    this.render();
  },

  esc(str) { return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
};
