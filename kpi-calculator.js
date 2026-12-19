window.KPICalculator = {
  round2(num) {
    return Math.round((Number(num || 0) + Number.EPSILON) * 100) / 100;
  },

  // Phân tích 1 ô công thức: "28/28" -> 1, "26/28" -> 0.92857, "95%" -> 0.95, "0.9" -> 0.9, "90" -> 0.9, "0"/"" -> 0
  parseFormulaTerm(raw) {
    const s = String(raw ?? "").trim().replace(",", ".");
    if (!s || s === "0") return 0;
    if (s.includes("/")) {
      const parts = s.split("/");
      const a = parseFloat(parts[0]);
      const b = parseFloat(parts[1]);
      if (isNaN(a) || isNaN(b) || b === 0) return 0;
      return Math.max(0, a / b);
    }
    if (s.endsWith("%")) {
      const p = parseFloat(s.slice(0, -1));
      return isNaN(p) ? 0 : Math.max(0, p / 100);
    }
    const v = parseFloat(s);
    if (isNaN(v) || v <= 0) return 0;
    return v > 1 ? v / 100 : v;
  },

  // Tính mức chấm (%) theo công thức động: multPct × (tổng ô khác 0) / N
  calcDynamicLevel(multPct, boxes) {
    const mult = Number(multPct ?? 90);
    const arr = Array.isArray(boxes) ? boxes : [];
    let sum = 0;
    let count = 0;
    arr.forEach(raw => {
      const str = String(raw ?? "").trim();
      if (!str || str === "0") return;
      const val = this.parseFormulaTerm(str);
      if (val > 0) {
        sum += val;
        count++;
      }
    });
    if (count === 0) return { pct: 0, count: 0 };
    return { pct: this.round2(mult * (sum / count)), count };
  },

  // Chuẩn hóa tính 1 dòng (hỗ trợ cả entry mới dạng công thức lẫn entry cũ sl/cl/td)
  calcEntryMetrics(points, entry) {
    const e = entry || {};
    const slPct = Array.isArray(e.slBoxes)
      ? this.calcDynamicLevel(e.slMult ?? 90, e.slBoxes).pct
      : Number(e.sl ?? 90);
    const clPct = Array.isArray(e.clBoxes)
      ? this.calcDynamicLevel(e.clMult ?? 90, e.clBoxes).pct
      : Number(e.cl ?? 90);
    const tdPct = Array.isArray(e.tdBoxes)
      ? this.calcDynamicLevel(e.tdMult ?? 90, e.tdBoxes).pct
      : Number(e.td ?? 90);

    const slContrib = this.round2(slPct * 0.20);
    const clContrib = this.round2(clPct * 0.65);
    const tdContrib = this.round2(tdPct * 0.15);
    const kpiTotal = this.round2(slContrib + clContrib + tdContrib);
    const score = this.round2(Number(points || 0) * kpiTotal / 100);

    return {
      slPct, clPct, tdPct,
      slContrib, clContrib, tdContrib,
      kpiTotal,
      score
    };
  },

  // Giữ tương thích ngược cho ExportWord & các module khác
  calcRow(points, sl, cl, td) {
    const rawKPI = Number(sl || 0) * 0.20 + Number(cl || 0) * 0.65 + Number(td || 0) * 0.15;
    const score = this.round2(Number(points || 0) * rawKPI / 100);
    return { kpi: this.round2(rawKPI), rawKPI, score };
  },

  // Tổng hợp điểm Phần B theo 6 trục (bao gồm Tự chấm, Tổ chấm, Hiệu trưởng chấm)
  summarizePeriod(tasks, entriesMap) {
    const byAxis = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    let totalB = 0;
    let totalBDept = 0;
    let totalBPrin = 0;
    let exceedCount = 0;
    let focusAllOk = true;
    let hasAnyEntry = false;

    tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = entriesMap[key];
      const m = this.calcEntryMetrics(t.points, e);
      const selfScore = (e && e.manualScore !== undefined) ? Number(e.manualScore) : m.score;
      const deptScore = (e && e.deptScore !== undefined) ? Number(e.deptScore) : selfScore;
      const prinScore = (e && e.prinScore !== undefined) ? Number(e.prinScore) : deptScore;

      if (e) {
        hasAnyEntry = true;
        if (byAxis[t.axis] !== undefined) {
          byAxis[t.axis] = this.round2(byAxis[t.axis] + selfScore);
        }
        totalB = this.round2(totalB + selfScore);
        totalBDept = this.round2(totalBDept + deptScore);
        totalBPrin = this.round2(totalBPrin + prinScore);

        if (m.kpiTotal >= 96 || m.slPct >= 100 || m.clPct >= 100 || m.tdPct >= 100) {
          if (m.kpiTotal >= 96) exceedCount++;
        }
        if (t.isFocus && m.kpiTotal < 85) focusAllOk = false;
      } else if (t.isFocus) {
        focusAllOk = false;
      }
    });

    return {
      byAxis,
      totalB,
      totalBDept: hasAnyEntry ? totalBDept : 0,
      totalBPrin: hasAnyEntry ? totalBPrin : 0,
      exceedCount,
      totalTasks: tasks.length,
      focusAllOk,
      hasAnyEntry
    };
  },

  // Tổng hợp năm học theo 4 Quý đồng nhất: Quý I (×3), Quý II (×3), Quý III (×3), Quý IV (×1) -> chia 10
  summarizeYear(periodScores) {
    const p = (id) => periodScores[id] || { A: 0, B: 0, total: 0, hasData: false };
    const q1 = p("Q1_T9_10_11_2026");      // 3 tháng
    const q2 = p("Q2_T12_2026_02_2027");   // 3 tháng
    const q3 = p("Q3_T3_5_2027");          // 3 tháng
    const q4 = p("Q4_T6_2027");            // 1 tháng

    const hk1A = this.round2((q1.A * 3 + q2.A * 3) / 6);
    const hk1B = this.round2((q1.B * 3 + q2.B * 3) / 6);
    const hk1Total = this.round2(hk1A + hk1B);

    const hk2A = this.round2((q3.A * 3 + q4.A * 1) / 4);
    const hk2B = this.round2((q3.B * 3 + q4.B * 1) / 4);
    const hk2Total = this.round2(hk2A + hk2B);

    const yearA = this.round2((q1.A * 3 + q2.A * 3 + q3.A * 3 + q4.A * 1) / 10);
    const yearB = this.round2((q1.B * 3 + q2.B * 3 + q3.B * 3 + q4.B * 1) / 10);
    const yearTotal = this.round2(yearA + yearB);

    return {
      hk1: { A: hk1A, B: hk1B, total: hk1Total },
      hk2: { A: hk2A, B: hk2B, total: hk2Total },
      year: { A: yearA, B: yearB, total: yearTotal }
    };
  },

  classifyRank({ total, A, A1Score, focusCompleted, exceedPct, hasFailedQuarter }) {
    const condA = A >= 27 && A1Score >= 10;
    const condExceed = exceedPct >= 30;
    if (total >= 90 && condA && focusCompleted && condExceed && !hasFailedQuarter) {
      return "Hoàn thành xuất sắc nhiệm vụ";
    }
    if (total >= 70) return "Hoàn thành tốt nhiệm vụ";
    if (total >= 50) return "Hoàn thành nhiệm vụ";
    return "Không hoàn thành nhiệm vụ";
  }
};
