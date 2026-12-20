window.ExportWordND233 = {
  FONT: "Times New Roman",
  C: {
    navy: "0B3B99",
    blueDark: "1E3A8A",
    headerFill: "DBEAFE",
    altFill: "F8FAFC",
    grpFill: "E0E7FF",
    subgrpFill: "EFF6FF",
    sumFill: "DCFCE7",
    sumText: "065F46",
    border: "334155",
    muted: "475569",
    text: "0F172A",
    accentBlue: "1D4ED8"
  },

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

  openExportMenu() {
    const role = window.App.currentUser?.role;
    const isAdm = (role === "admin");
    const isRev = (role === "admin" || role === "dept_head");
    document.getElementById("btn-batch-zip-school")?.classList.toggle("hidden", !isAdm);
    document.getElementById("btn-batch-zip-dept")?.classList.toggle("hidden", !isRev);
    document.getElementById("export-forms-modal").classList.remove("hidden");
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

  /* =========================================================
     LẤY DỮ LIỆU TRỰC TIẾP TỪ MODAL KPI / TIÊU CHÍ CHUNG
  ========================================================= */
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
     CÁC HÀM DỰNG THÀNH PHẦN DOCX CHUẨN OPENXML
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
      color: o.color || this.C.text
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
        spacing: { before: o.before ?? 20, after: o.after ?? 30, line: o.line ?? 255 },
        keepNext: Boolean(o.keepNext),
        border: o.leftAccent ? { left: { style: D.BorderStyle.SINGLE, size: 18, color: this.C.accentBlue, space: 6 } } : undefined,
        shading: o.bg ? { type: D.ShadingType.CLEAR, fill: o.bg, color: "auto" } : undefined,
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
                para("SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH NINH BÌNH", { align: D.AlignmentType.CENTER, size: 21, before: 0, after: 10 }),
                para("TRƯỜNG THPT YÊN KHÁNH B", { align: D.AlignmentType.CENTER, size: 21, bold: true, before: 0, after: 10 }),
                para("_______________________", { align: D.AlignmentType.CENTER, size: 18, before: 0, after: 20 })
              ], w1, { noBorder: true, margins: { top: 0, bottom: 0, left: 20, right: 20 } }),
              cell([
                para("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", { align: D.AlignmentType.CENTER, size: 21, bold: true, before: 0, after: 10 }),
                para("Độc lập - Tự do - Hạnh phúc", { align: D.AlignmentType.CENTER, size: 21, bold: true, before: 0, after: 10 }),
                para("___________________________", { align: D.AlignmentType.CENTER, size: 18, before: 0, after: 20 })
              ], w2, { noBorder: true, margins: { top: 0, bottom: 0, left: 20, right: 20 } })
            ]
          })
        ], totalW)
      ];
      if (formLabel) {
        out.push(para(formLabel, { align: D.AlignmentType.RIGHT, italic: true, size: 20, color: this.C.muted, before: 30, after: 30 }));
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
        run("Họ và tên: ", { size: 21 }), run(user.fullName, { size: 21, bold: true }),
        run("   |   Tổ: ", { size: 21 }), run(deptName, { size: 21, bold: true }),
        run("   |   Năm sinh: ", { size: 21 }), run(String(birth), { size: 21, bold: true }),
        run("   |   Trình độ: ", { size: 21 }), run(deg, { size: 21, bold: true }),
        run("   |   HSL: ", { size: 21 }), run(hsl, { size: 21, bold: true })
      ];
      const line2 = [
        run("Vị trí việc làm: ", { size: 21 }), run(`${jobText} (${user.permissionLabel || user.role})`, { size: 21, bold: true }),
        run("   |   Đăng ký thi đua: ", { size: 21 }), run(emu, { size: 21, bold: true })
      ];
      const line3 = [
        run("Năm công tác: ", { size: 21 }), run(window.APP_CONFIG.SCHOOL_YEAR, { size: 21, bold: true })
      ];
      if (extraLabel) {
        line3.push(run(`   |   ${extraLabel}: `, { size: 21 }), run(extraVal, { size: 21, bold: true }));
      }
      line3.push(run("   |   Căn cứ phân công: ", { size: 21 }), run(assign, { size: 21 }));

      return [
        para(line1, { leftAccent: true, bg: this.C.altFill, before: 30, after: 15 }),
        para(line2, { leftAccent: true, bg: this.C.altFill, before: 15, after: 15 }),
        para(line3, { leftAccent: true, bg: this.C.altFill, before: 15, after: 80 })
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
            para(c.dateLine || "Yên Khánh, ngày … tháng … năm 2027", { align: D.AlignmentType.CENTER, italic: true, size: 20, before: 60, after: 20 }),
            para(c.role, { align: D.AlignmentType.CENTER, bold: true, size: 20, before: 10, after: 15 }),
            ...(c.sub ? [para(c.sub, { align: D.AlignmentType.CENTER, italic: true, size: 18, before: 0, after: 15 })] : []),
            para("(Ký, ghi rõ họ tên)", { align: D.AlignmentType.CENTER, italic: true, size: 18, before: 0, after: 550 }),
            para(c.name, { align: D.AlignmentType.CENTER, bold: true, size: 21, before: 40, after: 20 })
          ], widths[idx], { noBorder: true, margins: { top: 40, bottom: 20, left: 40, right: 40 } }))
        })
      ], totalW);
    };

    const makeDoc = (children, landscape = false) => new D.Document({
      styles: { default: { document: { run: { font: this.FONT, size: 20, color: this.C.text } } } },
      sections: [{
        properties: {
          page: {
            size: landscape
              ? { orientation: D.PageOrientation.LANDSCAPE, width: 16838, height: 11906 }
              : { orientation: D.PageOrientation.PORTRAIT, width: 11906, height: 16838 },
            margin: { top: 680, right: 720, bottom: 680, left: 720 }
          }
        },
        children
      }]
    });

    return { D, run, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeDoc };
  },

  /* =========================================================
     1. BIỂU MẪU 02 (.DOCX)
  ========================================================= */
  async buildBM02Docx(u) {
    const { D, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeDoc } = this.dxTools();
    const tasks = await this.getLiveTasks(u.id);
    const { deptName, deptHeadName } = await this.getSigners(u);
    const W = 15400;
    const widths = [550, 1250, 3100, 2250, 2200, 2100, 1250, 900, 1800];
    let totalPts = 0;

    const headerRow = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: [
        "STT", "Trục / mã sản phẩm", "Nhiệm vụ", "Sản phẩm đầu ra",
        "Số lượng, đơn vị tính", "Yêu cầu chất lượng và mục tiêu",
        "Thời hạn / mốc tiến độ", "Điểm giao", "Minh chứng / nơi lưu"
      ].map((t, i) => cell(t, widths[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 19 }))
    });

    const dataRows = tasks.map((t, i) => {
      const pts = Number(t.points || 0);
      totalPts = window.KPICalculator.round2(totalPts + pts);
      const qpParts = String(t.qualityProgress || "").split("|");
      const qualReq = qpParts[0]?.trim() || "Đạt yêu cầu chuyên môn";
      const timeline = qpParts[1]?.trim() || "Theo lịch năm/quý";
      const fill = i % 2 === 1 ? this.C.altFill : undefined;
      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(String(t.customStt || (i + 1)), widths[0], { align: D.AlignmentType.CENTER, fill }),
          cell(`${t.axis} / ${t.code}${t.isFocus ? " (*)" : ""}`, widths[1], { align: D.AlignmentType.CENTER, bold: true, fill }),
          cell(t.task, widths[2], { fill }),
          cell(t.output, widths[3], { fill }),
          cell(t.qtyUnit, widths[4], { fill }),
          cell(qualReq, widths[5], { fill }),
          cell(timeline, widths[6], { align: D.AlignmentType.CENTER, fill }),
          cell(this.fmt(pts), widths[7], { align: D.AlignmentType.CENTER, bold: true, fill }),
          cell(t.storageNote || "Hồ sơ cá nhân / tổ", widths[8], { fill })
        ]
      });
    });

    const sumRow = new D.TableRow({
      cantSplit: true,
      children: [
        cell("Tổng điểm giao (T1=25; T2=10; T3=10; T4=10; T5=8; T6=7)", widths.slice(0, 7).reduce((a, b) => a + b, 0), {
          colSpan: 7, align: D.AlignmentType.RIGHT, bold: true, color: this.C.sumText, fill: this.C.sumFill
        }),
        cell(this.fmt(totalPts), widths[7], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill }),
        cell("", widths[8], { fill: this.C.sumFill })
      ]
    });

    const children = [
      ...headerBlock("Biểu mẫu 02 (Phụ lục 5)", W),
      para("DANH MỤC SẢN PHẨM, CÔNG VIỆC GIAO CHO VIÊN CHỨC", { align: D.AlignmentType.CENTER, bold: true, size: 26, color: this.C.navy, before: 80, after: 80 }),
      ...userInfoBlock(u, deptName, "Kỳ/thời gian theo dõi", "Cả năm / Quý"),
      makeTable(widths, [headerRow, ...dataRows, sumRow], W),
      para("Đánh dấu (*) ở cột Trục / mã sản phẩm đối với công việc là mục tiêu trọng tâm của quý (khoản 2 Điều 19 Quy chế). Điều chỉnh (nếu có): Không.", { italic: true, size: 19, color: this.C.muted, before: 70, after: 70 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm 2026", role: "VIÊN CHỨC ĐƯỢC GIAO NHIỆM VỤ", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2026", role: "NGƯỜI CÓ THẨM QUYỀN GIAO NHIỆM VỤ", name: deptHeadName }
      ])
    ];
    return makeDoc(children, true);
  },

  /* =========================================================
     2. BIỂU MẪU 03 (.DOCX)
  ========================================================= */
  async buildBM03Docx(u, pid) {
    const { D, run, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeDoc } = this.dxTools();
    const pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === pid)?.label || pid;
    const [tasks, kpiData, cc, adminHints, signers] = await Promise.all([
      this.getLiveTasks(u.id),
      this.getLivePeriodKPI(u.id, pid),
      this.getLiveCommonCriteria(u.id, pid),
      window.DataService.getKpiHints(),
      this.getSigners(u)
    ]);

    const an = this.analyzeKpiRows(tasks, kpiData.entries || {}, adminHints);
    const ccSum = this.extractCommonBreakdown(cc);
    const aScore = kpiData.principalApproved ? ccSum.totalA.prin : (kpiData.deptApproved ? ccSum.totalA.dept : ccSum.totalA.self);
    const bScore = kpiData.principalApproved ? an.totalBPrin : (kpiData.deptApproved ? an.totalBDept : an.totalB);
    const totalPeriod = window.KPICalculator.round2(aScore + bScore);
    const avgKpiPct = an.totalCol8 > 0 ? (an.totalB / an.totalCol8) * 100 : 0;
    const activeAxis = kpiData.principalApproved ? an.byAxisPrin : (kpiData.deptApproved ? an.byAxisDept : an.byAxisSelf);

    const W = 15400;
    const widths = [500, 1050, 2850, 3550, 800, 800, 800, 800, 850, 1500, 1900];

    const headerRow = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: [
        "STT", "Trục / mã", "Chỉ tiêu và mốc được giao", "Kết quả thực tế, ngày hoàn thành",
        "Điểm giao", "SL (%)", "CL (%)", "TĐ (%)", "KPI (%)", "Điểm đạt", "Minh chứng / căn cứ chấm"
      ].map((t, i) => cell(t, widths[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 18 }))
    });

    const dataRows = an.rows.map((r, i) => {
      const fill = i % 2 === 1 ? this.C.altFill : undefined;
      const targetParas = [para(r.t.task, { bold: true, size: 18, before: 10, after: 15 })];
      if (r.t.qtyUnit) targetParas.push(para(`• Chỉ tiêu: ${r.t.qtyUnit}`, { size: 17, color: this.C.muted, before: 10, after: 10 }));
      if (r.t.qualityProgress) targetParas.push(para(`• Yêu cầu: ${r.t.qualityProgress}`, { size: 17, color: this.C.muted, before: 10, after: 10 }));

      const actualParas = [
        para([run("SL: ", { bold: true, size: 18 }), run(r.slTxt, { size: 18 }), ...(r.fSl ? [run(` (${r.fSl})`, { italic: true, size: 17, color: this.C.muted })] : [])], { before: 10, after: 15 }),
        para([run("CL: ", { bold: true, size: 18 }), run(r.clTxt, { size: 18 }), ...(r.fCl ? [run(` (${r.fCl})`, { italic: true, size: 17, color: this.C.muted })] : [])], { before: 10, after: 15 }),
        para([run("TĐ: ", { bold: true, size: 18 }), run(r.tdTxt, { size: 18 }), ...(r.fTd ? [run(` (${r.fTd})`, { italic: true, size: 17, color: this.C.muted })] : [])], { before: 10, after: 10 })
      ];

      const scoreParas = [
        para(`Tự: ${this.fmt(r.selfSc)}`, { align: D.AlignmentType.CENTER, bold: true, size: 19, color: this.C.sumText, before: 10, after: 15 }),
        para(`Tổ: ${this.fmt(r.deptSc)} | HT: ${this.fmt(r.prinSc)}`, { align: D.AlignmentType.CENTER, size: 17, color: this.C.muted, before: 10, after: 10 })
      ];

      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(r.stt, widths[0], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(`${r.t.axis} / ${r.t.code}${r.t.isFocus ? " (*)" : ""}`, widths[1], { align: D.AlignmentType.CENTER, bold: true, size: 18, fill }),
          cell(targetParas, widths[2], { fill }),
          cell(actualParas, widths[3], { fill }),
          cell(this.fmt(r.t.points), widths[4], { align: D.AlignmentType.CENTER, bold: true, size: 18, fill }),
          cell(`${this.fmt(r.m.slPct)}%`, widths[5], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(`${this.fmt(r.m.clPct)}%`, widths[6], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(`${this.fmt(r.m.tdPct)}%`, widths[7], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(`${this.fmt(r.m.kpiTotal)}%`, widths[8], { align: D.AlignmentType.CENTER, bold: true, color: this.C.blueDark, size: 18, fill }),
          cell(scoreParas, widths[9], { fill }),
          cell(r.locStr, widths[10], { size: 18, fill })
        ]
      });
    });

    const sumRow = new D.TableRow({
      cantSplit: true,
      children: [
        cell("Tổng điểm giao & điểm đạt phần B trong kỳ", widths.slice(0, 4).reduce((a, b) => a + b, 0), {
          colSpan: 4, align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 19
        }),
        cell(this.fmt(an.totalCol8), widths[4], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 18 }),
        cell("—", widths[5], { align: D.AlignmentType.CENTER, fill: this.C.sumFill, size: 18 }),
        cell("—", widths[6], { align: D.AlignmentType.CENTER, fill: this.C.sumFill, size: 18 }),
        cell("—", widths[7], { align: D.AlignmentType.CENTER, fill: this.C.sumFill, size: 18 }),
        cell(`${this.fmt(avgKpiPct)}%`, widths[8], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 18 }),
        cell([
          para(`Tự: ${this.fmt(an.totalB)}`, { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, size: 18, before: 10, after: 10 }),
          para(`Tổ: ${this.fmt(an.totalBDept)} | HT: ${this.fmt(an.totalBPrin)}`, { align: D.AlignmentType.CENTER, color: this.C.sumText, size: 16, before: 10, after: 10 })
        ], widths[9], { fill: this.C.sumFill }),
        cell("", widths[10], { fill: this.C.sumFill })
      ]
    });

    const axW = [3400, 2000, 2000, 2000, 2000, 2000, 2000];
    const axisTable = makeTable(axW, [
      new D.TableRow({
        cantSplit: true,
        children: ["Nội dung", "T1 / 25", "T2 / 10", "T3 / 10", "T4 / 10", "T5 / 8", "T6 / 7"]
          .map((t, i) => cell(t, axW[i], { align: D.AlignmentType.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 19 }))
      }),
      new D.TableRow({
        cantSplit: true,
        children: [
          cell("Điểm đạt theo trục", axW[0], { bold: true, fill: this.C.subgrpFill, size: 19 }),
          ...["T1", "T2", "T3", "T4", "T5", "T6"].map((id, idx) =>
            cell(this.fmt(activeAxis[id]), axW[idx + 1], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.subgrpFill, size: 19 })
          )
        ]
      })
    ], W);

    const children = [
      ...headerBlock("Biểu mẫu 03 (Phụ lục 5)", W),
      para("BẢNG THEO DÕI VÀ TÍNH ĐIỂM KẾT QUẢ QUÝ", { align: D.AlignmentType.CENTER, bold: true, size: 26, color: this.C.navy, before: 80, after: 80 }),
      ...userInfoBlock(u, signers.deptName, "Quý hoặc thời gian theo dõi", pLabel),
      makeTable(widths, [headerRow, ...dataRows, sumRow], W),
      para("KPI (%) = SL × 20% + CL × 65% + TĐ × 15%; điểm công việc = điểm giao × KPI ÷ 100. Vượt: 100%; đạt: 90%; chưa đạt: 90% × tỷ lệ đáp ứng. Làm tròn điểm từng dòng đến 02 chữ số thập phân.", { italic: true, size: 19, color: this.C.muted, before: 60, after: 60 }),
      para("Tổng hợp kỳ theo dõi", { bold: true, size: 22, color: this.C.navy, before: 80, after: 40, keepNext: true }),
      axisTable,
      para([
        run("Tiêu chí chung (A): ", { bold: true, size: 21 }), run(`${this.fmt(aScore)}/30.   `, { size: 21 }),
        run("Kết quả nhiệm vụ (B): ", { bold: true, size: 21 }), run(`${this.fmt(bScore)}/70.   `, { size: 21 }),
        run("Tổng điểm kỳ (A+B): ", { bold: true, size: 21 }), run(`${this.fmt(totalPeriod)}/100.   `, { bold: true, size: 21, color: this.C.navy }),
        run("Số lượt vượt mục tiêu: ", { bold: true, size: 21 }), run(`${an.exceedCount}/${an.totalTasks}.`, { size: 21 })
      ], { before: 80, after: 30 }),
      para([
        run("Việc chưa đạt (ghi rõ công việc là mục tiêu trọng tâm (*) nếu có), lý do, nội dung cần khắc phục: ", { bold: true, size: 20 }),
        run(an.unachievedList.length ? an.unachievedList.join("; ") : "Không có nhiệm vụ chưa đạt.", { size: 20 })
      ], { before: 20, after: 60 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm …", role: "VIÊN CHỨC TỰ THEO DÕI", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm …", role: "NGƯỜI THEO DÕI, ĐÁNH GIÁ", name: signers.deptHeadName }
      ])
    ];
    return makeDoc(children, true);
  },

  /* =========================================================
     3. BIỂU MẪU 07 (.DOCX — 2 BẢNG SONG SONG NHƯ FILE MẪU)
  ========================================================= */
  async buildBM07Docx(u, pid) {
    const { D, run, para, cell, makeTable, headerBlock, sigTable, makeDoc } = this.dxTools();
    const [cc, signers] = await Promise.all([
      this.getLiveCommonCriteria(u.id, pid),
      this.getSigners(u)
    ]);
    const pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === pid)?.label || pid;
    const b = this.extractCommonBreakdown(cc);

    const W = 15400;
    const outerW = [7550, 300, 7550];
    const innerW = [650, 3000, 925, 925, 925, 925];

    const mkHead = () => new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: ["Mã", "Tiêu chí (ghi tóm tắt)", "Tối đa", "Tự chấm", "Tổ", "Hiệu trưởng"]
        .map((t, i) => cell(t, innerW[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 18 }))
    });

    const mkRow = (it, idx) => {
      const fill = idx % 2 === 1 ? this.C.altFill : undefined;
      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(it.code, innerW[0], { align: D.AlignmentType.CENTER, bold: true, size: 18, fill }),
          cell(this.SHORT_CC_TITLES[it.code] || it.title, innerW[1], { size: 18, fill }),
          cell(this.fmt(it.max), innerW[2], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(this.fmt(b.val("self", it.code, it.max)), innerW[3], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(this.fmt(b.val("dept", it.code, it.max)), innerW[4], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(this.fmt(b.val("principal", it.code, it.max)), innerW[5], { align: D.AlignmentType.CENTER, size: 18, fill })
        ]
      });
    };

    const mkGrp = (code, label, maxV, grp) => new D.TableRow({
      cantSplit: true,
      children: [
        cell(code, innerW[0], { align: D.AlignmentType.CENTER, bold: true, color: this.C.blueDark, fill: this.C.grpFill, size: 18 }),
        cell(label, innerW[1], { bold: true, color: this.C.blueDark, fill: this.C.grpFill, size: 18 }),
        cell(this.fmt(maxV), innerW[2], { align: D.AlignmentType.CENTER, bold: true, color: this.C.blueDark, fill: this.C.grpFill, size: 18 }),
        cell(this.fmt(grp.self), innerW[3], { align: D.AlignmentType.CENTER, bold: true, color: this.C.blueDark, fill: this.C.grpFill, size: 18 }),
        cell(this.fmt(grp.dept), innerW[4], { align: D.AlignmentType.CENTER, bold: true, color: this.C.blueDark, fill: this.C.grpFill, size: 18 }),
        cell(this.fmt(grp.prin), innerW[5], { align: D.AlignmentType.CENTER, bold: true, color: this.C.blueDark, fill: this.C.grpFill, size: 18 })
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
      para("BẢNG CHẤM CHI TIẾT TIÊU CHÍ CHUNG CỦA VIÊN CHỨC", { align: D.AlignmentType.CENTER, bold: true, size: 26, color: this.C.navy, before: 70, after: 30 }),
      para([
        run("Họ và tên: ", { size: 20 }), run(u.fullName, { size: 20, bold: true }),
        run("   |   Tổ: ", { size: 20 }), run(signers.deptName, { size: 20, bold: true }),
        run("   |   Vị trí việc làm: ", { size: 20 }), run(u.jobTitle || "Giáo viên", { size: 20, bold: true }),
        run("   |   Quý/năm học: ", { size: 20 }), run(pLabel, { size: 20, bold: true })
      ], { align: D.AlignmentType.CENTER, before: 10, after: 25 }),
      para("Đối chiếu Phụ lục 2 Quy chế đánh giá (A1: Đạt đầy đủ=1,0; Có hạn chế=0,5; Vi phạm=0 | A2, A3: Tốt/Khá/Đạt/Chưa đạt). Với Tổ trưởng: không ghi cột Tổ.", { align: D.AlignmentType.CENTER, italic: true, size: 18, color: this.C.muted, before: 10, after: 60 }),
      sideBySide,
      para([
        run("Căn cứ giải trình khi chấm dưới mức cao nhất: ", { bold: true, size: 20 }),
        run(cc.reason || "Thực hiện đầy đủ các tiêu chí chung theo quy định.", { size: 20 })
      ], { before: 80, after: 30 }),
      para([
        run("Cộng A1 + A2 + A3: ", { bold: true, size: 21 }),
        run(`Tự chấm = ${this.fmt(b.totalA.self)} / 30,00 điểm   |   Tổ = ${this.fmt(b.totalA.dept)} / 30,00 điểm   |   Hiệu trưởng = ${this.fmt(b.totalA.prin)} / 30,00 điểm`, { bold: true, size: 21, color: this.C.sumText }),
        run("; chuyển điểm nhóm và tổng điểm A vào Biểu mẫu 01, Biểu mẫu 03, Biểu mẫu 04.", { size: 20 })
      ], { before: 20, after: 60 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm …", role: "NGƯỜI LẬP BẢNG", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm …", role: "NGƯỜI XÁC NHẬN", name: signers.deptHeadName }
      ])
    ];
    return makeDoc(children, true);
  },

  /* =========================================================
     4. BIỂU MẪU 04 (.DOCX — ĐẦY ĐỦ 11 DÒNG & MỨC QUÝ)
  ========================================================= */
  async buildBM04Docx(u) {
    const { D, run, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeDoc } = this.dxTools();
    const [tasks, signers] = await Promise.all([
      this.getLiveTasks(u.id),
      this.getSigners(u)
    ]);

    const trackIds = ["Q1_T9_10_11_2026", "Q2_T12_2026_02_2027", "Q3_T3_5_2027", "Q4_T6_2027"];
    const pMap = {};
    const qRanks = {};

    for (const pid of trackIds) {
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
    const yr = window.KPICalculator.summarizeYear(pMap);

    const hk1A = window.KPICalculator.round2((q1.A * 3 + q2.A * 1) / 4);
    const hk1B = window.KPICalculator.round2((q1.B * 3 + q2.B * 1) / 4);
    const hk1Tot = window.KPICalculator.round2(hk1A + hk1B);

    const hk2A = window.KPICalculator.round2((q2.A * 2 + q3.A * 3 + q4.A * 1) / 6);
    const hk2B = window.KPICalculator.round2((q2.B * 2 + q3.B * 3 + q4.B * 1) / 6);
    const hk2Tot = window.KPICalculator.round2(hk2A + hk2B);

    const W = 10400;
    const widths = [550, 2750, 950, 950, 1050, 2100, 2050];

    const headerRow = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: ["STT", "Tháng / Quý", "A / 30", "B / 70", "Tổng / 100", "Căn cứ xác nhận kỳ", "Ghi chú về thời gian công tác / kết quả"]
        .map((t, i) => cell(t, widths[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 19 }))
    });

    const monthRows = [
      { stt: 1, label: "Quý I: Tháng 9, 10, 11/2026 (đánh giá gộp 03 tháng)", d: q1, note: "Điểm gộp tính cho 03 tháng (khoản 6 Điều 22)" },
      { stt: 2, label: "Tháng 12/2026 (Quý II)", d: q2, note: "Tính theo kết quả đánh giá gộp Quý II" },
      { stt: 3, label: "Tháng 01/2027 (Quý II)", d: q2, note: "Tính theo kết quả đánh giá gộp Quý II" },
      { stt: 4, label: "Tháng 02/2027 (Quý II)", d: q2, note: "Tính theo kết quả đánh giá gộp Quý II" },
      { stt: 5, label: "Tháng 03/2027 (Quý III)", d: q3, note: "Tính theo kết quả đánh giá gộp Quý III" },
      { stt: 6, label: "Tháng 04/2027 (Quý III)", d: q3, note: "Tính theo kết quả đánh giá gộp Quý III" },
      { stt: 7, label: "Tháng 05/2027 (Quý III)", d: q3, note: "Tính theo kết quả đánh giá gộp Quý III" },
      { stt: 8, label: "Tháng 06/2027 (Quý IV)", d: q4, note: "Tháng cuối năm học 2026–2027" }
    ];

    const dataRows = monthRows.map((r, idx) => {
      const fill = idx % 2 === 1 ? this.C.altFill : undefined;
      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(String(r.stt), widths[0], { align: D.AlignmentType.CENTER, fill }),
          cell(r.label, widths[1], { fill }),
          cell(this.fmt(r.d.A), widths[2], { align: D.AlignmentType.CENTER, fill }),
          cell(this.fmt(r.d.B), widths[3], { align: D.AlignmentType.CENTER, fill }),
          cell(this.fmt(r.d.total), widths[4], { align: D.AlignmentType.CENTER, bold: true, fill }),
          cell(r.d.proof, widths[5], { fill }),
          cell(r.note, widths[6], { fill })
        ]
      });
    });

    const mkSummaryRow = (stt, lbl, a, b, tot, proof, note, fill, color) => new D.TableRow({
      cantSplit: true,
      children: [
        cell(String(stt), widths[0], { align: D.AlignmentType.CENTER, bold: true, color, fill }),
        cell(lbl, widths[1], { bold: true, color, fill }),
        cell(this.fmt(a), widths[2], { align: D.AlignmentType.CENTER, bold: true, color, fill }),
        cell(this.fmt(b), widths[3], { align: D.AlignmentType.CENTER, bold: true, color, fill }),
        cell(this.fmt(tot), widths[4], { align: D.AlignmentType.CENTER, bold: true, color, fill }),
        cell(proof, widths[5], { bold: true, color, fill }),
        cell(note, widths[6], { bold: true, color, fill })
      ]
    });

    const children = [
      ...headerBlock("Biểu mẫu 04 (Phụ lục 5)", W),
      para("BẢNG THEO DÕI ĐIỂM CÁC KỲ VÀ TỔNG HỢP NĂM", { align: D.AlignmentType.CENTER, bold: true, size: 26, color: this.C.navy, before: 80, after: 80 }),
      ...userInfoBlock(u, signers.deptName, "Chu kỳ theo Quy chế", "Quý (tổng hợp 10 tháng từ 09/2026 đến 06/2027)"),
      makeTable(widths, [
        headerRow,
        ...dataRows,
        mkSummaryRow(9, "Sơ kết Học kỳ I (Tháng 9–12/2026, chia 4)", hk1A, hk1B, hk1Tot, "Tổng hợp Quý I (×3) và Tháng 12", "Trung bình 4 tháng Học kỳ I", this.C.subgrpFill, this.C.blueDark),
        mkSummaryRow(10, "Học kỳ II (Tháng 01–06/2027, chia 6)", hk2A, hk2B, hk2Tot, "Tổng hợp điểm Tháng 01–06/2027", "Trung bình 6 tháng Học kỳ II", this.C.subgrpFill, this.C.blueDark),
        mkSummaryRow(11, "TỔNG HỢP ĐIỂM NĂM HỌC 2026–2027 (chia 10)", yr.year.A, yr.year.B, yr.year.total, "Tổng hợp 10 tháng năm học", "Chuyển vào Biểu mẫu 01 & Phiếu xếp loại", this.C.sumFill, this.C.sumText)
      ], W),
      para([
        run(`Điểm năm học ${window.APP_CONFIG.SCHOOL_YEAR}: `, { bold: true, size: 21 }),
        run(`A = ${this.fmt(yr.year.A)}/30;   B = ${this.fmt(yr.year.B)}/70;   Tổng = ${this.fmt(yr.year.total)}/100.`, { bold: true, size: 21, color: this.C.navy })
      ], { before: 80, after: 30 }),
      para([
        run("Mức đánh giá quý (khoản 7 Điều 22 Quy chế): ", { bold: true, size: 20 }),
        run(`Quý I: ${qRanks["Q1_T9_10_11_2026"]};  Quý II: ${qRanks["Q2_T12_2026_02_2027"]};  Quý III: ${qRanks["Q3_T3_5_2027"]};  Quý IV: ${qRanks["Q4_T6_2027"]}.`, { italic: true, size: 20 })
      ], { before: 20, after: 60 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "NGƯỜI TỔNG HỢP", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "NGƯỜI XÁC NHẬN", name: signers.deptHeadName }
      ])
    ];
    return makeDoc(children, false);
  },

  /* =========================================================
     5. BIỂU MẪU 01 (.DOCX)
  ========================================================= */
  async buildBM01Docx(u, pid) {
    const { D, run, para, cell, makeTable, headerBlock, userInfoBlock, sigTable, makeDoc } = this.dxTools();
    const pLabel = window.APP_CONFIG.PERIODS.find(p => p.id === pid)?.label || pid;
    const [tasks, kpiData, cc, remarks, signers] = await Promise.all([
      this.getLiveTasks(u.id),
      this.getLivePeriodKPI(u.id, pid),
      this.getLiveCommonCriteria(u.id, pid),
      window.DataService.getYearlyRemarks(u.id),
      this.getSigners(u)
    ]);

    const an = this.analyzeKpiRows(tasks, kpiData.entries || {});
    const b = this.extractCommonBreakdown(cc);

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

    const W = 10400;
    const widths = [650, 3650, 950, 1050, 1050, 1050, 2000];

    const headerRow = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: ["Mã", "Nội dung đánh giá", "Tối đa", "Tự chấm", "Tổ", "Hiệu trưởng", "Ghi chú / căn cứ"]
        .map((t, i) => cell(t, widths[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 19 }))
    });

    const mkR = (code, title, max, s, d, p, note, o = {}) => new D.TableRow({
      cantSplit: true,
      children: [
        cell(code, widths[0], { align: D.AlignmentType.CENTER, bold: true, fill: o.fill, color: o.color }),
        cell(title, widths[1], { bold: o.bold, fill: o.fill, color: o.color }),
        cell(this.fmt(max), widths[2], { align: D.AlignmentType.CENTER, bold: o.bold, fill: o.fill, color: o.color }),
        cell(this.fmt(s), widths[3], { align: D.AlignmentType.CENTER, bold: o.bold, fill: o.fill, color: o.color }),
        cell(this.fmt(d), widths[4], { align: D.AlignmentType.CENTER, bold: o.bold, fill: o.fill, color: o.color }),
        cell(this.fmt(p), widths[5], { align: D.AlignmentType.CENTER, bold: o.bold, fill: o.fill, color: o.color }),
        cell(note, widths[6], { bold: o.bold, fill: o.fill, color: o.color })
      ]
    });

    const rows = [
      mkR("A1", "Phẩm chất chính trị, đạo đức, kỷ luật và kỷ cương", 10, b.A1.self, b.A1.dept, b.A1.prin, "Theo Biểu mẫu 07"),
      mkR("A2", "Năng lực, trách nhiệm, thái độ phục vụ và phối hợp", 15, b.A2.self, b.A2.dept, b.A2.prin, "Theo Biểu mẫu 07", { fill: this.C.altFill }),
      mkR("A3", "Đổi mới, sáng tạo và trách nhiệm vì lợi ích chung", 5, b.A3.self, b.A3.dept, b.A3.prin, "Theo Biểu mẫu 07"),
      mkR("A", "Tiêu chí chung (lấy từ Biểu mẫu 07)", 30, b.totalA.self, b.totalA.dept, b.totalA.prin, "Tổng hợp A1 + A2 + A3", { bold: true, fill: this.C.grpFill, color: this.C.blueDark }),
      ...window.APP_CONFIG.AXES.map((ax, idx) =>
        mkR(ax.id, ax.name.slice(4), ax.maxPoints, an.byAxisSelf[ax.id], an.byAxisDept[ax.id], an.byAxisPrin[ax.id], `Theo BM 03 (giao ${this.fmt(an.axisMax[ax.id])}đ)`, { fill: idx % 2 === 1 ? this.C.altFill : undefined })
      ),
      mkR("B", "Kết quả thực hiện nhiệm vụ (lấy từ Biểu mẫu 03, 04)", 70, an.totalB, an.totalBDept, an.totalBPrin, "Tổng hợp T1 đến T6", { bold: true, fill: this.C.grpFill, color: this.C.blueDark }),
      mkR("A+B", "TỔNG ĐIỂM", 100, totSelf, totDept, totPrin, `Đạt ${this.fmt(totPrin)}% tổng điểm`, { bold: true, fill: this.C.sumFill, color: this.C.sumText })
    ];

    const children = [
      ...headerBlock("Biểu mẫu 01 (Phụ lục 5)", W),
      para("PHIẾU TỔNG HỢP ĐIỂM ĐÁNH GIÁ VIÊN CHỨC", { align: D.AlignmentType.CENTER, bold: true, size: 26, color: this.C.navy, before: 80, after: 80 }),
      ...userInfoBlock(u, signers.deptName, "Kỳ tổng hợp", pLabel),
      makeTable(widths, [headerRow, ...rows], W),
      para([
        run("Mức tự nhận: ", { bold: true, size: 20 }), run(`${rankSelf}   |   `, { size: 20 }),
        run("Mức đề xuất: ", { bold: true, size: 20 }), run(`${rankDept}   |   `, { size: 20 }),
        run("Mức được quyết định: ", { bold: true, size: 20 }), run(rankPrin, { bold: true, size: 20, color: this.C.navy })
      ], { before: 80, after: 30 }),
      para([
        run("Điều kiện xếp loại hoàn thành xuất sắc nhiệm vụ (khoản 6 Điều 23 Quy chế): ", { bold: true, size: 20 }),
        run(`${chk(cond1)} tiêu chí chung ở mức thực hiện tốt (A ≥ 27đ, A1 Đạt đầy đủ);  `, { size: 20 }),
        run(`${chk(cond2)} hoàn thành 100% mục tiêu trọng tâm (*);  `, { size: 20 }),
        run(`${chk(cond3)} từ 30% số lượt công việc vượt mục tiêu (${an.exceedCount}/${an.totalTasks} = ${this.fmt(exceedPct)}%);  `, { size: 20 }),
        run(`${chk(cond4)} không có quý không hoàn thành nhiệm vụ.`, { size: 20 })
      ], { before: 20, after: 30 }),
      para([
        run("Nhận xét, nội dung cần khắc phục (nếu có): ", { bold: true, size: 20 }),
        run(remarkTxt, { size: 20 })
      ], { before: 20, after: 60 }),
      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "VIÊN CHỨC TỰ ĐÁNH GIÁ", name: u.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "TỔ TRƯỞNG", name: signers.deptHeadName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "HIỆU TRƯỞNG", name: signers.principalName }
      ])
    ];
    return makeDoc(children, false);
  },

  /* =========================================================
     6. PHIẾU XẾP LOẠI NĐ 233/2026/NĐ-CP (.DOCX — ĐẦY ĐỦ 6 TRANG)
  ========================================================= */
  async buildND233Docx(customUser = null, customPid = null) {
    const { D, run, para, cell, makeTable, headerBlock, sigTable, makeDoc } = this.dxTools();
    const user = customUser || window.App.targetUser;
    if (!user) return null;

    const activePeriodId = customPid || window.ModalKPI?.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";
    const [tasks, kpiData, cc, remarks, adminHints, signers] = await Promise.all([
      this.getLiveTasks(user.id),
      this.getLivePeriodKPI(user.id, activePeriodId),
      this.getLiveCommonCriteria(user.id, activePeriodId),
      window.DataService.getYearlyRemarks(user.id),
      window.DataService.getKpiHints(),
      this.getSigners(user)
    ]);

    const an = this.analyzeKpiRows(tasks, kpiData.entries || {}, adminHints);
    const b = this.extractCommonBreakdown(cc);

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

    const W = 10400;
    const w1 = [550, 4550, 900, 1000, 1000, 1050, 1350];

    const ccRow = (tt, text, code, note = "", alt = false) => {
      const it = ccMap[code];
      const max = it ? it.max : 1.0;
      const fill = alt ? this.C.altFill : undefined;
      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(tt, w1[0], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(text, w1[1], { size: 18, fill }),
          cell(this.fmt(max, 1), w1[2], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(this.fmt(b.val("self", code, max), 1), w1[3], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(this.fmt(b.val("dept", code, max), 1), w1[4], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(this.fmt(b.val("principal", code, max), 1), w1[5], { align: D.AlignmentType.CENTER, size: 18, fill }),
          cell(note, w1[6], { size: 18, fill })
        ]
      });
    };

    const ccGrp = (tt, text, maxV, grpObj, note = "", fill = this.C.grpFill, color = this.C.blueDark) => new D.TableRow({
      cantSplit: true,
      children: [
        cell(tt, w1[0], { align: D.AlignmentType.CENTER, bold: true, size: 18, fill, color }),
        cell(text, w1[1], { bold: true, size: 18, fill, color }),
        cell(this.fmt(maxV, 1), w1[2], { align: D.AlignmentType.CENTER, bold: true, size: 18, fill, color }),
        cell(this.fmt(grpObj.self, 1), w1[3], { align: D.AlignmentType.CENTER, bold: true, size: 18, fill, color }),
        cell(this.fmt(grpObj.dept, 1), w1[4], { align: D.AlignmentType.CENTER, bold: true, size: 18, fill, color }),
        cell(this.fmt(grpObj.prin, 1), w1[5], { align: D.AlignmentType.CENTER, bold: true, size: 18, fill, color }),
        cell(note, w1[6], { bold: true, size: 18, fill, color })
      ]
    });

    const tbl1 = makeTable(w1, [
      new D.TableRow({
        tableHeader: true, cantSplit: true,
        children: ["TT", "Tiêu chí / Nội dung", "Điểm tối đa", "Tự đánh giá", "Điểm của tổ", "Điểm của Hiệu trưởng", "Ghi chú"]
          .map((t, i) => cell(t, w1[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 18 }))
      }),
      ccGrp("1", "Phẩm chất chính trị, phẩm chất đạo đức và ý thức kỷ luật, kỷ cương trong thực thi nhiệm vụ", 10.0, b.A1, "Cộng a–k"),
      ccRow("a)", "Chấp hành đường lối, chủ trương của Đảng, chính sách, pháp luật của Nhà nước và quy định của cơ quan, tổ chức, đơn vị", "1.a", "", false),
      ccRow("b)", "Có lập trường chính trị vững vàng; giữ gìn phẩm chất đạo đức, lối sống lành mạnh; không có biểu hiện suy thoái về tư tưởng chính trị, đạo đức, lối sống", "1.b", "", true),
      ccRow("c)", "Thực hiện đúng chuẩn mực đạo đức nghề nghiệp; trung thực, khách quan, công bằng trong thực hiện nhiệm vụ chuyên môn", "1.c", "", false),
      ccRow("d)", "Không tham nhũng, tiêu cực, lãng phí; không lợi dụng vị trí công tác để vụ lợi; không để người thân, người quen lợi dụng vị trí công tác của mình để trục lợi", "1.d", "", true),
      ccRow("đ)", "Có tinh thần đoàn kết, hợp tác trong công tác; tích cực tham gia các hoạt động tập thể, xây dựng môi trường làm việc chuyên nghiệp", "1.đ", "", false),
      ccRow("e)", "Có tinh thần tự phê bình và phê bình; chủ động nhận diện hạn chế, khuyết điểm của bản thân và có biện pháp khắc phục", "1.e", "", true),
      ccRow("g)", "Chấp hành sự phân công của tổ chức; thực hiện đầy đủ chức trách, nhiệm vụ được giao", "1.g", "", false),
      ccRow("h)", "Thực hiện các quy định, quy chế, nội quy của cơ quan, tổ chức, đơn vị nơi công tác, phát huy trách nhiệm của cá nhân trong xây dựng tập thể cơ quan, tổ chức, đơn vị", "1.h", "", true),
      ccRow("i)", "Thực hiện việc kê khai và công khai tài sản, thu nhập; cung cấp thông tin về tài sản, thu nhập trong các thành phần hồ sơ viên chức theo quy định", "1.i", "", false),
      ccRow("k)", "Báo cáo đầy đủ, trung thực, cung cấp thông tin chính xác, khách quan về những nội dung liên quan đến việc thực hiện chức trách, nhiệm vụ được giao và hoạt động của cơ quan, tổ chức, đơn vị với cấp trên khi được yêu cầu.", "1.k", "", true),
      ccGrp("2", "Năng lực chuyên môn, nghiệp vụ theo yêu cầu của vị trí việc làm; tinh thần trách nhiệm trong thực thi nhiệm vụ; thái độ phục vụ Nhân dân, doanh nghiệp; khả năng phối hợp trong công tác", 15.0, b.A2, "Cộng a–d"),
      ccGrp("a)", "Năng lực chuyên môn, nghiệp vụ theo yêu cầu của vị trí việc làm", 5.0, b.sub2a, "", this.C.subgrpFill, this.C.text),
      ccRow("-", "Có kiến thức chuyên sâu, toàn diện về lĩnh vực công tác được phân công; hiểu biết đầy đủ về quy định pháp luật, quy trình nghiệp vụ có liên quan đến vị trí việc làm.", "2a.1", "", false),
      ccRow("-", "Thường xuyên cập nhật kiến thức mới, có khả năng nghiên cứu, phân tích, tổng hợp và vận dụng sáng tạo vào công việc; đáp ứng yêu cầu đổi mới, cải cách hành chính.", "2a.2", "Ghi nhận theo minh chứng", true),
      ccRow("-", "Có kỹ năng xử lý công việc độc lập, làm việc nhóm hiệu quả; sử dụng thành thạo công nghệ thông tin và các công cụ hỗ trợ phục vụ chuyên môn, nghiệp vụ.", "2a.3", "", false),
      ccGrp("b)", "Khả năng đáp ứng yêu cầu thực thi nhiệm vụ được giao thường xuyên, đột xuất", 3.0, b.sub2b, "", this.C.subgrpFill, this.C.text),
      ccRow("-", "Nhiệm vụ thường xuyên: Có khả năng vận dụng thành thạo kiến thức chuyên môn, nghiệp vụ để xử lý công việc chuyên môn theo kế hoạch định kỳ; duy trì ổn định chất lượng chuyên môn.", "2b.1", "", false),
      ccRow("-", "Nhiệm vụ đột xuất: Chủ động đề xuất giải pháp, thực hiện hiệu quả các công việc phát sinh có tính chất chuyên môn cao; có khả năng phản ứng nhanh, chính xác với yêu cầu mới.", "2b.2", "", true),
      ccGrp("c)", "Tinh thần trách nhiệm trong thực hiện nhiệm vụ", 3.0, b.sub2c, "", this.C.subgrpFill, this.C.text),
      ccRow("-", "Có tinh thần trách nhiệm trong việc nghiên cứu, đề xuất, tham mưu nội dung chuyên môn; chủ động tiếp cận thông tin, kịp thời điều chỉnh cách làm để phù hợp với yêu cầu mới.", "2c.1", "", false),
      ccRow("-", "Tích cực cập nhật, ứng dụng kiến thức, công nghệ mới trong công việc chuyên môn; có tinh thần cầu thị, phối hợp tốt trong các hoạt động liên quan đến chuyên môn.", "2c.2", "", true),
      ccGrp("d)", "Thái độ phục vụ người sử dụng dịch vụ sự nghiệp công và các tổ chức, cá nhân có liên quan; khả năng phối hợp với đồng nghiệp", 4.0, b.sub2d, "", this.C.subgrpFill, this.C.text),
      ccRow("-", "Có thái độ chuẩn mực, chuyên nghiệp trong cung cấp dịch vụ sự nghiệp công; bảo đảm công bằng, minh bạch, đúng quy định trong quá trình thực hiện nhiệm vụ.", "2d.1", "", false),
      ccRow("-", "Có tinh thần hợp tác, phối hợp với đồng nghiệp và các đơn vị có liên quan trong thực hiện nhiệm vụ.", "2d.2", "", true),
      ccGrp("3", "Năng lực đổi mới, sáng tạo; dám nghĩ, dám làm, dám chịu trách nhiệm vì lợi ích chung trong thực hiện nhiệm vụ", 5.0, b.A3, "Cộng a–c"),
      ccRow("a)", "Có sản phẩm, giải pháp đột phá, sáng tạo đem lại giá trị, hiệu quả thiết thực, tác động tích cực đến kết quả thực hiện nhiệm vụ của tổ chức, đơn vị;", "3.a", "", false),
      ccRow("b)", "Có tinh thần chịu trách nhiệm trước kết quả công việc; chủ động nhận trách nhiệm khi có sai sót và có biện pháp khắc phục rõ ràng, cụ thể;", "3.b", "", true),
      ccRow("c)", "Chủ động đưa ra quyết định trong phạm vi thẩm quyền, không né tránh; có tinh thần tiên phong trong thực hiện những nhiệm vụ mới.", "3.c", "", false),
      ccGrp("", "Tổng (A)", 30.0, b.totalA, cc.reason || "Đạt tiêu chí chung", this.C.sumFill, this.C.sumText)
    ], W);

    const w2 = [420, 1150, 2100, 2150, 680, 550, 650, 550, 650, 550, 650, 800];
    const h2Row1 = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: [
        cell("TT", w2[0], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 17 }),
        cell("Trục công việc", w2[1], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 17 }),
        cell("Mục tiêu, nhiệm vụ đề ra (Mã SP)", w2[2], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 17 }),
        cell("Kết quả, sản phẩm thực tế", w2[3], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 17 }),
        cell("Điểm tối đa", w2[4], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 17 }),
        cell("Tự chấm", w2[5] + w2[6], { colSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 17 }),
        cell("Tổ (đơn vị cấu thành)", w2[7] + w2[8], { colSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 17 }),
        cell("Hiệu trưởng", w2[9] + w2[10], { colSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 17 }),
        cell("Ghi chú", w2[11], { rowSpan: 2, align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 17 })
      ]
    });
    const h2Row2 = new D.TableRow({
      tableHeader: true, cantSplit: true,
      children: ["KPI (%)", "Điểm đạt", "KPI (%)", "Điểm đạt", "KPI (%)", "Điểm đạt"]
        .map((t, i) => cell(t, w2[5 + i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.subgrpFill, size: 16 }))
    });

    const axisRows = window.APP_CONFIG.AXES.map((ax, i) => {
      const fill = i % 2 === 1 ? this.C.altFill : undefined;
      const maxAx = an.axisMax[ax.id] || ax.maxPoints;
      const sSc = an.byAxisSelf[ax.id] || 0;
      const dSc = an.byAxisDept[ax.id] || 0;
      const pSc = an.byAxisPrin[ax.id] || 0;
      const sPct = maxAx > 0 ? (sSc / maxAx) * 100 : 0;
      const dPct = maxAx > 0 ? (dSc / maxAx) * 100 : 0;
      const pPct = maxAx > 0 ? (pSc / maxAx) * 100 : 0;
      const taskParas = (an.axisTasks[ax.id] || [ax.name]).map(ln => para(ln, { size: 16, before: 10, after: 10 }));
      const resParas = (an.axisResults[ax.id] || ["Thực hiện theo kế hoạch"]).map(ln => para(ln, { size: 16, before: 10, after: 10 }));

      return new D.TableRow({
        cantSplit: true,
        children: [
          cell(String(i + 1), w2[0], { align: D.AlignmentType.CENTER, size: 17, fill }),
          cell(ax.name, w2[1], { bold: true, size: 17, fill }),
          cell(taskParas, w2[2], { fill }),
          cell(resParas, w2[3], { fill }),
          cell(this.fmt(maxAx, 0), w2[4], { align: D.AlignmentType.CENTER, bold: true, size: 17, fill }),
          cell(`${this.fmt(sPct)}%`, w2[5], { align: D.AlignmentType.CENTER, size: 16, fill }),
          cell(this.fmt(sSc), w2[6], { align: D.AlignmentType.CENTER, bold: true, size: 17, fill }),
          cell(`${this.fmt(dPct)}%`, w2[7], { align: D.AlignmentType.CENTER, size: 16, fill }),
          cell(this.fmt(dSc), w2[8], { align: D.AlignmentType.CENTER, bold: true, size: 17, fill }),
          cell(`${this.fmt(pPct)}%`, w2[9], { align: D.AlignmentType.CENTER, size: 16, fill }),
          cell(this.fmt(pSc), w2[10], { align: D.AlignmentType.CENTER, bold: true, size: 17, fill }),
          cell(`${an.axisTasks[ax.id].length} đầu việc`, w2[11], { size: 16, fill })
        ]
      });
    });

    const avgSelfB = an.totalCol8 > 0 ? (an.totalB / an.totalCol8) * 100 : 0;
    const avgDeptB = an.totalCol8 > 0 ? (an.totalBDept / an.totalCol8) * 100 : 0;
    const avgPrinB = an.totalCol8 > 0 ? (an.totalBPrin / an.totalCol8) * 100 : 0;

    const sumB233 = new D.TableRow({
      cantSplit: true,
      children: [
        cell("TỔNG (B)", w2.slice(0, 4).reduce((a, b) => a + b, 0), { colSpan: 4, align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 18 }),
        cell(this.fmt(an.totalCol8, 0), w2[4], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 17 }),
        cell(`${this.fmt(avgSelfB)}%`, w2[5], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 16 }),
        cell(this.fmt(an.totalB), w2[6], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 17 }),
        cell(`${this.fmt(avgDeptB)}%`, w2[7], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 16 }),
        cell(this.fmt(an.totalBDept), w2[8], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 17 }),
        cell(`${this.fmt(avgPrinB)}%`, w2[9], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 16 }),
        cell(this.fmt(an.totalBPrin), w2[10], { align: D.AlignmentType.CENTER, bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 17 }),
        cell(`Vượt ${an.exceedCount}/${an.totalTasks}`, w2[11], { bold: true, color: this.C.sumText, fill: this.C.sumFill, size: 16 })
      ]
    });

    const w3 = [650, 3450, 1300, 3000, 2000];
    const tbl3 = makeTable(w3, [
      new D.TableRow({
        tableHeader: true, cantSplit: true,
        children: ["STT", "Nội dung", "Điểm", "Mức xếp loại chất lượng", "Ghi chú"]
          .map((t, i) => cell(t, w3[i], { align: D.AlignmentType.CENTER, vAlign: D.VerticalAlign.CENTER, bold: true, color: this.C.blueDark, fill: this.C.headerFill, size: 19 }))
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
          cell("2", w3[0], { align: D.AlignmentType.CENTER, fill: this.C.altFill }),
          cell(`${signers.deptName} (đơn vị cấu thành) đề xuất`, w3[1], { fill: this.C.altFill }),
          cell(this.fmt(totalDept), w3[2], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.altFill }),
          cell(rankDept, w3[3], { bold: true, fill: this.C.altFill }),
          cell(`A: ${this.fmt(b.totalA.dept)} | B: ${this.fmt(an.totalBDept)}`, w3[4], { fill: this.C.altFill })
        ]
      }),
      new D.TableRow({
        cantSplit: true,
        children: [
          cell("3", w3[0], { align: D.AlignmentType.CENTER, fill: this.C.sumFill, color: this.C.sumText }),
          cell("Hiệu trưởng quyết định", w3[1], { bold: true, fill: this.C.sumFill, color: this.C.sumText }),
          cell(this.fmt(totalPrin), w3[2], { align: D.AlignmentType.CENTER, bold: true, fill: this.C.sumFill, color: this.C.sumText }),
          cell(rankPrin, w3[3], { bold: true, fill: this.C.sumFill, color: this.C.sumText }),
          cell(`A: ${this.fmt(b.totalA.prin)} | B: ${this.fmt(an.totalBPrin)}`, w3[4], { bold: true, fill: this.C.sumFill, color: this.C.sumText })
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
      para("PHIẾU XẾP LOẠI CHẤT LƯỢNG VIÊN CHỨC", { align: D.AlignmentType.CENTER, bold: true, size: 27, color: this.C.navy, before: 70, after: 20 }),
      para(`(Theo mẫu Phụ lục II Nghị định số 233/2026/NĐ-CP) – Năm học ${window.APP_CONFIG.SCHOOL_YEAR}`, { align: D.AlignmentType.CENTER, bold: true, size: 21, before: 10, after: 70 }),

      para([
        run("Họ và tên: ", { size: 21 }), run(user.fullName, { size: 21, bold: true }),
        run(";   Năm sinh: ", { size: 21 }), run(String(user.birthYear || "...."), { size: 21, bold: true }),
        run(";   Hệ số lương: ", { size: 21 }), run(user.hsl || "....", { size: 21, bold: true }), run(".", { size: 21 })
      ], { leftAccent: true, bg: this.C.altFill, before: 20, after: 15 }),
      para([
        run("Đơn vị công tác: ", { size: 21 }), run("TRƯỜNG THPT YÊN KHÁNH B", { size: 21, bold: true }),
        run(";   tổ: ", { size: 21 }), run(signers.deptName, { size: 21, bold: true }), run(".", { size: 21 })
      ], { leftAccent: true, bg: this.C.altFill, before: 15, after: 15 }),
      para([
        run("Chức vụ, chức danh, vị trí việc làm: ", { size: 21 }),
        run(`${user.jobTitle || "Giáo viên"} (${user.permissionLabel || user.role})`, { size: 21, bold: true }), run(".", { size: 21 })
      ], { leftAccent: true, bg: this.C.altFill, before: 15, after: 15 }),
      para([
        run("Nhiệm vụ được phân công: ", { size: 21 }),
        run(user.assignmentNote || `Thực hiện nhiệm vụ ${user.jobTitle || "Giáo viên"} tại tổ ${signers.deptName} theo phân công chuyên môn.`, { size: 21 })
      ], { leftAccent: true, bg: this.C.altFill, before: 15, after: 80 }),

      para("I. TỔNG HỢP KẾT QUẢ THEO DÕI, ĐÁNH GIÁ", { bold: true, size: 22, color: this.C.navy, before: 60, after: 30, keepNext: true }),
      para("1. Kết quả theo dõi, đánh giá theo tiêu chí chung (tối đa 30 điểm):", { bold: true, size: 21, before: 20, after: 40, keepNext: true }),
      tbl1,

      para("2. Kết quả theo dõi, đánh giá theo tiêu chí kết quả thực hiện nhiệm vụ (tối đa 70 điểm):", { bold: true, size: 21, before: 90, after: 40, keepNext: true }),
      makeTable(w2, [h2Row1, h2Row2, ...axisRows, sumB233], W),

      para("3. Tổng điểm theo dõi, đánh giá trong năm và mức xếp loại chất lượng viên chức:", { bold: true, size: 21, before: 90, after: 40, keepNext: true }),
      tbl3,

      para("II. NHẬN XÉT, ĐÁNH GIÁ", { bold: true, size: 22, color: this.C.navy, before: 90, after: 30, keepNext: true }),
      para("1. Nhận xét, đánh giá của tổ (đơn vị cấu thành):", { bold: true, size: 20, before: 20, after: 15 }),
      para([run("1.1. Ưu điểm: ", { bold: true, size: 20 }), run(deptPros, { size: 20 })], { before: 10, after: 15 }),
      para([run("1.2. Hạn chế, khuyết điểm: ", { bold: true, size: 20 }), run(deptCons, { size: 20 })], { before: 10, after: 25 }),
      para("2. Nhận xét, đánh giá của Hiệu trưởng (cấp có thẩm quyền):", { bold: true, size: 20, before: 20, after: 15 }),
      para([run("2.1. Ưu điểm: ", { bold: true, size: 20 }), run(prinPros, { size: 20 })], { before: 10, after: 15 }),
      para([run("2.2. Hạn chế, khuyết điểm: ", { bold: true, size: 20 }), run(prinCons, { size: 20 })], { before: 10, after: 25 }),
      para([
        run("III. ĐỀ XUẤT PHƯƠNG ÁN XỬ LÝ ", { bold: true, size: 21, color: this.C.navy }),
        run("(nếu có, căn cứ Điều 16 Nghị định số 233/2026/NĐ-CP): ", { size: 20 }),
        run(handlePlan, { size: 20 })
      ], { before: 50, after: 70 }),

      sigTable(W, [
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "TỔ TRƯỞNG", name: signers.deptHeadName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "VIÊN CHỨC TỰ XẾP LOẠI", name: user.fullName },
        { dateLine: "Yên Khánh, ngày … tháng … năm 2027", role: "HIỆU TRƯỞNG", sub: "(cấp có thẩm quyền xếp loại)", name: signers.principalName }
      ])
    ];
    return makeDoc(children, false);
  },

  /* =========================================================
     HTML DỰ PHÒNG (KHI OFFLINE HOẶC BẤM IN PDF TỪ MODAL KHÁC)
  ========================================================= */
  wrapWordHtml(title, bodyHtml, landscape = false) {
    return `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${this.esc(title)}</title>
      <style>
        @page Section1 { size: ${landscape ? "29.7cm 21.0cm; mso-page-orientation: landscape" : "21.0cm 29.7cm; mso-page-orientation: portrait"}; margin: 1.2cm; }
        div.Section1 { page: Section1; }
        body { font-family: "Times New Roman", serif; font-size: 11pt; line-height: 1.35; color: #0f172a; }
        table { border-collapse: collapse; width: 100%; margin: 6pt 0; font-size: 9.5pt; }
        th, td { border: 1px solid #334155; padding: 4px 5px; vertical-align: top; }
        th { background: #dbeafe; color: #1e3a8a; font-weight: bold; text-align: center; }
        .no-border td { border: none !important; background: transparent !important; }
        .center { text-align: center; } .right { text-align: right; } .bold { font-weight: bold; }
      </style></head><body><div class="Section1">${bodyHtml}</div></body></html>`;
  },

  async buildND233Html(customUser = null, customPid = null) {
    const user = customUser || window.App.targetUser;
    if (!user) return null;
    const activePeriodId = customPid || window.ModalKPI?.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";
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
        <td class="center" style="width:33%"><b>VIÊN CHỨC</b><br/><br/><br/><b>${this.esc(user.fullName)}</b></td>
        <td class="center" style="width:34%"><b>HIỆU TRƯỞNG</b><br/><br/><br/><b>${this.esc(signers.principalName)}</b></td>
      </tr></table>`;
    return this.wrapWordHtml("Phiếu Xếp Loại NĐ 233", body);
  },

  /* =========================================================
     CÁC HÀM XUẤT 6 FILE .DOCX & HÀNG LOẠT .ZIP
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

  async exportForm1_BM02() {
    const u = window.App.targetUser;
    await this.exportSingleDocx(
      `so 1_Bieu_mau_02_Danh_muc_san_pham_cong_viec_giao_${u.username}`,
      () => this.buildBM02Docx(u)
    );
  },

  async exportForm2_BM03() {
    const u = window.App.targetUser;
    const pid = window.ModalKPI?.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";
    await this.exportSingleDocx(
      `so 2_Bieu_mau_03_Bang_theo_doi_tinh_diem_ket_qua_quy_${u.username}`,
      () => this.buildBM03Docx(u, pid)
    );
  },

  async exportForm3_BM07() {
    const u = window.App.targetUser;
    const pid = window.CommonCriteria?.currentPeriodId || window.ModalKPI?.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";
    await this.exportSingleDocx(
      `so 3_Bieu_mau_07_Bang_cham_chi_tiet_tieu_chi_chung_${u.username}`,
      () => this.buildBM07Docx(u, pid)
    );
  },

  async exportForm4_BM04() {
    const u = window.App.targetUser;
    await this.exportSingleDocx(
      `so 4_Bieu_mau_04_Bang_theo_doi_diem_cac_ky_va_tong_hop_nam_${u.username}`,
      () => this.buildBM04Docx(u)
    );
  },

  async exportForm5_BM01() {
    const u = window.App.targetUser;
    const pid = window.ModalKPI?.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";
    await this.exportSingleDocx(
      `so 5_Bieu_mau_01_Phieu_tong_hop_diem_danh_gia_vien_chuc_${u.username}`,
      () => this.buildBM01Docx(u, pid)
    );
  },

  async exportCurrentUser() {
    const u = window.App.targetUser;
    if (!u) return;
    await this.exportSingleDocx(
      `so 6_Phieu_xep_loai_chat_luong_vien_chuc_ND233_${u.username}`,
      () => this.buildND233Docx(u),
      () => this.buildND233Html(u)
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
    const pid = customPid || window.ModalKPI?.currentPeriodId || window.App.selectedPeriodId || "Q1_T9_10_11_2026";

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
    window.App.toast(`Đang đóng gói hồ sơ Word (.docx) cho ${targetUsers.length} người...`, "");

    const zip = new window.JSZip();
    for (const u of targetUsers) {
      const dName = (depts.find(d => d.id === u.departmentId)?.name || u.departmentId).replace(/[\\/:*?"<>|]/g, "_");
      const folder = zip.folder(`${dName}/${u.fullName} (${u.username})`);

      const [d1, d2, d3, d4, d5, d6] = await Promise.all([
        this.buildBM02Docx(u),
        this.buildBM03Docx(u, pid),
        this.buildBM07Docx(u, pid),
        this.buildBM04Docx(u),
        this.buildBM01Docx(u, pid),
        this.buildND233Docx(u, pid)
      ]);
      const [b1, b2, b3, b4, b5, b6] = await Promise.all([
        window.docx.Packer.toBlob(d1),
        window.docx.Packer.toBlob(d2),
        window.docx.Packer.toBlob(d3),
        window.docx.Packer.toBlob(d4),
        window.docx.Packer.toBlob(d5),
        window.docx.Packer.toBlob(d6)
      ]);

      folder.file(`so 1_Bieu_mau_02_Danh_muc_san_pham_cong_viec_giao_${u.username}.docx`, b1);
      folder.file(`so 2_Bieu_mau_03_Bang_theo_doi_tinh_diem_ket_qua_quy_${u.username}.docx`, b2);
      folder.file(`so 3_Bieu_mau_07_Bang_cham_chi_tiet_tieu_chi_chung_${u.username}.docx`, b3);
      folder.file(`so 4_Bieu_mau_04_Bang_theo_doi_diem_cac_ky_va_tong_hop_nam_${u.username}.docx`, b4);
      folder.file(`so 5_Bieu_mau_01_Phieu_tong_hop_diem_danh_gia_vien_chuc_${u.username}.docx`, b5);
      folder.file(`so 6_Phieu_xep_loai_chat_luong_vien_chuc_ND233_${u.username}.docx`, b6);
    }

    const blob = await zip.generateAsync({ type: "blob" });
    this.downloadBlob(`HoSo_KPI_${zipLabel}_${pid}_${new Date().toISOString().slice(0, 10)}.zip`, blob);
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
