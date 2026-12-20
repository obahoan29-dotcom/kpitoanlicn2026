window.StorageDual = {
  MAX_GAS_BYTES: 25 * 1024 * 1024, // Giới hạn an toàn HTTP POST lên Google Apps Script

  // Tự động nén mạnh mọi ảnh minh chứng (giảm 75%-85% dung lượng mà vẫn sắc nét chữ viết/chứng nhận)
  async compressImage(file, maxWidth = 1280, quality = 0.72) {
    if (!file.type || !file.type.startsWith("image/")) return file;
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            if (!blob || blob.size >= file.size) return resolve(file);
            resolve(new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }));
          }, "image/jpeg", quality);
        };
        img.onerror = () => resolve(file);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
  },

  async compressImageToDataUrl(file, maxWidth = 1400, quality = 0.78, maxBytes = 220000) {
    const rawDataUrl = await this.fileToBase64(file);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const w0 = img.naturalWidth || img.width || maxWidth;
          const h0 = img.naturalHeight || img.height || Math.round(maxWidth * 0.4);
          const scale = Math.min(1, maxWidth / w0);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(w0 * scale));
          canvas.height = Math.max(1, Math.round(h0 * scale));
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          let q = quality;
          let out = canvas.toDataURL("image/jpeg", q);
          while (out.length > maxBytes * 1.37 && q > 0.42) {
            q = Math.max(0.4, q - 0.12);
            out = canvas.toDataURL("image/jpeg", q);
          }
          resolve(out || rawDataUrl);
        } catch (_) {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    });
  },

  fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  },

  inferMimeType(file) {
    if (file.type) return file.type;
    const ext = String(file.name || "").split(".").pop().toLowerCase();
    const map = {
      pdf: "application/pdf",
      doc: "application/msword",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xls: "application/vnd.ms-excel",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      mp4: "video/mp4",
      mov: "video/quicktime",
      webm: "video/webm",
      avi: "video/x-msvideo",
      mkv: "video/x-matroska",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png"
    };
    return map[ext] || "application/octet-stream";
  },

  async uploadToCloudinary(file) {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET } = window.APP_CONFIG;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) return null;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`, {
      method: "POST", body: fd
    });
    if (!res.ok) throw new Error("Cloudinary upload thất bại");
    const data = await res.json();
    return data.secure_url;
  },

  async uploadToGoogleDriveEx(file, meta = {}) {
    const { GAS_DRIVE_WEBHOOK_URL } = window.APP_CONFIG;
    if (!GAS_DRIVE_WEBHOOK_URL) return null;

    if (file.size > this.MAX_GAS_BYTES) {
      window.App?.toast(`⚠️ File "${file.name}" > 25MB (vượt ngưỡng GAS). Đã giữ nguyên chất lượng tại máy; video/tệp quá lớn nên tải thẳng lên Drive rồi dán link!`, "error");
      return null;
    }

    const category = meta.category || "evidence";
    const teacherName = String(meta.fullName || meta.username || "Giao_vien")
      .replace(/[\\/:*?"<>|]/g, "_")
      .trim();

    const fileName = category === "reference"
      ? (meta.prefix ? `${meta.prefix}_${file.name}` : file.name)
      : `${meta.periodId || "ky"}_${meta.taskCode || "nv"}_${file.name}`;

    const folderPath = category === "reference" ? "tai_lieu_tham_khao" : teacherName;
    const base64Full = await this.fileToBase64(file);
    const base64Data = base64Full.split(",")[1];

    const res = await fetch(GAS_DRIVE_WEBHOOK_URL, {
      method: "POST",
      body: JSON.stringify({
        action: "upload",
        category,
        teacherName,
        fileName,
        mimeType: this.inferMimeType(file),
        folderPath,
        base64: base64Data
      })
    });

    const text = await res.text();
    let data = {};
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error("GAS không trả về JSON hợp lệ (kiểm tra quyền Web App = 'Bất kỳ ai').");
    }
    if (!data.ok) throw new Error(data.error || "GAS upload thất bại");
    return data;
  },

  async uploadToGoogleDrive(file, meta = {}) {
    const res = await this.uploadToGoogleDriveEx(file, meta);
    return res?.fileUrl || null;
  },

  async pingGas() {
    const { GAS_DRIVE_WEBHOOK_URL } = window.APP_CONFIG;
    if (!GAS_DRIVE_WEBHOOK_URL) throw new Error("Chưa nhập đường dẫn GAS Webhook!");
    const sep = GAS_DRIVE_WEBHOOK_URL.includes("?") ? "&" : "?";
    const res = await fetch(`${GAS_DRIVE_WEBHOOK_URL}${sep}action=ping`);
    const data = JSON.parse(await res.text());
    if (!data.ok) throw new Error(data.error || "GAS phản hồi lỗi");
    return data;
  },

  async trashDriveFile(fileId) {
    const { GAS_DRIVE_WEBHOOK_URL } = window.APP_CONFIG;
    if (!GAS_DRIVE_WEBHOOK_URL || !fileId) return false;
    try {
      const res = await fetch(GAS_DRIVE_WEBHOOK_URL, {
        method: "POST",
        body: JSON.stringify({ action: "delete", fileId })
      });
      const data = await res.json();
      return Boolean(data.ok);
    } catch (_) {
      return false;
    }
  },

  async backupJsonToDrive() {
    const { GAS_DRIVE_WEBHOOK_URL } = window.APP_CONFIG;
    if (!GAS_DRIVE_WEBHOOK_URL) {
      return window.App.toast("Chưa cấu hình đường dẫn GAS Google Drive!", "error");
    }
    window.App.toast("Đang đẩy bản sao lưu JSON lên Google Drive...", "");
    const payload = window.DataService.getLocalDB();
    const fileName = `DuPhong_KPI_YKB_${new Date().toISOString().slice(0, 10)}.json`;
    const res = await fetch(GAS_DRIVE_WEBHOOK_URL, {
      method: "POST",
      body: JSON.stringify({
        action: "backup_json",
        fileName,
        jsonContent: JSON.stringify(payload, null, 2)
      })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "Sao lưu JSON thất bại");
    window.App.toast(`✅ Đã sao lưu JSON lên Drive: ${data.folderPath}`, "success");
    return data;
  },

  async uploadEvidence(rawFile, meta, onProgress = null) {
    const report = (pct) => {
      if (typeof onProgress === "function") onProgress(Math.max(0, Math.min(100, Math.round(pct))));
    };

    report(8);
    // Chỉ nén Ảnh; giữ nguyên chất lượng PDF / Word / Video
    const processed = await this.compressImage(rawFile, 1280, 0.72);
    const mimeType = this.inferMimeType(processed);
    report(26);

    if (!mimeType.startsWith("image/") && processed.size > this.MAX_GAS_BYTES) {
      window.App?.toast(`⚠️ File "${processed.name}" nặng ${(processed.size / (1024 * 1024)).toFixed(1)}MB (>25MB), có thể vượt giới hạn tải thẳng lên Drive!`, "error");
    }

    let cloudinaryUrl = null;
    let driveInfo = null;

    const hasCloudTarget = Boolean(
      (window.APP_CONFIG.CLOUDINARY_CLOUD_NAME && window.APP_CONFIG.CLOUDINARY_UPLOAD_PRESET) ||
      window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL
    );

    let tickVal = 30;
    let ticker = null;
    if (hasCloudTarget) {
      report(tickVal);
      ticker = setInterval(() => {
        tickVal = Math.min(84, tickVal + Math.max(2, Math.round((85 - tickVal) * 0.18)));
        report(tickVal);
      }, 180);
    }

    try {
      const [cUrl, dRes] = await Promise.allSettled([
        this.uploadToCloudinary(processed),
        this.uploadToGoogleDriveEx(processed, { ...meta, category: "evidence" })
      ]);
      if (cUrl.status === "fulfilled") cloudinaryUrl = cUrl.value;
      if (dRes.status === "fulfilled") driveInfo = dRes.value;
    } catch (e) {
      console.warn("Lỗi upload cloud:", e);
    } finally {
      if (ticker) clearInterval(ticker);
    }

    report(86);

    let localVaultId = null;
    let thumbDataUrl = "";
    if (window.LocalVault && processed.size <= 18 * 1024 * 1024) {
      try {
        const saved = await window.LocalVault.saveFile(processed);
        localVaultId = saved.id;
        if (mimeType.startsWith("image/")) {
          thumbDataUrl = saved.dataUrl;
        }
      } catch (err) {
        console.warn("LocalVault warning:", err);
      }
    }

    report(98);

    return {
      name: processed.name,
      mimeType,
      cloudinaryUrl,
      driveUrl: driveInfo?.fileUrl || null,
      drivePreviewUrl: driveInfo?.previewUrl || null,
      driveFileId: driveInfo?.fileId || null,
      localVaultId,
      previewUrl: cloudinaryUrl || (thumbDataUrl && thumbDataUrl.length < 120000 ? thumbDataUrl : ""),
      uploadedAt: new Date().toISOString()
    };
  },

  async resolveEvidenceUrl(ev) {
    if (ev.localVaultId && window.LocalVault) {
      const rec = await window.LocalVault.getFile(ev.localVaultId);
      if (rec?.dataUrl) return rec.dataUrl;
    }
    if (ev.cloudinaryUrl) return ev.cloudinaryUrl;
    if (ev.drivePreviewUrl) return ev.drivePreviewUrl;
    if (ev.driveUrl) return ev.driveUrl;
    return ev.previewUrl || "";
  }
};
