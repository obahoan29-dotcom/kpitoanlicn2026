window.ExportWordND233 = {
  FONT: "Times New Roman",
  C: {
    black: "000000",
    headerFill: "F1F5F9",
    altFill: "FAFAFA",
    grpFill: "F1F5F9",
    subgrpFill: "F8FAFC",
    sumFill: "E2E8F0",
    border: "000000",
    muted: "333333"
  },

  ORDERED_QUARTERS: ["Q1_T9_10_11_2026", "Q2_T12_2026_02_2027", "Q3_T3_5_2027", "Q4_T6_2027"],
  exportMode: "single",
  cumulativeEndPid: "Q2_T12_2026_02_2027",

  SHORT_CC_TITLES: {
    "1.a": "Chủ trương, pháp luật",
    "1.b": "Lập trường, đạo đức, lối sống",
    "1.c": "Đạo đức nghề nghiệp",
    "1.d": "Phòng, chống tiêu cực, vụ lợi",
    "1.đ": "Đoàn kết, hợp tác",
    "1.e": "Tự phê bình, khắc phục",
    "1.g": "Chấp hành phân công",
    "1.h": "Thực hiện quy chế, nội quy",
    "1.i": "Kê khai khi thuộc diện",
    "1.k": "Báo cáo trung thực",
    "2a.1": "Kiến thức, quy định nghiệp vụ",
    "2a.2": "Cập nhật và vận dụng",
    "2a.3": "Kỹ năng làm việc, công nghệ",
    "2b.1": "Nhiệm vụ thường xuyên",
    "2b.2": "Nhiệm vụ đột xuất",
    "2c.1": "Chủ động, trách nhiệm",
    "2c.2": "Ứng dụng, cầu thị, phối hợp",
    "2d.1": "Thái độ phục vụ",
    "2d.2": "Hợp tác với đồng nghiệp",
    "3.a": "Giải pháp sáng tạo, hiệu quả",
    "3.b": "Chịu trách nhiệm, khắc phục",
    "3.c": "Chủ động trong thẩm quyền"
  },

  getActivePeriodId() {
    const kpiVisible = !document.getElementById("kpi-modal")?.classList.contains("hidden");
    const ccVisible = !document.getElementById("common-modal")?.classList.contains("hidden");
    if (kpiVisible && window.ModalKPI?.currentPeriodId) return window.ModalKPI.currentPeriodId;
    if (ccVisible && window.CommonCriteria?.currentPeriodId) return window.CommonCriteria.currentPeriodId;
    return window.App?.selectedPeriodId || window.ModalKPI?.currentPeriodId || window.CommonCriteria?.currentPeriodId || "Q2_T12_2026_02_2027";
  },

  getQuarterShortInfo(pid) {
    const p = window.APP_CONFIG.PERIODS.find(x => x.id === pid) || window.APP_CONFIG.PERIODS[1];
    return p;
  },

  openExportMenu() {
    this.exportMode = "single";
    const pid = this.getActivePeriodId();
    const pObj = this.getQuarterShortInfo(pid);
    const titleEl = document.getElementById("export-modal-title");
    if (titleEl) {
      titleEl.innerText = `📥 Xuất Kết Quả Biểu Mẫu Word (.docx) & Hàng Loạt ZIP — ${pObj.label}`;
    }
    document.getElementById("export-cum-range-bar")?.classList.add("hidden");

    const role = window.App.currentUser?.role;
    const isAdm = (role === "admin");
    const isRev = (role === "admin" || role === "dept_head");
    document.getElementById("btn-batch-zip-school")?.classList.toggle("hidden", !isAdm);
    document.getElementById("btn-batch-zip-dept")?.classList.toggle("hidden", !isRev);
    document.getElementById("export-forms-modal").classList.remove("hidden");
  },

  async openCumulativeExportMenu() {
    this.exportMode = "cumulative";
    this.cumulativeEndPid = window.App?.selectedPeriodId || window.APP_CONFIG.getCurrentQuarterInfo().periodId;

    const endSel = document.getElementById("export-cum-end-select");
    if (endSel) {
      endSel.innerHTML = window.APP_CONFIG.PERIODS.map(p => `<option value="${p.id}">${p.label}</option>`).join("");
      endSel.value = this.cumulativeEndPid;
    }
    document.getElementById("export-cum-range-bar")?.classList.remove("hidden");

    const role = window.App.currentUser?.role;
    const isAdm = (role === "admin");
    const isRev = (role === "admin" || role === "dept_head");
    document.getElementById("btn-batch-zip-school")?.classList.toggle("hidden", !isAdm);
    document.getElementById("btn-batch-zip-dept")?.classList.toggle("hidden", !isRev);

    await this.refreshCumulativeInfo();
    document.getElementById("export-forms-modal").classList.remove("hidden");
  },

  onCumulativeEndChange(pid) {
    this.cumulativeEndPid = pid;
    this.refreshCumulativeInfo();
  },

  getCumulativePids(endPid) {
    const idx = this.ORDERED_QUARTERS.indexOf(endPid);
    return this.ORDERED_QUARTERS.slice(0, idx >= 0 ? idx + 1 : 2);
  },

  getCumulativeOptions() {
    if (this.exportMode !== "cumulative") return null;
    const onlyWithData = document.getElementById("export-cum-only-data")?.checked !== false;
    return {
      cumulative: true,
      endPid: this.cumulativeEndPid,
      onlyWithData
    };
  },

  async refreshCumulativeInfo() {
    const pids = this.getCumulativePids(this.cumulativeEndPid);
    const pFirst = this.getQuarterShortInfo(pids[0]);
    const pLast = this.getQuarterShortInfo(pids[pids.length - 1]);
    const titleEl = document.getElementById("export-modal-title");
    if (titleEl) {
      titleEl.innerText = `📥 Xuất KPI Cộng Dồn (Từ ${pFirst.quarter} đến ${pLast.quarter}) — 6 Biểu Mẫu Word (.docx) & ZIP`;
    }

    const descEl = document.getElementById("export-cum-desc");
    if (!descEl) return;

    const u = window.App?.targetUser;
    const activeNames = [];
    let totalW = 0;
    if (u) {
      const tasks = await this.getLiveTasks(u.id);
      for (const pid of pids) {
        const pObj = this.getQuarterShortInfo(pid);
        const kpi = await this.getLivePeriodKPI(u.id, pid);
        const cc = await this.getLiveCommonCriteria(u.id, pid);
        const hasKpi = Object.keys(kpi.entries || {}).length > 0 && tasks.length > 0;
        const hasCc = Object.keys(cc.self || {}).length > 0 || Object.keys(cc.dept || {}).length > 0 || Object.keys(cc.principal || {}).length > 0 || cc.deptApproved || cc.principalApproved;
        if (hasKpi || hasCc) {
          activeNames.push(`${pObj.quarter} (×${pObj.weight})`);
          totalW += pObj.weight;
        }
      }
    }
    const onlyData = document.getElementById("export-cum-only-data")?.checked !== false;
    const fullW = pids.reduce((s, pid) => s + (this.getQuarterShortInfo(pid).weight || 1), 0);
    const activeTxt = activeNames.length ? activeNames.join(" + ") : "Chưa có quý nào nhập liệu (tính theo mức mặc định)";
    descEl.innerHTML = `Cộng dồn từ <b>${pFirst.quarter}</b> đến <b>${pLast.quarter}</b> • Quý đã có dữ liệu: <b>${activeTxt}</b> • Tổng hệ số chia: <b>${onlyData && totalW ? totalW : fullW}</b> tháng. Vẫn xuất đủ 6 file Word (.docx) như từng quý.`;
  },

  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  fmt(num, decimals = 2) {
    return Number(num || 0).toFixed(decimals).replace(".", ",");
  },

  hasDocxLib() {
    return Boolean(window.docx && window.docx.Document && window.docx.Packer);
  },

  downloadBlob(filename, blob) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    window.App.toast(`Đã xuất file ${filename}!`, "success");
  },

  async getSigners(user) {
    const [users, depts] = await Promise.all([
      window.DataService.getUsers(),
      window.DataService.getDepartments()
    ]);
    const deptName = depts.find(d => d.id === user.departmentId)?.name || "Chuyên môn";
    const deptUsers = users.filter(u => u.departmentId === user.departmentId);
    const deptHead =
      deptUsers.find(u => u.jobTitle === "Tổ trưởng") ||
      deptUsers.find(u => u.role === "dept_head" && u.id !== user.id) ||
      deptUsers.find(u => u.role === "dept_head");
    const principal =
      users.find(u => u.jobTitle === "Hiệu trưởng") ||
      users.find(u => u.isPrincipal);

    return {
      deptName,
      deptHeadName: deptHead?.fullName || "Tổ trưởng chuyên môn",
      principalName: principal?.fullName || "Nguyễn Chí Thanh"
    };
  },

  async getLiveTasks(userId) {
    const kpiOpen = !document.getElementById("kpi-modal")?.classList.contains("hidden");
    if (kpiOpen && window.App?.targetUser?.id === userId && Array.isArray(window.ModalKPI?.tasks)) {
      return window.ModalKPI.tasks;
    }
    return await window.DataService.getUserTasks(userId);
  },

  async getLivePeriodKPI(userId, pid) {
    const kpiOpen = !document.getElementById("kpi-modal")?.classList.contains("hidden");
    if (kpiOpen && window.App?.targetUser?.id === userId && window.ModalKPI?.currentPeriodId === pid) {
      return {
        entries: window.ModalKPI.entries || {},
        ...(window.ModalKPI.periodMeta || {}),
        updatedAt: new Date().toISOString()
      };
    }
    return await window.DataService.getPeriodKPI(userId, pid);
  },

  async getLiveCommonCriteria(userId, pid) {
    const ccOpen = !document.getElementById("common-modal")?.classList.contains("hidden");
    if (ccOpen && window.App?.targetUser?.id === userId && window.CommonCriteria?.currentPeriodId === pid) {
      window.CommonCriteria.collectInputs();
      return window.CommonCriteria.data || {};
    }
    return await window.DataService.getCommonCriteria(userId, pid);
  },

  analyzeKpiRows(tasks, entries, adminHints = {}) {
    const byAxisSelf = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    const byAxisDept = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    const byAxisPrin = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    const axisMax = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    const axisTasks = { T1: [], T2: [], T3: [], T4: [], T5: [], T6: [] };
    const axisResults = { T1: [], T2: [], T3: [], T4: [], T5: [], T6: [] };

    let totalCol8 = 0, totalB = 0, totalBDept = 0, totalBPrin = 0;
    let exceedCount = 0, focusAllOk = true, hasAnyEntry = false;
    const unachievedList = [];

    const rows = tasks.map((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = entries[key] || entries[`ROW_${idx}`] || {};
      if (entries[key] || entries[`ROW_${idx}`]) hasAnyEntry = true;

      const m = window.KPICalculator.calcEntryMetrics(t.points, e);
      const selfSc = e.manualScore !== undefined ? Number(e.manualScore) : m.score;
      const deptSc = e.deptScore !== undefined ? Number(e.deptScore) : selfSc;
      const prinSc = e.prinScore !== undefined ? Number(e.prinScore) : deptSc;

      const h = adminHints[idx] || {};
      const slTxt = String(e.slHint || "").trim() || String(h.sl || "").trim() || (m.slPct > 0 ? `Đạt ${this.fmt(m.slPct)}%` : "Chưa nhập");
      const clTxt = String(e.clHint || "").trim() || String(h.cl || "").trim() || (m.clPct > 0 ? `Đạt ${this.fmt(m.clPct)}%` : "Chưa nhập");
      const tdTxt = String(e.tdHint || "").trim() || String(h.td || "").trim() || (m.tdPct > 0 ? `Đạt ${this.fmt(m.tdPct)}%` : "Chưa nhập");

      const fSl = window.KPICalculator.formatFractionsFormula(e.slMult ?? 90, e.slFracs);
      const fCl = window.KPICalculator.formatFractionsFormula(e.clMult ?? 90, e.clFracs);
      const fTd = window.KPICalculator.formatFractionsFormula(e.tdMult ?? 90, e.tdFracs);

      const pts = Number(t.points || 0);
      totalCol8 = window.KPICalculator.round2(totalCol8 + pts);

      if (byAxisSelf[t.axis] !== undefined) {
        byAxisSelf[t.axis] = window.KPICalculator.round2(byAxisSelf[t.axis] + selfSc);
        byAxisDept[t.axis] = window.KPICalculator.round2(byAxisDept[t.axis] + deptSc);
        byAxisPrin[t.axis] = window.KPICalculator.round2(byAxisPrin[t.axis] + prinSc);
        axisMax[t.axis] = window.KPICalculator.round2(axisMax[t.axis] + pts);
        axisTasks[t.axis].push(`${t.code}${t.isFocus ? " (*)" : ""} (${this.fmt(pts)}đ): ${t.task}`);
        axisResults[t.axis].push(`${t.code}: SL: ${slTxt}; CL: ${clTxt}; TĐ: ${tdTxt} (KPI ${this.fmt(m.kpiTotal)}%)`);
      }

      totalB = window.KPICalculator.round2(totalB + selfSc);
      totalBDept = window.KPICalculator.round2(totalBDept + deptSc);
      totalBPrin = window.KPICalculator.round2(totalBPrin + prinSc);

      if (m.kpiTotal >= 96) exceedCount++;
      if (m.kpiTotal < 85) {
        if (t.isFocus) focusAllOk = false;
        unachievedList.push(`${t.code}${t.isFocus ? " (mục tiêu trọng tâm *)" : ""}: KPI ${this.fmt(m.kpiTotal)}%`);
      }

      const evNames = (e.evidences || []).map(x => x.name).join(", ");
      const locStr = [evNames ? `Minh chứng: ${evNames}` : "", e.storageLoc || "", t.storageNote || ""]
        .filter(Boolean).join(" | ");

      return {
        idx, stt: String(t.customStt || (idx + 1)), t, e, m,
        selfSc, deptSc, prinSc,
        slTxt, clTxt, tdTxt, fSl, fCl, fTd,
        locStr: locStr || "Hồ sơ chuyên môn lưu tại tổ/cá nhân"
      };
    });

    return {
      rows, byAxisSelf, byAxisDept, byAxisPrin, axisMax, axisTasks, axisResults,
      totalCol8, totalB, totalBDept, totalBPrin,
      exceedCount, totalTasks: tasks.length, focusAllOk, hasAnyEntry, unachievedList
    };
  },

  extractCommonBreakdown(cc) {
    const items = window.CommonCriteria.ITEMS;
    const val = (col, code, max) => (cc[col] && cc[col][code] !== undefined && cc[col][code] !== "") ? Number(cc[col][code]) : max;
    const sumItems = (col, list) => window.KPICalculator.round2(list.reduce((acc, it) => acc + val(col, it.code, it.max), 0));

    const a1Items = items.filter(i => i.group === "A1");
    const a2Items = items.filter(i => i.group === "A2");
    const a3Items = items.filter(i => i.group === "A3");

    const calcGrp = (list) => ({
      self: sumItems("self", list),
      dept: sumItems("dept", list),
      prin: sumItems("principal", list)
    });

    const A1 = calcGrp(a1Items);
    const A2 = calcGrp(a2Items);
    const A3 = calcGrp(a3Items);

    const sub2a = calcGrp(a2Items.filter(i => i.code.startsWith("2a.")));
    const sub2b = calcGrp(a2Items.filter(i => i.code.startsWith("2b.")));
    const sub2c = calcGrp(a2Items.filter(i => i.code.startsWith("2c.")));
    const sub2d = calcGrp(a2Items.filter(i => i.code.startsWith("2d.")));

    const totalA = {
      self: window.KPICalculator.round2(A1.self + A2.self + A3.self),
      dept: window.KPICalculator.round2(A1.dept + A2.dept + A3.dept),
      prin: window.KPICalculator.round2(A1.prin + A2.prin + A3.prin)
    };

    return { val, A1, A2, A3, sub2a, sub2b, sub2c, sub2d, totalA };
  },

  /* =========================================================
     CỘNG DỒN TỪ ĐẦU NĂM (QUÝ I) ĐẾN QUÝ ĐANG CHỌN
  ========================================================= */
  async buildCumulativeSnapshot(u, endPid, onlyWithData = true) {
    const pids = this.getCumulativePids(endPid);
    const [tasks, adminHints, signers] = await Promise.all([
      this.getLiveTasks(u.id),
      window.DataService.getKpiHints(),
      this.getSigners(u)
    ]);

    const perPeriods = [];
    for (const pid of pids) {
      const pObj = this.getQuarterShortInfo(pid);
      const [kpiData, cc] = await Promise.all([
        this.getLivePeriodKPI(u.id, pid),
        this.getLiveCommonCriteria(u.id, pid)
      ]);
      const an = this.analyzeKpiRows(tasks, kpiData.entries || {}, adminHints);
      const ccSum = this.extractCommonBreakdown(cc);
      const hasCc = Object.keys(cc.self || {}).length > 0 || Object.keys(cc.dept || {}).length > 0 || Object.keys(cc.principal || {}).length > 0 || cc.deptApproved || cc.principalApproved;
      const hasData = an.hasAnyEntry || hasCc;
      perPeriods.push({ pid, pObj, weight: pObj.weight || 1, kpiData, cc, an, ccSum, hasData });
    }

    const withData = perPeriods.filter(p => p.hasData);
    const usedPeriods = onlyWithData
      ? (withData.length ? withData : [perPeriods[perPeriods.length - 1]])
      : perPeriods;

    const totalWeight = usedPeriods.reduce((acc, p) => acc + p.weight, 0) || 1;
    const wAvg = (getter) => window.KPICalculator.round2(
      usedPeriods.reduce((acc, p) => acc + Number(getter(p) || 0) * p.weight, 0) / totalWeight
    );

    // 1. Cộng dồn Tiêu chí chung (30đ)
    const mergedCC = {
      self: {}, dept: {}, principal: {},
      deptApproved: usedPeriods.every(p => p.cc.deptApproved),
      principalApproved: usedPeriods.every(p => p.cc.principalApproved),
      reason: usedPeriods.map(p => p.cc.reason ? `[${p.pObj.quarter}] ${p.cc.reason}` : "").filter(Boolean).join("; ")
    };

    window.CommonCriteria.ITEMS.forEach(it => {
      mergedCC.self[it.code] = wAvg(p => p.ccSum.val("self", it.code, it.max));
      mergedCC.dept[it.code] = wAvg(p => p.ccSum.val("dept", it.code, it.max));
      mergedCC.principal[it.code] = wAvg(p => p.ccSum.val("principal", it.code, it.max));
    });
    const b = this.extractCommonBreakdown(mergedCC);

    // 2. Cộng dồn Bảng công việc KPI (70đ)
    const byAxisSelf = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    const byAxisDept = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    const byAxisPrin = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    const axisMax = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    const axisTasks = { T1: [], T2: [], T3: [], T4: [], T5: [], T6: [] };
    const axisResults = { T1: [], T2: [], T3: [], T4: [], T5: [], T6: [] };

    let totalCol8 = 0, totalB = 0, totalBDept = 0, totalBPrin = 0;
    let exceedCount = 0, focusAllOk = true;
    const unachievedList = [];

    const rows = tasks.map((t, idx) => {
      const pts = Number(t.points || 0);
      totalCol8 = window.KPICalculator.round2(totalCol8 + pts);

      const slPct = wAvg(p => p.an.rows[idx]?.m.slPct || 0);
      const clPct = wAvg(p => p.an.rows[idx]?.m.clPct || 0);
      const tdPct = wAvg(p => p.an.rows[idx]?.m.tdPct || 0);
      const kpiTotal = wAvg(p => p.an.rows[idx]?.m.kpiTotal || 0);
      const selfSc = wAvg(p => p.an.rows[idx]?.selfSc || 0);
      const deptSc = wAvg(p => p.an.rows[idx]?.deptSc || 0);
      const prinSc = wAvg(p => p.an.rows[idx]?.prinSc || 0);

      const joinColTxt = (field) => {
        if (usedPeriods.length === 1) return usedPeriods[0].an.rows[idx]?.[field] || "Chưa nhập";
        const parts = usedPeriods.map(p => `[${p.pObj.quarter}] ${p.an.rows[idx]?.[field] || "—"}`);
        return parts.join("; ");
      };

      const slTxt = joinColTxt("slTxt");
      const clTxt = joinColTxt("clTxt");
      const tdTxt = joinColTxt("tdTxt");
      const locStr = Array.from(new Set(usedPeriods.map(p => p.an.rows[idx]?.locStr).filter(Boolean))).join(" | ")
        || "Hồ sơ chuyên môn lưu tại tổ/cá nhân";

      if (byAxisSelf[t.axis] !== undefined) {
        byAxisSelf[t.axis] = window.KPICalculator.round2(byAxisSelf[t.axis] + selfSc);
        byAxisDept[t.axis] = window.KPICalculator.round2(byAxisDept[t.axis] + deptSc);
        byAxisPrin[t.axis] = window.KPICalculator.round2(byAxisPrin[t.axis] + prinSc);
        axisMax[t.axis] = window.KPICalculator.round2(axisMax[t.axis] + pts);
        axisTasks[t.axis].push(`${t.code}${t.isFocus ? " (*)" : ""} (${this.fmt(pts)}đ): ${t.task}`);
        axisResults[t.axis].push(`${t.code}: KPI bình quân ${this.fmt(kpiTotal)}% (${usedPeriods.map(p => p.pObj.quarter).join("+")})`);
      }

      totalB = window.KPICalculator.round2(totalB + selfSc);
      totalBDept = window.KPICalculator.round2(totalBDept + deptSc);
      totalBPrin = window.KPICalculator.round2(totalBPrin + prinSc);

      if (kpiTotal >= 96) exceedCount++;
      if (kpiTotal < 85) {
        if (t.isFocus) focusAllOk = false;
        unachievedList.push(`${t.code}${t.isFocus ? " (mục tiêu trọng tâm *)" : ""}: KPI ${this.fmt(kpiTotal)}%`);
      }

      return {
        idx, stt: String(t.customStt || (idx + 1)), t, e: {},
        m: { slPct, clPct, tdPct, kpiTotal, score: selfSc },
        selfSc, deptSc, prinSc,
        slTxt, clTxt, tdTxt, fSl: "", fCl: "", fTd: "",
        locStr
      };
    });

    const pFirst = perPeriods[0].pObj;
    const pLast = perPeriods[perPeriods.length - 1].pObj;
    const qTagFirst = pFirst.id.split("_")[0];
    const qTagLast = pLast.id.split("_")[0];
    const rangeLabel = pFirst.id === pLast.id
      ? `Cộng dồn ${pFirst.label}`
      : `Cộng dồn từ ${pFirst.quarter} (${pFirst.label.split(":")[1]?.trim() || ""}) đến ${pLast.quarter} (${pLast.label.split(":")[1]?.trim() || ""})`;

    return {
      tasks,
      signers,
      cc: mergedCC,
      b,
      an: {
        rows, byAxisSelf, byAxisDept, byAxisPrin, axisMax, axisTasks, axisResults,
        totalCol8, totalB, totalBDept, totalBPrin,
        exceedCount, totalTasks: tasks.length, focusAllOk, hasAnyEntry: withData.length > 0, unachievedList
      },
      perPeriods,
      usedPeriods,
      totalWeight,
      rangeLabel,
      shortRangeTag: `${qTagFirst}_${qTagLast}`,
      includedLabel: usedPeriods.map(p => `${p.pObj.quarter} (×${p.weight})`).join(" + "),
      deptApproved: mergedCC.deptApproved,
      principalApproved: mergedCC.principalApproved
    };
  },

  /* =========================================================
     CÁC HÀM DỰNG THÀNH PHẦN DOCX CHUẨN MẪU HÀNH CHÍNH (TRANG NGANG)
  ========================================================= */
  dxTools() {
    const D = window.docx;
    const noneB = { style: D.BorderStyle.NONE, size: 0, color: "FFFFFF" };
    const singleB = { style: D.BorderStyle.SINGLE, size: 4, color: this.C.border };
    const noBorders = { top: noneB, bottom: noneB, left: noneB, right: noneB };
    const cellBorders = { top: singleB, bottom: singleB, left: singleB, right: singleB };

    const run = (text, o = {}) => new D.TextRun({
      text: String(text ?? "").replace(/\r?\n/g, " "),
      font: this.FONT,
      size: o.size || 20,
      bold: Boolean(o.bold),
      italics: Boolean(o.italic),
      color: o.color || this.C.black
    });

    const para = (childrenOrText, o = {}) => {
      let children = [];
      if (typeof childrenOrText === "string") {
        children = [run(childrenOrText, o)];
      } else if (Array.isArray(childrenOrText)) {
        children = childrenOrText.map(c => (typeof c === "string" ? run(c, o) : c));
      }
      return new D.Paragraph({
        alignment: o.align || D.AlignmentType.LEFT,
        spacing: { before: o.before ?? 20, after: o.after ?? 25, line: o.line ?? 250 },
        keepNext: Boolean(o.keepNext),
        children
      });
    };

    const cell = (content, widthDxa, o = {}) => {
      let children = [];
      if (Array.isArray(content) && content.length && typeof content[0] === "object" && content[0] !== null && !(content[0] instanceof D.TextRun)) {
        children = content;
      } else if (Array.isArray(content)) {
        children = [para(content, { align: o.align, size: o.size || 19, bold: o.bold, italic: o.italic, color: o.color, before: 15, after: 15 })];
      } else {
        const lines = String(content ?? "").split(/\r?\n/);
        children = lines.map(ln => para(ln, { align: o.align, size: o.size || 19, bold: o.bold, italic: o.italic, color: o.color, before: 15, after: 15 }));
      }
      return new D.TableCell({
        width: { size: widthDxa, type: D.WidthType.DXA },
        columnSpan: o.colSpan,
        rowSpan: o.rowSpan,
        verticalAlign: o.vAlign || D.VerticalAlign.TOP,
        borders: o.noBorder ? noBorders : cellBorders,
        shading: o.fill ? { type: D.ShadingType.CLEAR, fill: o.fill, color: "auto" } : undefined,
        margins: o.margins || { top: 45, bottom: 45, left: 75, right: 75 },
        children
      });
    };

    const makeTable = (colWidths, rows, totalW = null) => new D.Table({
      width: { size: totalW || colWidths.reduce((a, b) => a + b, 0), type: D.WidthType.DXA },
      columnWidths: colWidths,
      rows
    });

    const headerBlock = (formLabel, totalW) => {
      const w1 = Math.round(totalW * 0.45);
      const w2 = totalW - w1;
      const out = [
        makeTable([w1, w2], [
          new D.TableRow({
            cantSplit: true,
            children: [
              cell([
                para("SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH NINH BÌNH", { align: D.AlignmentType.CENTER, bold: true, size: 22, before: 0, after: 10 }),
                para("TRƯỜNG THPT YÊN KHÁNH B", { align: D.AlignmentType.CENTER, bold: true, size: 22, before: 0, after: 10 }),
                para("________________________", { align: D.AlignmentType.CENTER, size: 18, before: 0, after: 20 })
              ], w1, { noBorder: true, margins: { top: 0, bottom: 0, left: 20, right: 20 } }),
              cell([
                para("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", { align: D.AlignmentType.CENTER, bold: true, size: 22, before: 0, after: 10 }),
                para("Độc lập - Tự do - Hạnh phúc", { align: D.AlignmentType.CENTER, bold: true, size: 22, before: 0, after: 10 }),
                para("________________________", { align: D.AlignmentType.CENTER, size: 18, before: 0, after: 20 })
              ], w2, { noBorder: true, margins: { top: 0, bottom: 0, left: 20, right: 20 } })
            ]
          })
        ], totalW)
      ];
      if (formLabel) {
        out.push(para(formLabel, { align: D.AlignmentType.RIGHT, italic: true, size: 21, before: 30, after: 20 }));
      }
      return out;
    };

    const userInfoBlock = (user, deptName, extraLabel = "", extraVal = "") => {
      const jobText = user.jobTitle || "Giáo viên";
      const birth = user.birthYear || "....";
      const deg = user.degree || "ĐH/ThS";
      const hsl = user.hsl || "....";
      const emu = user.emulation || "LĐTT";
      const assign = user.assignmentNote || `Thực hiện nhiệm vụ ${jobText} tại tổ ${deptName} theo phân công của nhà trường.`;

      const line1 = [
        run(`Họ và tên: ${user.fullName}`, { size: 21 }),
        run(`   Tổ: ${deptName}`, { size: 21 }),
        run(`   Năm sinh: ${birth} | Trình độ: ${deg} | HSL: ${hsl}`, { size: 21 })
      ];
      const line2 = [
        run(`Vị trí việc làm: ${jobText} (${user.permissionLabel || user.role})`, { size: 21 }),
        run(`   Đăng ký thi đua: ${emu}`, { size: 21 })
      ];
      const line3 = [
        run(`Năm công tác: ${window.APP_CONFIG.SCHOOL_YEAR}`, { size: 21 })
      ];
      if (extraLabel) {
        line3.push(run(`   ${extraLabel}: ${extraVal}`, { size: 21 }));
      }
      line3.push(run(`   Căn cứ phân công: ${assign}`, { size: 21 }));

      return [
        para(line1, { before: 20, after: 15 }),
        para(line2, { before: 15, after: 15 }),
        para(line3, { before: 15, after: 70 })
      ];
    };

    const sigTable = (totalW, cols) => {
      const n = cols.length;
      const baseW = Math.floor(totalW / n);
      const widths = cols.map((_, idx) => (idx === n - 1 ? totalW - baseW * (n - 1) : baseW));
      return makeTable(widths, [
        new D.TableRow({
          cantSplit: true,
          children: cols.map((c, idx) => cell([
            para(c.dateLine || "Yên Khánh, ngày … tháng … năm 2027", { align: D.AlignmentType.CENTER, italic: true, size: 21, before: 60, after: 15 }),
            para(c.role, { align: D.AlignmentType.CENTER, bold: true, size: 21, before: 10, after: 10 }),
            ...(c.sub ? [para(c.sub, { align: D.AlignmentType.CENTER, bold: true, size: 20, before: 0, after: 10 })] : []),
            para("(Ký, ghi rõ họ tên)", { align: D.AlignmentType.CENTER, italic: true, size: 20, before: 0, after: 750 }),
            para(c.name, { align: D.AlignmentType.CENTER, bold: true, size: 22, before: 40, after: 20 })
          ], widths[idx], { noBorder: true, margins: { top: 40, bottom: 20, left: 40, right: 40 } }))
        })
      ], totalW);
    };

    const makeLandscapeDoc = (children) => new D.Document({
      styles: { default: { document: { run: { font: this.FONT, size: 21, color: this.C.black } } } },
      sections: [{
        properties: {
          page: {
            size: { orientation: D.PageOrientation.LANDSCAPE, width: 11906, height: 16838 },
            margin: { top: 680, right: 719, bottom: 680, left: 719 }
          }
        },
        children
      }]
    });

    return { D, run, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeLandscapeDoc };
  },

  /* =========================================================
     1. BIỂU MẪU 02 (PHỤ LỤC 5) — TRANG NGANG
  ========================================================= */
  async buildBM02Docx(u, opts = null) {
    const { D, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeLandscapeDoc } = this.dxTools();
    const tasks = await this.getLiveTasks(u.id);
    const { deptName, deptHeadName } = await this.getSigners(u);
    const timeLabel = opts?.cumulative
      ? (() => {
          const pids = this.getCumulativePids(opts.endPid);
          const p1 = this.getQuarterShortInfo(pids[0]);
          const p2 = this.getQuarterShortInfo(pids[pids.length - 1]);
          return `Từ ${p1.quarter} đến ${p2.quarter}`;
        })()
      : "Cả năm / Quý ……";

    const W = 15400;
    const widths = [550, 1250, 3100, 2250, 2200, 2100, 1250, 900, 1800];
    let totalPts = 0;

    const headerRow = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: [
        "STT", "Trục / mã sản phẩm", "Nhiệm vụ", "Sản phẩm đầu ra",
        "Số lượng, đơn vị tính", "Yêu cầu chất lượng và mục tiêu",
        "Thời hạn / mốc tiến độ", "Điểm giao", "Minh chứng / nơi lưu"
      ].map((t, i) => cell(t, widths[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 19 }))
    });

    const dataRows = tasks.map((t, i) => {
      const pts = Number(t.points || 0);
      totalPts = window.KPICalculator.round2(totalPts + pts);
      const qpParts = String(t.qualityProgress || "").split("|");
      const qualReq = qpParts[0]?.trim() || "Đạt yêu cầu chuyên môn";
      const timeline = qpParts[1]?.trim() || "Theo lịch năm/quý";
      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(String(t.customStt || (i + 1)), widths[0], { align: D.AlignmentType.CENTER }),
          cell(`${t.axis} / ${t.code}${t.isFocus ? " (*)" : ""}`, widths[1], { align: D.AlignmentType.CENTER }),
          cell(t.task, widths[2]),
          cell(t.output, widths[3]),
          cell(t.qtyUnit, widths[4]),
          cell(qualReq, widths[5]),
          cell(timeline, widths[6], { align: D.AlignmentType.CENTER }),
          cell(this.fmt(pts), widths[7], { align: D.AlignmentType.CENTER }),
          cell(t.storageNote || "Hồ sơ cá nhân / tổ", widths[8])
        ]
      });
    });

    const sumRow = new D.TableRow({
      cantSplit: true,
      children: [
        cell("Tổng điểm giao (T1=25; T2=10; T3=10; T4=10; T5=8; T6=7)", widths.slice(0, 7).reduce((a, b) => a + b, 0), {
          colSpan: 7, align: D.AlignmentType.RIGHT, bold: true, fill: this.C.subgrpFill
        }),
        cell(this.fmt(totalPts), widths[7], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.subgrpFill }),
        cell("", widths[8], { fill: this.C.subgrpFill })
      ]
    });

    const children = [
      ...headerBlock("Biểu mẫu 02 (Phụ lục 5)", W),
      para("DANH MỤC SẢN PHẨM, CÔNG VIỆC GIAO CHO VIÊN CHỨC", { align: D.AlignmentType.CENTER, bold: true, size: 26, before: 60, after: 70 }),
      ...userInfoBlock(u, deptName, "Kỳ/thời gian theo dõi", timeLabel),
      makeTable(widths, [headerRow, ...dataRows, sumRow], W),
      para("Đánh dấu (*) ở cột Trục / mã sản phẩm đối với công việc là mục tiêu trọng tâm của quý (khoản 2 Điều 19 Quy chế). Điều chỉnh (nếu có): Không.", { italic: true, size: 20, before: 70, after: 70 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm 2026", role: "VIÊN CHỨC ĐƯỢC GIAO NHIỆM VỤ", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2026", role: "NGƯỜI CÓ THẨM QUYỀN GIAO NHIỆM VỤ", name: deptHeadName }
      ])
    ];
    return makeLandscapeDoc(children);
  },

  /* =========================================================
     2. BIỂU MẪU 03 (PHỤ LỤC 5) — TRANG NGANG
  ========================================================= */
  async buildBM03Docx(u, pid, opts = null) {
    const { D, run, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeLandscapeDoc } = this.dxTools();

    let an, ccSum, pLabel, signers, deptApproved, principalApproved;
    if (opts?.cumulative) {
      const snap = opts.snapshot || await this.buildCumulativeSnapshot(u, opts.endPid, opts.onlyWithData);
      an = snap.an;
      ccSum = snap.b;
      signers = snap.signers;
      deptApproved = snap.deptApproved;
      principalApproved = snap.principalApproved;
      pLabel = `${snap.rangeLabel} [${snap.includedLabel}]`;
    } else {
      pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === pid)?.label || pid;
      const [tasks, kpiData, cc, adminHints, sg] = await Promise.all([
        this.getLiveTasks(u.id),
        this.getLivePeriodKPI(u.id, pid),
        this.getLiveCommonCriteria(u.id, pid),
        window.DataService.getKpiHints(),
        this.getSigners(u)
      ]);
      an = this.analyzeKpiRows(tasks, kpiData.entries || {}, adminHints);
      ccSum = this.extractCommonBreakdown(cc);
      signers = sg;
      deptApproved = kpiData.deptApproved;
      principalApproved = kpiData.principalApproved;
    }

    const aScore = principalApproved ? ccSum.totalA.prin : (deptApproved ? ccSum.totalA.dept : ccSum.totalA.self);
    const bScore = principalApproved ? an.totalBPrin : (deptApproved ? an.totalBDept : an.totalB);
    const totalPeriod = window.KPICalculator.round2(aScore + bScore);
    const avgKpiPct = an.totalCol8 > 0 ? (an.totalB / an.totalCol8) * 100 : 0;
    const activeAxis = principalApproved ? an.byAxisPrin : (deptApproved ? an.byAxisDept : an.byAxisSelf);

    const W = 15400;
    const widths = [500, 1050, 2850, 3550, 800, 800, 800, 800, 850, 1500, 1900];

    const headerRow = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: [
        "STT", "Trục / mã", "Chỉ tiêu và mốc được giao", "Kết quả thực tế, ngày hoàn thành",
        "Điểm giao", "SL (%)", "CL (%)", "TĐ (%)", "KPI (%)", "Điểm đạt", "Minh chứng / căn cứ chấm"
      ].map((t, i) => cell(t, widths[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }))
    });

    const dataRows = an.rows.map(r => {
      const targetParas = [para(r.t.task, { size: 18, before: 10, after: 15 })];
      if (r.t.qtyUnit) targetParas.push(para(`— ${r.t.qtyUnit}`, { size: 17, before: 10, after: 10 }));
      if (r.t.qualityProgress) targetParas.push(para(`— ${r.t.qualityProgress}`, { size: 17, before: 10, after: 10 }));

      const actualParas = [
        para([run("SL: ", { bold: true, size: 18 }), run(r.slTxt, { size: 18 }), ...(r.fSl ? [run(` (${r.fSl})`, { italic: true, size: 17 })] : [])], { before: 10, after: 15 }),
        para([run("CL: ", { bold: true, size: 18 }), run(r.clTxt, { size: 18 }), ...(r.fCl ? [run(` (${r.fCl})`, { italic: true, size: 17 })] : [])], { before: 10, after: 15 }),
        para([run("TĐ: ", { bold: true, size: 18 }), run(r.tdTxt, { size: 18 }), ...(r.fTd ? [run(` (${r.fTd})`, { italic: true, size: 17 })] : [])], { before: 10, after: 10 })
      ];

      const scoreParas = [
        para(`Tự: ${this.fmt(r.selfSc)}`, { align: D.AlignmentType.CENTER, bold: true, size: 18, before: 10, after: 10 }),
        para(`Tổ: ${this.fmt(r.deptSc)} | HT: ${this.fmt(r.prinSc)}`, { align: D.AlignmentType.CENTER, size: 16, before: 10, after: 10 })
      ];

      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(r.stt, widths[0], { align: D.AlignmentType.CENTER, size: 18 }),
          cell(`${r.t.axis} / ${r.t.code}${r.t.isFocus ? " (*)" : ""}`, widths[1], { align: D.AlignmentType.CENTER, size: 18 }),
          cell(targetParas, widths[2]),
          cell(actualParas, widths[3]),
          cell(this.fmt(r.t.points), widths[4], { align: D.AlignmentType.CENTER, size: 18 }),
          cell(`${this.fmt(r.m.slPct)}%`, widths[5], { align: D.AlignmentType.CENTER, size: 18 }),
          cell(`${this.fmt(r.m.clPct)}%`, widths[6], { align: D.AlignmentType.CENTER, size: 18 }),
          cell(`${this.fmt(r.m.tdPct)}%`, widths[7], { align: D.AlignmentType.CENTER, size: 18 }),
          cell(`${this.fmt(r.m.kpiTotal)}%`, widths[8], { align: D.AlignmentType.CENTER, bold: true, size: 18 }),
          cell(scoreParas, widths[9]),
          cell(r.locStr, widths[10], { size: 18 })
        ]
      });
    });

    const sumRow = new D.TableRow({
      cantSplit: true,
      children: [
        cell("Tổng điểm giao & điểm đạt phần B trong kỳ", widths.slice(0, 4).reduce((a, b) => a + b, 0), {
          colSpan: 4, align: D.AlignmentType.CENTER, bold: true, fill: this.C.subgrpFill, size: 19
        }),
        cell(this.fmt(an.totalCol8), widths[4], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.subgrpFill, size: 18 }),
        cell("—", widths[5], { align: D.AlignmentType.CENTER, fill: this.C.subgrpFill, size: 18 }),
        cell("—", widths[6], { align: D.AlignmentType.CENTER, fill: this.C.subgrpFill, size: 18 }),
        cell("—", widths[7], { align: D.AlignmentType.CENTER, fill: this.C.subgrpFill, size: 18 }),
        cell(`${this.fmt(avgKpiPct)}%`, widths[8], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.subgrpFill, size: 18 }),
        cell([
          para(`Tự: ${this.fmt(an.totalB)}`, { align: D.AlignmentType.CENTER, bold: true, size: 18, before: 10, after: 10 }),
          para(`Tổ: ${this.fmt(an.totalBDept)} | HT: ${this.fmt(an.totalBPrin)}`, { align: D.AlignmentType.CENTER, size: 16, before: 10, after: 10 })
        ], widths[9], { fill: this.C.subgrpFill }),
        cell("", widths[10], { fill: this.C.subgrpFill })
      ]
    });

    const axW = [3400, 2000, 2000, 2000, 2000, 2000, 2000];
    const axisTable = makeTable(axW, [
      new D.TableRow({
        cantSplit: true,
        children: ["Nội dung", "T1 / 25", "T2 / 10", "T3 / 10", "T4 / 10", "T5 / 8", "T6 / 7"]
          .map((t, i) => cell(t, axW[i], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.headerFill, size: 19 }))
      }),
      new D.TableRow({
        cantSplit: true,
        children: [
          cell("Điểm đạt theo trục", axW[0], { bold: true, size: 19 }),
          ...["T1", "T2", "T3", "T4", "T5", "T6"].map((id, idx) =>
            cell(this.fmt(activeAxis[id]), axW[idx + 1], { align: D.AlignmentType.CENTER, bold: true, size: 19 })
          )
        ]
      })
    ], W);

    const children = [
      ...headerBlock("Biểu mẫu 03 (Phụ lục 5)", W),
      para(opts?.cumulative ? "BẢNG THEO DÕI VÀ TÍNH ĐIỂM KẾT QUẢ CỘNG DỒN" : "BẢNG THEO DÕI VÀ TÍNH ĐIỂM KẾT QUẢ QUÝ", { align: D.AlignmentType.CENTER, bold: true, size: 26, before: 60, after: 70 }),
      ...userInfoBlock(u, signers.deptName, "Quý hoặc thời gian theo dõi", pLabel),
      makeTable(widths, [headerRow, ...dataRows, sumRow], W),
      para("KPI (%) = SL × 20% + CL × 65% + TĐ × 15%; điểm công việc = điểm giao × KPI ÷ 100. Vượt: 100%; đạt: 90%; chưa đạt: 90% × tỷ lệ đáp ứng. Làm tròn điểm từng dòng đến 02 chữ số thập phân.", { italic: true, size: 19, before: 60, after: 60 }),
      para("Tổng hợp kỳ theo dõi", { bold: true, size: 22, before: 80, after: 40, keepNext: true }),
      axisTable,
      para([
        run("Tiêu chí chung (A): ", { bold: true, size: 21 }), run(`${this.fmt(aScore)}/30.   `, { size: 21 }),
        run("Kết quả nhiệm vụ (B): ", { bold: true, size: 21 }), run(`${this.fmt(bScore)}/70.   `, { size: 21 }),
        run("Tổng điểm kỳ (A+B): ", { bold: true, size: 21 }), run(`${this.fmt(totalPeriod)}/100.   `, { bold: true, size: 21 }),
        run("Số lượt vượt mục tiêu: ", { bold: true, size: 21 }), run(`${an.exceedCount}/${an.totalTasks}.`, { size: 21 })
      ], { before: 80, after: 30 }),
      para([
        run("Việc chưa đạt (ghi rõ công việc là mục tiêu trọng tâm (*) nếu có), lý do, nội dung cần khắc phục: ", { size: 20 }),
        run(an.unachievedList.length ? an.unachievedList.join("; ") : "Không có nhiệm vụ chưa đạt.", { size: 20 })
      ], { before: 20, after: 60 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm …", role: "VIÊN CHỨC TỰ THEO DÕI", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm …", role: "NGƯỜI THEO DÕI, ĐÁNH GIÁ", name: signers.deptHeadName }
      ])
    ];
    return makeLandscapeDoc(children);
  },

  /* =========================================================
     3. BIỂU MẪU 07 (PHỤ LỤC 5) — TRANG NGANG
  ========================================================= */
  async buildBM07Docx(u, pid, opts = null) {
    const { D, run, para, cell, makeTable, headerBlock, sigTable, makeLandscapeDoc } = this.dxTools();

    let cc, signers, b, pLabel;
    if (opts?.cumulative) {
      const snap = opts.snapshot || await this.buildCumulativeSnapshot(u, opts.endPid, opts.onlyWithData);
      cc = snap.cc;
      signers = snap.signers;
      b = snap.b;
      pLabel = `${snap.rangeLabel} [${snap.includedLabel}]`;
    } else {
      const [cData, sg] = await Promise.all([
        this.getLiveCommonCriteria(u.id, pid),
        this.getSigners(u)
      ]);
      cc = cData;
      signers = sg;
      b = this.extractCommonBreakdown(cc);
      pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === pid)?.label || pid;
    }

    const W = 15400;
    const outerW = [7550, 300, 7550];
    const innerW = [650, 3000, 925, 925, 925, 925];

    const mkHead = () => new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: ["Mã", "Tiêu chí (ghi tóm tắt)", "Tối đa", "Tự chấm", "Tổ", "Hiệu trưởng"]
        .map((t, i) => cell(t, innerW[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }))
    });

    const mkRow = (it) => new D.TableRow({
      cantSplit: true,
      children: [
        cell(it.code, innerW[0], { align: D.AlignmentType.CENTER, bold: true, size: 18 }),
        cell(this.SHORT_CC_TITLES[it.code] || it.title, innerW[1], { size: 18 }),
        cell(this.fmt(it.max), innerW[2], { align: D.AlignmentType.CENTER, size: 18 }),
        cell(this.fmt(b.val("self", it.code, it.max)), innerW[3], { align: D.AlignmentType.CENTER, size: 18 }),
        cell(this.fmt(b.val("dept", it.code, it.max)), innerW[4], { align: D.AlignmentType.CENTER, size: 18 }),
        cell(this.fmt(b.val("principal", it.code, it.max)), innerW[5], { align: D.AlignmentType.CENTER, size: 18 })
      ]
    });

    const mkGrp = (code, label, maxV, grp) => new D.TableRow({
      cantSplit: true,
      children: [
        cell(code, innerW[0], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 18 }),
        cell(label, innerW[1], { bold: true, fill: this.C.sumFill, size: 18 }),
        cell(this.fmt(maxV), innerW[2], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 18 }),
        cell(this.fmt(grp.self), innerW[3], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 18 }),
        cell(this.fmt(grp.dept), innerW[4], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 18 }),
        cell(this.fmt(grp.prin), innerW[5], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 18 })
      ]
    });

    const a1Items = window.CommonCriteria.ITEMS.filter(i => i.group === "A1");
    const a2Items = window.CommonCriteria.ITEMS.filter(i => i.group === "A2");
    const a3Items = window.CommonCriteria.ITEMS.filter(i => i.group === "A3");

    const leftTbl = makeTable(innerW, [mkHead(), ...a1Items.map(mkRow), mkGrp("A1", "Cộng nhóm 1", 10, b.A1)], 7350);
    const rightTbl = makeTable(innerW, [mkHead(), ...a2Items.map(mkRow), mkGrp("A2", "Cộng nhóm 2", 15, b.A2), ...a3Items.map(mkRow), mkGrp("A3", "Cộng nhóm 3", 5, b.A3)], 7350);

    const sideBySide = makeTable(outerW, [
      new D.TableRow({
        children: [
          cell([leftTbl], outerW[0], { noBorder: true, margins: { top: 0, bottom: 0, left: 0, right: 0 } }),
          cell("", outerW[1], { noBorder: true, margins: { top: 0, bottom: 0, left: 0, right: 0 } }),
          cell([rightTbl], outerW[2], { noBorder: true, margins: { top: 0, bottom: 0, left: 0, right: 0 } })
        ]
      })
    ], W);

    const children = [
      ...headerBlock("Biểu mẫu 07 (Phụ lục 5)", W),
      para("BẢNG CHẤM CHI TIẾT TIÊU CHÍ CHUNG CỦA VIÊN CHỨC", { align: D.AlignmentType.CENTER, bold: true, size: 26, before: 60, after: 30 }),
      para(`Họ và tên: ${u.fullName}   Tổ: ${signers.deptName}   Vị trí việc làm: ${u.jobTitle || "Giáo viên"}   Quý/năm học: ${pLabel} / ${window.APP_CONFIG.SCHOOL_YEAR}`, { before: 10, after: 20, size: 21 }),
      para("Đối chiếu Phụ lục 2 Quy chế đánh giá (A1: Đạt đầy đủ=1,0; Có hạn chế=0,5; Vi phạm=0 | A2, A3: Tốt/Khá/Đạt/Chưa đạt). Với Tổ trưởng: không ghi cột Tổ.", { italic: true, size: 19, before: 10, after: 60 }),
      sideBySide,
      para([
        run("Căn cứ giải trình khi chấm dưới mức cao nhất: ", { size: 20 }),
        run(cc.reason || "Thực hiện đầy đủ các tiêu chí chung theo quy định.", { size: 20 })
      ], { before: 80, after: 25 }),
      para([
        run("Cộng A1 + A2 + A3 = ", { bold: true, size: 21 }),
        run(`Tự chấm: ${this.fmt(b.totalA.self)} / 30,00 điểm  |  Tổ: ${this.fmt(b.totalA.dept)} / 30,00 điểm  |  Hiệu trưởng: ${this.fmt(b.totalA.prin)} / 30,00 điểm`, { bold: true, size: 21 }),
        run("; chuyển điểm nhóm và tổng điểm A vào Biểu mẫu 01, Biểu mẫu 03, Biểu mẫu 04.", { size: 20 })
      ], { before: 20, after: 60 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm …", role: "NGƯỜI LẬP BẢNG", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm …", role: "NGƯỜI XÁC NHẬN", name: signers.deptHeadName }
      ])
    ];
    return makeLandscapeDoc(children);
  },

  /* =========================================================
     4. BIỂU MẪU 04 (PHỤ LỤC 5) — TRANG NGANG
  ========================================================= */
  async buildBM04Docx(u, opts = null) {
    const { D, run, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeLandscapeDoc } = this.dxTools();
    const [tasks, signers] = await Promise.all([
      this.getLiveTasks(u.id),
      this.getSigners(u)
    ]);

    const trackIds = opts?.cumulative
      ? this.getCumulativePids(opts.endPid)
      : this.ORDERED_QUARTERS;

    const pMap = {};
    const qRanks = {};

    for (const pid of this.ORDERED_QUARTERS) {
      const kpi = await this.getLivePeriodKPI(u.id, pid);
      const cc = await this.getLiveCommonCriteria(u.id, pid);
      const an = this.analyzeKpiRows(tasks, kpi.entries || {});
      const ccSum = this.extractCommonBreakdown(cc);

      const hasCc = Object.keys(cc.self || {}).length > 0 || Object.keys(cc.dept || {}).length > 0 || Object.keys(cc.principal || {}).length > 0 || cc.deptApproved || cc.principalApproved;
      const hasData = an.hasAnyEntry || hasCc;

      const aVal = hasData ? (kpi.principalApproved ? ccSum.totalA.prin : (kpi.deptApproved ? ccSum.totalA.dept : ccSum.totalA.self)) : 0;
      const a1Val = hasData ? (kpi.principalApproved ? ccSum.A1.prin : (kpi.deptApproved ? ccSum.A1.dept : ccSum.A1.self)) : 0;
      const bVal = hasData ? (kpi.principalApproved ? an.totalBPrin : (kpi.deptApproved ? an.totalBDept : an.totalB)) : 0;
      const totVal = window.KPICalculator.round2(aVal + bVal);
      const exceedPct = an.totalTasks ? (an.exceedCount / an.totalTasks) * 100 : 0;

      const rankStr = hasData
        ? window.KPICalculator.classifyRank({ total: totVal, A: aVal, A1Score: a1Val, focusCompleted: an.focusAllOk, exceedPct, hasFailedQuarter: totVal < 50 })
        : "Chưa đánh giá";

      const proof = kpi.principalApproved
        ? `HT đã duyệt (${kpi.principalApprovedBy || signers.principalName})`
        : kpi.deptApproved
          ? `Tổ đã duyệt (${kpi.deptApprovedBy || signers.deptHeadName})`
          : hasData
            ? "Phiếu chấm tự đánh giá trên hệ thống"
            : "Chưa nhập số liệu kỳ này";

      pMap[pid] = { A: aVal, B: bVal, total: totVal, hasData, proof, rankStr };
      qRanks[pid] = rankStr;
    }

    const q1 = pMap["Q1_T9_10_11_2026"];
    const q2 = pMap["Q2_T12_2026_02_2027"];
    const q3 = pMap["Q3_T3_5_2027"];
    const q4 = pMap["Q4_T6_2027"];

    const allMonthRows = [
      { pid: "Q1_T9_10_11_2026", label: "Quý I: Tháng 9, 10, 11/2026 (đánh giá gộp 03 tháng)", d: q1, note: "Điểm gộp tính cho 03 tháng (khoản 6 Điều 22)" },
      { pid: "Q2_T12_2026_02_2027", label: "Tháng 12/2026 (Quý II)", d: q2, note: "Tính theo kết quả đánh giá gộp Quý II" },
      { pid: "Q2_T12_2026_02_2027", label: "Tháng 01/2027 (Quý II)", d: q2, note: "Tính theo kết quả đánh giá gộp Quý II" },
      { pid: "Q2_T12_2026_02_2027", label: "Tháng 02/2027 (Quý II)", d: q2, note: "Tính theo kết quả đánh giá gộp Quý II" },
      { pid: "Q3_T3_5_2027", label: "Tháng 03/2027 (Quý III)", d: q3, note: "Tính theo kết quả đánh giá gộp Quý III" },
      { pid: "Q3_T3_5_2027", label: "Tháng 04/2027 (Quý III)", d: q3, note: "Tính theo kết quả đánh giá gộp Quý III" },
      { pid: "Q3_T3_5_2027", label: "Tháng 05/2027 (Quý III)", d: q3, note: "Tính theo kết quả đánh giá gộp Quý III" },
      { pid: "Q4_T6_2027", label: "Tháng 06/2027 (Quý IV)", d: q4, note: "Tháng cuối năm học 2026–2027" }
    ];

    const visibleMonthRows = allMonthRows
      .filter(r => trackIds.includes(r.pid))
      .map((r, i) => ({ ...r, stt: i + 1 }));

    const W = 15400;
    const widths = [650, 3950, 1200, 1200, 1300, 3550, 3550];

    const headerRow = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: ["STT", "Tháng / Quý", "A / 30", "B / 70", "Tổng / 100", "Căn cứ xác nhận kỳ", "Ghi chú về thời gian công tác / kết quả"]
        .map((t, i) => cell(t, widths[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 19 }))
    });

    const dataRows = visibleMonthRows.map(r => new D.TableRow({
      cantSplit: true,
      children: [
        cell(String(r.stt), widths[0], { align: D.AlignmentType.CENTER }),
        cell(r.label, widths[1]),
        cell(this.fmt(r.d.A), widths[2], { align: D.AlignmentType.CENTER }),
        cell(this.fmt(r.d.B), widths[3], { align: D.AlignmentType.CENTER }),
        cell(this.fmt(r.d.total), widths[4], { align: D.AlignmentType.CENTER }),
        cell(r.d.proof, widths[5]),
        cell(r.note, widths[6])
      ]
    }));

    const mkSummaryRow = (stt, lbl, a, b, tot, proof, note, fill) => new D.TableRow({
      cantSplit: true,
      children: [
        cell(String(stt), widths[0], { align: D.AlignmentType.CENTER, bold: true, fill }),
        cell(lbl, widths[1], { bold: true, fill }),
        cell(this.fmt(a), widths[2], { align: D.AlignmentType.CENTER, bold: true, fill }),
        cell(this.fmt(b), widths[3], { align: D.AlignmentType.CENTER, bold: true, fill }),
        cell(this.fmt(tot), widths[4], { align: D.AlignmentType.CENTER, bold: true, fill }),
        cell(proof, widths[5], { bold: true, fill }),
        cell(note, widths[6], { bold: true, fill })
      ]
    });

    const summaryRows = [];
    let finalA = 0, finalB = 0, finalTot = 0, cycleText = "", summaryHeadline = "";

    if (opts?.cumulative) {
      const snap = opts.snapshot || await this.buildCumulativeSnapshot(u, opts.endPid, opts.onlyWithData);
      const aUse = snap.principalApproved ? snap.b.totalA.prin : (snap.deptApproved ? snap.b.totalA.dept : snap.b.totalA.self);
      const bUse = snap.principalApproved ? snap.an.totalBPrin : (snap.deptApproved ? snap.an.totalBDept : snap.an.totalB);
      finalA = aUse;
      finalB = bUse;
      finalTot = window.KPICalculator.round2(finalA + finalB);
      cycleText = `${snap.rangeLabel} (tổng hợp đến quý đang chọn)`;
      summaryHeadline = `Điểm cộng dồn (${snap.includedLabel}): A ${this.fmt(finalA)}/30; B ${this.fmt(finalB)}/70; Tổng ${this.fmt(finalTot)}/100.`;
      summaryRows.push(
        mkSummaryRow(
          visibleMonthRows.length + 1,
          `TỔNG HỢP CỘNG DỒN (${snap.rangeLabel})`,
          finalA, finalB, finalTot,
          `Bình quân trọng số (${snap.includedLabel})`,
          "Chuyển vào Biểu mẫu 01 & Phiếu xếp loại",
          this.C.sumFill
        )
      );
    } else {
      const yr = window.KPICalculator.summarizeYear(pMap);
      const hk1A = window.KPICalculator.round2((q1.A * 3 + q2.A * 1) / 4);
      const hk1B = window.KPICalculator.round2((q1.B * 3 + q2.B * 1) / 4);
      const hk1Tot = window.KPICalculator.round2(hk1A + hk1B);
      const hk2A = window.KPICalculator.round2((q2.A * 2 + q3.A * 3 + q4.A * 1) / 6);
      const hk2B = window.KPICalculator.round2((q2.B * 2 + q3.B * 3 + q4.B * 1) / 6);
      const hk2Tot = window.KPICalculator.round2(hk2A + hk2B);
      finalA = yr.year.A; finalB = yr.year.B; finalTot = yr.year.total;
      cycleText = "Quý (tổng hợp 10 tháng từ 09/2026 đến 06/2027)   Thời gian thực tế: 10 tháng";
      summaryHeadline = `Điểm năm học ${window.APP_CONFIG.SCHOOL_YEAR}: A ${this.fmt(finalA)}/30; B ${this.fmt(finalB)}/70; Tổng ${this.fmt(finalTot)}/100.`;
      summaryRows.push(
        mkSummaryRow(9, "Sơ kết Học kỳ I (Tháng 9–12/2026, chia 4)", hk1A, hk1B, hk1Tot, "Tổng hợp Quý I (×3) và Tháng 12", "Trung bình 4 tháng Học kỳ I", this.C.subgrpFill),
        mkSummaryRow(10, "Học kỳ II (Tháng 01–06/2027, chia 6)", hk2A, hk2B, hk2Tot, "Tổng hợp điểm Tháng 01–06/2027", "Trung bình 6 tháng Học kỳ II", this.C.subgrpFill),
        mkSummaryRow(11, "TỔNG HỢP ĐIỂM NĂM HỌC 2026–2027 (chia 10)", finalA, finalB, finalTot, "Tổng hợp 10 tháng năm học", "Chuyển vào Biểu mẫu 01 & Phiếu xếp loại", this.C.sumFill)
      );
    }

    const qRankSummary = trackIds.map(pid => `${this.getQuarterShortInfo(pid).quarter}: ${qRanks[pid]}`).join("; ");

    const children = [
      ...headerBlock("Biểu mẫu 04 (Phụ lục 5)", W),
      para(opts?.cumulative ? "BẢNG THEO DÕI ĐIỂM CÁC KỲ VÀ TỔNG HỢP CỘNG DỒN" : "BẢNG THEO DÕI ĐIỂM CÁC KỲ VÀ TỔNG HỢP NĂM", { align: D.AlignmentType.CENTER, bold: true, size: 26, before: 60, after: 70 }),
      ...userInfoBlock(u, signers.deptName, "Chu kỳ theo Quy chế", cycleText),
      makeTable(widths, [headerRow, ...dataRows, ...summaryRows], W),
      para([run(summaryHeadline, { bold: true, size: 21 })], { before: 80, after: 30 }),
      para([
        run("Mức đánh giá quý (khoản 7 Điều 22 Quy chế): ", { size: 20 }),
        run(`${qRankSummary}.`, { size: 20 })
      ], { before: 20, after: 60 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "NGƯỜI TỔNG HỢP", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "NGƯỜI XÁC NHẬN", name: signers.deptHeadName }
      ])
    ];
    return makeLandscapeDoc(children);
  },

  /* =========================================================
     5. BIỂU MẪU 01 (PHỤ LỤC 5) — TRANG NGANG
  ========================================================= */
  async buildBM01Docx(u, pid, opts = null) {
    const { D, run, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeLandscapeDoc } = this.dxTools();

    let an, b, pLabel, remarks, signers;
    if (opts?.cumulative) {
      const snap = opts.snapshot || await this.buildCumulativeSnapshot(u, opts.endPid, opts.onlyWithData);
      an = snap.an;
      b = snap.b;
      signers = snap.signers;
      pLabel = `${snap.rangeLabel} [${snap.includedLabel}]`;
      remarks = await window.DataService.getYearlyRemarks(u.id);
    } else {
      pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === pid)?.label || pid;
      const [tasks, kpiData, cc, rem, sg] = await Promise.all([
        this.getLiveTasks(u.id),
        this.getLivePeriodKPI(u.id, pid),
        this.getLiveCommonCriteria(u.id, pid),
        window.DataService.getYearlyRemarks(u.id),
        this.getSigners(u)
      ]);
      an = this.analyzeKpiRows(tasks, kpiData.entries || {});
      b = this.extractCommonBreakdown(cc);
      remarks = rem;
      signers = sg;
    }

    const totSelf = window.KPICalculator.round2(b.totalA.self + an.totalB);
    const totDept = window.KPICalculator.round2(b.totalA.dept + an.totalBDept);
    const totPrin = window.KPICalculator.round2(b.totalA.prin + an.totalBPrin);

    const exceedPct = an.totalTasks ? window.KPICalculator.round2((an.exceedCount / an.totalTasks) * 100) : 0;
    const cond1 = b.totalA.prin >= 27 && b.A1.prin >= 10;
    const cond2 = an.focusAllOk && an.totalTasks > 0;
    const cond3 = exceedPct >= 30;
    const cond4 = totPrin >= 50;

    const rankSelf = window.KPICalculator.classifyRank({ total: totSelf, A: b.totalA.self, A1Score: b.A1.self, focusCompleted: cond2, exceedPct, hasFailedQuarter: totSelf < 50 });
    const rankDept = window.KPICalculator.classifyRank({ total: totDept, A: b.totalA.dept, A1Score: b.A1.dept, focusCompleted: cond2, exceedPct, hasFailedQuarter: totDept < 50 });
    const rankPrin = window.KPICalculator.classifyRank({ total: totPrin, A: b.totalA.prin, A1Score: b.A1.prin, focusCompleted: cond2, exceedPct, hasFailedQuarter: totPrin < 50 });

    const chk = (ok) => (ok ? "☑" : "☐");
    const remarkTxt = [remarks.prinPros, remarks.deptPros, remarks.prinCons, remarks.deptCons].filter(Boolean).join("; ")
      || "Hoàn thành tốt các nhiệm vụ được giao theo kế hoạch năm học.";

    const W = 15400;
    const widths = [850, 5650, 1250, 1450, 1450, 1450, 3300];

    const headerRow = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: ["Mã", "Nội dung đánh giá", "Tối đa", "Tự chấm", "Tổ", "Hiệu trưởng", "Ghi chú / căn cứ"]
        .map((t, i) => cell(t, widths[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 19 }))
    });

    const mkR = (code, title, max, s, d, p, note, o = {}) => new D.TableRow({
      cantSplit: true,
      children: [
        cell(code, widths[0], { align: D.AlignmentType.CENTER, bold: o.bold, fill: o.fill }),
        cell(title, widths[1], { bold: o.bold, fill: o.fill }),
        cell(this.fmt(max), widths[2], { align: D.AlignmentType.CENTER, bold: o.bold, fill: o.fill }),
        cell(this.fmt(s), widths[3], { align: D.AlignmentType.CENTER, bold: o.bold, fill: o.fill }),
        cell(this.fmt(d), widths[4], { align: D.AlignmentType.CENTER, bold: o.bold, fill: o.fill }),
        cell(this.fmt(p), widths[5], { align: D.AlignmentType.CENTER, bold: o.bold, fill: o.fill }),
        cell(note, widths[6], { bold: o.bold, fill: o.fill })
      ]
    });

    const rows = [
      mkR("A1", "Phẩm chất chính trị, đạo đức, kỷ luật và kỷ cương", 10, b.A1.self, b.A1.dept, b.A1.prin, "Theo Biểu mẫu 07"),
      mkR("A2", "Năng lực, trách nhiệm, thái độ phục vụ và phối hợp", 15, b.A2.self, b.A2.dept, b.A2.prin, "Theo Biểu mẫu 07"),
      mkR("A3", "Đổi mới, sáng tạo và trách nhiệm vì lợi ích chung", 5, b.A3.self, b.A3.dept, b.A3.prin, "Theo Biểu mẫu 07"),
      mkR("A", "Tiêu chí chung (lấy từ Biểu mẫu 07)", 30, b.totalA.self, b.totalA.dept, b.totalA.prin, "Tổng hợp A1 + A2 + A3", { bold: true, fill: this.C.subgrpFill }),
      ...window.APP_CONFIG.AXES.map(ax =>
        mkR(ax.id, ax.name.slice(4), ax.maxPoints, an.byAxisSelf[ax.id], an.byAxisDept[ax.id], an.byAxisPrin[ax.id], `Theo Biểu mẫu 03 (giao ${this.fmt(an.axisMax[ax.id])}đ)`)
      ),
      mkR("B", "Kết quả thực hiện nhiệm vụ (lấy từ Biểu mẫu 03, 04)", 70, an.totalB, an.totalBDept, an.totalBPrin, "Tổng hợp T1 đến T6", { bold: true, fill: this.C.subgrpFill }),
      mkR("A+B", "TỔNG ĐIỂM", 100, totSelf, totDept, totPrin, `Đạt ${this.fmt(totPrin)}% tổng điểm`, { bold: true, fill: this.C.sumFill })
    ];

    const children = [
      ...headerBlock("Biểu mẫu 01 (Phụ lục 5)", W),
      para("PHIẾU TỔNG HỢP ĐIỂM ĐÁNH GIÁ VIÊN CHỨC", { align: D.AlignmentType.CENTER, bold: true, size: 26, before: 60, after: 70 }),
      ...userInfoBlock(u, signers.deptName, "Kỳ tổng hợp", pLabel),
      makeTable(widths, [headerRow, ...rows], W),
      para([
        run("Mức tự nhận: ", { bold: true, size: 21 }), run(`${rankSelf}   `, { size: 21 }),
        run("Mức đề xuất: ", { bold: true, size: 21 }), run(`${rankDept}   `, { size: 21 }),
        run("Mức được quyết định: ", { bold: true, size: 21 }), run(rankPrin, { bold: true, size: 21 })
      ], { before: 80, after: 30 }),
      para([
        run("Điều kiện xếp loại hoàn thành xuất sắc nhiệm vụ (khoản 6 Điều 23 Quy chế): ", { bold: true, size: 20 }),
        run(`[${chk(cond1)}] tiêu chí chung ở mức thực hiện tốt (A ≥ 27đ, A1 Đạt đầy đủ); `, { size: 20 }),
        run(`[${chk(cond2)}] hoàn thành 100% mục tiêu trọng tâm (*); `, { size: 20 }),
        run(`[${chk(cond3)}] từ 30% số lượt công việc vượt mục tiêu (${an.exceedCount}/${an.totalTasks} = ${this.fmt(exceedPct)}%); `, { size: 20 }),
        run(`[${chk(cond4)}] không có quý không hoàn thành nhiệm vụ.`, { size: 20 })
      ], { before: 20, after: 30 }),
      para([
        run("Nhận xét, nội dung cần khắc phục (nếu có): ", { size: 20 }),
        run(remarkTxt, { size: 20 })
      ], { before: 20, after: 60 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "VIÊN CHỨC TỰ ĐÁNH GIÁ", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "TỔ TRƯỞNG", name: signers.deptHeadName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "HIỆU TRƯỞNG", name: signers.principalName }
      ])
    ];
    return makeLandscapeDoc(children);
  },

  /* =========================================================
     6. PHIẾU XẾP LOẠI NĐ 233/2026/NĐ-CP — TRANG NGANG
  ========================================================= */
  async buildND233Docx(customUser = null, customPid = null, opts = null) {
    const { D, run, para, cell, makeTable, headerBlock, sigTable, makeLandscapeDoc } = this.dxTools();
    const user = customUser || window.App.targetUser;
    if (!user) return null;

    let an, b, cc, remarks, signers, periodSubText;
    if (opts?.cumulative) {
      const snap = opts.snapshot || await this.buildCumulativeSnapshot(user, opts.endPid, opts.onlyWithData);
      an = snap.an;
      b = snap.b;
      cc = snap.cc;
      signers = snap.signers;
      remarks = await window.DataService.getYearlyRemarks(user.id);
      periodSubText = `${snap.rangeLabel} (${snap.includedLabel})`;
    } else {
      const activePeriodId = customPid || this.getActivePeriodId();
      const pObj = this.getQuarterShortInfo(activePeriodId);
      periodSubText = `Năm học ${window.APP_CONFIG.SCHOOL_YEAR} — ${pObj.label}`;
      const [tasks, kpiData, cData, rem, adminHints, sg] = await Promise.all([
        this.getLiveTasks(user.id),
        this.getLivePeriodKPI(user.id, activePeriodId),
        this.getLiveCommonCriteria(user.id, activePeriodId),
        window.DataService.getYearlyRemarks(user.id),
        window.DataService.getKpiHints(),
        this.getSigners(user)
      ]);
      an = this.analyzeKpiRows(tasks, kpiData.entries || {}, adminHints);
      b = this.extractCommonBreakdown(cData);
      cc = cData;
      remarks = rem;
      signers = sg;
    }

    const totalSelf = window.KPICalculator.round2(b.totalA.self + an.totalB);
    const totalDept = window.KPICalculator.round2(b.totalA.dept + an.totalBDept);
    const totalPrin = window.KPICalculator.round2(b.totalA.prin + an.totalBPrin);

    const exceedPct = an.totalTasks ? (an.exceedCount / an.totalTasks) * 100 : 0;
    const focusOk = an.focusAllOk && an.totalTasks > 0;

    const rankSelf = window.KPICalculator.classifyRank({ total: totalSelf, A: b.totalA.self, A1Score: b.A1.self, focusCompleted: focusOk, exceedPct, hasFailedQuarter: totalSelf < 50 });
    const rankDept = window.KPICalculator.classifyRank({ total: totalDept, A: b.totalA.dept, A1Score: b.A1.dept, focusCompleted: focusOk, exceedPct, hasFailedQuarter: totalDept < 50 });
    const rankPrin = window.KPICalculator.classifyRank({ total: totalPrin, A: b.totalA.prin, A1Score: b.A1.prin, focusCompleted: focusOk, exceedPct, hasFailedQuarter: totalPrin < 50 });

    const ccMap = {};
    window.CommonCriteria.ITEMS.forEach(it => { ccMap[it.code] = it; });

    const W = 15400;
    const w1 = [750, 7450, 1250, 1300, 1300, 1400, 1950];

    const ccRow = (tt, text, code, note = "") => {
      const it = ccMap[code];
      const max = it ? it.max : 1.0;
      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(tt, w1[0], { align: D.AlignmentType.CENTER, size: 19 }),
          cell(text, w1[1], { size: 19 }),
          cell(this.fmt(max, 1), w1[2], { align: D.AlignmentType.CENTER, size: 19 }),
          cell(this.fmt(b.val("self", code, max), 1), w1[3], { align: D.AlignmentType.CENTER, size: 19 }),
          cell(this.fmt(b.val("dept", code, max), 1), w1[4], { align: D.AlignmentType.CENTER, size: 19 }),
          cell(this.fmt(b.val("principal", code, max), 1), w1[5], { align: D.AlignmentType.CENTER, size: 19 }),
          cell(note, w1[6], { size: 19 })
        ]
      });
    };

    const ccGrp = (tt, text, maxV, grpObj, note = "", fill = this.C.subgrpFill) => new D.TableRow({
      cantSplit: true,
      children: [
        cell(tt, w1[0], { align: D.AlignmentType.CENTER, bold: true, size: 19, fill }),
        cell(text, w1[1], { bold: true, size: 19, fill }),
        cell(this.fmt(maxV, 1), w1[2], { align: D.AlignmentType.CENTER, bold: true, size: 19, fill }),
        cell(this.fmt(grpObj.self, 1), w1[3], { align: D.AlignmentType.CENTER, bold: true, size: 19, fill }),
        cell(this.fmt(grpObj.dept, 1), w1[4], { align: D.AlignmentType.CENTER, bold: true, size: 19, fill }),
        cell(this.fmt(grpObj.prin, 1), w1[5], { align: D.AlignmentType.CENTER, bold: true, size: 19, fill }),
        cell(note, w1[6], { bold: true, size: 19, fill })
      ]
    });

    const tbl1 = makeTable(w1, [
      new D.TableRow({
        tableHeader: true, cantSplit: true,
        children: ["TT", "Tiêu chí / Nội dung", "Điểm tối đa", "Tự đánh giá", "Điểm của tổ", "Điểm của Hiệu trưởng", "Ghi chú"]
          .map((t, i) => cell(t, w1[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 19 }))
      }),
      ccGrp("1", "Phẩm chất chính trị, phẩm chất đạo đức và ý thức kỷ luật, kỷ cương trong thực thi nhiệm vụ", 10.0, b.A1, "Cộng a–k"),
      ccRow("a)", "Chấp hành đường lối, chủ trương của Đảng, chính sách, pháp luật của Nhà nước và quy định của cơ quan, tổ chức, đơn vị", "1.a"),
      ccRow("b)", "Có lập trường chính trị vững vàng; giữ gìn phẩm chất đạo đức, lối sống lành mạnh; không có biểu hiện suy thoái về tư tưởng chính trị, đạo đức, lối sống", "1.b"),
      ccRow("c)", "Thực hiện đúng chuẩn mực đạo đức nghề nghiệp; trung thực, khách quan, công bằng trong thực hiện nhiệm vụ chuyên môn", "1.c"),
      ccRow("d)", "Không tham nhũng, tiêu cực, lãng phí; không lợi dụng vị trí công tác để vụ lợi; không để người thân, người quen lợi dụng vị trí công tác của mình để trục lợi", "1.d"),
      ccRow("đ)", "Có tinh thần đoàn kết, hợp tác trong công tác; tích cực tham gia các hoạt động tập thể, xây dựng môi trường làm việc chuyên nghiệp", "1.đ"),
      ccRow("e)", "Có tinh thần tự phê bình và phê bình; chủ động nhận diện hạn chế, khuyết điểm của bản thân và có biện pháp khắc phục", "1.e"),
      ccRow("g)", "Chấp hành sự phân công của tổ chức; thực hiện đầy đủ chức trách, nhiệm vụ được giao", "1.g"),
      ccRow("h)", "Thực hiện các quy định, quy chế, nội quy của cơ quan, tổ chức, đơn vị nơi công tác, phát huy trách nhiệm của cá nhân trong xây dựng tập thể cơ quan, tổ chức, đơn vị", "1.h"),
      ccRow("i)", "Thực hiện việc kê khai và công khai tài sản, thu nhập; cung cấp thông tin về tài sản, thu nhập trong các thành phần hồ sơ viên chức theo quy định", "1.i"),
      ccRow("k)", "Báo cáo đầy đủ, trung thực, cung cấp thông tin chính xác, khách quan về những nội dung liên quan đến việc thực hiện chức trách, nhiệm vụ được giao và hoạt động của cơ quan, tổ chức, đơn vị với cấp trên khi được yêu cầu.", "1.k"),
      ccGrp("2", "Năng lực chuyên môn, nghiệp vụ theo yêu cầu của vị trí việc làm; tinh thần trách nhiệm trong thực thi nhiệm vụ; thái độ phục vụ Nhân dân, doanh nghiệp; khả năng phối hợp trong công tác", 15.0, b.A2, "Cộng a–d"),
      ccGrp("a)", "Năng lực chuyên môn, nghiệp vụ theo yêu cầu của vị trí việc làm", 5.0, b.sub2a, "", undefined),
      ccRow("-", "Có kiến thức chuyên sâu, toàn diện về lĩnh vực công tác được phân công; hiểu biết đầy đủ về quy định pháp luật, quy trình nghiệp vụ có liên quan đến vị trí việc làm.", "2a.1"),
      ccRow("-", "Thường xuyên cập nhật kiến thức mới, có khả năng nghiên cứu, phân tích, tổng hợp và vận dụng sáng tạo vào công việc; đáp ứng yêu cầu đổi mới, cải cách hành chính.", "2a.2", "Ghi nhận theo minh chứng"),
      ccRow("-", "Có kỹ năng xử lý công việc độc lập, làm việc nhóm hiệu quả; sử dụng thành thạo công nghệ thông tin và các công cụ hỗ trợ phục vụ chuyên môn, nghiệp vụ.", "2a.3"),
      ccGrp("b)", "Khả năng đáp ứng yêu cầu thực thi nhiệm vụ được giao thường xuyên, đột xuất", 3.0, b.sub2b, "", undefined),
      ccRow("-", "Nhiệm vụ thường xuyên: Có khả năng vận dụng thành thạo kiến thức chuyên môn, nghiệp vụ để xử lý công việc chuyên môn theo kế hoạch định kỳ; duy trì ổn định chất lượng chuyên môn.", "2b.1"),
      ccRow("-", "Nhiệm vụ đột xuất: Chủ động đề xuất giải pháp, thực hiện hiệu quả các công việc phát sinh có tính chất chuyên môn cao; có khả năng phản ứng nhanh, chính xác với yêu cầu mới.", "2b.2"),
      ccGrp("c)", "Tinh thần trách nhiệm trong thực hiện nhiệm vụ", 3.0, b.sub2c, "", undefined),
      ccRow("-", "Có tinh thần trách nhiệm trong việc nghiên cứu, đề xuất, tham mưu nội dung chuyên môn; chủ động tiếp cận thông tin, kịp thời điều chỉnh cách làm để phù hợp với yêu cầu mới.", "2c.1"),
      ccRow("-", "Tích cực cập nhật, ứng dụng kiến thức, công nghệ mới trong công việc chuyên môn; có tinh thần cầu thị, phối hợp tốt trong các hoạt động liên quan đến chuyên môn.", "2c.2"),
      ccGrp("d)", "Thái độ phục vụ người sử dụng dịch vụ sự nghiệp công và các tổ chức, cá nhân có liên quan; khả năng phối hợp với đồng nghiệp", 4.0, b.sub2d, "", undefined),
      ccRow("-", "Có thái độ chuẩn mực, chuyên nghiệp trong cung cấp dịch vụ sự nghiệp công; bảo đảm công bằng, minh bạch, đúng quy định trong quá trình thực hiện nhiệm vụ.", "2d.1"),
      ccRow("-", "Có tinh thần hợp tác, phối hợp với đồng nghiệp và các đơn vị có liên quan trong thực hiện nhiệm vụ.", "2d.2"),
      ccGrp("3", "Năng lực đổi mới, sáng tạo; dám nghĩ, dám làm, dám chịu trách nhiệm vì lợi ích chung trong thực hiện nhiệm vụ", 5.0, b.A3, "Cộng a–c"),
      ccRow("a)", "Có sản phẩm, giải pháp đột phá, sáng tạo đem lại giá trị, hiệu quả thiết thực, tác động tích cực đến kết quả thực hiện nhiệm vụ của tổ chức, đơn vị;", "3.a"),
      ccRow("b)", "Có tinh thần chịu trách nhiệm trước kết quả công việc; chủ động nhận trách nhiệm khi có sai sót và có biện pháp khắc phục rõ ràng, cụ thể;", "3.b"),
      ccRow("c)", "Chủ động đưa ra quyết định trong phạm vi thẩm quyền, không né tránh; có tinh thần tiên phong trong thực hiện những nhiệm vụ mới.", "3.c"),
      ccGrp("", "Tổng (A)", 30.0, b.totalA, cc.reason || "Đạt tiêu chí chung", this.C.sumFill)
    ], W);

    const w2 = [550, 1700, 3250, 3300, 950, 750, 850, 750, 850, 750, 850, 850];
    const h2Row1 = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: [
        cell("TT", w2[0], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }),
        cell("Trục công việc", w2[1], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }),
        cell("Mục tiêu, nhiệm vụ đề ra (Mã SP)", w2[2], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }),
        cell("Kết quả, sản phẩm thực tế", w2[3], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }),
        cell("Điểm tối đa", w2[4], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }),
        cell("Tự chấm", w2[5] + w2[6], { colSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }),
        cell("Tổ (đơn vị cấu thành)", w2[7] + w2[8], { colSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }),
        cell("Hiệu trưởng", w2[9] + w2[10], { colSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 }),
        cell("Ghi chú", w2[11], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 18 })
      ]
    });
    const h2Row2 = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: ["KPI (%)", "Điểm đạt", "KPI (%)", "Điểm đạt", "KPI (%)", "Điểm đạt"]
        .map((t, i) => cell(t, w2[5 + i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.subgrpFill, size: 17 }))
    });

    const axisRows = window.APP_CONFIG.AXES.map((ax, i) => {
      const maxAx = an.axisMax[ax.id] || ax.maxPoints;
      const sSc = an.byAxisSelf[ax.id] || 0;
      const dSc = an.byAxisDept[ax.id] || 0;
      const pSc = an.byAxisPrin[ax.id] || 0;
      const sPct = maxAx > 0 ? (sSc / maxAx) * 100 : 0;
      const dPct = maxAx > 0 ? (dSc / maxAx) * 100 : 0;
      const pPct = maxAx > 0 ? (pSc / maxAx) * 100 : 0;
      const taskParas = (an.axisTasks[ax.id] || [ax.name]).map(ln => para(ln, { size: 17, before: 10, after: 10 }));
      const resParas = (an.axisResults[ax.id] || ["Thực hiện theo kế hoạch"]).map(ln => para(ln, { size: 17, before: 10, after: 10 }));

      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(String(i + 1), w2[0], { align: D.AlignmentType.CENTER, size: 18 }),
          cell(ax.name, w2[1], { size: 18 }),
          cell(taskParas, w2[2]),
          cell(resParas, w2[3]),
          cell(this.fmt(maxAx, 0), w2[4], { align: D.AlignmentType.CENTER, size: 18 }),
          cell(`${this.fmt(sPct)}%`, w2[5], { align: D.AlignmentType.CENTER, size: 17 }),
          cell(this.fmt(sSc), w2[6], { align: D.AlignmentType.CENTER, bold: true, size: 18 }),
          cell(`${this.fmt(dPct)}%`, w2[7], { align: D.AlignmentType.CENTER, size: 17 }),
          cell(this.fmt(dSc), w2[8], { align: D.AlignmentType.CENTER, bold: true, size: 18 }),
          cell(`${this.fmt(pPct)}%`, w2[9], { align: D.AlignmentType.CENTER, size: 17 }),
          cell(this.fmt(pSc), w2[10], { align: D.AlignmentType.CENTER, bold: true, size: 18 }),
          cell(`${an.axisTasks[ax.id].length} đầu việc`, w2[11], { size: 17 })
        ]
      });
    });

    const avgSelfB = an.totalCol8 > 0 ? (an.totalB / an.totalCol8) * 100 : 0;
    const avgDeptB = an.totalCol8 > 0 ? (an.totalBDept / an.totalCol8) * 100 : 0;
    const avgPrinB = an.totalCol8 > 0 ? (an.totalBPrin / an.totalCol8) * 100 : 0;

    const sumB233 = new D.TableRow({
      cantSplit: true,
      children: [
        cell("TỔNG (B)", w2.slice(0, 4).reduce((a, b) => a + b, 0), { colSpan: 4, align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 19 }),
        cell(this.fmt(an.totalCol8, 0), w2[4], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 18 }),
        cell(`${this.fmt(avgSelfB)}%`, w2[5], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 17 }),
        cell(this.fmt(an.totalB), w2[6], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 18 }),
        cell(`${this.fmt(avgDeptB)}%`, w2[7], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 17 }),
        cell(this.fmt(an.totalBDept), w2[8], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 18 }),
        cell(`${this.fmt(avgPrinB)}%`, w2[9], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 17 }),
        cell(this.fmt(an.totalBPrin), w2[10], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, size: 18 }),
        cell(`Vượt ${an.exceedCount}/${an.totalTasks}`, w2[11], { bold: true, fill: this.C.sumFill, size: 17 })
      ]
    });

    const w3 = [850, 5050, 1700, 4400, 3400];
    const tbl3 = makeTable(w3, [
      new D.TableRow({
        tableHeader: true, cantSplit: true,
        children: ["STT", "Nội dung", "Điểm", "Mức xếp loại chất lượng", "Ghi chú"]
          .map((t, i) => cell(t, w3[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, fill: this.C.headerFill, size: 19 }))
      }),
      new D.TableRow({
        cantSplit: true,
        children: [
          cell("1", w3[0], { align: D.AlignmentType.CENTER }),
          cell("Viên chức tự đánh giá", w3[1]),
          cell(this.fmt(totalSelf), w3[2], { align: D.AlignmentType.CENTER, bold: true }),
          cell(rankSelf, w3[3], { bold: true }),
          cell(`A: ${this.fmt(b.totalA.self)} | B: ${this.fmt(an.totalB)}`, w3[4])
        ]
      }),
      new D.TableRow({
        cantSplit: true,
        children: [
          cell("2", w3[0], { align: D.AlignmentType.CENTER }),
          cell(`${signers.deptName} (đơn vị cấu thành) đề xuất`, w3[1]),
          cell(this.fmt(totalDept), w3[2], { align: D.AlignmentType.CENTER, bold: true }),
          cell(rankDept, w3[3], { bold: true }),
          cell(`A: ${this.fmt(b.totalA.dept)} | B: ${this.fmt(an.totalBDept)}`, w3[4])
        ]
      }),
      new D.TableRow({
        cantSplit: true,
        children: [
          cell("3", w3[0], { align: D.AlignmentType.CENTER, fill: this.C.sumFill }),
          cell("Hiệu trưởng quyết định", w3[1], { bold: true, fill: this.C.sumFill }),
          cell(this.fmt(totalPrin), w3[2], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill }),
          cell(rankPrin, w3[3], { bold: true, fill: this.C.sumFill }),
          cell(`A: ${this.fmt(b.totalA.prin)} | B: ${this.fmt(an.totalBPrin)}`, w3[4], { bold: true, fill: this.C.sumFill })
        ]
      })
    ], W);

    const deptPros = remarks.deptPros || "Chấp hành tốt chủ trương, quy chế chuyên môn; hoàn thành đầy đủ nhiệm vụ giảng dạy và kiêm nhiệm được giao.";
    const deptCons = remarks.deptCons || "Không.";
    const prinPros = remarks.prinPros || "Có tinh thần trách nhiệm cao, phối hợp tốt với đồng nghiệp và tổ chuyên môn trong thực hiện nhiệm vụ năm học.";
    const prinCons = remarks.prinCons || "Không.";
    const handlePlan = (totalPrin < 50) ? "Thực hiện xem xét bố trí lại nhiệm vụ theo Điều 16 Nghị định 233/2026/NĐ-CP." : "Không có.";

    const children = [
      ...headerBlock("", W),
      para("PHIẾU XẾP LOẠI CHẤT LƯỢNG VIÊN CHỨC", { align: D.AlignmentType.CENTER, bold: true, size: 26, before: 60, after: 15 }),
      para(`(Theo mẫu Phụ lục II Nghị định số 233/2026/NĐ-CP) – ${periodSubText}`, { align: D.AlignmentType.CENTER, bold: true, size: 21, before: 10, after: 60 }),

      para(`Họ và tên: ${user.fullName};   Năm sinh: ${user.birthYear || "...."};   Hệ số lương: ${user.hsl || "...."}.`, { size: 21, before: 15, after: 15 }),
      para(`Đơn vị công tác: TRƯỜNG THPT YÊN KHÁNH B;   tổ: ${signers.deptName}.`, { size: 21, before: 15, after: 15 }),
      para(`Chức vụ, chức danh, vị trí việc làm: ${user.jobTitle || "Giáo viên"} (${user.permissionLabel || user.role}).`, { size: 21, before: 15, after: 15 }),
      para(`Nhiệm vụ được phân công: ${user.assignmentNote || `Thực hiện nhiệm vụ ${user.jobTitle || "Giáo viên"} tại tổ ${signers.deptName} theo phân công chuyên môn.`}`, { size: 21, before: 15, after: 70 }),

      para("I. TỔNG HỢP KẾT QUẢ THEO DÕI, ĐÁNH GIÁ", { bold: true, size: 22, before: 60, after: 25, keepNext: true }),
      para("1. Kết quả theo dõi, đánh giá theo tiêu chí chung (tối đa 30 điểm):", { bold: true, size: 21, before: 20, after: 35, keepNext: true }),
      tbl1,

      para("2. Kết quả theo dõi, đánh giá theo tiêu chí kết quả thực hiện nhiệm vụ (tối đa 70 điểm):", { bold: true, size: 21, before: 90, after: 35, keepNext: true }),
      makeTable(w2, [h2Row1, h2Row2, ...axisRows, sumB233], W),

      para("3. Tổng điểm theo dõi, đánh giá trong năm và mức xếp loại chất lượng viên chức:", { bold: true, size: 21, before: 90, after: 35, keepNext: true }),
      tbl3,

      para("II. NHẬN XÉT, ĐÁNH GIÁ", { bold: true, size: 22, before: 90, after: 25, keepNext: true }),
      para("1. Nhận xét, đánh giá của tổ (đơn vị cấu thành):", { bold: true, size: 21, before: 15, after: 15 }),
      para(`1.1. Ưu điểm: ${deptPros}`, { size: 21, before: 10, after: 15 }),
      para(`1.2. Hạn chế, khuyết điểm: ${deptCons}`, { size: 21, before: 10, after: 25 }),
      para("2. Nhận xét, đánh giá của Hiệu trưởng (cấp có thẩm quyền):", { bold: true, size: 21, before: 15, after: 15 }),
      para(`2.1. Ưu điểm: ${prinPros}`, { size: 21, before: 10, after: 15 }),
      para(`2.2. Hạn chế, khuyết điểm: ${prinCons}`, { size: 21, before: 10, after: 25 }),
      para([
        run("III. ĐỀ XUẤT PHƯƠNG ÁN XỬ LÝ ", { bold: true, size: 21 }),
        run("(nếu có, căn cứ Điều 16 Nghị định số 233/2026/NĐ-CP): ", { size: 21 }),
        run(handlePlan, { size: 21 })
      ], { before: 40, after: 70 }),

      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "TỔ TRƯỞNG", name: signers.deptHeadName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "VIÊN CHỨC TỰ XẾP LOẠI", name: user.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "HIỆU TRƯỞNG", sub: "(cấp có thẩm quyền xếp loại)", name: signers.principalName }
      ])
    ];
    return makeLandscapeDoc(children);
  },

  /* =========================================================
     HTML DỰ PHÒNG (TRANG NGANG)
  ========================================================= */
  wrapWordHtml(title, bodyHtml) {
    return `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${this.esc(title)}</title>
      <style>
        @page Section1 { size: 29.7cm 21.0cm; mso-page-orientation: landscape; margin: 1.2cm; }
        div.Section1 { page: Section1; }
        body { font-family: "Times New Roman", serif; font-size: 11pt; line-height: 1.35; color: #000; }
        table { border-collapse: collapse; width: 100%; margin: 6pt 0; font-size: 9.5pt; }
        th, td { border: 1px solid #000; padding: 4px 5px; vertical-align: top; }
        th { background: #f1f5f9; font-weight: bold; text-align: center; }
        .no-border td { border: none !important; background: transparent !important; }
        .center { text-align: center; } .right { text-align: right; } .bold { font-weight: bold; }
      </style></head><body><div class="Section1">${bodyHtml}</div></body></html>`;
  },

  async buildND233Html(customUser = null, customPid = null) {
    const user = customUser || window.App.targetUser;
    if (!user) return null;
    const activePeriodId = customPid || this.getActivePeriodId();
    const [tasks, kpiData, cc, remarks, signers] = await Promise.all([
      this.getLiveTasks(user.id),
      this.getLivePeriodKPI(user.id, activePeriodId),
      this.getLiveCommonCriteria(user.id, activePeriodId),
      window.DataService.getYearlyRemarks(user.id),
      this.getSigners(user)
    ]);
    const an = this.analyzeKpiRows(tasks, kpiData.entries || {});
    const b = this.extractCommonBreakdown(cc);
    const totalSelf = window.KPICalculator.round2(b.totalA.self + an.totalB);
    const totalDept = window.KPICalculator.round2(b.totalA.dept + an.totalBDept);
    const totalPrin = window.KPICalculator.round2(b.totalA.prin + an.totalBPrin);
    const exceedPct = an.totalTasks ? (an.exceedCount / an.totalTasks) * 100 : 0;
    const rankPrin = window.KPICalculator.classifyRank({ total: totalPrin, A: b.totalA.prin, A1Score: b.A1.prin, focusCompleted: an.focusAllOk, exceedPct, hasFailedQuarter: totalPrin < 50 });

    const body = `
      <table class="no-border"><tr>
        <td class="center" style="width:45%">SỞ GD&amp;ĐT NINH BÌNH<br/><b>TRƯỜNG THPT YÊN KHÁNH B</b></td>
        <td class="center" style="width:55%"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br/>Độc lập - Tự do - Hạnh phúc</b></td>
      </tr></table>
      <p class="center bold" style="font-size:13pt">PHIẾU XẾP LOẠI CHẤT LƯỢNG VIÊN CHỨC</p>
      <p class="center"><i>(Phụ lục II Nghị định số 233/2026/NĐ-CP) – Năm học ${this.esc(window.APP_CONFIG.SCHOOL_YEAR)}</i></p>
      <p>Họ và tên: <b>${this.esc(user.fullName)}</b> | Tổ: <b>${this.esc(signers.deptName)}</b> | Năm sinh: ${this.esc(user.birthYear || "....")} | HSL: ${this.esc(user.hsl || "....")}</p>
      <p class="bold">1. Tiêu chí chung (30đ): Tự ${this.fmt(b.totalA.self)} | Tổ ${this.fmt(b.totalA.dept)} | Hiệu trưởng ${this.fmt(b.totalA.prin)}</p>
      <p class="bold">2. Kết quả nhiệm vụ (70đ): Tự ${this.fmt(an.totalB)} | Tổ ${this.fmt(an.totalBDept)} | Hiệu trưởng ${this.fmt(an.totalBPrin)}</p>
      <table><tr><th>TT</th><th>Trục công việc</th><th>Tối đa</th><th>Tự đạt</th><th>Tổ</th><th>Hiệu trưởng</th></tr>
      ${window.APP_CONFIG.AXES.map((ax, i) => `<tr><td class="center">${i + 1}</td><td>${this.esc(ax.name)}</td><td class="center">${ax.maxPoints}</td><td class="center">${this.fmt(an.byAxisSelf[ax.id])}</td><td class="center">${this.fmt(an.byAxisDept[ax.id])}</td><td class="center">${this.fmt(an.byAxisPrin[ax.id])}</td></tr>`).join("")}</table>
      <p class="bold">3. Tổng điểm: Tự ${this.fmt(totalSelf)} | Tổ ${this.fmt(totalDept)} | Hiệu trưởng ${this.fmt(totalPrin)} → ${this.esc(rankPrin)}</p>
      <p><b>Nhận xét:</b> ${this.esc(remarks.prinPros || remarks.deptPros || "Hoàn thành tốt nhiệm vụ được giao.")}</p>
      <table class="no-border" style="margin-top:20px"><tr>
        <td class="center" style="width:33%"><b>TỔ TRƯỞNG</b><br/><br/><br/><b>${this.esc(signers.deptHeadName)}</b></td>
        <td class="center" style="width:33%"><b>VIÊN CHỨC TỰ XẾP LOẠI</b><br/><br/><br/><b>${this.esc(user.fullName)}</b></td>
        <td class="center" style="width:34%"><b>HIỆU TRƯỞNG</b><br/><i>(cấp có thẩm quyền xếp loại)</i><br/><br/><b>${this.esc(signers.principalName)}</b></td>
      </tr></table>`;
    return this.wrapWordHtml("Phiếu Xếp Loại NĐ 233", body);
  },

  /* =========================================================
     CÁC HÀM XUẤT 6 FILE .DOCX & HÀNG LOẠT .ZIP (HỖ TRỢ CẢ QUÝ ĐƠN & CỘNG DỒN)
  ========================================================= */
  async exportSingleDocx(fileBase, buildDocxFn, fallbackBuildHtmlFn) {
    if (this.hasDocxLib()) {
      const doc = await buildDocxFn();
      if (!doc) return;
      const blob = await window.docx.Packer.toBlob(doc);
      this.downloadBlob(`${fileBase}.docx`, blob);
    } else if (fallbackBuildHtmlFn) {
      const html = await fallbackBuildHtmlFn();
      const blob = new Blob(["\ufeff", html], { type: "application/msword" });
      this.downloadBlob(`${fileBase}.doc`, blob);
    } else {
      window.App.toast("Chưa tải được thư viện tạo file .docx (kiểm tra kết nối mạng)!", "error");
    }
  },

  getFileSuffix(u, pid, opts) {
    if (opts?.cumulative) {
      const pids = this.getCumulativePids(opts.endPid);
      const q1 = pids[0].split("_")[0];
      const q2 = pids[pids.length - 1].split("_")[0];
      return `CongDon_${q1}_${q2}_${u.username}`;
    }
    const qTag = (pid || this.getActivePeriodId()).split("_")[0];
    return `${qTag}_${u.username}`;
  },

  async exportForm1_BM02() {
    const u = window.App.targetUser;
    const pid = this.getActivePeriodId();
    const opts = this.getCumulativeOptions();
    await this.exportSingleDocx(
      `so 1_Bieu_mau_02_Danh_muc_san_pham_cong_viec_giao_${this.getFileSuffix(u, pid, opts)}`,
      () => this.buildBM02Docx(u, opts)
    );
  },

  async exportForm2_BM03() {
    const u = window.App.targetUser;
    const pid = this.getActivePeriodId();
    const opts = this.getCumulativeOptions();
    if (opts) opts.snapshot = await this.buildCumulativeSnapshot(u, opts.endPid, opts.onlyWithData);
    await this.exportSingleDocx(
      `so 2_Bieu_mau_03_Bang_theo_doi_tinh_diem_ket_qua_quy_${this.getFileSuffix(u, pid, opts)}`,
      () => this.buildBM03Docx(u, pid, opts)
    );
  },

  async exportForm3_BM07() {
    const u = window.App.targetUser;
    const pid = this.getActivePeriodId();
    const opts = this.getCumulativeOptions();
    if (opts) opts.snapshot = await this.buildCumulativeSnapshot(u, opts.endPid, opts.onlyWithData);
    await this.exportSingleDocx(
      `so 3_Bieu_mau_07_Bang_cham_chi_tiet_tieu_chi_chung_${this.getFileSuffix(u, pid, opts)}`,
      () => this.buildBM07Docx(u, pid, opts)
    );
  },

  async exportForm4_BM04() {
    const u = window.App.targetUser;
    const pid = this.getActivePeriodId();
    const opts = this.getCumulativeOptions();
    if (opts) opts.snapshot = await this.buildCumulativeSnapshot(u, opts.endPid, opts.onlyWithData);
    await this.exportSingleDocx(
      `so 4_Bieu_mau_04_Bang_theo_doi_diem_cac_ky_va_tong_hop_nam_${this.getFileSuffix(u, pid, opts)}`,
      () => this.buildBM04Docx(u, opts)
    );
  },

  async exportForm5_BM01() {
    const u = window.App.targetUser;
    const pid = this.getActivePeriodId();
    const opts = this.getCumulativeOptions();
    if (opts) opts.snapshot = await this.buildCumulativeSnapshot(u, opts.endPid, opts.onlyWithData);
    await this.exportSingleDocx(
      `so 5_Bieu_mau_01_Phieu_tong_hop_diem_danh_gia_vien_chuc_${this.getFileSuffix(u, pid, opts)}`,
      () => this.buildBM01Docx(u, pid, opts)
    );
  },

  async exportCurrentUser() {
    const u = window.App.targetUser;
    if (!u) return;
    const pid = this.getActivePeriodId();
    const opts = this.getCumulativeOptions();
    if (opts) opts.snapshot = await this.buildCumulativeSnapshot(u, opts.endPid, opts.onlyWithData);
    await this.exportSingleDocx(
      `so 6_Phieu_xep_loai_chat_luong_vien_chuc_ND233_${this.getFileSuffix(u, pid, opts)}`,
      () => this.buildND233Docx(u, pid, opts),
      () => this.buildND233Html(u, pid)
    );
  },

  async exportBatchZip(scope = "dept", customDeptId = null, customPid = null) {
    if (typeof window.JSZip === "undefined" || !this.hasDocxLib()) {
      return window.App.toast("Chưa tải được thư viện JSZip/docx (kiểm tra kết nối mạng)!", "error");
    }
    const cur = window.App.currentUser;
    if (!cur) return;
    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    const pid = customPid || this.getActivePeriodId();
    const baseOpts = this.getCumulativeOptions();

    let targetUsers = [];
    let zipLabel = "Toan_Truong";

    if (scope === "school" && cur.role === "admin") {
      targetUsers = users;
      zipLabel = "Toan_Truong";
    } else {
      const deptId = customDeptId || window.App.targetUser?.departmentId || cur.departmentId;
      targetUsers = users.filter(u => u.departmentId === deptId);
      const dName = depts.find(d => d.id === deptId)?.name || deptId;
      zipLabel = dName.replace(/[^a-zA-Z0-9À-ỹ_\s-]/g, "").replace(/\s+/g, "_");
    }

    if (!targetUsers.length) return window.App.toast("Không có thành viên nào để xuất ZIP!", "error");
    window.App.toast(`Đang đóng gói hồ sơ Word (.docx) trang ngang cho ${targetUsers.length} người...`, "");

    const zip = new window.JSZip();
    for (const u of targetUsers) {
      const dName = (depts.find(d => d.id === u.departmentId)?.name || u.departmentId).replace(/[\\/:*?"<>|]/g, "_");
      const folder = zip.folder(`${dName}/${u.fullName} (${u.username})`);

      const userOpts = baseOpts ? { ...baseOpts } : null;
      if (userOpts) {
        userOpts.snapshot = await this.buildCumulativeSnapshot(u, userOpts.endPid, userOpts.onlyWithData);
      }

      const [d1, d2, d3, d4, d5, d6] = await Promise.all([
        this.buildBM02Docx(u, userOpts),
        this.buildBM03Docx(u, pid, userOpts),
        this.buildBM07Docx(u, pid, userOpts),
        this.buildBM04Docx(u, userOpts),
        this.buildBM01Docx(u, pid, userOpts),
        this.buildND233Docx(u, pid, userOpts)
      ]);
      const [b1, b2, b3, b4, b5, b6] = await Promise.all([
        window.docx.Packer.toBlob(d1),
        window.docx.Packer.toBlob(d2),
        window.docx.Packer.toBlob(d3),
        window.docx.Packer.toBlob(d4),
        window.docx.Packer.toBlob(d5),
        window.docx.Packer.toBlob(d6)
      ]);

      const suffix = this.getFileSuffix(u, pid, userOpts);
      folder.file(`so 1_Bieu_mau_02_Danh_muc_san_pham_cong_viec_giao_${suffix}.docx`, b1);
      folder.file(`so 2_Bieu_mau_03_Bang_theo_doi_tinh_diem_ket_qua_quy_${suffix}.docx`, b2);
      folder.file(`so 3_Bieu_mau_07_Bang_cham_chi_tiet_tieu_chi_chung_${suffix}.docx`, b3);
      folder.file(`so 4_Bieu_mau_04_Bang_theo_doi_diem_cac_ky_va_tong_hop_nam_${suffix}.docx`, b4);
      folder.file(`so 5_Bieu_mau_01_Phieu_tong_hop_diem_danh_gia_vien_chuc_${suffix}.docx`, b5);
      folder.file(`so 6_Phieu_xep_loai_chat_luong_vien_chuc_ND233_${suffix}.docx`, b6);
    }

    const zipRangeTag = baseOpts ? `CongDon_${this.getCumulativePids(baseOpts.endPid)[0].split("_")[0]}_${baseOpts.endPid.split("_")[0]}` : pid;
    const blob = await zip.generateAsync({ type: "blob" });
    this.downloadBlob(`HoSo_KPI_${zipLabel}_${zipRangeTag}_${new Date().toISOString().slice(0, 10)}.zip`, blob);
  },

  async printND233() {
    const htmlDoc = await this.buildND233Html();
    if (!htmlDoc) return;
    const win = window.open("", "_blank");
    if (!win) return window.App.toast("Bật Pop-up để in PDF!", "error");
    win.document.write(htmlDoc);
    win.document.close();
    setTimeout(() => win.print(), 400);
  },

  async exportSchoolExcel() {
    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    const rows = [["STT", "Mã ĐN", "Họ và tên", "Chức Danh", "Tổ", "Quyền", "Đăng ký thi đua"]];
    users.forEach((u, i) => {
      const dName = depts.find(d => d.id === u.departmentId)?.name || "";
      rows.push([i + 1, u.username, u.fullName, u.jobTitle || "Giáo viên", dName, u.permissionLabel || u.role, u.emulation || ""]);
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSachKPI");
    XLSX.writeFile(wb, `Bang_Tong_Hop_KPI_YKB_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }
};
