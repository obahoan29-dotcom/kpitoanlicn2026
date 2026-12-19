window.ModalKPI = {
  currentPeriodId: "Q1_T9_10_11_2026",
  tasks: [],
  entries: {},
  adminHints: {},
  periodMeta: { deptApproved: false, principalApproved: false },
  isLocked: false,
  ratioTarget: null,
  // Mặc định mở ra tự động ẩn cột 2 (Trục), 5 (SP đầu ra), 7 (SL/CL/Tiến độ) và 9 (Kết quả & căn cứ chấm)
  hiddenCols: new Set([2, 5, 7, 9]),
  guideOpen: false,
  guideTab: "file8",

  COLUMNS_META: [
    { idx: 1, label: "STT" },
    { idx: 2, label: "Trục" },
    { idx: 3, label: "Mã SP" },
    { idx: 4, label: "Nhiệm vụ" },
    { idx: 5, label: "Sản phẩm đầu ra" },
    { idx: 6, label: "Số lượng, ĐVT" },
    { idx: 7, label: "SL, CL, Tiến độ" },
    { idx: 8, label: "Điểm giao" },
    { idx: 9, label: "Kết quả & căn cứ chấm" },
    { idx: 10, label: "Phân loại kết quả (Gợi ý)" },
    { idx: 11, label: "Mức chấm (Chi tiết)" },
    { idx: 12, label: "Mức chấm (%)" },
    { idx: 13, label: "Đóng góp KPI" },
    { idx: 14, label: "KPI tổng hợp" },
    { idx: 15, label: "Điểm đạt (Tự/Tổ/HT)" },
    { idx: 16, label: "Minh chứng / Nơi lưu" }
  ],

  SUB_META: [
    { key: "sl", label: "SL", weight: 20, cls: "sub-tag-sl" },
    { key: "cl", label: "CL", weight: 65, cls: "sub-tag-cl" },
    { key: "td", label: "TĐ", weight: 15, cls: "sub-tag-td" }
  ],

  initDropdown() {
    const btn = document.getElementById("btn-kpi-dropdown");
    const menu = document.getElementById("kpi-period-dropdown");
    btn?.addEventListener("click", async (e) => {
      e.stopPropagation();
      await this.renderDropdownMenu();
      const rect = btn.getBoundingClientRect();
      menu.style.left = rect.left + "px";
      menu.style.top = (rect.bottom + 4) + "px";
      menu.classList.toggle("hidden");
    });

    const colBtn = document.getElementById("btn-col-toggle");
    const colMenu = document.getElementById("col-toggle-menu");
    colBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.renderColToggleMenu();
      const rect = colBtn.getBoundingClientRect();
      colMenu.style.left = rect.left + "px";
      colMenu.style.top = (rect.bottom + 4) + "px";
      colMenu.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
      if (menu && !menu.contains(e.target) && e.target !== btn) menu.classList.add("hidden");
      if (colMenu && !colMenu.contains(e.target) && e.target !== colBtn) colMenu.classList.add("hidden");
    });

    ["ratio-done", "ratio-total", "ratio-base"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", () => this.updateRatioPreview());
    });

    this.initColumnResizers();
  },

  renderColToggleMenu() {
    const menu = document.getElementById("col-toggle-menu");
    menu.innerHTML = `<div class="dropdown-group-label">Ẩn / Hiện 16 cột (Mặc định ẩn 2, 5, 7, 9)</div>` +
      this.COLUMNS_META.map(c => `
        <label class="col-toggle-item">
          <input type="checkbox" ${!this.hiddenCols.has(c.idx) ? "checked" : ""} onchange="ModalKPI.toggleColumn(${c.idx}, this.checked)" />
          <span>[${c.idx}] ${c.label}</span>
        </label>
      `).join("");
  },

  toggleColumn(colIdx, visible) {
    if (visible) this.hiddenCols.delete(colIdx); else this.hiddenCols.add(colIdx);
    this.applyColumnVisibility();
  },

  applyColumnVisibility() {
    const table = document.getElementById("kpi-14-table");
    if (!table) return;
    for (let c = 1; c <= 16; c++) {
      const hide = this.hiddenCols.has(c);
      table.querySelectorAll(`[data-col="${c}"]`).forEach(el => el.classList.toggle("col-hidden", hide));
    }
  },

  initColumnResizers() {
    const table = document.getElementById("kpi-14-table");
    if (!table) return;
    table.querySelectorAll("thead tr:first-child th").forEach(th => {
      if (th.querySelector(".col-resizer")) return;
      const resizer = document.createElement("div");
      resizer.className = "col-resizer";
      th.appendChild(resizer);
      let startX, startW;
      resizer.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        startX = e.pageX; startW = th.offsetWidth;
        const onMove = (ev) => {
          const newW = Math.max(40, startW + (ev.pageX - startX));
          th.style.width = newW + "px"; th.style.minWidth = newW + "px";
        };
        const onUp = () => {
          document.removeEventListener("mousemove", onMove);
          document.removeEventListener("mouseup", onUp);
        };
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
      });
    });
  },

  toggleGuidePane() {
    this.guideOpen = !this.guideOpen;
    document.getElementById("kpi-guide-pane").classList.toggle("hidden", !this.guideOpen);
    if (this.guideOpen) this.switchGuideTab(this.guideTab);
  },

  switchGuideTab(tab) {
    this.guideTab = tab;
    document.querySelectorAll(".guide-tab-btn").forEach(b => b.classList.toggle("active-tab", b.dataset.gtab === tab));
    document.getElementById("kpi-guide-content").innerHTML = window.GuidesData.renderGuideHtml(tab);
  },

  loadPdfIntoGuide(input) {
    const file = input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    document.getElementById("pdf-viewer-frame-wrap").innerHTML = `<iframe src="${url}" style="width:100%;height:100%;border:none;border-radius:6px"></iframe>`;
  },

  async renderDropdownMenu() {
    const menu = document.getElementById("kpi-period-dropdown");
    const locks = await window.DataService.getPeriodLocks();
    const groups = {};
    window.APP_CONFIG.PERIODS.forEach(p => { groups[p.group] = groups[p.group] || []; groups[p.group].push(p); });
    let html = "";
    for (const [grpName, items] of Object.entries(groups)) {
      html += `<div class="dropdown-group-label">${grpName}</div>`;
      items.forEach(p => {
        const locked = locks[p.id];
        html += `<button class="dropdown-item" onclick="ModalKPI.open('${p.id}')"><span>${p.label}</span><span class="pill ${locked ? "pill-locked" : "pill-open"}">${locked ? "Khóa" : "Mở"}</span></button>`;
      });
    }
    menu.innerHTML = html;
  },

  async open(periodId) {
    document.getElementById("kpi-period-dropdown")?.classList.add("hidden");
    this.currentPeriodId = periodId || this.currentPeriodId || window.APP_CONFIG.PERIODS[0].id;
    const periodObj = window.APP_CONFIG.PERIODS.find(p => p.id === this.currentPeriodId) || window.APP_CONFIG.PERIODS[0];
    const targetUser = window.App.targetUser;
    const role = window.App.currentUser.role;
    const locks = await window.DataService.getPeriodLocks();

    this.adminHints = await window.DataService.getKpiHints();
    this.tasks = await window.DataService.getUserTasks(targetUser.id);
    const saved = await window.DataService.getPeriodKPI(targetUser.id, this.currentPeriodId);
    this.entries = saved.entries || {};
    this.periodMeta = {
      deptApproved: Boolean(saved.deptApproved),
      deptApprovedBy: saved.deptApprovedBy || "",
      principalApproved: Boolean(saved.principalApproved),
      principalApprovedBy: saved.principalApprovedBy || ""
    };

    const lockedByAdmin = Boolean(locks[this.currentPeriodId]) && role !== "admin";
    const lockedByApproval = (role === "teacher" && (this.periodMeta.deptApproved || this.periodMeta.principalApproved))
      || (role === "dept_head" && this.periodMeta.principalApproved);
    this.isLocked = lockedByAdmin || lockedByApproval;

    document.getElementById("kpi-modal-title").innerText = `CHẤM KPI THEO DANH MỤC CÔNG VIỆC ĐƯỢC GIAO — ${periodObj.label}`;
    document.getElementById("kpi-modal-subtitle").innerText =
      `${targetUser.fullName} (${targetUser.jobTitle || "Giáo viên"})${this.periodMeta.principalApproved ? " [HT ĐÃ DUYỆT ✅]" : this.periodMeta.deptApproved ? " [TỔ ĐÃ DUYỆT ✅]" : ""}${lockedByAdmin ? " [ĐÃ KHÓA]" : ""}`;

    document.getElementById("btn-kpi-update-hints")?.classList.toggle("hidden", role !== "admin");
    this.renderApprovalBar();
    this.renderTable();
    this.applyColumnVisibility();
    document.getElementById("kpi-modal").classList.remove("hidden");
    setTimeout(() => this.autoGrowAll(), 30);
  },

  renderApprovalBar() {
    const bar = document.getElementById("kpi-approval-bar");
    if (!bar) return;
    const role = window.App.currentUser.role;
    let html = "";
    if (role === "dept_head" || role === "admin") {
      html += `<button type="button" class="btn btn-sm ${this.periodMeta.deptApproved ? "btn-outline" : "btn-glass-emerald"}" onclick="ModalKPI.toggleApproval('dept')">${this.periodMeta.deptApproved ? "🔓 Tổ đã duyệt (Mở)" : "✅ Tổ trưởng Duyệt KPI"}</button>`;
    }
    if (role === "admin") {
      html += `<button type="button" class="btn btn-sm ${this.periodMeta.principalApproved ? "btn-outline" : "btn-glass-blue"}" onclick="ModalKPI.toggleApproval('principal')">${this.periodMeta.principalApproved ? "🔓 HT đã duyệt (Mở)" : "✅ Hiệu trưởng Duyệt KPI"}</button>`;
    }
    bar.innerHTML = html;
  },

  async toggleApproval(level) {
    const role = window.App.currentUser.role;
    if (level === "dept" && role !== "dept_head" && role !== "admin") return;
    if (level === "principal" && role !== "admin") return;
    if (level === "dept" && this.periodMeta.principalApproved && role !== "admin") {
      return window.App.toast("Hiệu trưởng đã duyệt, Tổ không thể mở khóa!", "error");
    }

    const sum = this.recalcSummary();
    if (level === "dept") {
      this.periodMeta.deptApproved = !this.periodMeta.deptApproved;
      this.periodMeta.deptApprovedBy = this.periodMeta.deptApproved ? window.App.currentUser.fullName : "";
    } else {
      this.periodMeta.principalApproved = !this.periodMeta.principalApproved;
      this.periodMeta.principalApprovedBy = this.periodMeta.principalApproved ? window.App.currentUser.fullName : "";
    }

    await window.DataService.saveUserTasks(window.App.targetUser.id, this.tasks);
    await window.DataService.savePeriodKPI(window.App.targetUser.id, this.currentPeriodId, {
      entries: this.entries,
      totalB: sum.totalB,
      totalBDept: sum.totalBDept,
      totalBPrin: sum.totalBPrin,
      byAxis: sum.byAxis,
      ...this.periodMeta,
      updatedAt: new Date().toISOString()
    });
    window.App.toast("Đã cập nhật trạng thái duyệt KPI 70đ!", "success");
    await this.open(this.currentPeriodId);
    window.App.refreshChoiceScores();
  },

  // NÚT UPDATE GỢI Ý CỘT 10 CHO ADMIN -> LƯU TOÀN TRƯỜNG & HIỆN Ở MỌI GIÁO VIÊN KHÁC
  async updateAdminHints() {
    if (window.App.currentUser.role !== "admin") return;
    const hints = { ...this.adminHints };
    this.tasks.forEach((t, idx) => {
      const slInp = document.querySelector(`.inp-hint[data-idx="${idx}"][data-sub="sl"]`);
      const clInp = document.querySelector(`.inp-hint[data-idx="${idx}"][data-sub="cl"]`);
      const tdInp = document.querySelector(`.inp-hint[data-idx="${idx}"][data-sub="td"]`);
      hints[idx] = {
        sl: slInp ? slInp.value : (hints[idx]?.sl || ""),
        cl: clInp ? clInp.value : (hints[idx]?.cl || ""),
        td: tdInp ? tdInp.value : (hints[idx]?.td || "")
      };
    });
    this.adminHints = hints;
    await window.DataService.saveKpiHints(hints);
    window.App.toast("📢 Đã cập nhật gợi ý Cột 10 (SL/CL/TĐ) cho mọi giáo viên toàn trường!", "success");
  },

  close() {
    document.getElementById("kpi-modal").classList.add("hidden");
  },

  addRow() {
    if (this.isLocked) return window.App.toast("Bảng đã khóa duyệt, không thể thêm dòng!", "error");
    this.tasks.push({
      axis: "T1", code: `CV.${this.tasks.length + 1}`, isFocus: false,
      task: "Nhiệm vụ mới", output: "", qtyUnit: "", qualityProgress: "", points: 0, storageNote: ""
    });
    this.renderTable();
    this.applyColumnVisibility();
    setTimeout(() => this.autoGrowAll(), 20);
  },

  autoGrow(el) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = (el.scrollHeight + 4) + "px";
  },

  autoGrowAll() {
    document.querySelectorAll("#kpi-14-tbody textarea.auto-grow").forEach(el => this.autoGrow(el));
  },

  markEdited(el, key, fieldTag) {
    if (!el) return;
    const td = el.closest("td");
    if (td) td.classList.add("cell-edited");
    el.classList.add("cell-edited-input");
    if (key && fieldTag) {
      this.entries[key] = this.entries[key] || this.createDefaultEntry("");
      this.entries[key]._edited = this.entries[key]._edited || {};
      this.entries[key]._edited[fieldTag] = true;
    }
  },

  edCls(e, tag) {
    return (e?._edited && e._edited[tag]) ? "cell-edited" : "";
  },
  edInpCls(e, tag) {
    return (e?._edited && e._edited[tag]) ? "cell-edited-input" : "";
  },

  createDefaultEntry(storageNote = "") {
    return {
      resultBasis: "",
      slMult: 90, slBoxes: ["0"],
      clMult: 90, clBoxes: ["0"],
      tdMult: 90, tdBoxes: ["0"],
      storageLoc: storageNote || "",
      evidences: []
    };
  },

  ensureEntryNormalized(key, storageNote = "") {
    if (!this.entries[key]) {
      this.entries[key] = this.createDefaultEntry(storageNote);
    }
    const e = this.entries[key];
    ["sl", "cl", "td"].forEach(sub => {
      if (e[sub + "Mult"] === undefined) e[sub + "Mult"] = 90;
      if (!Array.isArray(e[sub + "Boxes"]) || !e[sub + "Boxes"].length) {
        // Nếu có dữ liệu cũ sl/cl/td (vd 90 hoặc 100) thì quy đổi sang ô đầu
        const legacy = e[sub];
        if (legacy !== undefined && legacy !== null && Number(legacy) > 0) {
          e[sub + "Mult"] = Number(legacy) >= 100 ? 100 : 90;
          const ratio = Number(legacy) / e[sub + "Mult"];
          e[sub + "Boxes"] = [String(window.KPICalculator.round2(ratio)), "0"];
        } else {
          e[sub + "Boxes"] = ["0"];
        }
      }
      // Luôn bảo đảm có 1 ô trống/0 ở cuối cùng để nhập tiếp
      const last = String(e[sub + "Boxes"][e[sub + "Boxes"].length - 1] ?? "").trim();
      if (last !== "" && last !== "0") {
        e[sub + "Boxes"].push("0");
      }
    });
    return e;
  },

  renderTable() {
    const tbody = document.getElementById("kpi-14-tbody");
    const dis = this.isLocked ? "disabled" : "";
    const role = window.App.currentUser.role;
    const canEditDeptScore = (role === "dept_head" || role === "admin") && !(role === "dept_head" && this.periodMeta.principalApproved);
    const canEditPrinScore = (role === "admin");

    if (!this.tasks.length) {
      tbody.innerHTML = `<tr><td colspan="17" class="text-center" style="padding:28px;font-size:1.05rem">
        Chưa có đầu việc cho tài khoản này. Hãy bấm <b>📤 Upload File mẫu 02</b> hoặc chọn <b>-- Mẫu QĐ 195 --</b> trên thanh công cụ để hiển thị bảng 16 cột!
      </td></tr>`;
      this.recalcSummary();
      return;
    }

    tbody.innerHTML = this.tasks.map((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = this.ensureEntryNormalized(key, t.storageNote);
      const metrics = window.KPICalculator.calcEntryMetrics(t.points, e);
      const selfScore = e.manualScore !== undefined ? Number(e.manualScore) : metrics.score;
      const deptScore = e.deptScore !== undefined ? Number(e.deptScore) : selfScore;
      const prinScore = e.prinScore !== undefined ? Number(e.prinScore) : deptScore;
      const stripeCls = (idx % 2 === 0) ? "kpi-task-even" : "kpi-task-odd";

      return this.SUB_META.map((sub, subIdx) => {
        const isFirst = subIdx === 0;
        const isLast = subIdx === 2;
        const rowClasses = [stripeCls, isLast ? "kpi-sub-last" : ""].filter(Boolean).join(" ");

        // Giá trị gợi ý Cột 10: nếu GV đã sửa riêng thì dùng của GV, chưa sửa thì lấy từ gợi ý Admin theo thứ tự dòng
        const adminHintVal = (this.adminHints[idx] && this.adminHints[idx][sub.key]) || "";
        const hintVal = e[sub.key + "HintCustom"] ? (e[sub.key + "Hint"] ?? "") : (adminHintVal || e[sub.key + "Hint"] || "");

        const multVal = Number(e[sub.key + "Mult"] ?? 90);
        const boxesArr = e[sub.key + "Boxes"] || ["0"];
        const dynRes = window.KPICalculator.calcDynamicLevel(multVal, boxesArr);
        const subPct = metrics[sub.key + "Pct"];
        const subContrib = metrics[sub.key + "Contrib"];

        const boxesHtml = boxesArr.map((bv, bIdx) => {
          const isTrail = (bIdx === boxesArr.length - 1) && (String(bv).trim() === "" || String(bv).trim() === "0");
          return `${bIdx > 0 ? "<span>+</span>" : ""}<input type="text" class="formula-box ${isTrail ? "formula-box-trail" : ""}" data-idx="${idx}" data-sub="${sub.key}" data-bidx="${bIdx}" value="${this.esc(bv)}" ${dis} oninput="ModalKPI.onFormulaBoxInput(this, ${idx}, '${sub.key}', ${bIdx})" />`;
        }).join("");

        return `
          <tr class="${rowClasses}" ${isFirst ? `data-task-main="${idx}"` : ""} data-idx="${idx}" data-key="${this.esc(key)}">
            ${isFirst ? `
              <td rowspan="3" data-col="1" class="text-center ${this.edCls(e, 'stt')}">
                <input type="text" class="cell-edit text-center inp-stt ${this.edInpCls(e, 'stt')}" value="${t.customStt || (idx + 1)}" ${dis} oninput="ModalKPI.onTaskFieldChange(this, ${idx}, 'customStt', 'stt')" />
              </td>
              <td rowspan="3" data-col="2" class="${this.edCls(e, 'axis')}">
                <select class="cell-edit inp-axis ${this.edInpCls(e, 'axis')}" ${dis} onchange="ModalKPI.onTaskFieldChange(this, ${idx}, 'axis', 'axis')">
                  ${window.APP_CONFIG.AXES.map(a => `<option value="${a.id}" ${t.axis === a.id ? "selected" : ""}>${a.id}</option>`).join("")}
                </select>
              </td>
              <td rowspan="3" data-col="3" class="${this.edCls(e, 'code')}">
                <input type="text" class="cell-edit inp-code ${this.edInpCls(e, 'code')}" style="font-weight:700" value="${this.esc(t.code)}" ${dis} oninput="ModalKPI.onTaskFieldChange(this, ${idx}, 'code', 'code')" />
                <label style="font-size:0.8rem;display:flex;align-items:center;gap:4px;margin-top:2px">
                  <input type="checkbox" ${t.isFocus ? "checked" : ""} ${dis} onchange="ModalKPI.onFocusChange(this, ${idx}, this.checked)" /> (*)
                </label>
              </td>
              <td rowspan="3" data-col="4" class="${this.edCls(e, 'task')}">
                <textarea class="cell-edit auto-grow ${this.edInpCls(e, 'task')}" ${dis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'task', 'task')">${this.esc(t.task)}</textarea>
              </td>
              <td rowspan="3" data-col="5" class="${this.edCls(e, 'output')}">
                <textarea class="cell-edit auto-grow ${this.edInpCls(e, 'output')}" ${dis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'output', 'output')">${this.esc(t.output)}</textarea>
              </td>
              <td rowspan="3" data-col="6" class="${this.edCls(e, 'qtyUnit')}">
                <textarea class="cell-edit auto-grow ${this.edInpCls(e, 'qtyUnit')}" ${dis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'qtyUnit', 'qtyUnit')">${this.esc(t.qtyUnit)}</textarea>
              </td>
              <td rowspan="3" data-col="7" class="${this.edCls(e, 'qualityProgress')}">
                <textarea class="cell-edit auto-grow ${this.edInpCls(e, 'qualityProgress')}" ${dis} oninput="ModalKPI.autoGrow(this);ModalKPI.onTaskFieldChange(this, ${idx}, 'qualityProgress', 'qualityProgress')">${this.esc(t.qualityProgress)}</textarea>
              </td>
              <td rowspan="3" data-col="8" class="text-center ${this.edCls(e, 'points')}">
                <input type="number" step="0.25" class="cell-edit text-center inp-pts ${this.edInpCls(e, 'points')}" style="font-weight:800" value="${Number(t.points)}" ${dis} oninput="ModalKPI.onPtsChange(this, ${idx})" />
              </td>
              <td rowspan="3" data-col="9" class="${this.edCls(e, 'resultBasis')}">
                <textarea class="cell-edit auto-grow ${this.edInpCls(e, 'resultBasis')}" ${dis} placeholder="Nhập kết quả thực tế & căn cứ chấm..." oninput="ModalKPI.autoGrow(this);ModalKPI.onResultBasisInput(this, ${idx})">${this.esc(e.resultBasis || "")}</textarea>
              </td>
            ` : ""}

            <!-- CỘT 10: PHÂN LOẠI KẾT QUẢ (SL / CL / TĐ + Ô GỢI Ý) -->
            <td data-col="10" class="subrow-cell ${this.edCls(e, sub.key + 'Hint')}">
              <div class="col10-flex">
                <span class="sub-tag ${sub.cls}">${sub.label}</span>
                <input type="text" class="hint-input ${this.edInpCls(e, sub.key + 'Hint')}" data-idx="${idx}" data-sub="${sub.key}" value="${this.esc(hintVal)}" ${dis && role !== "admin" ? "disabled" : ""} placeholder="Gợi ý ${sub.label}..." oninput="ModalKPI.onHintInput(this, ${idx}, '${sub.key}')" />
              </div>
            </td>

            <!-- CỘT 11: MỨC CHẤM (CHI TIẾT) - TỰ MỌC Ô BÊN PHẢI -->
            <td data-col="11" class="subrow-cell ${this.edCls(e, sub.key + 'Boxes')}">
              <div class="formula-wrap">
                <span class="formula-lbl">${sub.label}(${sub.weight}%):</span>
                <input type="number" min="0" max="100" step="1" class="formula-box" style="width:46px;font-weight:800;color:#1d4ed8" id="fmult-${idx}-${sub.key}" value="${multVal}" ${dis} oninput="ModalKPI.onMultInput(this, ${idx}, '${sub.key}')" />
                <button type="button" class="formula-mult-sel" ${dis} title="Đổi nhanh 90% ↔ 100%" onclick="ModalKPI.toggleMult90100(${idx}, '${sub.key}')">%⇄</button>
                <span>×(</span>
                <span class="formula-boxes" id="fboxes-${idx}-${sub.key}">${boxesHtml}</span>
                <span>)</span>
                <span class="formula-div" id="fdiv-${idx}-${sub.key}">/${dynRes.count}</span>
              </div>
            </td>

            <!-- CỘT 12: MỨC CHẤM (%) -->
            <td data-col="12" class="subrow-cell text-center">
              <span class="calc-val-pill" style="color:#1d4ed8" id="c12-${idx}-${sub.key}">${subPct.toFixed(2)}%</span>
            </td>

            <!-- CỘT 13: ĐÓNG GÓP KPI -->
            <td data-col="13" class="subrow-cell text-center">
              <span class="calc-val-pill" style="color:#0369a1" id="c13-${idx}-${sub.key}">${subContrib.toFixed(2)}%</span>
            </td>

            ${isFirst ? `
              <!-- CỘT 14: KPI TỔNG HỢP (CHẬP 3 HÀNG CON) -->
              <td rowspan="3" data-col="14" class="text-center" style="vertical-align:middle">
                <span class="calc-val-pill" style="color:#1e3a8a;background:#dbeafe;font-size:0.98rem" id="c14-${idx}">${metrics.kpiTotal.toFixed(2)}%</span>
              </td>

              <!-- CỘT 15: ĐIỂM ĐẠT (TỰ / TỔ / HIỆU TRƯỞNG) -->
              <td rowspan="3" data-col="15" class="text-center" style="vertical-align:middle">
                <div class="score-15-wrap">
                  <div class="score-15-main" id="c15-self-${idx}">${selfScore.toFixed(2)}</div>
                  <div class="score-15-sub">
                    <span>Tổ:</span>
                    <input type="number" step="0.01" min="0" max="${Number(t.points)}" id="c15-dept-${idx}" value="${deptScore.toFixed(2)}" ${canEditDeptScore ? "" : "disabled"} oninput="ModalKPI.onOrgScoreInput(this, ${idx}, 'deptScore')" />
                  </div>
                  <div class="score-15-sub">
                    <span>HT:</span>
                    <input type="number" step="0.01" min="0" max="${Number(t.points)}" id="c15-prin-${idx}" value="${prinScore.toFixed(2)}" ${canEditPrinScore ? "" : "disabled"} oninput="ModalKPI.onOrgScoreInput(this, ${idx}, 'prinScore')" />
                  </div>
                </div>
              </td>

              <!-- CỘT 16: MINH CHỨNG / NƠI LƯU (NGUYÊN XI CỘT 14 CŨ) -->
              <td rowspan="3" data-col="16" class="${this.edCls(e, 'ev')}">
                <div class="ev-upload-cell">
                  <label class="btn btn-file ev-up-btn ${this.isLocked ? "hidden" : ""}">
                    📷 Up ảnh
                    <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" hidden onchange="ModalKPI.handleUpload(this, '${this.esc(key)}')" />
                  </label>
                  <div class="ev-thumb-list" id="ev-list-${this.safeId(key)}">${this.renderEvChips(key, e.evidences || [])}</div>
                </div>
              </td>
              <td rowspan="3" data-col="16" class="${this.edCls(e, 'loc')}">
                <textarea class="cell-edit auto-grow inp-loc ${this.edInpCls(e, 'loc')}" ${dis} placeholder="Nơi lưu trữ..." oninput="ModalKPI.autoGrow(this);ModalKPI.onLocChange(this, '${this.esc(key)}', this.value)">${this.esc(e.storageLoc || "")}</textarea>
              </td>
            ` : ""}
          </tr>`;
      }).join("");
    }).join("");

    this.recalcSummary();
  },

  // XỬ LÝ TỰ MỌC Ô BÊN PHẢI KHÔNG MẤT FOCUS CON TRỎ
  onFormulaBoxInput(inputEl, idx, subKey, boxIdx) {
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    const arr = e[subKey + "Boxes"];
    arr[boxIdx] = inputEl.value;

    const valTrim = inputEl.value.trim();
    if (valTrim !== "" && valTrim !== "0") {
      inputEl.classList.remove("formula-box-trail");
    } else {
      inputEl.classList.add("formula-box-trail");
    }

    // Nếu nhập vào ô cuối cùng mà khác 0/rỗng -> mọc thêm 1 ô 0 bên phải ngay lập tức
    if (boxIdx === arr.length - 1 && valTrim !== "" && valTrim !== "0") {
      const nextIdx = arr.length;
      arr.push("0");
      const wrap = document.getElementById(`fboxes-${idx}-${subKey}`);
      if (wrap) {
        wrap.insertAdjacentHTML(
          "beforeend",
          `<span>+</span><input type="text" class="formula-box formula-box-trail" data-idx="${idx}" data-sub="${subKey}" data-bidx="${nextIdx}" value="0" oninput="ModalKPI.onFormulaBoxInput(this, ${idx}, '${subKey}', ${nextIdx})" />`
        );
      }
    }

    this.markEdited(inputEl, key, subKey + "Boxes");
    this.updateRowCalculatedCells(idx);
  },

  onMultInput(inputEl, idx, subKey) {
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    e[subKey + "Mult"] = parseFloat(inputEl.value) || 0;
    this.markEdited(inputEl, key, subKey + "Boxes");
    this.updateRowCalculatedCells(idx);
  },

  toggleMult90100(idx, subKey) {
    if (this.isLocked) return;
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    const cur = Number(e[subKey + "Mult"] ?? 90);
    const next = cur >= 100 ? 90 : 100;
    e[subKey + "Mult"] = next;
    const inp = document.getElementById(`fmult-${idx}-${subKey}`);
    if (inp) inp.value = next;
    this.markEdited(inp, key, subKey + "Boxes");
    this.updateRowCalculatedCells(idx);
  },

  updateRowCalculatedCells(idx) {
    const t = this.tasks[idx];
    if (!t) return;
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    delete e.manualScore;

    const metrics = window.KPICalculator.calcEntryMetrics(t.points, e);

    this.SUB_META.forEach(sub => {
      const dyn = window.KPICalculator.calcDynamicLevel(e[sub.key + "Mult"], e[sub.key + "Boxes"]);
      const divEl = document.getElementById(`fdiv-${idx}-${sub.key}`);
      if (divEl) divEl.innerText = `/${dyn.count}`;
      const c12 = document.getElementById(`c12-${idx}-${sub.key}`);
      if (c12) c12.innerText = `${metrics[sub.key + "Pct"].toFixed(2)}%`;
      const c13 = document.getElementById(`c13-${idx}-${sub.key}`);
      if (c13) c13.innerText = `${metrics[sub.key + "Contrib"].toFixed(2)}%`;
    });

    const c14 = document.getElementById(`c14-${idx}`);
    if (c14) c14.innerText = `${metrics.kpiTotal.toFixed(2)}%`;

    const c15Self = document.getElementById(`c15-self-${idx}`);
    if (c15Self) c15Self.innerText = metrics.score.toFixed(2);

    if (!e.deptScoreManual) {
      e.deptScore = metrics.score;
      const dInp = document.getElementById(`c15-dept-${idx}`);
      if (dInp) dInp.value = metrics.score.toFixed(2);
    }
    if (!e.prinScoreManual) {
      const baseForPrin = e.deptScore !== undefined ? e.deptScore : metrics.score;
      e.prinScore = baseForPrin;
      const pInp = document.getElementById(`c15-prin-${idx}`);
      if (pInp) pInp.value = Number(baseForPrin).toFixed(2);
    }

    this.recalcSummary();
  },

  onOrgScoreInput(inp, idx, field) {
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    const val = parseFloat(inp.value) || 0;
    e[field] = val;
    e[field + "Manual"] = true;
    this.markEdited(inp, key, field);
    this.recalcSummary();
  },

  onHintInput(inp, idx, subKey) {
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    e[subKey + "Hint"] = inp.value;
    e[subKey + "HintCustom"] = true;
    this.markEdited(inp, key, subKey + "Hint");
  },

  onResultBasisInput(el, idx) {
    const t = this.tasks[idx];
    const key = t.code || `ROW_${idx}`;
    const e = this.ensureEntryNormalized(key, t.storageNote);
    e.resultBasis = el.value;
    this.markEdited(el, key, "resultBasis");
  },

  onTaskFieldChange(el, idx, field, tag) {
    const oldCode = this.tasks[idx].code;
    this.tasks[idx][field] = el.value;
    let key = oldCode || `ROW_${idx}`;
    if (field === "code" && oldCode !== el.value) {
      const newCode = el.value.trim() || `ROW_${idx}`;
      if (this.entries[oldCode]) { this.entries[newCode] = this.entries[oldCode]; delete this.entries[oldCode]; }
      document.querySelectorAll(`#kpi-14-tbody tr[data-idx="${idx}"]`).forEach(r => { r.dataset.key = newCode; });
      key = newCode;
    }
    this.markEdited(el, key, tag || field);
    this.recalcSummary();
  },

  onFocusChange(el, idx, checked) {
    this.tasks[idx].isFocus = checked;
    const key = this.tasks[idx].code || `ROW_${idx}`;
    this.markEdited(el, key, "code");
    this.recalcSummary();
  },

  onPtsChange(el, idx) {
    this.tasks[idx].points = parseFloat(el.value) || 0;
    const key = this.tasks[idx].code || `ROW_${idx}`;
    this.markEdited(el, key, "points");
    this.updateRowCalculatedCells(idx);
  },

  renderEvChips(key, list) {
    return list.map((ev, i) => {
      const thumb = ev.previewUrl ? `<img src="${ev.previewUrl}" alt="mc" />` : (ev.mimeType?.startsWith("image/") ? "🖼️" : "📎");
      const delBtn = this.isLocked ? "" : `<button type="button" onclick="event.stopPropagation();ModalKPI.removeEv('${this.esc(key)}', ${i})" style="border:none;background:none;color:#dc2626;cursor:pointer;font-weight:700">✕</button>`;
      return `<div class="ev-chip" onclick="ModalKPI.previewEv('${this.esc(key)}', ${i})">${thumb}<span>${this.esc(ev.name.slice(0, 8))}</span>${delBtn}</div>`;
    }).join("");
  },

  async previewEv(key, idx) {
    const ev = this.entries[key]?.evidences?.[idx];
    if (!ev) return;
    const url = await window.StorageDual.resolveEvidenceUrl(ev);
    window.App.openEvidenceModal(ev.name, url, ev.mimeType || "");
  },

  onLocChange(el, key, val) {
    const e = this.ensureEntryNormalized(key);
    e.storageLoc = val;
    this.markEdited(el, key, "loc");
  },

  async handleUpload(fileInput, key) {
    const files = Array.from(fileInput.files || []);
    if (!files.length) return;
    const targetUser = window.App.targetUser;
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === targetUser.departmentId)?.name || "Chung";

    window.App.toast("Đang nén & lưu minh chứng...", "");
    const e = this.ensureEntryNormalized(key);
    for (const f of files) {
      const ev = await window.StorageDual.uploadEvidence(f, {
        schoolYear: window.APP_CONFIG.SCHOOL_YEAR, department: deptName,
        fullName: targetUser.fullName, username: targetUser.username,
        periodId: this.currentPeriodId, taskCode: key
      });
      e.evidences.push(ev);
    }
    document.getElementById(`ev-list-${this.safeId(key)}`).innerHTML = this.renderEvChips(key, e.evidences);
    this.markEdited(fileInput.closest("td"), key, "ev");
    fileInput.value = "";
    window.App.toast("Đã lưu minh chứng!", "success");
  },

  removeEv(key, idx) {
    this.entries[key].evidences.splice(idx, 1);
    document.getElementById(`ev-list-${this.safeId(key)}`).innerHTML = this.renderEvChips(key, this.entries[key].evidences);
  },

  quickFillAll(pct) {
    if (this.isLocked) return window.App.toast("Kỳ này đã bị khóa hoặc đã duyệt!", "error");
    const mult = Number(pct) >= 100 ? 100 : 90;
    this.tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = this.ensureEntryNormalized(key, t.storageNote);
      e.slMult = mult; e.slBoxes = ["1", "0"];
      e.clMult = mult; e.clBoxes = ["1", "0"];
      e.tdMult = mult; e.tdBoxes = ["1", "0"];
      delete e.manualScore;
    });
    this.renderTable();
    this.applyColumnVisibility();
    setTimeout(() => this.autoGrowAll(), 20);
  },

  recalcSummary() {
    const byAxis = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    let totalB = 0, totalBDept = 0, totalBPrin = 0, exceedCount = 0;

    this.tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = this.entries[key];
      const metrics = window.KPICalculator.calcEntryMetrics(t.points, e);
      const selfSc = (e && e.manualScore !== undefined) ? Number(e.manualScore) : metrics.score;
      const deptSc = (e && e.deptScore !== undefined) ? Number(e.deptScore) : selfSc;
      const prinSc = (e && e.prinScore !== undefined) ? Number(e.prinScore) : deptSc;

      if (byAxis[t.axis] !== undefined) byAxis[t.axis] = window.KPICalculator.round2(byAxis[t.axis] + selfSc);
      totalB = window.KPICalculator.round2(totalB + selfSc);
      totalBDept = window.KPICalculator.round2(totalBDept + deptSc);
      totalBPrin = window.KPICalculator.round2(totalBPrin + prinSc);
      if (metrics.kpiTotal >= 96) exceedCount++;
    });

    document.getElementById("kpi-modal-axis-bar").innerHTML =
      window.APP_CONFIG.AXES.map(a => `<div class="axis-chip">${a.id}: <b>${byAxis[a.id].toFixed(2)}</b>/${a.maxPoints}đ</div>`).join("");
    document.getElementById("kpi-modal-totals").innerHTML =
      `Phần B — Tự: <span style="color:#059669">${totalB.toFixed(2)}</span> | Tổ: <span style="color:#1d4ed8">${totalBDept.toFixed(2)}</span> | HT: <span style="color:#7c3aed">${totalBPrin.toFixed(2)}</span> / 70đ &nbsp;•&nbsp; Vượt: ${exceedCount}/${this.tasks.length}`;
    return { byAxis, totalB, totalBDept, totalBPrin, exceedCount };
  },

  async savePeriodKPI() {
    if (this.isLocked) return window.App.toast("Kỳ này đã bị khóa hoặc đã duyệt!", "error");
    const sum = this.recalcSummary();
    await window.DataService.saveUserTasks(window.App.targetUser.id, this.tasks);
    await window.DataService.savePeriodKPI(window.App.targetUser.id, this.currentPeriodId, {
      entries: this.entries,
      totalB: sum.totalB,
      totalBDept: sum.totalBDept,
      totalBPrin: sum.totalBPrin,
      byAxis: sum.byAxis,
      ...this.periodMeta,
      updatedAt: new Date().toISOString()
    });
    window.App.toast(`Đã lưu bảng 16 cột (Tự: ${sum.totalB.toFixed(2)} | Tổ: ${sum.totalBDept.toFixed(2)} | HT: ${sum.totalBPrin.toFixed(2)})!`, "success");
    window.App.refreshChoiceScores();
    if (window.YearlySummary && !document.getElementById("yearly-modal").classList.contains("hidden")) {
      window.YearlySummary.render();
    }
  },

  safeId(str) { return String(str).replace(/[^a-zA-Z0-9_-]/g, "_"); },
  esc(str) { return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
};
