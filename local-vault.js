/ Kho lưu trữ cục bộ dung lượng lớn bằng IndexedDB (chạy tốt không cần Supabase / Google Drive)
window.LocalVault = {
  DB_NAME: "YKB_EVIDENCE_VAULT",
  STORE_NAME: "files",
  dbPromise: null,

  open() {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(this.DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          db.createObjectStore(this.STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.dbPromise;
  },

  async saveFile(file) {
    const db = await this.open();
    const id = "ev_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction(this.STORE_NAME, "readwrite");
      tx.objectStore(this.STORE_NAME).put({
        id,
        name: file.name,
        type: file.type,
        dataUrl,
        createdAt: new Date().toISOString()
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    return { id, dataUrl };
  },

  async getFile(id) {
    const db = await this.open();
    return new Promise((resolve) => {
      const tx = db.transaction(this.STORE_NAME, "readonly");
      const req = tx.objectStore(this.STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  },

  async putVisual(id, dataUrl) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.STORE_NAME, "readwrite");
      tx.objectStore(this.STORE_NAME).put({
        id,
        dataUrl,
        updatedAt: new Date().toISOString()
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  },

  async removeVisual(id) {
    const db = await this.open();
    return new Promise((resolve) => {
      const tx = db.transaction(this.STORE_NAME, "readwrite");
      tx.objectStore(this.STORE_NAME).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => resolve();
    });
  },

  async clearAll() {
    const db = await this.open();
    return new Promise((resolve) => {
      const tx = db.transaction(this.STORE_NAME, "readwrite");
      tx.objectStore(this.STORE_NAME).clear();
      tx.oncomplete = resolve;
    });
  }
};
