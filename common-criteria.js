window.CommonCriteria = {
  ITEMS: [
    // Nhóm 1 (A1) - 10,00 điểm
    { group: "A1", code: "1.a", title: "Chủ trương, pháp luật (Chấp hành đường lối, chủ trương, chính sách, pháp luật)", max: 1.0 },
    { group: "A1", code: "1.b", title: "Lập trường, đạo đức, lối sống lành mạnh", max: 1.0 },
    { group: "A1", code: "1.c", title: "Đạo đức nghề nghiệp; trung thực, khách quan, công bằng", max: 1.0 },
    { group: "A1", code: "1.d", title: "Phòng, chống tiêu cực, tham nhũng, lãng phí, vụ lợi", max: 1.0 },
    { group: "A1", code: "1.đ", title: "Đoàn kết, hợp tác trong công tác, xây dựng môi trường chuyên nghiệp", max: 1.0 },
    { group: "A1", code: "1.e", title: "Tinh thần tự phê bình và phê bình, chủ động khắc phục khuyết điểm", max: 1.0 },
    { group: "A1", code: "1.g", title: "Chấp hành sự phân công của tổ chức, thực hiện đầy đủ chức trách", max: 1.0 },
    { group: "A1", code: "1.h", title: "Thực hiện quy chế, nội quy cơ quan, đơn vị", max: 1.0 },
    { group: "A1", code: "1.i", title: "Kê khai và công khai tài sản, thu nhập theo quy định (khi thuộc diện)", max: 1.0 },
    { group: "A1", code: "1.k", title: "Báo cáo đầy đủ, trung thực, chính xác, khách quan với cấp trên", max: 1.0 },
    // Nhóm 2 (A2) - 15,00 điểm
    { group: "A2", code: "2a.1", title: "Kiến thức chuyên sâu, quy định pháp luật, quy trình nghiệp vụ", max: 2.0 },
    { group: "A2", code: "2a.2", title: "Thường xuyên cập nhật kiến thức mới, nghiên cứu, vận dụng sáng tạo", max: 2.0 },
    { group: "A2", code: "2a.3", title: "Kỹ năng làm việc độc lập, làm việc nhóm, sử dụng thành thạo CNTT", max: 1.0 },
    { group: "A2", code: "2b.1", title: "Khả năng thực hiện nhiệm vụ thường xuyên theo kế hoạch định kỳ", max: 1.5 },
    { group: "A2", code: "2b.2", title: "Khả năng xử lý nhiệm vụ đột xuất, phản ứng nhanh, chính xác", max: 1.5 },
    { group: "A2", code: "2c.1", title: "Tinh thần chủ động, trách nhiệm trong nghiên cứu, đề xuất, tham mưu", max: 1.5 },
    { group: "A2", code: "2c.2", title: "Tích cực ứng dụng công nghệ mới, cầu thị, phối hợp tốt", max: 1.5 },
    { group: "A2", code: "2d.1", title: "Thái độ phục vụ chuẩn mực, công bằng, minh bạch", max: 2.0 },
    { group: "A2", code: "2d.2", title: "Tinh thần hợp tác, phối hợp tốt với đồng nghiệp và đơn vị liên quan", max: 2.0 },
    // Nhóm 3 (A3) - 5,00 điểm
    { group: "A3", code: "3.a", title: "Có sản phẩm, giải pháp đột phá, sáng tạo đem lại hiệu quả thiết thực", max: 2.0 },
    { group: "A3", code: "3.b", title: "Chịu trách nhiệm trước kết quả công việc, chủ động khắc phục sai sót", max: 2.0 },
    { group: "A3", code: "3.c", title: "Chủ động đưa ra quyết định trong thẩm quyền, tiên phong nhiệm vụ mới", max: 1.0 }
  ],

  currentPeriodId: "Q1_T9_10_11_2026",
  data: { self: {}, dept: {}, principal: {}, reason: "" },

  init() {
    const sel = document.getElementById("common-period-select");
    sel.innerHTML = window.APP_CONFIG.PERIODS.map(p => `<option value="${p.id}">${p.label}</option>`).join("");
    sel.addEventListener("change", (e) => {
      this.currentPeriodId = e.target.value;
      this.load();
    });
  },

  async load() {
    if (!window.App.targetUser) return;
    this.data = await window.DataService.getCommonCriteria(window.App.targetUser.id, this.currentPeriodId);
    this.render();
  },

  fillMaxSelf() {
    this.ITEMS.forEach(it => { this.data.self[it.code] = it.max; });
    this.render();
  },

  render() {
    const role = window.App.currentUser.role;
    const isSelf = window.App.currentUser.id === window.App.targetUser.id;
    const canSelf = isSelf || role === "admin";
    const canDept = role === "dept_head" || role === "admin";
    const canPrin = role === "admin";

    const sumGroup = (col, grp) => window.KPICalculator.round2(
      this.ITEMS.filter(i => i.group === grp).reduce((acc, it) => acc + Number((this.data[col] || {})[it.code] ?? it.max), 0)
    );

    const rowsHtml = this.ITEMS.map(it => {
      const s = (this.data.self || {})[it.code] ?? it.max;
      const d = (this.data.dept || {})[it.code] ?? s;
      const p = (this.data.principal || {})[it.code] ?? d;
      return `
        <tr>
          <td><b>${it.code}</b></td>
          <td>${it.title}</td>
          <td style="text-align:center">${it.max.toFixed(2)}</td>
          <td><input type="number" step="0.25" min="0" max="${it.max}" class="cc-inp" data-col="self" data-code="${it.code}" value="${s}" ${canSelf ? "" : "disabled"} style="width:75px" /></td>
          <td><input type="number" step="0.25" min="0" max="${it.max}" class="cc-inp" data-col="dept" data-code="${it.code}" value="${d}" ${canDept ? "" : "disabled"} style="width:75px" /></td>
          <td><input type="number" step="0.25" min="0" max="${it.max}" class="cc-inp" data-col="principal" data-code="${it.code}" value="${p}" ${canPrin ? "" : "disabled"} style="width:75px" /></td>
        </tr>`;
    }).join("");

    const totalSelf = sumGroup("self", "A1") + sumGroup("self", "A2") + sumGroup("self", "A3");
    const totalDept = sumGroup("dept", "A1") + sumGroup("dept", "A2") + sumGroup("dept", "A3");
    const totalPrin = sumGroup("principal", "A1") + sumGroup("principal", "A2") + sumGroup("principal", "A3");

    document.getElementById("common-criteria-container").innerHTML = `
      <div class="axis-badges">
        <div class="axis-chip">Tự chấm: <b>${totalSelf.toFixed(2)}/30</b> (A1=${sumGroup("self","A1")}, A2=${sumGroup("self","A2")}, A3=${sumGroup("self","A3")})</div>
        <div class="axis-chip">Tổ đề xuất: <b>${totalDept.toFixed(2)}/30</b></div>
        <div class="axis-chip ok">Hiệu trưởng: <b>${totalPrin.toFixed(2)}/30</b></div>
      </div>
      <div class="table-scroll">
        <table class="kpi-table">
          <thead>
            <tr>
              <th>Mã</th><th>Tiêu chí chung (Biểu mẫu 07)</th><th>Tối đa</th>
              <th>Tự chấm</th><th>Tổ (Đơn vị cấu thành)</th><th>Hiệu trưởng</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div style="margin-top:10px">
        <label><b>Căn cứ giải trình khi chấm dưới mức cao nhất:</b></label>
        <textarea id="cc-reason" rows="2" style="width:100%;margin-top:4px">${this.data.reason || ""}</textarea>
      </div>`;
  },

  async save() {
    document.querySelectorAll(".cc-inp").forEach(inp => {
      const col = inp.dataset.col;
      const code = inp.dataset.code;
      this.data[col] = this.data[col] || {};
      this.data[col][code] = parseFloat(inp.value) || 0;
    });
    this.data.reason = document.getElementById("cc-reason")?.value || "";
    await window.DataService.saveCommonCriteria(window.App.targetUser.id, this.currentPeriodId, this.data);
    this.render();
    window.App.toast("Đã lưu Tiêu chí chung (Biểu mẫu 07)!", "success");
    window.YearlySummary.render();
  }
};