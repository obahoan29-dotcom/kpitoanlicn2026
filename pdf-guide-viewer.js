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
        mimeType: saved.mimeType || "application/pdf",
        localVaultId: saved.localVaultId || "",
        inlineDataUrl: saved.inlineDataUrl || "",
        driveUrl: saved.driveUrl || item.driveUrl || "",
        drivePreviewUrl: saved.drivePreviewUrl || "",
        isReady: Boolean(saved.localVaultId || saved.inlineDataUrl || saved.driveUrl || item.driveUrl)
      };
    });

    const target = window.App?.targetUser;
    if (target?.guidePdf && (target.guidePdf.localVaultId || target.guidePdf.inlineDataUrl || target.guidePdf.driveUrl)) {
      list.unshift({
        id: `user_${target.id}`,
        title: `📌 Hướng dẫn riêng của ${target.fullName}: ${target.guidePdf.fileName || "Tài liệu đính kèm"}`,
        localVaultId: target.guidePdf.localVaultId || "",
        inlineDataUrl: target.guidePdf.inlineDataUrl || "",
        driveUrl: target.guidePdf.driveUrl || "",
        drivePreviewUrl: target.guidePdf.drivePreviewUrl || "",
        mimeType: target.guidePdf.mimeType || "",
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
      <div class="dropdown-group-label">📚 Chọn tài liệu hướng dẫn chấm KPI</div>
      <div class="guide-menu-list">
        ${docs.map(d => {
          const statusTag = d.driveUrl
            ? `<span class="pill pill-open" style="font-size:0.7rem">Đã có (Drive)</span>`
            : (d.inlineDataUrl || d.localVaultId)
              ? `<span class="pill pill-open" style="font-size:0.7rem">Đã có tài liệu</span>`
              : `<span class="pill" style="font-size:0.7rem">Chờ Admin</span>`;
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
                  2. Mở toàn màn hình (giữ nguyên bản gốc)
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

  dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(",");
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || "application/octet-stream";
    const bin = atob(parts[1]);
    const len = bin.length;
    const u8 = new Uint8Array(len);
    for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
    return new Blob([u8], { type: mime });
  },

  dataUrlToBlobUrl(dataUrl, cacheKey) {
    if (this._blobUrlCache[cacheKey]) return this._blobUrlCache[cacheKey];
    const blob = this.dataUrlToBlob(dataUrl);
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

  detectKind(doc, recType = "") {
    const mime = String(recType || doc.mimeType || "").toLowerCase();
    const name = String(doc.fileName || doc.title || "").toLowerCase();
    if (mime.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(name)) return "image";
    if (mime.startsWith("video/") || /\.(mp4|mov|webm|avi|mkv)$/i.test(name)) return "video";
    if (mime.includes("word") || /\.(doc|docx)$/i.test(name)) return "word";
    return "pdf";
  },

  async resolveDocSource(doc) {
    if (doc.localVaultId && window.LocalVault) {
      const rec = await window.LocalVault.getFile(doc.localVaultId);
      if (rec?.dataUrl) {
        const kind = this.detectKind(doc, rec.type);
        const blobUrl = this.dataUrlToBlobUrl(rec.dataUrl, doc.localVaultId);
        if (kind === "word" && doc.driveUrl) {
          return {
            src: doc.drivePreviewUrl || this.toEmbedDriveUrl(doc.driveUrl),
            downloadSrc: blobUrl,
            type: "drive",
            kind: "pdf"
          };
        }
        return { src: blobUrl, downloadSrc: blobUrl, dataUrl: rec.dataUrl, type: "blob", kind };
      }
    }

    if (doc.inlineDataUrl && doc.inlineDataUrl !== "__LOCAL_VAULT__") {
      const kind = this.detectKind(doc, "");
      const blobUrl = this.dataUrlToBlobUrl(doc.inlineDataUrl, `inl_${doc.id}`);
      if (kind === "word" && doc.driveUrl) {
        return {
          src: doc.drivePreviewUrl || this.toEmbedDriveUrl(doc.driveUrl),
          downloadSrc: blobUrl,
          type: "drive",
          kind: "pdf"
        };
      }
      return { src: blobUrl, downloadSrc: blobUrl, dataUrl: doc.inlineDataUrl, type: "blob", kind };
    }

    if (doc.driveUrl) {
      return {
        src: doc.drivePreviewUrl || this.toEmbedDriveUrl(doc.driveUrl),
        downloadSrc: doc.driveUrl,
        type: "drive",
        kind: "pdf"
      };
    }

    if (location.protocol.startsWith("http")) {
      const candidates = [doc.defaultPath, doc.altPath].filter(Boolean);
      for (const p of candidates) {
        try {
          const res = await fetch(p, { method: "HEAD" });
          if (res.ok) return { src: p, downloadSrc: p, type: "http", kind: "pdf" };
        } catch (_) {}
      }
    }
    return { src: "", type: "missing", kind: "missing" };
  },

  async buildViewerHtmlAsync(doc, resolved) {
    if (!resolved.src) {
      const isAdmin = window.App?.currentUser?.role === "admin";
      if (!isAdmin) {
        return `
          <div class="pdf-missing-box">
            <div style="font-size:1.05rem;font-weight:800;margin-bottom:6px">
              📄 Tài liệu hướng dẫn: ${this.esc(doc.title)}
            </div>
            <p class="muted" style="max-width:620px;margin:0 auto">
              Tài liệu này hiện chưa được Quản trị viên tải lên hệ thống.<br/>
              <i>(Giáo viên chỉ có quyền xem tài liệu hướng dẫn, tải lên Biểu mẫu 02 và nộp minh chứng cá nhân ở Cột 16).</i>
            </p>
          </div>`;
      }
      return `
        <div class="pdf-missing-box">
          <div style="font-size:1.05rem;font-weight:800;margin-bottom:6px">
            📄 Tài liệu hướng dẫn: ${this.esc(doc.title)}
          </div>
          <p class="muted" style="max-width:680px;margin:0 auto 12px">
            <b>Quản trị viên</b> có thể tải lên file (<b>Word, PDF, Ảnh, Video</b>). File ≤ 3MB được đồng bộ thẳng lên Supabase và/hoặc Google Drive để mọi giáo viên xem ngay.
          </p>
          <div class="btn-group" style="justify-content:center">
            <label class="btn btn-primary btn-sm btn-file">
              📤 Upload Tài liệu hướng dẫn (Admin)
              <input type="file" accept=".pdf,.doc,.docx,image/*,video/*" hidden onchange="PdfGuideViewer.handleDirectUpload(this, '${this.esc(doc.id)}')" />
            </label>
            <button type="button" class="btn btn-glass-amber btn-sm" onclick="App.openSubModal('admin-modal')">👑 Mở Quản trị Tối cao</button>
          </div>
        </div>`;
    }

    if (resolved.kind === "image") {
      return `<div style="width:100%;height:100%;overflow:auto;background:#1e293b;display:flex;align-items:center;justify-content:center;padding:12px">
        <img src="${this.esc(resolved.src)}" alt="${this.esc(doc.title)}" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:6px" />
      </div>`;
    }

    if (resolved.kind === "video") {
      return `<div style="width:100%;height:100%;background:#000;display:flex;align-items:center;justify-content:center">
        <video src="${this.esc(resolved.src)}" controls style="width:100%;height:100%;max-height:100%;outline:none"></video>
      </div>`;
    }

    if (resolved.kind === "word" && resolved.dataUrl && typeof window.mammoth !== "undefined") {
      try {
        const blob = this.dataUrlToBlob(resolved.dataUrl);
        const buf = await blob.arrayBuffer();
        const result = await window.mammoth.convertToHtml({ arrayBuffer: buf });
        return `<div style="width:100%;height:100%;overflow:auto;background:#fff;padding:18px 24px;color:#0f172a">
          <div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #cbd5e1;padding-bottom:8px">
            <span style="color:#475569;font-size:0.86rem">📝 Tài liệu Word (chọn Tải xuống nếu muốn mở bằng Microsoft Word)</span>
            <a class="btn btn-primary btn-xs" href="${this.esc(resolved.downloadSrc)}" download="${this.esc(doc.fileName || "tai_lieu.docx")}" style="text-decoration:none">⬇️ Tải file Word gốc</a>
          </div>
          <div style="max-width:960px;margin:0 auto;line-height:1.5">${result.value}</div>
        </div>`;
      } catch (_) {
        return `<div class="pdf-missing-box">
          <p>File Word: <b>${this.esc(doc.fileName || doc.title)}</b></p>
          <a class="btn btn-primary btn-sm" href="${this.esc(resolved.downloadSrc)}" download="${this.esc(doc.fileName || "tai_lieu.doc")}">⬇️ Tải xuống để mở</a>
        </div>`;
      }
    }

    const viewSrc = resolved.type === "drive"
      ? resolved.src
      : `${resolved.src}#view=FitH&toolbar=1&navpanes=0`;
    return `<iframe id="kpi-guide-iframe" src="${this.esc(viewSrc)}" style="width:100%;height:100%;border:none;display:block;background:#525659" allow="autoplay"></iframe>`;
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
    const viewerHtml = await this.buildViewerHtmlAsync(doc, resolved);

    if (mode === "split") {
      const pane = document.getElementById("kpi-guide-pane");
      const resizer = document.getElementById("kpi-guide-resizer");
      const titleEl = document.getElementById("kpi-guide-active-title");
      const contentEl = document.getElementById("kpi-guide-content");

      if (titleEl) titleEl.innerText = `📖 ${doc.title}`;
      if (contentEl) contentEl.innerHTML = viewerHtml;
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
      if (bodyEl) bodyEl.innerHTML = viewerHtml;
      if (newTabBtn) {
        if (resolved.src) {
          newTabBtn.href = resolved.downloadSrc || resolved.src;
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
    if (window.App?.currentUser?.role !== "admin") {
      inp.value = "";
      return window.App?.toast("Chỉ Quản trị viên mới được phép tải lên tài liệu hướng dẫn!", "error");
    }
    const file = inp.files?.[0];
    if (!file) return;
    await this.uploadPdfAndSave(file, docId);
    inp.value = "";
    const isFsOpen = !document.getElementById("pdf-fullscreen-modal")?.classList.contains("hidden");
    await this.openDocument(docId, isFsOpen ? "fullscreen" : "split");
  },

  async uploadPdfAndSave(file, docId) {
    if (window.App?.currentUser?.role !== "admin") {
      return window.App?.toast("Chỉ Quản trị viên mới được phép tải lên tài liệu hướng dẫn!", "error");
    }

    window.App.toast("⏳ Đang lưu & đồng bộ tài liệu hướng dẫn cho toàn trường...", "");
    const mimeType = window.StorageDual ? window.StorageDual.inferMimeType(file) : (file.type || "application/pdf");

    let processedFile = file;
    if (mimeType.startsWith("image/") && window.StorageDual?.compressImage) {
      processedFile = await window.StorageDual.compressImage(file, 1400, 0.76);
    }

    let localVaultId = "";
    if (window.LocalVault && processedFile.size <= 18 * 1024 * 1024) {
      try {
        const saved = await window.LocalVault.saveFile(processedFile);
        localVaultId = saved.id;
      } catch (e) {
        console.warn("LocalVault warning:", e);
      }
    }

    let inlineDataUrl = "";
    if (processedFile.size <= 3 * 1024 * 1024 && window.StorageDual?.fileToBase64) {
      try {
        inlineDataUrl = await window.StorageDual.fileToBase64(processedFile);
      } catch (e) {
        console.warn("inlineDataUrl warning:", e);
      }
    }

    let driveInfo = null;
    if (window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL && window.StorageDual) {
      try {
        let prefix = docId;
        if (docId.startsWith("user_")) {
          const uid = docId.replace("user_", "");
          const users = await window.DataService.getUsers();
          const u = users.find(x => x.id === uid);
          prefix = u ? u.username : uid;
        }
        driveInfo = await window.StorageDual.uploadToGoogleDriveEx(processedFile, {
          category: "reference",
          prefix
        });
      } catch (err) {
        console.warn("GAS upload warning:", err);
      }
    }

    const meta = {
      fileName: processedFile.name,
      mimeType,
      localVaultId,
      inlineDataUrl,
      driveUrl: driveInfo?.fileUrl || "",
      drivePreviewUrl: driveInfo?.previewUrl || "",
      driveFileId: driveInfo?.fileId || "",
      updatedAt: new Date().toISOString()
    };

    let syncedOk = true;
    if (docId.startsWith("user_")) {
      const uid = docId.replace("user_", "");
      await window.DataService.updateUser(uid, { guidePdf: meta });
    } else {
      const res = await window.DataService.saveGuidePdfMeta(docId, meta);
      if (window.DataService.cloudReady && res && !res.synced) syncedOk = false;
    }

    if (driveInfo?.fileUrl) {
      window.App.toast(`✅ Đã đồng bộ tài liệu lên Drive & Supabase!`, "success");
    } else if (inlineDataUrl && syncedOk) {
      window.App.toast(`✅ Đã đồng bộ tài liệu lên Supabase cho mọi giáo viên!`, "success");
    } else if (!inlineDataUrl && !driveInfo?.fileUrl) {
      window.App.toast(`⚠️ File > 3MB và chưa đẩy được lên Drive (GAS). Hãy kiểm tra lại đường dẫn GAS để mọi GV đều xem được!`, "error");
    } else {
      window.App.toast(`✅ Đã lưu tài liệu tại máy!`, "success");
    }
  },

  esc(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
};
