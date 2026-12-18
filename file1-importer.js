window.File1Importer = {
  currentTasks: [],

  init() {
    document.getElementById("upload-file1-input")?.addEventListener("change", (e) => {
      if (e.target.files[0]) this.handleFileUpload(e.target.files[0]);
      e.target.value = "";
    });
    document.getElementById("template-selector")?.addEventListener("change", async (e) => {
      if (!e.target.value) return;
      this.currentTasks = window.CatalogTemplates.getTemplate(e.target.value);
      this.render();
      await window.DataService.saveUserTasks(window.App.targetUser.id, this.currentTasks);
      window.App.toast("Đã nạp mẫu QĐ 195! Bạn có thể bấm 'Nhập KPI 14 cột' ngay.", "success");
      e.target.value = "";
    });
  },

  async loadForTargetUser(userId) {
    this.currentTasks = await window.DataService.getUserTasks(userId);
    this.render();
  },

  async handleFileUpload(file) {
    const ext = file.name.split(".").pop().toLowerCase();
    try {
      if (ext === "json") {
        const json = JSON.parse(await file.text());
        this.currentTasks = Array.isArray(json) ? json : (json.tasks || []);
      } else if (ext === "xlsx" || ext === "xls" || ext === "csv") {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf);
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
        this.parseMatrixRows(rows);
      } else if (ext === "docx") {
        const buf = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer: buf });
        const doc = new DOMParser().parseFromString(result.value, "text/html");
        const tables = doc.querySelectorAll("table");
        if (!tables.length) throw new Error("Không tìm thấy bảng trong file Word!");
        const matrix = [];
        tables.forEach(tb => {
          tb.querySelectorAll("tr").forEach(tr => {
            const cells = Array.from(tr.querySelectorAll("td,th")).map(c => c.innerText.trim());
            if (cells.length >= 6) matrix.push(cells);
          });
        });
        this.parseMatrixRows(matrix);
      }
      this.render();
      await window.DataService.saveUserTasks(window.App.targetUser.id, this.currentTasks);
      window.App.toast(`Đã nạp ${this.currentTasks.length} đầu việc từ File mẫu 02 & mở bảng chấm KPI 14 cột!`, "success");
      // Tự động mở ngay Modal bảng KPI 14 cột theo kỳ đang chọn
      window.ModalKPI.open(window.App.selectedPeriodId || "T12_2026");
    } catch (err) {
      window.App.toast("Lỗi đọc File mẫu 02: " + err.message, "error");
    }
  },

  parseMatrixRows(rows) {
    const parsed = [];
    rows.forEach(cols => {
      if (!cols || cols.length < 5) return;
      const stt = parseInt(cols[0], 10);
      if (isNaN(stt)) return;
      const axisCodeRaw = String(cols[1] || "").trim();
      let axis = "T1", code = `CV.${stt}`;
      if (axisCodeRaw.includes("/")) {
        const parts = axisCodeRaw.split("/");
        axis = parts[0].trim().match(/T[1-6]/)?.[0] || "T1";
        code = parts[1].trim();
      } else {
        axis = axisCodeRaw.match(/T[1-6]/)?.[0] || "T1";
        code = String(cols[2] || code).trim();
      }
      const isFile1Format = axisCodeRaw.includes("/");
      const task = isFile1Format ? cols[2] : cols[3];
      const output = isFile1Format ? cols[3] : cols[4];
      const qtyUnit = isFile1Format ? cols[4] : cols[5];
      const quality = isFile1Format ? `${cols[5] || ""} | ${cols[6] || ""}` : (cols[6] || "");
      const ptsRaw = isFile1Format ? cols[7] : cols[7];
      const pts = parseFloat(String(ptsRaw || "0").replace(",", ".")) || 0;
      const storage = isFile1Format ? (cols[8] || "") : (cols[8] || "");

      parsed.push({
        axis, code: code.replace("*", "").trim(),
        isFocus: axisCodeRaw.includes("*") || axis === "T1",
        task: String(task || ""), output: String(output || ""),
        qtyUnit: String(qtyUnit || ""), qualityProgress: String(quality || ""),
        points: pts, storageNote: String(storage || "")
      });
    });
    if (!parsed.length) throw new Error("Không trích xuất được dòng dữ liệu hợp lệ.");
    this.currentTasks = parsed;
  },

  addEmptyRow() {
    this.currentTasks.push({
      axis: "T1", code: `CV.${this.currentTasks.length + 1}`, isFocus: false,
      task: "", output: "", qtyUnit: "", qualityProgress: "", points: 0, storageNote: ""
    });
    this.render();
  },

  removeRow(idx) {
    this.currentTasks.splice(idx, 1);
    this.render();
  },

  syncFromDOM() {
    const rows = Array.from(document.querySelectorAll("#file1-table tbody tr"));
    this.currentTasks = rows.map(tr => ({
      axis: tr.querySelector(".f1-axis").value,
      code: tr.querySelector(".f1-code").value.trim(),
      isFocus: tr.querySelector(".f1-focus").checked,
      task: tr.querySelector(".f1-task").value,
      output: tr.querySelector(".f1-output").value,
      qtyUnit: tr.querySelector(".f1-qty").value,
      qualityProgress: tr.querySelector(".f1-req").value,
      points: parseFloat(tr.querySelector(".f1-pts").value) || 0,
      storageNote: tr.querySelector(".f1-store").value
    }));
  },

  async saveTasks() {
    this.syncFromDOM();
    await window.DataService.saveUserTasks(window.App.targetUser.id, this.currentTasks);
    this.renderSummary();
    window.App.toast("Đã lưu Danh mục File mẫu 02!", "success");
  },

  renderSummary() {
    const sums = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 };
    let total = 0;
    this.currentTasks.forEach(t => {
      if (sums[t.axis] !== undefined) sums[t.axis] += Number(t.points || 0);
      total += Number(t.points || 0);
    });
    const bar = document.getElementById("file1-axis-summary");
    if (!bar) return;
    bar.innerHTML = window.APP_CONFIG.AXES.map(ax => {
      const val = window.KPICalculator.round2(sums[ax.id]);
      const cls = val === ax.maxPoints ? "ok" : "warn";
      return `<div class="axis-chip ${cls}">${ax.id}: ${val}/${ax.maxPoints}đ</div>`;
    }).join("") + `<div class="axis-chip ${Math.abs(total - 70) < 0.01 ? "ok" : "warn"}">TỔNG GIAO: ${window.KPICalculator.round2(total)}/70đ</div>`;
  },

  render() {
    const tbody = document.querySelector("#file1-table tbody");
    if (!tbody) return;
    tbody.innerHTML = this.currentTasks.map((t, i) => `
      <tr>
        <td class="col-stt">${i + 1}</td>
        <td>
          <select class="f1-axis">
            ${window.APP_CONFIG.AXES.map(a => `<option value="${a.id}" ${t.axis === a.id ? "selected" : ""}>${a.id}</option>`).join("")}
          </select>
        </td>
        <td><input type="text" class="f1-code" value="${this.esc(t.code)}" style="width:86px" /></td>
        <td style="text-align:center"><input type="checkbox" class="f1-focus" ${t.isFocus ? "checked" : ""} /></td>
        <td><textarea class="f1-task auto-grow" rows="2">${this.esc(t.task)}</textarea></td>
        <td><textarea class="f1-output auto-grow" rows="2">${this.esc(t.output)}</textarea></td>
        <td><textarea class="f1-qty auto-grow" rows="2">${this.esc(t.qtyUnit)}</textarea></td>
        <td><textarea class="f1-req auto-grow" rows="2">${this.esc(t.qualityProgress)}</textarea></td>
        <td><input type="number" step="0.25" class="f1-pts" value="${t.points}" style="width:62px" /></td>
        <td><textarea class="f1-store auto-grow" rows="2">${this.esc(t.storageNote)}</textarea></td>
        <td><button class="btn btn-danger btn-sm" onclick="File1Importer.removeRow(${i})">✕</button></td>
      </tr>
    `).join("");
    this.renderSummary();
  },

  esc(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
};
