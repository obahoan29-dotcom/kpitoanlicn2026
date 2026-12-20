window.PdfGuideViewer = {
  _blobUrlCache: {},
  activeDocId: null,
  activeTitle: "",
  activeResolvedSrc: "",
  resizerBound: false,

  init() {
    if (this._inited) return;
    this._inited = true;

    document.addEventListener("click", (e) => {
      const menu = document.getElementById("kpi-guide-dropdown");
      const btn = document.getElementById("btn-kpi-guide-menu");
      if (menu && !menu.contains(e.target) && e.target !== btn && !btn?.contains(e.target)) {
        menu.classList.add("hidden");
      }
    });

    this.bindResizer();
  },

  bindResizer() {
    if (this.resizerBound) return;
    const resizer = document.getElementById("kpi-guide-resizer");
    const pane = document.getElementById("kpi-guide-pane");
    if (!resizer || !pane) return;
    this.resizerBound = true;

    let dragging = false;
    let startY = 0;
    let startH = 0;

    resizer.addEventListener("mousedown", (e) => {
      e.preventDefault();
      dragging = true;
      startY = e.clientY;
      startH = pane.getBoundingClientRect().height;
      resizer.classList.add("is-dragging");
      document.body.style.cursor = "row-resize";
      document.body.style.userSelect = "none";

      // Chặn iframe nuốt sự kiện chuột khi kéo thanh phân cách
      const iframe = document.getElementById("kpi-guide-iframe");
      if (iframe) iframe.style.pointerEvents = "none";
    });

    document.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const minH = 150;
      const maxH = Math.max(260, window.innerHeight - 230);
      const nextH = Math.max(minH, Math.min(maxH, startH + (e.clientY - startY)));
      pane.style.height = nextH + "px";
      pane.style.minHeight = minH + "px";
    });

    document.addEventListener("mouseup", () => {
      if (!dragging) return;
      dragging = false;
      resizer.classList.remove("is-dragging");
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      const iframe = document.getElementById("kpi-guide-iframe");
      if (iframe) iframe.style.pointerEvents = "auto";
    });
  },

  async getAllDocsList() {
    const savedMap = await window.DataService.getGuidePdfsMap();
    const list = (window.APP_CONFIG.GUIDE_PDFS || []).map(item => {
      const saved = savedMap[item.id] || {};
      return {
        ...item,
        fileName: saved.fileName || "",
        localVaultId: saved.localVaultId || "",
        driveUrl: saved.driveUrl || item.driveUrl || "",
        isReady: Boolean(saved.localVaultId || saved.driveUrl || item.driveUrl)
      };
    });

    // Nếu giáo viên đang xem có file hướng dẫn riêng được Admin upload
    const target = window.App?.targetUser;
    if (target?.guidePdf && (target.guidePdf.localVaultId || target.guidePdf.driveUrl)) {
      list.unshift({
        id: `user_${target.id}`,
        title: `📌 Hướng dẫn riêng của ${target.fullName}: ${target.guidePdf.fileName || "Tài liệu đính kèm"}`,
        localVaultId: target.guidePdf.localVaultId || "",
        driveUrl: target.guidePdf.driveUrl || "",
        fileName: target.guidePdf.fileName || "",
        isUserDoc: true,
        isReady: true
      });
    }
    return list;
  },

  async toggleMenu(e) {
    if (e) e.stopPropagation();
    this.init();
    document.getElementById("kpi-period-dropdown")?.classList.add("hidden");
    document.getElementById("col-toggle-menu")?.classList.add("hidden");

    const menu = document.getElementById("kpi-guide-dropdown");
    const btn = document.getElementById("btn-kpi-guide-menu");
    if (!menu || !btn) return;

    await this.renderMenu();
    const rect = btn.getBoundingClientRect();
    menu.style.left = Math.min(rect.left, window.innerWidth - 430) + "px";
    menu.style.top = (rect.bottom + 4) + "px";
    menu.classList.toggle("hidden");
  },

  async renderMenu() {
    const menu = document.getElementById("kpi-guide-dropdown");
    if (!menu) return;
    const docs = await this.getAllDocsList();

    menu.innerHTML = `
      <div class="dropdown-group-label">📚 Chọn tài liệu hướng dẫn chấm KPI (Giữ nguyên bản gốc PDF)</div>
      <div class="guide-menu-list">
        ${docs.map(d => {
          const statusTag = d.driveUrl
            ? `<span class="pill pill-open" style="font-size:0.7rem">Drive/GAS</span>`
            : d.localVaultId
              ? `<span class="pill pill-open" style="font-size:0.7rem">Đã nạp PDF</span>`
              : `<span class="pill" style="font-size:0.7rem">Chờ file/GAS</span>`;
          return `
            <div class="guide-menu-item" data-doc="${this.esc(d.id)}">
              <button type="button" class="guide-doc-trigger" onclick="PdfGuideViewer.toggleSubOptions('${this.esc(d.id)}')">
                <span class="guide-doc-name">📄 ${this.esc(d.title)}</span>
                <span style="display:flex;align-items:center;gap:4px">${statusTag} <span class="guide-chevron">▸</span></span>
              </button>
              <div class="guide-sub-actions hidden" id="gsub-${this.esc(d.id)}">
                <button type="button" class="btn btn-glass-blue btn-xs" onclick="PdfGuideViewer.openDocument('${this.esc(d.id)}', 'split')">
                  1. Mở ngay trong web (nửa trên, tất cả trang)
                </button>
                <button type="button" class="btn btn-glass-violet btn-xs" onclick="PdfGuideViewer.openDocument('${this.esc(d.id)}', 'fullscreen')">
                  2. Mở file PDF toàn màn hình
                </button>
              </div>
            </div>`;
        }).join("")}
      </div>
    `;
  },

  toggleSubOptions(docId) {
    document.querySelectorAll("#kpi-guide-dropdown .guide-sub-actions").forEach(el => {
      if (el.id === `gsub-${docId}`) el.classList.toggle("hidden");
      else el.classList.add("hidden");
    });
  },

  dataUrlToBlobUrl(dataUrl, cacheKey) {
    if (this._blobUrlCache[cacheKey]) return this._blobUrlCache[cacheKey];
    const parts = dataUrl.split(",");
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || "application/pdf";
    const bin = atob(parts[1]);
    const len = bin.length;
    const u8 = new Uint8Array(len);
    for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
    const blob = new Blob([u8], { type: mime });
    const url = URL.createObjectURL(blob);
    this._blobUrlCache[cacheKey] = url;
    return url;
  },

  toEmbedDriveUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    const m = raw.match(/\/d\/([a-zA-Z0-9_-]+)/) || raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (m && m[1]) {
      return `https://drive.google.com/file/d/${m[1]}/preview`;
    }
    return raw;
  },

  async resolveDocSource(doc) {
    if (doc.localVaultId && window.LocalVault) {
      const rec = await window.LocalVault.getFile(doc.localVaultId);
      if (rec?.dataUrl) {
        return {
          src: this.dataUrlToBlobUrl(rec.dataUrl, doc.localVaultId),
          type: "blob"
        };
      }
    }
    if (doc.driveUrl) {
      return {
        src: this.toEmbedDriveUrl(doc.driveUrl),
        type: "drive"
      };
    }
    // Nếu đang chạy qua HTTP/HTTPS, thử kiểm tra file PDF cùng thư mục hoặc thư mục pdfs/
    if (location.protocol.startsWith("http")) {
      const candidates = [doc.defaultPath, doc.altPath].filter(Boolean);
      for (const p of candidates) {
        try {
          const res = await fetch(p, { method: "HEAD" });
          if (res.ok) return { src: p, type: "http" };
        } catch (_) {}
      }
    }
    return { src: "", type: "missing" };
  },

  buildPdfViewerHtml(doc, resolved) {
    if (resolved.src) {
      const viewSrc = resolved.type === "drive"
        ? resolved.src
        : `${resolved.src}#view=FitH&toolbar=1&navpanes=0`;
      return `<iframe id="kpi-guide-iframe" src="${this.esc(viewSrc)}" style="width:100%;height:100%;border:none;display:block;background:#525659"></iframe>`;
    }

    const isAdmin = window.App?.currentUser?.role === "admin";
    return `
      <div class="pdf-missing-box">
        <div style="font-size:1.05rem;font-weight:800;color:#1e3a8a;margin-bottom:6px">
          📄 Tài liệu gốc: ${this.esc(doc.title)}
        </div>
        <p class="muted" style="max-width:680px;margin:0 auto 12px">
          Hệ thống đang giữ sẵn vị trí chờ kết nối <b>Google Drive / GAS</b> hoặc bạn có thể chọn file PDF gốc từ máy tính 1 lần (lưu an toàn vào trình duyệt để mọi lần sau mở là xem được ngay 100% nguyên bản tất cả các trang).
        </p>
        <div class="btn-group" style="justify-content:center">
          <label class="btn btn-primary btn-sm btn-file">
            📤 Chọn file PDF này từ máy tính
            <input type="file" accept="application/pdf" hidden onchange="PdfGuideViewer.handleDirectUpload(this, '${this.esc(doc.id)}')" />
          </label>
          ${isAdmin ? `<button type="button" class="btn btn-glass-amber btn-sm" onclick="App.openSubModal('admin-modal')">👑 Vào Admin dán link Drive / GAS</button>` : ""}
        </div>
      </div>`;
  },

  async openDocument(docId, mode = "split") {
    this.init();
    document.getElementById("kpi-guide-dropdown")?.classList.add("hidden");

    const docs = await this.getAllDocsList();
    const doc = docs.find(d => d.id === docId);
    if (!doc) return;

    this.activeDocId = docId;
    this.activeTitle = doc.title;
    const resolved = await this.resolveDocSource(doc);
    this.activeResolvedSrc = resolved.src;

    if (mode === "split") {
      const pane = document.getElementById("kpi-guide-pane");
      const resizer = document.getElementById("kpi-guide-resizer");
      const titleEl = document.getElementById("kpi-guide-active-title");
      const contentEl = document.getElementById("kpi-guide-content");

      if (titleEl) titleEl.innerText = `📖 ${doc.title} (Đang hiển thị bản gốc PDF)`;
      if (contentEl) contentEl.innerHTML = this.buildPdfViewerHtml(doc, resolved);
      if (pane) {
        if (!pane.style.height) pane.style.height = "46vh";
        pane.classList.remove("hidden");
      }
      if (resizer) resizer.classList.remove("hidden");
      window.ModalKPI.guideOpen = true;
    } else {
      const modal = document.getElementById("pdf-fullscreen-modal");
      const titleEl = document.getElementById("pdf-fs-title");
      const bodyEl = document.getElementById("pdf-fs-body");
      const newTabBtn = document.getElementById("pdf-fs-newtab");

      if (titleEl) titleEl.innerText = `📄 ${doc.title}`;
      if (bodyEl) bodyEl.innerHTML = this.buildPdfViewerHtml(doc, resolved);
      if (newTabBtn) {
        if (resolved.src) {
          newTabBtn.href = resolved.src;
          newTabBtn.classList.remove("hidden");
        } else {
          newTabBtn.classList.add("hidden");
        }
      }
      modal?.classList.remove("hidden");
    }
  },

  openCurrentInFullscreen() {
    if (this.activeDocId) {
      this.openDocument(this.activeDocId, "fullscreen");
    }
  },

  closeSplitPane() {
    document.getElementById("kpi-guide-pane")?.classList.add("hidden");
    document.getElementById("kpi-guide-resizer")?.classList.add("hidden");
    window.ModalKPI.guideOpen = false;
  },

  closeFullscreen() {
    document.getElementById("pdf-fullscreen-modal")?.classList.add("hidden");
    const bodyEl = document.getElementById("pdf-fs-body");
    if (bodyEl) bodyEl.innerHTML = "";
  },

  async handleDirectUpload(inp, docId) {
    const file = inp.files?.[0];
    if (!file) return;
    await this.uploadPdfAndSave(file, docId);
    inp.value = "";
    const isFsOpen = !document.getElementById("pdf-fullscreen-modal")?.classList.contains("hidden");
    await this.openDocument(docId, isFsOpen ? "fullscreen" : "split");
  },

  async uploadPdfAndSave(file, docId) {
    if (!window.LocalVault) return;
    window.App.toast("Đang lưu file PDF gốc...", "");
    const saved = await window.LocalVault.saveFile(file);
    let driveUrl = "";

    if (window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL && window.StorageDual) {
      try {
        driveUrl = await window.StorageDual.uploadToGoogleDrive(file, {
          schoolYear: window.APP_CONFIG.SCHOOL_YEAR,
          department: "TAI_LIEU_HUONG_DAN",
          fullName: "Truong_THPT_Yen_Khanh_B",
          username: docId,
          periodId: "HuongDanKPI",
          taskCode: docId
        }) || "";
      } catch (err) {
        console.warn("GAS Drive upload chưa sẵn sàng:", err);
      }
    }

    const meta = {
      fileName: file.name,
      localVaultId: saved.id,
      driveUrl,
      updatedAt: new Date().toISOString()
    };

    if (docId.startsWith("user_")) {
      const uid = docId.replace("user_", "");
      await window.DataService.updateUser(uid, { guidePdf: meta });
    } else {
      await window.DataService.saveGuidePdfMeta(docId, meta);
    }

    window.App.toast(
      driveUrl ? "✅ Đã lưu PDF gốc & đẩy lên Google Drive!" : "✅ Đã nạp PDF gốc vào hệ thống (chờ GAS để đồng bộ Drive)!",
      "success"
    );
  },

  esc(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
};