window.YearlySummary = {
  async render() {
    const user = window.App.targetUser;
    if (!user) return;
    const container = document.getElementById("yearly-summary-container");
    const tasks = await window.DataService.getUserTasks(user.id);
    const periodMap = {};

    const trackIds = [
      "Q1_T9_10_11_2026", "T12_2026", "T01_2027", "T02_2027",
      "T03_2027", "T04_2027", "T05_2027", "T06_2027"
    ];

    for (const pid of trackIds) {
      const kpi = await window.DataService.getPeriodKPI(user.id, pid);
      const cc = await window.DataService.getCommonCriteria(user.id, pid);
      const bSum = window.KPICalculator.summarizePeriod(tasks, kpi.entries || {});
      const aScore = this.calcCommonTotal(cc, "principal", "dept", "self");
      periodMap[pid] = {
        A: aScore,
        B: bSum.totalB,
        total: window.KPICalculator.round2(aScore + bSum.totalB),
        hasData: bSum.hasAnyEntry
      };
    }

    const yr = window.KPICalculator.summarizeYear(periodMap);
    const remarks = await window.DataService.getYearlyRemarks(user.id);

    const rowsHtml = trackIds.map((pid, idx) => {
      const pObj = window.APP_CONFIG.PERIODS.find(x => x.id === pid);
      const d = periodMap[pid];
      return `
        <tr>
          <td style="text-align:center">${idx + 1}</td>
          <td>${pObj.label}</td>
          <td style="text-align:center">${d.hasData ? d.A.toFixed(2) : "—"}</td>
          <td style="text-align:center">${d.hasData ? d.B.toFixed(2) : "—"}</td>
          <td style="text-align:center;font-weight:700">${d.hasData ? d.total.toFixed(2) : "—"}</td>
          <td>${pid === "Q1_T9_10_11_2026" ? "Điểm gộp tính cho 03 tháng (hệ số 3)" : ""}</td>
        </tr>`;
    }).join("");

    container.innerHTML = `
      <div class="table-scroll">
        <table class="kpi-table">
          <thead>
            <tr>
              <th>STT</th><th>Tháng / Quý (Biểu mẫu 04)</th><th>Điểm A (/30)</th>
              <th>Điểm B (/70)</th><th>Tổng (/100)</th><th>Ghi chú theo Quy chế</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="background:#eff6ff;font-weight:700">
              <td style="text-align:center">9</td>
              <td>Sơ kết Học kỳ I (Tháng 9–12/2026, chia 4)</td>
              <td style="text-align:center">${yr.hk1.A.toFixed(2)}</td>
              <td style="text-align:center">${yr.hk1.B.toFixed(2)}</td>
              <td style="text-align:center;color:#1d4ed8">${yr.hk1.total.toFixed(2)}</td>
              <td>Công thức: (Quý I × 3 + Tháng 12) ÷ 4</td>
            </tr>
            <tr style="background:#eff6ff;font-weight:700">
              <td style="text-align:center">10</td>
              <td>Học kỳ II (Tháng 01–06/2027, chia 6)</td>
              <td style="text-align:center">${yr.hk2.A.toFixed(2)}</td>
              <td style="text-align:center">${yr.hk2.B.toFixed(2)}</td>
              <td style="text-align:center;color:#1d4ed8">${yr.hk2.total.toFixed(2)}</td>
              <td>Công thức: Tổng 6 tháng HK II ÷ 6</td>
            </tr>
            <tr style="background:#dcfce7;font-weight:800">
              <td style="text-align:center">11</td>
              <td>TỔNG HỢP ĐIỂM NĂM HỌC 2026–2027 (chia 10)</td>
              <td style="text-align:center">${yr.year.A.toFixed(2)}</td>
              <td style="text-align:center">${yr.year.B.toFixed(2)}</td>
              <td style="text-align:center;color:#059669;font-size:1rem">${yr.year.total.toFixed(2)}</td>
              <td>Chuyển vào Biểu mẫu 01 &amp; Phiếu xếp loại NĐ 233</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="admin-card" style="margin-top:16px">
        <h3>Nhận xét, Đánh giá cuối năm (Đưa vào Phiếu xếp loại NĐ 233/2026)</h3>
        <div class="admin-grid">
          <div>
            <label><b>Ưu điểm (Tổ đánh giá):</b></label>
            <textarea id="rem-dept-pros" rows="2" style="width:100%">${remarks.deptPros || ""}</textarea>
            <label><b>Hạn chế, khuyết điểm (Tổ đánh giá):</b></label>
            <textarea id="rem-dept-cons" rows="2" style="width:100%">${remarks.deptCons || ""}</textarea>
          </div>
          <div>
            <label><b>Ưu điểm (Hiệu trưởng):</b></label>
            <textarea id="rem-prin-pros" rows="2" style="width:100%">${remarks.prinPros || ""}</textarea>
            <label><b>Hạn chế &amp; Phương án xử lý (nếu có):</b></label>
            <textarea id="rem-prin-cons" rows="2" style="width:100%">${remarks.prinCons || ""}</textarea>
          </div>
        </div>
        <button class="btn btn-primary" style="margin-top:8px" onclick="YearlySummary.saveRemarks()">💾 Lưu Nhận xét cuối năm</button>
      </div>`;
  },

  calcCommonTotal(cc, p1, p2, p3) {
    const items = window.CommonCriteria.ITEMS;
    return window.KPICalculator.round2(items.reduce((acc, it) => {
      const val = (cc[p1] && cc[p1][it.code] !== undefined) ? cc[p1][it.code]
        : (cc[p2] && cc[p2][it.code] !== undefined) ? cc[p2][it.code]
        : (cc[p3] && cc[p3][it.code] !== undefined) ? cc[p3][it.code] : it.max;
      return acc + Number(val);
    }, 0));
  },

  async saveRemarks() {
    await window.DataService.saveYearlyRemarks(window.App.targetUser.id, {
      deptPros: document.getElementById("rem-dept-pros").value,
      deptCons: document.getElementById("rem-dept-cons").value,
      prinPros: document.getElementById("rem-prin-pros").value,
      prinCons: document.getElementById("rem-prin-cons").value
    });
    window.App.toast("Đã lưu nhận xét cuối năm!", "success");
  }
};