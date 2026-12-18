window.ExportWordND233 = {
  async exportCurrentUser() {
    const user = window.App.targetUser;
    if (!user) return;

    const depts = await window.DataService.getDepartments();
    const deptName = depts.find(d => d.id === user.departmentId)?.name || "";
    const tasks = await window.DataService.getUserTasks(user.id);
    const remarks = await window.DataService.getYearlyRemarks(user.id);

    // Lấy dữ liệu kỳ gần nhất có nhập hoặc tổng hợp năm
    let activePeriodId = "Q1_T9_10_11_2026";
    let kpiData = { entries: {} };
    for (const p of window.APP_CONFIG.PERIODS) {
      const d = await window.DataService.getPeriodKPI(user.id, p.id);
      if (d.entries && Object.keys(d.entries).length > 0) {
        activePeriodId = p.id;
        kpiData = d;
      }
    }
    const cc = await window.DataService.getCommonCriteria(user.id, activePeriodId);
    const sumB = window.KPICalculator.summarizePeriod(tasks, kpiData.entries || {});

    const getCCVal = (col, code, max) => (cc[col] && cc[col][code] !== undefined) ? Number(cc[col][code]) : max;
    const sumGroup = (col, grp) => window.CommonCriteria.ITEMS.filter(i => i.group === grp)
      .reduce((acc, it) => acc + getCCVal(col, it.code, it.max), 0);

    const aSelf = sumGroup("self", "A1") + sumGroup("self", "A2") + sumGroup("self", "A3");
    const aDept = sumGroup("dept", "A1") + sumGroup("dept", "A2") + sumGroup("dept", "A3");
    const aPrin = sumGroup("principal", "A1") + sumGroup("principal", "A2") + sumGroup("principal", "A3");

    const totalSelf = window.KPICalculator.round2(aSelf + sumB.totalB);
    const totalDept = window.KPICalculator.round2(aDept + sumB.totalB);
    const totalPrin = window.KPICalculator.round2(aPrin + sumB.totalB);

    const exceedPct = sumB.totalTasks ? (sumB.exceedCount / sumB.totalTasks) * 100 : 0;
    const rankPrin = window.KPICalculator.classifyRank({
      total: totalPrin, A: aPrin, A1Score: sumGroup("principal", "A1"),
      focusCompleted: sumB.focusAllOk, exceedPct, hasFailedQuarter: false
    });

    const axisRows = window.APP_CONFIG.AXES.map((ax, i) => {
      const axisTasks = tasks.filter(t => t.axis === ax.id);
      const taskDesc = axisTasks.map(t => `${t.code} (${t.points}đ): ${t.task}`).join("<br/>");
      const score = sumB.byAxis[ax.id] || 0;
      const kpiPct = ax.maxPoints ? ((score / ax.maxPoints) * 100).toFixed(2) : "0.00";
      return `
        <tr>
          <td style="text-align:center">${i + 1}</td>
          <td><b>${ax.name}</b></td>
          <td>${taskDesc}</td>
          <td></td>
          <td style="text-align:center">${ax.maxPoints}</td>
          <td style="text-align:center">${kpiPct}</td><td style="text-align:center">${score.toFixed(2)}</td>
          <td style="text-align:center">${kpiPct}</td><td style="text-align:center">${score.toFixed(2)}</td>
          <td style="text-align:center">${kpiPct}</td><td style="text-align:center">${score.toFixed(2)}</td>
          <td></td>
        </tr>`;
    }).join("");

    const ccRows = window.CommonCriteria.ITEMS.map(it => `
      <tr>
        <td style="text-align:center">${it.code}</td>
        <td>${it.title}</td>
        <td style="text-align:center">${it.max.toFixed(2)}</td>
        <td style="text-align:center">${getCCVal("self", it.code, it.max).toFixed(2)}</td>
        <td style="text-align:center">${getCCVal("dept", it.code, it.max).toFixed(2)}</td>
        <td style="text-align:center">${getCCVal("principal", it.code, it.max).toFixed(2)}</td>
        <td></td>
      </tr>`).join("");

    const htmlDoc = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'>
      <style>
        body { font-family: "Times New Roman", serif; font-size: 12pt; line-height: 1.35; }
        table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 10.5pt; }
        th, td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; }
        .no-border td { border: none; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
      </style></head>
      <body>
        <table class="no-border">
          <tr>
            <td class="center" style="width:45%">SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH NINH BÌNH<br/><b>TRƯỜNG THPT YÊN KHÁNH B</b><br/>__________</td>
            <td class="center" style="width:55%"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br/>Độc lập - Tự do - Hạnh phúc</b><br/>__________</td>
          </tr>
        </table>
        <p class="center bold" style="font-size:13pt;margin:10px 0 4px">PHIẾU XẾP LOẠI CHẤT LƯỢNG VIÊN CHỨC</p>
        <p class="center"><i>(Theo mẫu Phụ lục II Nghị định số 233/2026/NĐ-CP) – Năm học ${window.APP_CONFIG.SCHOOL_YEAR}</i></p>

        <p>
          Họ và tên: <b>${user.fullName}</b>; Năm sinh: ${user.birthYear || "..."}; Hệ số lương: ${user.hsl || "..."}.<br/>
          Đơn vị công tác: TRƯỜNG THPT YÊN KHÁNH B; tổ: ${deptName}.<br/>
          Chức vụ, chức danh, vị trí việc làm: ${user.jobTitle || "..."}.<br/>
          Nhiệm vụ được phân công: ${user.assignmentNote || "Theo phân công chuyên môn năm học"}.
        </p>

        <p class="bold">I. TỔNG HỢP KẾT QUẢ THEO DÕI, ĐÁNH GIÁ</p>
        <p class="bold">1. Kết quả theo dõi, đánh giá theo tiêu chí chung (tối đa 30 điểm):</p>
        <table>
          <tr><th>Mã</th><th>Tiêu chí / Nội dung</th><th>Tối đa</th><th>Tự đánh giá</th><th>Điểm của tổ</th><th>Hiệu trưởng</th><th>Ghi chú</th></tr>
          ${ccRows}
          <tr class="bold"><td colspan="2" class="center">Tổng (A)</td><td class="center">30,00</td><td class="center">${aSelf.toFixed(2)}</td><td class="center">${aDept.toFixed(2)}</td><td class="center">${aPrin.toFixed(2)}</td><td></td></tr>
        </table>

        <p class="bold">2. Kết quả theo dõi, đánh giá theo tiêu chí kết quả thực hiện nhiệm vụ (tối đa 70 điểm):</p>
        <table>
          <tr>
            <th rowspan="2">TT</th><th rowspan="2">Trục công việc</th><th rowspan="2">Mục tiêu, nhiệm vụ đề ra</th><th rowspan="2">Kết quả thực tế</th><th rowspan="2">Tối đa</th>
            <th colspan="2">Tự chấm</th><th colspan="2">Tổ</th><th colspan="2">Hiệu trưởng</th><th rowspan="2">Ghi chú</th>
          </tr>
          <tr><th>KPI%</th><th>Điểm</th><th>KPI%</th><th>Điểm</th><th>KPI%</th><th>Điểm</th></tr>
          ${axisRows}
          <tr class="bold"><td colspan="4" class="center">TỔNG (B)</td><td class="center">70,00</td>
            <td></td><td class="center">${sumB.totalB.toFixed(2)}</td>
            <td></td><td class="center">${sumB.totalB.toFixed(2)}</td>
            <td></td><td class="center">${sumB.totalB.toFixed(2)}</td><td></td>
          </tr>
        </table>

        <p class="bold">3. Tổng điểm theo dõi, đánh giá trong năm và mức xếp loại chất lượng viên chức:</p>
        <table>
          <tr><th>STT</th><th>Nội dung</th><th>Điểm</th><th>Mức xếp loại chất lượng</th><th>Ghi chú</th></tr>
          <tr><td class="center">1</td><td>Viên chức tự đánh giá</td><td class="center">${totalSelf.toFixed(2)}</td><td>${rankPrin}</td><td></td></tr>
          <tr><td class="center">2</td><td>${deptName} đề xuất</td><td class="center">${totalDept.toFixed(2)}</td><td>${rankPrin}</td><td></td></tr>
          <tr class="bold"><td class="center">3</td><td>Hiệu trưởng quyết định</td><td class="center">${totalPrin.toFixed(2)}</td><td>${rankPrin}</td><td></td></tr>
        </table>

        <p class="bold">II. NHẬN XÉT, ĐÁNH GIÁ</p>
        <p>1. Nhận xét, đánh giá của tổ: Ưu điểm: ${remarks.deptPros || "..."} | Hạn chế: ${remarks.deptCons || "Không"}.</p>
        <p>2. Nhận xét, đánh giá của Hiệu trưởng: Ưu điểm: ${remarks.prinPros || "..."} | Hạn chế: ${remarks.prinCons || "Không"}.</p>

        <table class="no-border" style="margin-top:20px">
          <tr>
            <td class="center" style="width:33%"><i>Yên Khánh, ngày ... tháng ... năm 2027</i><br/><b>TỔ TRƯỞNG</b><br/><i>(Ký, ghi rõ họ tên)</i><br/><br/><br/><br/></td>
            <td class="center" style="width:33%"><i>Yên Khánh, ngày ... tháng ... năm 2027</i><br/><b>VIÊN CHỨC TỰ XẾP LOẠI</b><br/><i>(Ký, ghi rõ họ tên)</i><br/><br/><br/><br/><b>${user.fullName}</b></td>
            <td class="center" style="width:34%"><i>Yên Khánh, ngày ... tháng ... năm 2027</i><br/><b>HIỆU TRƯỞNG</b><br/><i>(Ký, đóng dấu)</i><br/><br/><br/><br/><b>Nguyễn Chí Thanh</b></td>
          </tr>
        </table>
      </body></html>`;

    const blob = new Blob(["\ufeff", htmlDoc], { type: "application/msword" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Phieu_Xep_Loai_ND233_${user.username}.doc`;
    a.click();
    window.App.toast("Đã xuất Phiếu xếp loại NĐ 233/2026 (.doc) sẵn sàng ký đóng dấu!", "success");
  },

  async exportSchoolExcel() {
    const users = await window.DataService.getUsers();
    const depts = await window.DataService.getDepartments();
    const rows = [["STT", "Mã ĐN", "Họ và tên", "Tổ", "Vị trí việc làm", "Đăng ký thi đua"]];
    users.forEach((u, i) => {
      const dName = depts.find(d => d.id === u.departmentId)?.name || "";
      rows.push([i + 1, u.username, u.fullName, dName, u.jobTitle, u.emulation]);
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSachKPI");
    XLSX.writeFile(wb, `Bang_Tong_Hop_KPI_YKB_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }
};