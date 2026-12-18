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

    let totalExceed = 0, totalTaskSlots = 0, focusOkAll = true, hasFailedQuarter = false;
    let lastCommonObj = { self: {}, dept: {}, principal: {} };

    for (const pid of trackIds) {
      const kpi = await window.DataService.getPeriodKPI(user.id, pid);
      const cc = await window.DataService.getCommonCriteria(user.id, pid);
      const bSum = window.KPICalculator.summarizePeriod(tasks, kpi.entries || {});
      const aScore = this.calcCommonTotal(cc, "principal", "dept", "self");
      const tot = window.KPICalculator.round2(aScore + bSum.totalB);
      periodMap[pid] = { A: aScore, B: bSum.totalB, total: tot, hasData: bSum.hasAnyEntry };

      if (bSum.hasAnyEntry) {
        lastCommonObj = cc;
        totalExceed += bSum.exceedCount;
        totalTaskSlots += bSum.totalTasks;
        if (!bSum.focusAllOk) focusOkAll = false;
        if (tot < 50) hasFailedQuarter = true;
      }
    }

    const yr = window.KPICalculator.summarizeYear(periodMap);
    const remarks = await window.DataService.getYearlyRemarks(user.id);
    const a1Score = this.calcGroupA1(lastCommonObj);
    const exceedPct = totalTaskSlots ? window.KPICalculator.round2((totalExceed / totalTaskSlots) * 100) : 0;
    const rank = window.KPICalculator.classifyRank({
      total: yr.year.total, A: yr.year.A, A1Score: a1Score,
      focusCompleted: focusOkAll && totalTaskSlots > 0, exceedPct, hasFailedQuarter
    });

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
          <td>
            ${pid === "Q1_T9_10_11_2026" ? "Điểm gộp 03 tháng (khoản 6 Điều 22)" : ""}
            ${!d.hasData ? `<button class="btn btn-outline btn-sm" onclick="ModalKPI.open('${pid}')">📝 Nhập kỳ này</button>` : ""}
          </td>
        </tr>`;
    }).join("");

    const cond1 = yr.year.A >= 27 && a1Score >= 10;
    const cond2 = focusOkAll && totalTaskSlots > 0;
    const cond3 = exceedPct >= 30;
    const cond4 = !hasFailedQuarter;

    container.innerHTML = `
      <div class="table-scroll">
        <table class="kpi-table">
          <thead>
            <tr>
              <th>STT</th><th>Tháng / Quý (Biểu mẫu 04)</th><th>Điểm A (/30)</th>
              <th>Điểm B (/70)</th><th>Tổng (/100)</th><th>Ghi chú / Thao tác</th>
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
              <td>(Quý I × 3 + Tháng 12) ÷ 4</td>
            </tr>
            <tr style="background:#eff6ff;font-weight:700">
              <td style="text-align:center">10</td>
              <td>Học kỳ II (Tháng 01–06/2027, chia 6)</td>
              <td style="text-align:center">${yr.hk2.A.toFixed(2)}</td>
              <td style="text-align:center">${yr.hk2.B.toFixed(2)}</td>
              <td style="text-align:center;color:#1d4ed8">${yr.hk2.total.toFixed(2)}</td>
              <td>Tổng 6 tháng HK II ÷ 6</td>
            </tr>
            <tr style="background:#dcfce7;font-weight:800">
              <td style="text-align:center">11</td>
              <td>TỔNG HỢP ĐIỂM NĂM HỌC 2026–2027 (chia 10)</td>
              <td style="text-align:center">${yr.year.A.toFixed(2)}</td>
              <td style="text-align:center">${yr.year.B.toFixed(2)}</td>
              <td style="text-align:center;color:#059669;font-size:1rem">${yr.year.total.toFixed(2)}</td>
              <td>Chuyển vào Biểu mẫu 01 &amp; Phiếu NĐ 233</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- BIỂU MẪU 01: XÉT ĐIỀU KIỆN HOÀN THÀNH XUẤT SẮC -->
      <div class="admin-card" style="margin-top:16px">
        <h3>Biểu mẫu 01 — Xếp loại dự kiến: <span style="color:#1d4ed8">${rank}</span></h3>
        <div class="cond-grid">
          <div class="cond-box ${cond1 ? "pass" : "fail"}">${cond1 ? "✅" : "⬜"} Tiêu chí chung tốt (A ≥ 27đ, A1 = 10đ)</div>
          <div class="cond-box ${cond2 ? "pass" : "fail"}">${cond2 ? "✅" : "⬜"} Hoàn thành 100% mục tiêu trọng tâm (*)</div>
          <div class="cond-box ${cond3 ? "pass" : "fail"}">${cond3 ? "✅" : "⬜"} ≥ 30% lượt việc vượt mục tiêu (${totalExceed}/${totalTaskSlots} = ${exceedPct}%)</div>
          <div class="cond-box ${cond4 ? "pass" : "fail"}">${cond4 ? "✅" : "⬜"} Không có quý không hoàn thành nhiệm vụ</div>
        </div>
      </div>

      <div class="admin-card" style="margin-top:14px">
        <h3>Nhận xét, Đánh giá cuối năm (Đưa vào Phiếu xếp loại NĐ 233/2026)</h3>
        <div class="admin-grid">
          <div>
            <label><b>Ưu điểm (Tổ đánh giá):</b></label>
            <textarea id="rem-dept-pros" rows="2" style="width:100%">${remarks.deptPros || ""}</textarea>
            <label style="margin-top:8px;display:block"><b>Hạn chế, khuyết điểm (Tổ đánh giá):</b></label>
            <textarea id="rem-dept-cons" rows="2" style="width:100%">${remarks.deptCons || ""}</textarea>
          </div>
          <div>
            <label><b>Ưu điểm (Hiệu trưởng):</b></label>
            <textarea id="rem-prin-pros" rows="2" style="width:100%">${remarks.prinPros || ""}</textarea>
            <label style="margin-top:8px;display:block"><b>Hạn chế &amp; Phương án xử lý (nếu có):</b></label>
            <textarea id="rem-prin-cons" rows="2" style="width:100%">${remarks.prinCons || ""}</textarea>
          </div>
        </div>
        <button class="btn btn-primary" style="margin-top:10px" onclick="YearlySummary.saveRemarks()">💾 Lưu Nhận xét cuối năm</button>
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

  calcGroupA1(cc) {
    const a1Items = window.CommonCriteria.ITEMS.filter(i => i.group === "A1");
    return window.KPICalculator.round2(a1Items.reduce((acc, it) => {
      const val = (cc.principal && cc.principal[it.code] !== undefined) ? cc.principal[it.code]
        : (cc.dept && cc.dept[it.code] !== undefined) ? cc.dept[it.code]
        : (cc.self && cc.self[it.code] !== undefined) ? cc.self[it.code] : it.max;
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
