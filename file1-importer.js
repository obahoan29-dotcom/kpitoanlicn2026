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
      await window.DataService.saveUserTasks(window.App.targetUser.id, this.currentTasks);
      window.ModalKPI.open(window.ModalKPI.currentPeriodId || window.App.selectedPeriodId || "T12_2026");
      window.App.toast("Đã nạp mẫu QĐ 195 vào bảng 14 cột!", "success");
      e.target.value = "";
    });
  },

  async loadForTargetUser(userId) {
    this.currentTasks = await window.DataService.getUserTasks(userId);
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
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
        this.parseMatrixRows(rows);
      } else if (ext === "docx") {
        const buf = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer: buf });
        const doc = new DOMParser().parseFromString(result.value, "text/html");
        const tables = doc.querySelectorAll("table");
        if (!tables.length) throw new Error("Không tìm thấy bảng trong file Word!");
        const matrix = [];
        tables.forEach(tb => tb.querySelectorAll("tr").forEach(tr => {
          const cells = Array.from(tr.querySelectorAll("td,th")).map(c => c.innerText.trim());
          if (cells.length >= 6) matrix.push(cells);
        }));
        this.parseMatrixRows(matrix);
      }
      await window.DataService.saveUserTasks(window.App.targetUser.id, this.currentTasks);
      window.App.toast(`Đã nạp ${this.currentTasks.length} đầu việc từ File mẫu 02 vào bảng 14 cột!`, "success");
      window.ModalKPI.open(window.ModalKPI.currentPeriodId || window.App.selectedPeriodId || "T12_2026");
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
      parsed.push({
        axis, code: code.replace("*", "").trim(),
        isFocus: axisCodeRaw.includes("*") || axis === "T1",
        task: String((isFile1Format ? cols[2] : cols[3]) || ""),
        output: String((isFile1Format ? cols[3] : cols[4]) || ""),
        qtyUnit: String((isFile1Format ? cols[4] : cols[5]) || ""),
        qualityProgress: String((isFile1Format ? `${cols[5] || ""} | ${cols[6] || ""}` : cols[6]) || ""),
        points: parseFloat(String(cols[7] || "0").replace(",", ".")) || 0,
        storageNote: String(cols[8] || "")
      });
    });
    if (!parsed.length) throw new Error("Không trích xuất được dòng dữ liệu hợp lệ.");
    this.currentTasks = parsed;
  }
};
