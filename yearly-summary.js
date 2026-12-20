window.YearlySummary = {
  _autoSaveTimer: null,
  _dirty: false,
  _unloadBound: false,

  setAutoSaveLabel(txt) {
    const el = document.getElementById("yr-autosave-status");
    if (el) el.innerText = txt;
  },

  scheduleAutoSave() {
    this._dirty = true;
    this.setAutoSaveLabel("⏳ Đang lưu...");
    if (this._autoSaveTimer) clearTimeout(this._autoSaveTimer);
    this._autoSaveTimer = setTimeout(() => {
      this._autoSaveTimer = null;
      this.persistRemarks(false);
    }, 450);
  },

  async flushAutoSave() {
    if (this._autoSaveTimer) {
      clearTimeout(this._autoSaveTimer);
      this._autoSaveTimer = null;
    }
    if (this._dirty) {
      await this.persistRemarks(false);
    }
  },

  async persistRemarks(showToast = false) {
    const user = window.App?.targetUser;
    if (!user) return;
    const dp = document.getElementById("rem-dept-pros");
    if (!dp) return;
    await window.DataService.saveYearlyRemarks(user.id, {
      deptPros: dp.value,
      deptCons: document.getElementById("rem-dept-cons")?.value || "",
      prinPros: document.getElementById("rem-prin-pros")?.value || "",
      prinCons: document.getElementById("rem-prin-cons")?.value || ""
    });
    this._dirty = false;
    this.setAutoSaveLabel("✅ Đã tự động lưu");
    if (showToast) {
      window.App.toast("✅ Đã lưu", "success");
    }
  },

  async render() {
    const user = window.App.targetUser;
    if (!user) return;
    if (!this._unloadBound) {
      this._unloadBound = true;
      window.addEventListener("beforeunload", () => this.flushAutoSave());
    }

    this._dirty = false;
    this.setAutoSaveLabel("☁️ Tự động lưu");
    const container = document.getElementById("yearly-summary-container");
    const tasks = await window.DataService.getUserTasks(user.id);
    const periodMap = {};

    const trackIds = [
      "Q1_T9_10_11_2026",
      "Q2_T12_2026_02_2027",
      "Q3_T3_5_2027",
      "Q4_T6_2027"
    ];

    let totalExceed = 0, totalTaskSlots = 0, focusOkAll = true, hasFailedQuarter = false;
    let lastCommonObj = { self: {}, dept: {}, principal: {} };

    for (const pid of trackIds) {
      const kpi = await window.DataService.getPeriodKPI(user.id, pid);
      const cc = await window.DataService.getCommonCriteria(user.id, pid);
      const bSum = window.KPICalculator.summarizePeriod(tasks, kpi.entries || {});
      const aScore = this.calcCommonTotal(cc, "principal", "dept", "self");
      const bScore = kpi.principalApproved ? bSum.totalBPrin : (kpi.deptApproved ? bSum.totalBDept : bSum.totalB);
      const tot = window.KPICalculator.round2(aScore + bScore);
      periodMap[pid] = {
        A: aScore,
        B: bScore,
        B_self: bSum.totalB,
        B_dept: bSum.totalBDept,
        B_prin: bSum.totalBPrin,
        total: tot,
        hasData: bSum.hasAnyEntry
      };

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
          <td style="text-align:center">
            ${d.hasData ? `<b>${d.B.toFixed(2)}</b><div class="muted" style="font-size:0.78rem">Tự:${d.B_self.toFixed(2)} | Tổ:${d.B_dept.toFixed(2)} | HT:${d.B_prin.toFixed(2)}</div>` : "—"}
          </td>
          <td style="text-align:center;font-weight:700">${d.hasData ? d.total.toFixed(2) : "—"}</td>
          <td>
            Hệ số ×${pObj.weight}
            ${!d.hasData ? `<button class="btn btn-outline btn-xs" style="margin-left:6px" onclick="ModalKPI.open('${pid}')">📝 Nhập kỳ này</button>` : ""}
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
              <th>STT</th><th>4 Quý đánh giá (Biểu mẫu 04)</th><th>Điểm A (/30)</th>
              <th>Điểm B (/70)</th><th>Tổng (/100)</th><th>Hệ số / Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="background:rgba(37,99,235,0.16);font-weight:700">
              <td style="text-align:center">5</td>
              <td>Sơ kết Học kỳ I (Quý I × 3 + Quý II × 3) ÷ 6</td>
              <td style="text-align:center">${yr.hk1.A.toFixed(2)}</td>
              <td style="text-align:center">${yr.hk1.B.toFixed(2)}</td>
              <td style="text-align:center;color:#60a5fa">${yr.hk1.total.toFixed(2)}</td>
              <td>Trung bình 6 tháng HK I</td>
            </tr>
            <tr style="background:rgba(37,99,235,0.16);font-weight:700">
              <td style="text-align:center">6</td>
              <td>Học kỳ II (Quý III × 3 + Quý IV × 1) ÷ 4</td>
              <td style="text-align:center">${yr.hk2.A.toFixed(2)}</td>
              <td style="text-align:center">${yr.hk2.B.toFixed(2)}</td>
              <td style="text-align:center;color:#60a5fa">${yr.hk2.total.toFixed(2)}</td>
              <td>Trung bình 4 tháng HK II</td>
            </tr>
            <tr style="background:rgba(16,185,129,0.22);font-weight:800">
              <td style="text-align:center">7</td>
              <td>TỔNG HỢP ĐIỂM NĂM HỌC 2026–2027 (chia 10)</td>
              <td style="text-align:center">${yr.year.A.toFixed(2)}</td>
              <td style="text-align:center">${yr.year.B.toFixed(2)}</td>
              <td style="text-align:center;color:#34d399;font-size:1rem">${yr.year.total.toFixed(2)}</td>
              <td>(Q1×3 + Q2×3 + Q3×3 + Q4×1) ÷ 10</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="admin-card" style="margin-top:16px">
        <h3>Biểu mẫu 01 — Xếp loại dự kiến: <span style="color:#60a5fa">${rank}</span></h3>
        <div class="cond-grid">
          <div class="cond-box ${cond1 ? "pass" : "fail"}">${cond1 ? "✅" : "⬜"} Tiêu chí chung tốt (A ≥ 27đ, A1 = 10đ)</div>
          <div class="cond-box ${cond2 ? "pass" : "fail"}">${cond2 ? "✅" : "⬜"} Hoàn thành 100% mục tiêu trọng tâm (*)</div>
          <div class="cond-box ${cond3 ? "pass" : "fail"}">${cond3 ? "✅" : "⬜"} ≥ 30% lượt việc vượt mục tiêu (${totalExceed}/${totalTaskSlots} = ${exceedPct}%)</div>
          <div class="cond-box ${cond4 ? "pass" : "fail"}">${cond4 ? "✅" : "⬜"} Không có quý không hoàn thành nhiệm vụ</div>
        </div>
      </div>

      <div class="admin-card" style="margin-top:14px">
        <h3>Nhận xét, Đánh giá cuối năm (Đưa vào Phiếu xếp loại NĐ 233/2026 — Tự động lưu khi gõ)</h3>
        <div class="admin-grid">
          <div>
            <label><b>Ưu điểm (Tổ đánh giá):</b></label>
            <textarea id="rem-dept-pros" rows="2" style="width:100%" oninput="YearlySummary.scheduleAutoSave()">${remarks.deptPros || ""}</textarea>
            <label style="margin-top:8px;display:block"><b>Hạn chế, khuyết điểm (Tổ đánh giá):</b></label>
            <textarea id="rem-dept-cons" rows="2" style="width:100%" oninput="YearlySummary.scheduleAutoSave()">${remarks.deptCons || ""}</textarea>
          </div>
          <div>
            <label><b>Ưu điểm (Hiệu trưởng):</b></label>
            <textarea id="rem-prin-pros" rows="2" style="width:100%" oninput="YearlySummary.scheduleAutoSave()">${remarks.prinPros || ""}</textarea>
            <label style="margin-top:8px;display:block"><b>Hạn chế &amp; Phương án xử lý (nếu có):</b></label>
            <textarea id="rem-prin-cons" rows="2" style="width:100%" oninput="YearlySummary.scheduleAutoSave()">${remarks.prinCons || ""}</textarea>
          </div>
        </div>
        <button class="btn btn-success" style="margin-top:10px" onclick="YearlySummary.saveRemarks()">💾 Lưu Nhận xét cuối năm</button>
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
    if (this._autoSaveTimer) {
      clearTimeout(this._autoSaveTimer);
      this._autoSaveTimer = null;
    }
    await this.persistRemarks(true);
  }
};
