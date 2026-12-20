window.StorageDual = {
  MAX_GAS_BYTES: 25 * 1024 * 1024, // Giới hạn an toàn HTTP POST lên Google Apps Script

  extractDriveFileId(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    const m = raw.match(/\/d\/([a-zA-Z0-9_-]+)/) || raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    return (m && m[1]) ? m[1] : "";
  },

  buildDriveUrls(fileId, fileUrl = "") {
    const id = fileId || this.extractDriveFileId(fileUrl);
    if (!id) return { fileId: "", fileUrl, previewUrl: fileUrl, imageUrl: fileUrl };
    return {
      fileId: id,
      fileUrl: fileUrl || `https://drive.google.com/file/d/${id}/view`,
      previewUrl: `https://drive.google.com/file/d/${id}/preview`,
      imageUrl: `https://lh3.googleusercontent.com/d/${id}`
    };
  },

  // Tự động nén mạnh mọi ảnh minh chứng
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

  // Nén & cắt tỷ lệ ảnh đại diện Báo Dân Trí theo kích cỡ Admin chọn
  async processPortalImage(file, opts = {}) {
    const maxWidth = Number(opts.maxWidth || 1000);
    const aspectRatio = String(opts.aspectRatio || "original");
    const quality = Number(opts.quality || 0.78);
    const rawDataUrl = await this.fileToBase64(file);

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const sw0 = img.naturalWidth || img.width || maxWidth;
          const sh0 = img.naturalHeight || img.height || Math.round(maxWidth * 0.625);

          let sx = 0, sy = 0, sw = sw0, sh = sh0;
          const ratioMap = { "16:10": 1.6, "16:9": 16 / 9, "3:2": 1.5, "1:1": 1 };
          const targetRatio = ratioMap[aspectRatio];

          if (targetRatio) {
            const curRatio = sw0 / sh0;
            if (curRatio > targetRatio) {
              sw = Math.round(sh0 * targetRatio);
              sx = Math.round((sw0 - sw) / 2);
            } else if (curRatio < targetRatio) {
              sh = Math.round(sw0 / targetRatio);
              sy = Math.round((sh0 - sh) / 2);
            }
          }

          const outW = Math.min(maxWidth, sw);
          const outH = Math.max(1, Math.round(outW * (sh / sw)));

          const canvas = document.createElement("canvas");
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, outW, outH);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

          // Tạo ảnh dự phòng nhẹ (~45KB) để nhúng Supabase nếu Drive không load được ảnh
          const thumbCanvas = document.createElement("canvas");
          const thumbW = Math.min(640, outW);
          const thumbH = Math.max(1, Math.round(thumbW * (outH / outW)));
          thumbCanvas.width = thumbW;
          thumbCanvas.height = thumbH;
          const tCtx = thumbCanvas.getContext("2d");
          tCtx.fillStyle = "#ffffff";
          tCtx.fillRect(0, 0, thumbW, thumbH);
          tCtx.drawImage(canvas, 0, 0, thumbW, thumbH);

          let tq = 0.70;
          let thumbDataUrl = thumbCanvas.toDataURL("image/jpeg", tq);
          while (thumbDataUrl.length > 62000 && tq > 0.38) {
            tq -= 0.1;
            thumbDataUrl = thumbCanvas.toDataURL("image/jpeg", tq);
          }

          canvas.toBlob((blob) => {
            const outFile = blob
              ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" })
              : file;
            resolve({
              file: outFile,
              thumbDataUrl,
              width: outW,
              height: outH,
              sizeKB: Math.max(1, Math.round(outFile.size / 1024))
            });
          }, "image/jpeg", quality);
        } catch (_) {
          resolve({ file, thumbDataUrl: rawDataUrl, width: maxWidth, height: Math.round(maxWidth * 0.625), sizeKB: Math.round(file.size / 1024) });
        }
      };
      img.onerror = () => resolve({ file, thumbDataUrl: rawDataUrl, width: maxWidth, height: Math.round(maxWidth * 0.625), sizeKB: Math.round(file.size / 1024) });
      img.src = rawDataUrl;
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
      window.App?.toast(`⚠️ File "${file.name}" > 25MB (vượt ngưỡng GAS).`, "error");
      return null;
    }

    const category = meta.category || "evidence";
    const teacherName = String(meta.fullName || meta.username || "Giao_vien")
      .replace(/[\\/:*?"<>|]/g, "_")
      .trim();

    let fileName = `${meta.periodId || "ky"}_${meta.taskCode || "nv"}_${file.name}`;
    let folderPath = teacherName;

    if (category === "reference") {
      fileName = meta.prefix ? `${meta.prefix}_${file.name}` : file.name;
      folderPath = "tai_lieu_tham_khao";
    } else if (category === "portal_news") {
      fileName = `news_${Date.now()}_${file.name}`;
      folderPath = meta.subFolder ? `bai_viet_portal/${meta.subFolder}` : "bai_viet_portal";
    }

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

    const urls = this.buildDriveUrls(data.fileId, data.fileUrl);
    return {
      ...data,
      fileId: urls.fileId || data.fileId,
      fileUrl: urls.fileUrl || data.fileUrl,
      previewUrl: data.previewUrl || urls.previewUrl,
      imageUrl: data.imageUrl || urls.imageUrl
    };
  },

  async uploadToGoogleDrive(file, meta = {}) {
    const res = await this.uploadToGoogleDriveEx(file, meta);
    return res?.fileUrl || null;
  },

  async uploadPortalImage(rawFile, opts = {}) {
    const processed = await this.processPortalImage(rawFile, opts);
    let driveInfo = null;
    if (window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL) {
      try {
        driveInfo = await this.uploadToGoogleDriveEx(processed.file, {
          category: "portal_news",
          subFolder: opts.subFolder || "anh_dai_dien"
        });
      } catch (err) {
        console.warn("GAS portal image upload warning:", err);
      }
    }

    let localVaultId = "";
    if (window.LocalVault && processed.file.size <= 12 * 1024 * 1024) {
      try {
        const saved = await window.LocalVault.saveFile(processed.file);
        localVaultId = saved.id;
      } catch (_) {}
    }

    return {
      imageUrl: driveInfo?.imageUrl || "",
      driveUrl: driveInfo?.fileUrl || "",
      driveFileId: driveInfo?.fileId || "",
      thumbDataUrl: processed.thumbDataUrl,
      localVaultId,
      width: processed.width,
      height: processed.height,
      sizeKB: processed.sizeKB
    };
  },

  async uploadPortalAttachment(rawFile) {
    const mimeType = this.inferMimeType(rawFile);
    const lower = String(rawFile.name || "").toLowerCase();
    let kind = "other";
    if (mimeType === "application/pdf" || /\.pdf$/i.test(lower)) kind = "pdf";
    else if (mimeType.includes("word") || /\.(doc|docx)$/i.test(lower)) kind = "word";
    else if (mimeType.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(lower)) kind = "image";

    let processed = rawFile;
    if (kind === "image") {
      processed = await this.compressImage(rawFile, 1400, 0.78);
    }

    let driveInfo = null;
    if (window.APP_CONFIG.GAS_DRIVE_WEBHOOK_URL) {
      try {
        driveInfo = await this.uploadToGoogleDriveEx(processed, {
          category: "portal_news",
          subFolder: "tep_dinh_kem"
        });
      } catch (err) {
        console.warn("GAS portal attachment warning:", err);
      }
    }

    let localVaultId = "";
    if (window.LocalVault && processed.size <= 18 * 1024 * 1024) {
      try {
        const saved = await window.LocalVault.saveFile(processed);
        localVaultId = saved.id;
      } catch (_) {}
    }

    let inlineDataUrl = "";
    if (processed.size <= 1.8 * 1024 * 1024) {
      try {
        inlineDataUrl = await this.fileToBase64(processed);
      } catch (_) {}
    }

    return {
      id: "att_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      name: processed.name,
      mimeType,
      kind,
      sizeKB: Math.max(1, Math.round(processed.size / 1024)),
      driveUrl: driveInfo?.fileUrl || "",
      drivePreviewUrl: driveInfo?.previewUrl || "",
      driveFileId: driveInfo?.fileId || "",
      localVaultId,
      inlineDataUrl
    };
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
