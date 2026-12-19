window.ExportWordND233 = {
  openExportMenu() {
    const role = window.App.currentUser?.role;
    const isAdm = (role === "admin");
    const isRev = (role === "admin" || role === "dept_head");
    document.getElementById("btn-batch-zip-school")?.classList.toggle("hidden", !isAdm);
    document.getElementById("btn-batch-zip-dept")?.classList.toggle("hidden", !isRev);
    document.getElementById("export-forms-modal").classList.remove("hidden");
  },

  wrapWordHtml(title, bodyHtml, landscape = false) {
    return `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${title}</title>
      <style>
        @page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 1.4cm; }
        body { font-family: "Times New Roman", serif; font-size: 11.5pt; line-height: 1.35; color: #000; }
        table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 9.5pt; }
        th, td { border: 1px solid #000; padding: 4px 5px; vertical-align: top; }
        th { background: #f1f5f9; font-weight: bold; text-align: center; }
        .no-border td { border: none !important; background: transparent !important; }
        .center { text-align: center; } .right { text-align: right; } .bold { font-weight: bold; }
      </style></head><body>${bodyHtml}</body></html>`;
  },

  downloadDoc(filename, htmlContent) {
    const blob = new Blob(["\ufeff", htmlContent], { type: "application/msword" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    window.App.toast(`Đã xuất file ${filename}!`, "success");
  },

  headerBlock(formLabel = "") {
    return `
      <table class="no-border"><tr>
        <td class="center" style="width:45%">SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH NINH BÌNH<br/><b>TRƯỜNG THPT YÊN KHÁNH B</b><br/>__________</td>
        <td class="center" style="width:55%"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br/>Độc lập - Tự do - Hạnh phúc</b><br/>__________</td>
      </tr></table>
      ${formLabel ? `<p class="right"><i>${formLabel}</i></p>` : ""}`;
  },

  async userInfoBlock(user) {
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === user.departmentId)?.name || "";
    return `
      <p>Họ và tên: <b>${user.fullName}</b> &nbsp;|&nbsp; Chức danh: <b>${user.jobTitle || "Giáo viên"}</b> &nbsp;|&nbsp; Tổ: ${deptName} &nbsp;|&nbsp; Năm sinh: ${user.birthYear || "..."} &nbsp;|&nbsp; Trình độ: ${user.degree || "..."} &nbsp;|&nbsp; HSL: ${user.hsl || "..."}<br/>
      Quyền / Chức trách: ${user.permissionLabel || user.role} &nbsp;|&nbsp; Đăng ký thi đua: ${user.emulation || "..."}<br/>
      Năm công tác: ${window.APP_CONFIG.SCHOOL_YEAR} &nbsp;|&nbsp; Căn cứ phân công: ${user.assignmentNote || "Theo phân công của nhà trường."}</p>`;
  },

  async buildBM02Html(u) {
    const tasks = await window.DataService.getUserTasks(u.id);
    const rows = tasks.map((t, i) => `
      <tr><td class="center">${i + 1}</td><td class="center">${t.axis} / ${t.code}${t.isFocus ? " (*)" : ""}</td>
      <td>${t.task}</td><td>${t.output}</td><td>${t.qtyUnit}</td><td>${t.qualityProgress}</td>
      <td class="center">${Number(t.points).toFixed(2)}</td><td>${t.storageNote}</td></tr>`).join("");
    const body = `${this.headerBlock("Biểu mẫu 02 (Phụ lục 5)")}<p class="center bold" style="font-size:13pt">DANH MỤC SẢN PHẨM, CÔNG VIỆC GIAO CHO VIÊN CHỨC</p>${await this.userInfoBlock(u)}
      <table><tr><th>STT</th><th>Trục / Mã SP</th><th>Nhiệm vụ</th><th>Sản phẩm đầu ra</th><th>Số lượng, ĐVT</th><th>Yêu cầu CL &amp; Mốc tiến độ</th><th>Điểm giao</th><th>Minh chứng / Nơi lưu</th></tr>
      ${rows}<tr class="bold"><td colspan="6" class="right">Tổng điểm giao</td><td class="center">70,00</td><td></td></tr></table>`;
    return this.wrapWordHtml("Biểu mẫu 02", body, true);
  },

  async buildBM03Html(u, pid) {
    const pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === pid)?.label || pid;
    const tasks = await window.DataService.getUserTasks(u.id);
    const kpiData = await window.DataService.getPeriodKPI(u.id, pid);
    const adminHints = await window.DataService.getKpiHints();
    const entries = kpiData.entries || {};
    const sumB = window.KPICalculator.summarizePeriod(tasks, entries);

    const rows = tasks.map((t, i) => {
      const e = entries[t.code] || {};
      const m = window.KPICalculator.calcEntryMetrics(t.points, e);
      const selfSc = e.manualScore !== undefined ? Number(e.manualScore) : m.score;
      const deptSc = e.deptScore !== undefined ? Number(e.deptScore) : selfSc;
      const prinSc = e.prinScore !== undefined ? Number(e.prinScore) : deptSc;

      // Cột 9 & Cột 10 gộp SL / CL / TĐ
      const h = adminHints[i] || {};
      const slTxt = String(e.slHint || "").trim() || String(h.sl || "").trim() || "—";
      const clTxt = String(e.clHint || "").trim() || String(h.cl || "").trim() || "—";
      const tdTxt = String(e.tdHint || "").trim() || String(h.td || "").trim() || "—";
      const col9Html = `<b>SL:</b> ${slTxt}<br/><b>CL:</b> ${clTxt}<br/><b>TĐ:</b> ${tdTxt}`;

      // Cột 11 công thức phân số
      const fSl = window.KPICalculator.formatFractionsFormula(e.slMult ?? 90, e.slFracs) || `${m.slPct.toFixed(2)}%`;
      const fCl = window.KPICalculator.formatFractionsFormula(e.clMult ?? 90, e.clFracs) || `${m.clPct.toFixed(2)}%`;
      const fTd = window.KPICalculator.formatFractionsFormula(e.tdMult ?? 90, e.tdFracs) || `${m.tdPct.toFixed(2)}%`;
      const col11Html = `SL: ${fSl}<br/>CL: ${fCl}<br/>TĐ: ${fTd}`;

      return `<tr>
        <td class="center">${i + 1}</td>
        <td class="center">${t.axis} / ${t.code}</td>
        <td>${t.task}</td>
        <td>${col9Html}</td>
        <td class="center">${Number(t.points).toFixed(2)}</td>
        <td>${col11Html}</td>
        <td class="center">${m.slPct.toFixed(2)}%<br/>${m.clPct.toFixed(2)}%<br/>${m.tdPct.toFixed(2)}%</td>
        <td class="center">${m.kpiTotal.toFixed(2)}%</td>
        <td class="center">${selfSc.toFixed(2)}</td>
        <td class="center">${deptSc.toFixed(2)}</td>
        <td class="center">${prinSc.toFixed(2)}</td>
        <td>${(e.evidences || []).map(x => x.name).join(", ") || e.storageLoc || t.storageNote}</td>
      </tr>`;
    }).join("");

    const body = `${this.headerBlock("Biểu mẫu 03 (Phụ lục 5)")}<p class="center bold" style="font-size:13pt">BẢNG THEO DÕI VÀ TÍNH ĐIỂM KẾT QUẢ QUÝ</p><p class="center">Kỳ: <b>${pLabel}</b></p>${await this.userInfoBlock(u)}
      <table><tr><th>STT</th><th>Trục / Mã</th><th>Nhiệm vụ được giao</th><th>Kết quả &amp; căn cứ (SL/CL/TĐ)</th><th>Điểm giao</th><th>Công thức phân số</th><th>Mức chấm (%)</th><th>KPI(%)</th><th>Tự đạt</th><th>Tổ</th><th>HT</th><th>Minh chứng / Nơi lưu</th></tr>
      ${rows}<tr class="bold"><td colspan="4" class="center">Tổng phần B</td><td class="center">70,00</td><td colspan="3"></td><td class="center">${sumB.totalB.toFixed(2)}</td><td class="center">${sumB.totalBDept.toFixed(2)}</td><td class="center">${sumB.totalBPrin.toFixed(2)}</td><td></td></tr></table>`;
    return this.wrapWordHtml("Biểu mẫu 03", body, true);
  },

  async buildBM07Html(u, pid) {
    const cc = await window.DataService.getCommonCriteria(u.id, pid);
    const pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === pid)?.label || pid;
    const getV = (c, code, m) => (cc[c] && cc[c][code] !== undefined) ? Number(cc[c][code]) : m;
    const rows = window.CommonCriteria.ITEMS.map(it => `<tr><td class="center">${it.code}</td><td>${it.title}</td><td class="center">${it.max.toFixed(2)}</td><td class="center">${getV("self", it.code, it.max).toFixed(2)}</td><td class="center">${getV("dept", it.code, it.max).toFixed(2)}</td><td class="center">${getV("principal", it.code, it.max).toFixed(2)}</td></tr>`).join("");
    const body = `${this.headerBlock("Biểu mẫu 07 (Phụ lục 5)")}<p class="center bold" style="font-size:13pt">BẢNG CHẤM CHI TIẾT TIÊU CHÍ CHUNG (30 ĐIỂM)</p><p class="center">Kỳ: <b>${pLabel}</b></p>${await this.userInfoBlock(u)}
      <table><tr><th>Mã</th><th>Tiêu chí</th><th>Tối đa</th><th>Tự chấm</th><th>Tổ ${cc.deptApproved ? "(Đã duyệt)" : ""}</th><th>Hiệu trưởng ${cc.principalApproved ? "(Đã duyệt)" : ""}</th></tr>${rows}</table>
      <p><b>Giải trình (nếu có):</b> ${cc.reason || "Không"}</p>`;
    return this.wrapWordHtml("Biểu mẫu 07", body);
  },

  async buildBM04Html(u) {
    const tasks = await window.DataService.getUserTasks(u.id);
    const trackIds = ["Q1_T9_10_11_2026", "Q2_T12_2026_02_2027", "Q3_T3_5_2027", "Q4_T6_2027"];
    const pMap = {};
    for (const pid of trackIds) {
      const kpi = await window.DataService.getPeriodKPI(u.id, pid);
      const cc = await window.DataService.getCommonCriteria(u.id, pid);
      const b = window.KPICalculator.summarizePeriod(tasks, kpi.entries || {});
      const a = window.YearlySummary.calcCommonTotal(cc, "principal", "dept", "self");
      const bVal = kpi.principalApproved ? b.totalBPrin : (kpi.deptApproved ? b.totalBDept : b.totalB);
      pMap[pid] = { A: a, B: bVal, total: window.KPICalculator.round2(a + bVal), hasData: b.hasAnyEntry };
    }
    const yr = window.KPICalculator.summarizeYear(pMap);
    const rows = trackIds.map((pid, idx) => {
      const pObj = window.APP_CONFIG.PERIODS.find(x => x.id === pid);
      const d = pMap[pid];
      return `<tr><td class="center">${idx + 1}</td><td>${pObj.label}</td><td class="center">${d.hasData ? d.A.toFixed(2) : ""}</td><td class="center">${d.hasData ? d.B.toFixed(2) : ""}</td><td class="center">${d.hasData ? d.total.toFixed(2) : ""}</td><td class="center">×${pObj.weight}</td></tr>`;
    }).join("");
    const body = `${this.headerBlock("Biểu mẫu 04 (Phụ lục 5)")}<p class="center bold" style="font-size:13pt">BẢNG THEO DÕI ĐIỂM CÁC QUÝ VÀ TỔNG HỢP NĂM</p>${await this.userInfoBlock(u)}
      <table><tr><th>STT</th><th>Quý đánh giá</th><th>A / 30</th><th>B / 70</th><th>Tổng / 100</th><th>Hệ số</th></tr>${rows}
      <tr class="bold"><td class="center">5</td><td>Sơ kết HK I (Q1×3 + Q2×3) ÷ 6</td><td class="center">${yr.hk1.A.toFixed(2)}</td><td class="center">${yr.hk1.B.toFixed(2)}</td><td class="center">${yr.hk1.total.toFixed(2)}</td><td></td></tr>
      <tr class="bold"><td class="center">6</td><td>HK II (Q3×3 + Q4×1) ÷ 4</td><td class="center">${yr.hk2.A.toFixed(2)}</td><td class="center">${yr.hk2.B.toFixed(2)}</td><td class="center">${yr.hk2.total.toFixed(2)}</td><td></td></tr>
      <tr class="bold"><td class="center">7</td><td>CẢ NĂM 2026–2027 (chia 10)</td><td class="center">${yr.year.A.toFixed(2)}</td><td class="center">${yr.year.B.toFixed(2)}</td><td class="center">${yr.year.total.toFixed(2)}</td><td></td></tr></table>`;
    return this.wrapWordHtml("Biểu mẫu 04", body);
  },

  async buildBM01Html(u, pid) {
    const tasks = await window.DataService.getUserTasks(u.id);
    const kpiData = await window.DataService.getPeriodKPI(u.id, pid);
    const cc = await window.DataService.getCommonCriteria(u.id, pid);
    const sumB = window.KPICalculator.summarizePeriod(tasks, kpiData.entries || {});
    const g = (c, grp) => window.CommonCriteria.ITEMS.filter(i => i.group === grp).reduce((acc, it) => acc + Number((cc[c] && cc[c][it.code]) ?? it.max), 0);
    const aSelf = g("self", "A1") + g("self", "A2") + g("self", "A3");
    const aDept = g("dept", "A1") + g("dept", "A2") + g("dept", "A3");
    const aPrin = g("principal", "A1") + g("principal", "A2") + g("principal", "A3");
    const body = `${this.headerBlock("Biểu mẫu 01 (Phụ lục 5)")}<p class="center bold" style="font-size:13pt">PHIẾU TỔNG HỢP ĐIỂM ĐÁNH GIÁ VIÊN CHỨC</p>${await this.userInfoBlock(u)}
      <table><tr><th>Mã</th><th>Nội dung</th><th>Tối đa</th><th>Tự chấm</th><th>Tổ</th><th>Hiệu trưởng</th></tr>
      <tr class="bold"><td class="center">A</td><td>Tiêu chí chung</td><td class="center">30</td><td class="center">${aSelf.toFixed(2)}</td><td class="center">${aDept.toFixed(2)}</td><td class="center">${aPrin.toFixed(2)}</td></tr>
      ${window.APP_CONFIG.AXES.map(ax => `<tr><td class="center">${ax.id}</td><td>${ax.name.slice(4)}</td><td class="center">${ax.maxPoints}</td><td class="center">${sumB.byAxis[ax.id].toFixed(2)}</td><td class="center">${sumB.byAxis[ax.id].toFixed(2)}</td><td class="center">${sumB.byAxis[ax.id].toFixed(2)}</td></tr>`).join("")}
      <tr class="bold"><td class="center">B</td><td>Tổng kết quả nhiệm vụ (70đ)</td><td class="center">70</td><td class="center">${sumB.totalB.toFixed(2)}</td><td class="center">${sumB.totalBDept.toFixed(2)}</td><td class="center">${sumB.totalBPrin.toFixed(2)}</td></tr>
      <tr class="bold"><td class="center">A+B</td><td>TỔNG ĐIỂM</td><td class="center">100</td><td class="center">${(aSelf+sumB.totalB).toFixed(2)}</td><td class="center">${(aDept+sumB.totalBDept).toFixed(2)}</td><td class="center">${(aPrin+sumB.totalBPrin).toFixed(2)}</td></tr></table>`;
    return this.wrapWordHtml("Biểu mẫu 01", body);
  },

  async buildND233Html(customUser = null, customPid = null) {
    const user = customUser || window.App.targetUser;
    if (!user) return null;
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === user.departmentId)?.name || "";
    const tasks = await window.DataService.getUserTasks(user.id);
    const remarks = await window.DataService.getYearlyRemarks(user.id);
    const activePeriodId = customPid || window.ModalKPI.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";
    const kpiData = await window.DataService.getPeriodKPI(user.id, activePeriodId);
    const cc = await window.DataService.getCommonCriteria(user.id, activePeriodId);
    const sumB = window.KPICalculator.summarizePeriod(tasks, kpiData.entries || {});
    const getCCVal = (col, code, max) => (cc[col] && cc[col][code] !== undefined) ? Number(cc[col][code]) : max;
    const sumGroup = (col, grp) => window.CommonCriteria.ITEMS.filter(i => i.group === grp).reduce((acc, it) => acc + getCCVal(col, it.code, it.max), 0);
    const aSelf = sumGroup("self", "A1") + sumGroup("self", "A2") + sumGroup("self", "A3");
    const aDept = sumGroup("dept", "A1") + sumGroup("dept", "A2") + sumGroup("dept", "A3");
    const aPrin = sumGroup("principal", "A1") + sumGroup("principal", "A2") + sumGroup("principal", "A3");
    const totalSelf = window.KPICalculator.round2(aSelf + sumB.totalB);
    const totalDept = window.KPICalculator.round2(aDept + sumB.totalBDept);
    const totalPrin = window.KPICalculator.round2(aPrin + sumB.totalBPrin);
    const exceedPct = sumB.totalTasks ? (sumB.exceedCount / sumB.totalTasks) * 100 : 0;
    const rankPrin = window.KPICalculator.classifyRank({ total: totalPrin, A: aPrin, A1Score: sumGroup("principal", "A1"), focusCompleted: sumB.focusAllOk, exceedPct, hasFailedQuarter: false });
    const body = `${this.headerBlock("")}<p class="center bold" style="font-size:13pt">PHIẾU XẾP LOẠI CHẤT LƯỢNG VIÊN CHỨC</p><p class="center"><i>(Phụ lục II Nghị định số 233/2026/NĐ-CP)</i></p>${await this.userInfoBlock(user)}
      <p class="bold">1. Tiêu chí chung: Tự đánh giá ${aSelf.toFixed(2)} | Tổ ${aDept.toFixed(2)} | Hiệu trưởng ${aPrin.toFixed(2)}</p>
      <p class="bold">2. Kết quả nhiệm vụ (70đ): Tự ${sumB.totalB.toFixed(2)} | Tổ ${sumB.totalBDept.toFixed(2)} | Hiệu trưởng ${sumB.totalBPrin.toFixed(2)}</p>
      <table><tr><th>TT</th><th>Trục công việc</th><th>Tối đa</th><th>Điểm đạt</th></tr>
      ${window.APP_CONFIG.AXES.map((ax, i) => `<tr><td class="center">${i+1}</td><td>${ax.name}</td><td class="center">${ax.maxPoints}</td><td class="center">${(sumB.byAxis[ax.id]||0).toFixed(2)}</td></tr>`).join("")}</table>
      <p class="bold">3. Tổng điểm: Tự chấm ${totalSelf.toFixed(2)} | Tổ (${deptName}) ${totalDept.toFixed(2)} | Hiệu trưởng: ${totalPrin.toFixed(2)} → <b>${rankPrin}</b></p>
      <p><b>Nhận xét:</b> ${remarks.prinPros || remarks.deptPros || "Hoàn thành tốt nhiệm vụ được giao."}</p>
      <table class="no-border" style="margin-top:20px"><tr>
        <td class="center" style="width:33%"><b>TỔ TRƯỞNG</b><br/><br/><br/><b>${cc.deptApprovedBy || "Tổ trưởng chuyên môn"}</b></td>
        <td class="center" style="width:33%"><b>VIÊN CHỨC</b><br/><br/><br/><b>${user.fullName}</b></td>
        <td class="center" style="width:34%"><b>HIỆU TRƯỞNG (Ký, đóng dấu)</b><br/><br/><br/><b>Nguyễn Chí Thanh</b></td>
      </tr></table>`;
    return this.wrapWordHtml("Phiếu Xếp Loại NĐ 233", body);
  },

  async exportForm1_BM02() {
    const u = window.App.targetUser;
    this.downloadDoc(`so 1_Bieu_mau_02_Danh_muc_san_pham_cong_viec_giao_${u.username}.doc`, await this.buildBM02Html(u));
  },

  async exportForm2_BM03() {
    const u = window.App.targetUser;
    const pid = window.ModalKPI.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";
    this.downloadDoc(`so 2_Bieu_mau_03_Bang_theo_doi_tinh_diem_ket_qua_quy_${u.username}.doc`, await this.buildBM03Html(u, pid));
  },

  async exportForm3_BM07() {
    const u = window.App.targetUser;
    const pid = window.CommonCriteria.currentPeriodId || "Q1_T9_10_11_2026";
    this.downloadDoc(`so 3_Bieu_mau_07_Bang_cham_chi_tiet_tieu_chi_chung_${u.username}.doc`, await this.buildBM07Html(u, pid));
  },

  async exportForm4_BM04() {
    const u = window.App.targetUser;
    this.downloadDoc(`so 4_Bieu_mau_04_Bang_theo_doi_diem_cac_ky_va_tong_hop_nam_${u.username}.doc`, await this.buildBM04Html(u));
  },

  async exportForm5_BM01() {
    const u = window.App.targetUser;
    const pid = window.ModalKPI.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";
    this.downloadDoc(`so 5_Bieu_mau_01_Phieu_tong_hop_diem_danh_gia_vien_chuc_${u.username}.doc`, await this.buildBM01Html(u, pid));
  },

  async exportCurrentUser() {
    const htmlDoc = await this.buildND233Html();
    if (!htmlDoc) return;
    this.downloadDoc(`so 6_Phieu_xep_loai_chat_luong_vien_chuc_ND233_${window.App.targetUser.username}.doc`, htmlDoc);
  },

  async exportBatchZip(scope = "dept", customDeptId = null, customPid = null) {
    if (typeof window.JSZip === "undefined") {
      return window.App.toast("Chưa tải được thư viện JSZip (kiểm tra kết nối mạng)!", "error");
    }
    const cur = window.App.currentUser;
    if (!cur) return;
    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    const pid = customPid || window.ModalKPI.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";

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
    window.App.toast(`Đang đóng gói hồ sơ Word cho ${targetUsers.length} người...`, "");

    const zip = new window.JSZip();
    for (const u of targetUsers) {
      const dName = (depts.find(d => d.id === u.departmentId)?.name || u.departmentId).replace(/[\\/:*?"<>|]/g, "_");
      const folder = zip.folder(`${dName}/${u.fullName} (${u.username})`);
      folder.file(`so 1_BM02_${u.username}.doc`, "\ufeff" + await this.buildBM02Html(u));
      folder.file(`so 2_BM03_${u.username}.doc`, "\ufeff" + await this.buildBM03Html(u, pid));
      folder.file(`so 3_BM07_${u.username}.doc`, "\ufeff" + await this.buildBM07Html(u, pid));
      folder.file(`so 4_BM04_${u.username}.doc`, "\ufeff" + await this.buildBM04Html(u));
      folder.file(`so 5_BM01_${u.username}.doc`, "\ufeff" + await this.buildBM01Html(u, pid));
      folder.file(`so 6_ND233_${u.username}.doc`, "\ufeff" + await this.buildND233Html(u, pid));
    }

    const blob = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `HoSo_KPI_${zipLabel}_${pid}_${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    window.App.toast(`Đã xuất thành công file ZIP (${targetUsers.length} hồ sơ × 6 biểu mẫu)!`, "success");
  },

  async printND233() {
    const htmlDoc = await this.buildND233Html();
    if (!htmlDoc) return;
    const win = window.open("", "_blank");
    if (!win) return window.App.toast("Bật Pop-up để in PDF!", "error");
    win.document.write(htmlDoc); win.document.close(); setTimeout(() => win.print(), 400);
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
