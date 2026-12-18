window.ExportWordND233 = {
  openExportMenu() {
    document.getElementById("export-forms-modal").classList.remove("hidden");
  },

  wrapWordHtml(title, bodyHtml, landscape = false) {
    return `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${title}</title>
      <style>
        @page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 1.4cm; }
        body { font-family: "Times New Roman", serif; font-size: 11.5pt; line-height: 1.35; color: #000; }
        table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 10pt; }
        th, td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; }
        th { background: #f1f5f9; font-weight: bold; text-align: center; }
        .no-border td { border: none !important; background: transparent !important; }
        .center { text-align: center; }
        .right { text-align: right; }
        .bold { font-weight: bold; }
      </style></head><body>${bodyHtml}</body></html>`;
  },

  downloadDoc(filename, htmlContent) {
    const blob = new Blob(["\ufeff", htmlContent], { type: "application/msword" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    window.App.toast(`Đã xuất file ${filename}!`, "success");
  },

  headerBlock(formLabel = "") {
    return `
      <table class="no-border">
        <tr>
          <td class="center" style="width:45%">SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH NINH BÌNH<br/><b>TRƯỜNG THPT YÊN KHÁNH B</b><br/>__________</td>
          <td class="center" style="width:55%"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br/>Độc lập - Tự do - Hạnh phúc</b><br/>__________</td>
        </tr>
      </table>
      ${formLabel ? `<p class="right"><i>${formLabel}</i></p>` : ""}`;
  },

  async userInfoBlock(user) {
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === user.departmentId)?.name || "";
    return `
      <p>Họ và tên: <b>${user.fullName}</b> &nbsp;|&nbsp; Tổ: ${deptName} &nbsp;|&nbsp; Năm sinh: ${user.birthYear || "..."} &nbsp;|&nbsp; Trình độ: ${user.degree || "..."} &nbsp;|&nbsp; HSL: ${user.hsl || "..."}<br/>
      Vị trí việc làm: ${user.jobTitle || "..."} &nbsp;|&nbsp; Đăng ký thi đua: ${user.emulation || "..."}<br/>
      Năm công tác: ${window.APP_CONFIG.SCHOOL_YEAR} &nbsp;|&nbsp; Căn cứ phân công: ${user.assignmentNote || "Theo phân công của nhà trường."}</p>`;
  },

  // SỐ 1: BIỂU MẪU 02 - DANH MỤC SẢN PHẨM CÔNG VIỆC GIAO (FILE 1)
  async exportForm1_BM02() {
    const u = window.App.targetUser;
    const tasks = await window.DataService.getUserTasks(u.id);
    const rows = tasks.map((t, i) => `
      <tr>
        <td class="center">${i + 1}</td>
        <td class="center">${t.axis} / ${t.code}${t.isFocus ? " (*)" : ""}</td>
        <td>${t.task}</td><td>${t.output}</td><td>${t.qtyUnit}</td>
        <td>${t.qualityProgress}</td><td class="center">${Number(t.points).toFixed(2)}</td>
        <td>${t.storageNote}</td>
      </tr>`).join("");
    const body = `
      ${this.headerBlock("Biểu mẫu 02 (Phụ lục 5)")}
      <p class="center bold" style="font-size:13pt">DANH MỤC SẢN PHẨM, CÔNG VIỆC GIAO CHO VIÊN CHỨC</p>
      ${await this.userInfoBlock(u)}
      <table>
        <tr><th>STT</th><th>Trục / Mã SP</th><th>Nhiệm vụ</th><th>Sản phẩm đầu ra</th><th>Số lượng, ĐVT</th><th>Yêu cầu CL &amp; Mốc tiến độ</th><th>Điểm giao</th><th>Minh chứng / Nơi lưu</th></tr>
        ${rows}
        <tr class="bold"><td colspan="6" class="right">Tổng điểm giao (T1=25; T2=10; T3=10; T4=10; T5=8; T6=7)</td><td class="center">70,00</td><td></td></tr>
      </table>
      <table class="no-border" style="margin-top:16px"><tr>
        <td class="center" style="width:50%"><i>Yên Khánh, ngày ... tháng ... năm 2026</i><br/><b>VIÊN CHỨC ĐƯỢC GIAO NHIỆM VỤ</b><br/><br/><br/><b>${u.fullName}</b></td>
        <td class="center" style="width:50%"><i>Yên Khánh, ngày ... tháng ... năm 2026</i><br/><b>NGƯỜI CÓ THẨM QUYỀN GIAO NHIỆM VỤ</b><br/><br/><br/><b>Hà Thị Tố Quyên</b></td>
      </tr></table>`;
    this.downloadDoc(`so 1_Bieu_mau_02_Danh_muc_san_pham_cong_viec_giao_${u.username}.doc`, this.wrapWordHtml("Biểu mẫu 02", body, true));
  },

  // SỐ 2: BIỂU MẪU 03 - BẢNG THEO DÕI VÀ TÍNH ĐIỂM KẾT QUẢ QUÝ (FILE 2)
  async exportForm2_BM03() {
    const u = window.App.targetUser;
    const pid = window.ModalKPI.currentPeriodId || window.App.selectedPeriodId || "T12_2026";
    const pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === pid)?.label || pid;
    const tasks = await window.DataService.getUserTasks(u.id);
    const kpiData = await window.DataService.getPeriodKPI(u.id, pid);
    const entries = kpiData.entries || {};
    const sumB = window.KPICalculator.summarizePeriod(tasks, entries);

    const rows = tasks.map((t, i) => {
      const e = entries[t.code] || { sl: 0, cl: 0, td: 0, storageLoc: t.storageNote };
      const c = window.KPICalculator.calcRow(t.points, e.sl, e.cl, e.td);
      return `
        <tr>
          <td class="center">${i + 1}</td><td class="center">${t.axis} / ${t.code}</td>
          <td>${t.task}</td><td>${e.storageLoc || ""}</td>
          <td class="center">${Number(t.points).toFixed(2)}</td>
          <td class="center">${e.sl}</td><td class="center">${e.cl}</td><td class="center">${e.td}</td>
          <td class="center">${c.kpi.toFixed(2)}%</td><td class="center">${c.score.toFixed(2)}</td>
          <td>${(e.evidences || []).map(x => x.name).join(", ") || t.storageNote}</td>
        </tr>`;
    }).join("");

    const body = `
      ${this.headerBlock("Biểu mẫu 03 (Phụ lục 5)")}
      <p class="center bold" style="font-size:13pt">BẢNG THEO DÕI VÀ TÍNH ĐIỂM KẾT QUẢ QUÝ / THÁNG</p>
      <p class="center">Kỳ theo dõi: <b>${pLabel}</b></p>
      ${await this.userInfoBlock(u)}
      <table>
        <tr><th>STT</th><th>Trục / Mã</th><th>Chỉ tiêu &amp; mốc được giao</th><th>Kết quả thực tế</th><th>Điểm giao</th><th>SL(%)</th><th>CL(%)</th><th>TĐ(%)</th><th>KPI(%)</th><th>Điểm đạt</th><th>Minh chứng</th></tr>
        ${rows}
        <tr class="bold"><td colspan="4" class="center">Tổng điểm giao &amp; điểm đạt phần B trong kỳ</td><td class="center">70,00</td><td colspan="4"></td><td class="center">${sumB.totalB.toFixed(2)}</td><td></td></tr>
      </table>
      <p><i>KPI (%) = SL × 20% + CL × 65% + TĐ × 15%; điểm công việc = điểm giao × KPI ÷ 100.</i></p>
      <table>
        <tr><th>Nội dung</th><th>T1 / 25</th><th>T2 / 10</th><th>T3 / 10</th><th>T4 / 10</th><th>T5 / 8</th><th>T6 / 7</th></tr>
        <tr><td class="bold">Điểm đạt theo trục</td><td class="center">${sumB.byAxis.T1.toFixed(2)}</td><td class="center">${sumB.byAxis.T2.toFixed(2)}</td><td class="center">${sumB.byAxis.T3.toFixed(2)}</td><td class="center">${sumB.byAxis.T4.toFixed(2)}</td><td class="center">${sumB.byAxis.T5.toFixed(2)}</td><td class="center">${sumB.byAxis.T6.toFixed(2)}</td></tr>
      </table>`;
    this.downloadDoc(`so 2_Bieu_mau_03_Bang_theo_doi_tinh_diem_ket_qua_quy_${u.username}.doc`, this.wrapWordHtml("Biểu mẫu 03", body, true));
  },

  // SỐ 3: BIỂU MẪU 07 - BẢNG CHẤM CHI TIẾT TIÊU CHÍ CHUNG (FILE 3)
  async exportForm3_BM07() {
    const u = window.App.targetUser;
    const pid = window.CommonCriteria.currentPeriodId || "Q1_T9_10_11_2026";
    const cc = await window.DataService.getCommonCriteria(u.id, pid);
    const getV = (c, code, m) => (cc[c] && cc[c][code] !== undefined) ? Number(cc[c][code]) : m;
    const rows = window.CommonCriteria.ITEMS.map(it => `
      <tr>
        <td class="center">${it.code}</td><td>${it.title}</td><td class="center">${it.max.toFixed(2)}</td>
        <td class="center">${getV("self", it.code, it.max).toFixed(2)}</td>
        <td class="center">${getV("dept", it.code, it.max).toFixed(2)}</td>
        <td class="center">${getV("principal", it.code, it.max).toFixed(2)}</td>
      </tr>`).join("");
    const sTot = window.CommonCriteria.ITEMS.reduce((a, i) => a + getV("self", i.code, i.max), 0);
    const dTot = window.CommonCriteria.ITEMS.reduce((a, i) => a + getV("dept", i.code, i.max), 0);
    const pTot = window.CommonCriteria.ITEMS.reduce((a, i) => a + getV("principal", i.code, i.max), 0);
    const body = `
      ${this.headerBlock("Biểu mẫu 07 (Phụ lục 5)")}
      <p class="center bold" style="font-size:13pt">BẢNG CHẤM CHI TIẾT TIÊU CHÍ CHUNG CỦA VIÊN CHỨC</p>
      ${await this.userInfoBlock(u)}
      <table>
        <tr><th>Mã</th><th>Tiêu chí (tóm tắt)</th><th>Tối đa</th><th>Tự chấm</th><th>Tổ</th><th>Hiệu trưởng</th></tr>
        ${rows}
        <tr class="bold"><td colspan="2" class="center">Cộng A1 + A2 + A3</td><td class="center">30,00</td><td class="center">${sTot.toFixed(2)}</td><td class="center">${dTot.toFixed(2)}</td><td class="center">${pTot.toFixed(2)}</td></tr>
      </table>
      <p>Căn cứ giải trình khi chấm dưới mức cao nhất: ${cc.reason || "Không."}</p>`;
    this.downloadDoc(`so 3_Bieu_mau_07_Bang_cham_chi_tiet_tieu_chi_chung_${u.username}.doc`, this.wrapWordHtml("Biểu mẫu 07", body));
  },

  // SỐ 4: BIỂU MẪU 04 - BẢNG THEO DÕI ĐIỂM CÁC KỲ VÀ TỔNG HỢP NĂM (FILE 4)
  async exportForm4_BM04() {
    const u = window.App.targetUser;
    const tasks = await window.DataService.getUserTasks(u.id);
    const trackIds = ["Q1_T9_10_11_2026", "T12_2026", "T01_2027", "T02_2027", "T03_2027", "T04_2027", "T05_2027", "T06_2027"];
    const pMap = {};
    for (const pid of trackIds) {
      const kpi = await window.DataService.getPeriodKPI(u.id, pid);
      const cc = await window.DataService.getCommonCriteria(u.id, pid);
      const b = window.KPICalculator.summarizePeriod(tasks, kpi.entries || {});
      const a = window.YearlySummary.calcCommonTotal(cc, "principal", "dept", "self");
      pMap[pid] = { A: a, B: b.totalB, total: window.KPICalculator.round2(a + b.totalB), hasData: b.hasAnyEntry };
    }
    const yr = window.KPICalculator.summarizeYear(pMap);
    const rows = trackIds.map((pid, idx) => {
      const pObj = window.APP_CONFIG.PERIODS.find(x => x.id === pid);
      const d = pMap[pid];
      return `<tr><td class="center">${idx + 1}</td><td>${pObj.label}</td><td class="center">${d.hasData ? d.A.toFixed(2) : ""}</td><td class="center">${d.hasData ? d.B.toFixed(2) : ""}</td><td class="center">${d.hasData ? d.total.toFixed(2) : ""}</td><td></td></tr>`;
    }).join("");
    const body = `
      ${this.headerBlock("Biểu mẫu 04 (Phụ lục 5)")}
      <p class="center bold" style="font-size:13pt">BẢNG THEO DÕI ĐIỂM CÁC KỲ VÀ TỔNG HỢP NĂM</p>
      ${await this.userInfoBlock(u)}
      <table>
        <tr><th>STT</th><th>Tháng / Quý</th><th>A / 30</th><th>B / 70</th><th>Tổng / 100</th><th>Ghi chú</th></tr>
        ${rows}
        <tr class="bold"><td class="center">9</td><td>Sơ kết Học kỳ I (chia 4)</td><td class="center">${yr.hk1.A.toFixed(2)}</td><td class="center">${yr.hk1.B.toFixed(2)}</td><td class="center">${yr.hk1.total.toFixed(2)}</td><td></td></tr>
        <tr class="bold"><td class="center">10</td><td>Học kỳ II (chia 6)</td><td class="center">${yr.hk2.A.toFixed(2)}</td><td class="center">${yr.hk2.B.toFixed(2)}</td><td class="center">${yr.hk2.total.toFixed(2)}</td><td></td></tr>
        <tr class="bold"><td class="center">11</td><td>TỔNG HỢP ĐIỂM NĂM HỌC 2026–2027 (chia 10)</td><td class="center">${yr.year.A.toFixed(2)}</td><td class="center">${yr.year.B.toFixed(2)}</td><td class="center">${yr.year.total.toFixed(2)}</td><td>Chuyển vào Biểu mẫu 01</td></tr>
      </table>`;
    this.downloadDoc(`so 4_Bieu_mau_04_Bang_theo_doi_diem_cac_ky_va_tong_hop_nam_${u.username}.doc`, this.wrapWordHtml("Biểu mẫu 04", body));
  },

  // SỐ 5: BIỂU MẪU 01 - PHIẾU TỔNG HỢP ĐIỂM ĐÁNH GIÁ VIÊN CHỨC (FILE 5)
  async exportForm5_BM01() {
    const u = window.App.targetUser;
    const tasks = await window.DataService.getUserTasks(u.id);
    const pid = window.ModalKPI.currentPeriodId || "Q1_T9_10_11_2026";
    const kpiData = await window.DataService.getPeriodKPI(u.id, pid);
    const cc = await window.DataService.getCommonCriteria(u.id, pid);
    const sumB = window.KPICalculator.summarizePeriod(tasks, kpiData.entries || {});
    const g = (c, grp) => window.CommonCriteria.ITEMS.filter(i => i.group === grp).reduce((acc, it) => acc + Number((cc[c] && cc[c][it.code]) ?? it.max), 0);
    const aSelf = g("self", "A1") + g("self", "A2") + g("self", "A3");
    const aDept = g("dept", "A1") + g("dept", "A2") + g("dept", "A3");
    const aPrin = g("principal", "A1") + g("principal", "A2") + g("principal", "A3");

    const body = `
      ${this.headerBlock("Biểu mẫu 01 (Phụ lục 5)")}
      <p class="center bold" style="font-size:13pt">PHIẾU TỔNG HỢP ĐIỂM ĐÁNH GIÁ VIÊN CHỨC</p>
      ${await this.userInfoBlock(u)}
      <table>
        <tr><th>Mã</th><th>Nội dung đánh giá</th><th>Tối đa</th><th>Tự chấm</th><th>Tổ</th><th>Hiệu trưởng</th></tr>
        <tr><td class="center">A1</td><td>Phẩm chất chính trị, đạo đức, kỷ luật và kỷ cương</td><td class="center">10</td><td class="center">${g("self","A1").toFixed(2)}</td><td class="center">${g("dept","A1").toFixed(2)}</td><td class="center">${g("principal","A1").toFixed(2)}</td></tr>
        <tr><td class="center">A2</td><td>Năng lực, trách nhiệm, thái độ phục vụ và phối hợp</td><td class="center">15</td><td class="center">${g("self","A2").toFixed(2)}</td><td class="center">${g("dept","A2").toFixed(2)}</td><td class="center">${g("principal","A2").toFixed(2)}</td></tr>
        <tr><td class="center">A3</td><td>Đổi mới, sáng tạo và trách nhiệm vì lợi ích chung</td><td class="center">5</td><td class="center">${g("self","A3").toFixed(2)}</td><td class="center">${g("dept","A3").toFixed(2)}</td><td class="center">${g("principal","A3").toFixed(2)}</td></tr>
        <tr class="bold"><td class="center">A</td><td>Tiêu chí chung (lấy từ Biểu mẫu 07)</td><td class="center">30</td><td class="center">${aSelf.toFixed(2)}</td><td class="center">${aDept.toFixed(2)}</td><td class="center">${aPrin.toFixed(2)}</td></tr>
        ${window.APP_CONFIG.AXES.map(ax => `<tr><td class="center">${ax.id}</td><td>${ax.name.slice(4)}</td><td class="center">${ax.maxPoints}</td><td class="center">${sumB.byAxis[ax.id].toFixed(2)}</td><td class="center">${sumB.byAxis[ax.id].toFixed(2)}</td><td class="center">${sumB.byAxis[ax.id].toFixed(2)}</td></tr>`).join("")}
        <tr class="bold"><td class="center">B</td><td>Kết quả thực hiện nhiệm vụ (lấy từ Biểu mẫu 03, 04)</td><td class="center">70</td><td class="center">${sumB.totalB.toFixed(2)}</td><td class="center">${sumB.totalB.toFixed(2)}</td><td class="center">${sumB.totalB.toFixed(2)}</td></tr>
        <tr class="bold"><td class="center">A+B</td><td>TỔNG ĐIỂM</td><td class="center">100</td><td class="center">${(aSelf+sumB.totalB).toFixed(2)}</td><td class="center">${(aDept+sumB.totalB).toFixed(2)}</td><td class="center">${(aPrin+sumB.totalB).toFixed(2)}</td></tr>
      </table>`;
    this.downloadDoc(`so 5_Bieu_mau_01_Phieu_tong_hop_diem_danh_gia_vien_chuc_${u.username}.doc`, this.wrapWordHtml("Biểu mẫu 01", body));
  },

  // SỐ 6: PHIẾU XẾP LOẠI CHẤT LƯỢNG VIÊN CHỨC THEO NĐ 233/2026 (FILE 6)
  async buildND233Html() {
    const user = window.App.targetUser;
    if (!user) return null;
    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === user.departmentId)?.name || "";
    const tasks = await window.DataService.getUserTasks(user.id);
    const remarks = await window.DataService.getYearlyRemarks(user.id);
    let activePeriodId = "Q1_T9_10_11_2026";
    let kpiData = { entries: {} };
    for (const p of window.APP_CONFIG.PERIODS) {
      const d = await window.DataService.getPeriodKPI(user.id, p.id);
      if (d.entries && Object.keys(d.entries).length > 0) { activePeriodId = p.id; kpiData = d; }
    }
    const cc = await window.DataService.getCommonCriteria(user.id, activePeriodId);
    const sumB = window.KPICalculator.summarizePeriod(tasks, kpiData.entries || {});
    const getCCVal = (col, code, max) => (cc[col] && cc[col][code] !== undefined) ? Number(cc[col][code]) : max;
    const sumGroup = (col, grp) => window.CommonCriteria.ITEMS.filter(i => i.group === grp).reduce((acc, it) => acc + getCCVal(col, it.code, it.max), 0);
    const aSelf = sumGroup("self", "A1") + sumGroup("self", "A2") + sumGroup("self", "A3");
    const aDept = sumGroup("dept", "A1") + sumGroup("dept", "A2") + sumGroup("dept", "A3");
    const aPrin = sumGroup("principal", "A1") + sumGroup("principal", "A2") + sumGroup("principal", "A3");
    const totalSelf = window.KPICalculator.round2(aSelf + sumB.totalB);
    const totalDept = window.KPICalculator.round2(aDept + sumB.totalB);
    const totalPrin = window.KPICalculator.round2(aPrin + sumB.totalB);
    const exceedPct = sumB.totalTasks ? (sumB.exceedCount / sumB.totalTasks) * 100 : 0;
    const rankPrin = window.KPICalculator.classifyRank({ total: totalPrin, A: aPrin, A1Score: sumGroup("principal", "A1"), focusCompleted: sumB.focusAllOk, exceedPct, hasFailedQuarter: false });

    const body = `
      ${this.headerBlock("")}
      <p class="center bold" style="font-size:13pt">PHIẾU XẾP LOẠI CHẤT LƯỢNG VIÊN CHỨC</p>
      <p class="center"><i>(Theo mẫu Phụ lục II Nghị định số 233/2026/NĐ-CP) – Năm học ${window.APP_CONFIG.SCHOOL_YEAR}</i></p>
      ${await this.userInfoBlock(user)}
      <p class="bold">1. Tiêu chí chung (tối đa 30 điểm): Tự đánh giá: ${aSelf.toFixed(2)} | Tổ: ${aDept.toFixed(2)} | Hiệu trưởng: ${aPrin.toFixed(2)}</p>
      <table>
        <tr><th>Mã</th><th>Tiêu chí / Nội dung</th><th>Tối đa</th><th>Tự đánh giá</th><th>Tổ</th><th>Hiệu trưởng</th></tr>
        ${window.CommonCriteria.ITEMS.map(it => `<tr><td class="center">${it.code}</td><td>${it.title}</td><td class="center">${it.max.toFixed(2)}</td><td class="center">${getCCVal("self",it.code,it.max).toFixed(2)}</td><td class="center">${getCCVal("dept",it.code,it.max).toFixed(2)}</td><td class="center">${getCCVal("principal",it.code,it.max).toFixed(2)}</td></tr>`).join("")}
      </table>
      <p class="bold">2. Kết quả thực hiện nhiệm vụ (tối đa 70 điểm):</p>
      <table>
        <tr><th>TT</th><th>Trục công việc</th><th>Nhiệm vụ (Mã SP)</th><th>Tối đa</th><th>KPI(%)</th><th>Điểm đạt</th></tr>
        ${window.APP_CONFIG.AXES.map((ax, i) => {
          const score = sumB.byAxis[ax.id] || 0;
          const pct = ax.maxPoints ? ((score / ax.maxPoints) * 100).toFixed(2) : "0.00";
          const desc = tasks.filter(t => t.axis === ax.id).map(t => `${t.code} (${t.points}đ): ${t.task}`).join("<br/>");
          return `<tr><td class="center">${i+1}</td><td><b>${ax.name}</b></td><td>${desc}</td><td class="center">${ax.maxPoints}</td><td class="center">${pct}%</td><td class="center">${score.toFixed(2)}</td></tr>`;
        }).join("")}
        <tr class="bold"><td colspan="3" class="center">TỔNG (B)</td><td class="center">70,00</td><td></td><td class="center">${sumB.totalB.toFixed(2)}</td></tr>
      </table>
      <p class="bold">3. Tổng điểm &amp; Mức xếp loại: Tự chấm ${totalSelf.toFixed(2)} | Tổ (${deptName}) ${totalDept.toFixed(2)} | Hiệu trưởng: ${totalPrin.toFixed(2)} → <b>${rankPrin}</b></p>
      <p><b>II. Nhận xét:</b> Ưu điểm: ${remarks.prinPros || remarks.deptPros || "Hoàn thành tốt nhiệm vụ."} | Hạn chế: ${remarks.prinCons || remarks.deptCons || "Không."}</p>
      <table class="no-border" style="margin-top:20px"><tr>
        <td class="center" style="width:33%"><b>TỔ TRƯỞNG</b><br/><br/><br/><b>Hà Thị Tố Quyên</b></td>
        <td class="center" style="width:33%"><b>VIÊN CHỨC TỰ XẾP LOẠI</b><br/><br/><br/><b>${user.fullName}</b></td>
        <td class="center" style="width:34%"><b>HIỆU TRƯỞNG (Ký, đóng dấu)</b><br/><br/><br/><b>Nguyễn Chí Thanh</b></td>
      </tr></table>`;
    return this.wrapWordHtml("Phiếu Xếp Loại NĐ 233", body);
  },

  async exportCurrentUser() {
    const htmlDoc = await this.buildND233Html();
    if (!htmlDoc) return;
    this.downloadDoc(`so 6_Phieu_xep_loai_chat_luong_vien_chuc_ND233_${window.App.targetUser.username}.doc`, htmlDoc);
  },

  async printND233() {
    const htmlDoc = await this.buildND233Html();
    if (!htmlDoc) return;
    const win = window.open("", "_blank");
    if (!win) return window.App.toast("Vui lòng bật Pop-up để in PDF!", "error");
    win.document.write(htmlDoc);
    win.document.close();
    setTimeout(() => win.print(), 400);
  },

  async exportSchoolExcel() {
    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    const rows = [["STT", "Mã ĐN", "Họ và tên", "Tổ", "Vị trí việc làm", "Đăng ký thi đua"]];
    users.forEach((u, i) => {
      const dName = depts.find(d => d.id === u.departmentId)?.name || "";
      rows.push([i + 1, u.username, u.fullName, dName, u.jobTitle, u.emulation || ""]);
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSachKPI");
    XLSX.writeFile(wb, `Bang_Tong_Hop_KPI_YKB_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }
};
