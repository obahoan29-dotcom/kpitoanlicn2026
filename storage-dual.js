window.StorageDual = {
  async compressImage(file, maxWidth = 1400, quality = 0.78) {
    if (!file.type.startsWith("image/")) return file;
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            if (!blob) return resolve(file);
            resolve(new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }));
          }, "image/jpeg", quality);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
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

  async uploadToGoogleDrive(file, meta) {
    const { GAS_DRIVE_WEBHOOK_URL } = window.APP_CONFIG;
    if (!GAS_DRIVE_WEBHOOK_URL) return null;
    const base64Full = await this.fileToBase64(file);
    const base64Data = base64Full.split(",")[1];
    const res = await fetch(GAS_DRIVE_WEBHOOK_URL, {
      method: "POST",
      body: JSON.stringify({
        fileName: `${meta.username}_${meta.periodId}_${meta.taskCode}_${file.name}`,
        mimeType: file.type || "application/octet-stream",
        folderPath: `${meta.schoolYear}/${meta.department}/${meta.fullName}/${meta.periodId}`,
        base64: base64Data
      })
    });
    const data = await res.json();
    return data.fileUrl || null;
  },

  // Upload kép Cloudinary + Drive; nếu chưa cấu hình máy chủ thì lưu an toàn vào IndexedDB (LocalVault)
  async uploadEvidence(rawFile, meta) {
    const processed = await this.compressImage(rawFile);
    let cloudinaryUrl = null;
    let driveUrl = null;

    try {
      const [cUrl, dUrl] = await Promise.allSettled([
        this.uploadToCloudinary(processed),
        this.uploadToGoogleDrive(processed, meta)
      ]);
      if (cUrl.status === "fulfilled") cloudinaryUrl = cUrl.value;
      if (dUrl.status === "fulfilled") driveUrl = dUrl.value;
    } catch (e) {
      console.warn("Lỗi upload cloud:", e);
    }

    let localVaultId = null;
    let thumbDataUrl = "";
    if (!cloudinaryUrl && !driveUrl && window.LocalVault) {
      const saved = await window.LocalVault.saveFile(processed);
      localVaultId = saved.id;
      if (processed.type.startsWith("image/")) {
        thumbDataUrl = saved.dataUrl;
      }
    }

    return {
      name: processed.name,
      mimeType: processed.type,
      cloudinaryUrl,
      driveUrl,
      localVaultId,
      previewUrl: cloudinaryUrl || driveUrl || (thumbDataUrl.length < 180000 ? thumbDataUrl : ""),
      uploadedAt: new Date().toISOString()
    };
  },

  // Lấy URL xem được (từ Cloud hoặc IndexedDB)
  async resolveEvidenceUrl(ev) {
    if (ev.cloudinaryUrl) return ev.cloudinaryUrl;
    if (ev.driveUrl) return ev.driveUrl;
    if (ev.localVaultId && window.LocalVault) {
      const rec = await window.LocalVault.getFile(ev.localVaultId);
      if (rec?.dataUrl) return rec.dataUrl;
    }
    return ev.previewUrl || "";
  }
};
