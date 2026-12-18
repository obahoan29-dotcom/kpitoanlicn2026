window.KPICalculator = {
  round2(num) {
    return Math.round((Number(num || 0) + Number.EPSILON) * 100) / 100;
  },

  // Công thức chuẩn File 2 & File 8: KPI (%) = SL*20% + CL*65% + TĐ*15%; Điểm = điểm giao * KPI / 100
  calcRow(points, sl, cl, td) {
    const rawKPI = Number(sl || 0) * 0.20 + Number(cl || 0) * 0.65 + Number(td || 0) * 0.15;
    const score = this.round2(Number(points || 0) * rawKPI / 100);
    return {
      kpi: this.round2(rawKPI),
      rawKPI,
      score
    };
  },

  // Tổng hợp điểm theo 6 trục của 1 kỳ
  summarizePeriod(tasks, entriesMap) {
    const byAxis = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    let totalB = 0;
    let exceedCount = 0;
    let focusAllOk = true;
    let hasAnyEntry = false;

    tasks.forEach((t, idx) => {
      const key = t.code || `ROW_${idx}`;
      const e = entriesMap[key];
      if (e) {
        hasAnyEntry = true;
        const res = this.calcRow(t.points, e.sl, e.cl, e.td);
        if (byAxis[t.axis] !== undefined) {
          byAxis[t.axis] = this.round2(byAxis[t.axis] + res.score);
        }
        totalB = this.round2(totalB + res.score);
        if (res.rawKPI >= 99.99 || (Number(e.sl) >= 100 || Number(e.cl) >= 100 || Number(e.td) >= 100)) {
          // Đạt mức vượt ở mục tiêu / KPI
          if (res.rawKPI >= 96) exceedCount++;
        }
        if (t.isFocus && res.rawKPI < 85) focusAllOk = false;
      } else if (t.isFocus) {
        focusAllOk = false;
      }
    });

    return { byAxis, totalB, exceedCount, totalTasks: tasks.length, focusAllOk, hasAnyEntry };
  },

  // Tổng hợp năm học theo Biểu mẫu 04 (File 4)
  summarizeYear(periodScores) {
    // periodScores: { periodId: { A, B, total, hasData } }
    const p = (id) => periodScores[id] || { A: 0, B: 0, total: 0, hasData: false };
    const q1 = p("Q1_T9_10_11_2026"); // đánh giá gộp 3 tháng -> nhân 3
    const t12 = p("T12_2026");
    const t01 = p("T01_2027");
    const t02 = p("T02_2027");
    const t03 = p("T03_2027");
    const t04 = p("T04_2027");
    const t05 = p("T05_2027");
    const t06 = p("T06_2027");

    const hk1A = this.round2((q1.A * 3 + t12.A) / 4);
    const hk1B = this.round2((q1.B * 3 + t12.B) / 4);
    const hk1Total = this.round2(hk1A + hk1B);

    const hk2A = this.round2((t01.A + t02.A + t03.A + t04.A + t05.A + t06.A) / 6);
    const hk2B = this.round2((t01.B + t02.B + t03.B + t04.B + t05.B + t06.B) / 6);
    const hk2Total = this.round2(hk2A + hk2B);

    const yearA = this.round2((q1.A * 3 + t12.A + t01.A + t02.A + t03.A + t04.A + t05.A + t06.A) / 10);
    const yearB = this.round2((q1.B * 3 + t12.B + t01.B + t02.B + t03.B + t04.B + t05.B + t06.B) / 10);
    const yearTotal = this.round2(yearA + yearB);

    return {
      hk1: { A: hk1A, B: hk1B, total: hk1Total },
      hk2: { A: hk2A, B: hk2B, total: hk2Total },
      year: { A: yearA, B: yearB, total: yearTotal }
    };
  },

  // Kiểm tra xếp loại theo NĐ 233/2026/NĐ-CP & Biểu mẫu 01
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