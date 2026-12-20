// Kho lưu trữ cục bộ dung lượng lớn bằng IndexedDB (chống treo / an toàn tuyệt đối)
window.LocalVault = {
  DB_NAME: "YKB_EVIDENCE_VAULT",
  STORE_NAME: "files",
  dbPromise: null,

  open() {
    if (this.dbPromise) return this.dbPromise;
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    this.dbPromise = new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) { settled = true; this.dbPromise = null; resolve(null); }
      }, 1500);
      try {
        const req = indexedDB.open(this.DB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(this.STORE_NAME)) {
            db.createObjectStore(this.STORE_NAME, { keyPath: "id" });
          }
        };
        req.onsuccess = () => {
          clearTimeout(timer);
          if (!settled) { settled = true; resolve(req.result); }
        };
        req.onerror = () => {
          clearTimeout(timer);
          if (!settled) { settled = true; this.dbPromise = null; resolve(null); }
        };
        req.onblocked = () => {
          clearTimeout(timer);
          if (!settled) { settled = true; this.dbPromise = null; resolve(null); }
        };
      } catch (_) {
        clearTimeout(timer);
        if (!settled) { settled = true; this.dbPromise = null; resolve(null); }
      }
    });
    return this.dbPromise;
  },

  async saveFile(file) {
    const id = "ev_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
    await this.putRecord({
      id,
      name: file.name,
      type: file.type,
      dataUrl,
      createdAt: new Date().toISOString()
    });
    return { id, dataUrl };
  },

  async putRecord(record) {
    const db = await this.open();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.STORE_NAME, "readwrite");
        tx.objectStore(this.STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) {
        resolve();
      }
    });
  },

  async getFile(id) {
    const db = await this.open();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.STORE_NAME, "readonly");
        const req = tx.objectStore(this.STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  },

  async putVisual(id, dataUrl) {
    return this.putRecord({
      id,
      dataUrl,
      updatedAt: new Date().toISOString()
    });
  },

  async removeVisual(id) {
    const db = await this.open();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.STORE_NAME, "readwrite");
        tx.objectStore(this.STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) {
        resolve();
      }
    });
  },

  async clearAll() {
    const db = await this.open();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.STORE_NAME, "readwrite");
        tx.objectStore(this.STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) {
        resolve();
      }
    });
  }
};
