window.GeminiAI = {
  // Các dòng Gemini Flash hoạt động ổn định cuối 2026 (ưu tiên Flash-Lite nhanh & tiết kiệm, dự phòng 3.8 / 3.6 / 2.5-lite)
  MODELS_FALLBACK: [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-2.5-flash-lite"
  ],

  DEFAULT_PROMPT:
`Bạn là trợ lý chuyên môn giúp giáo viên/viên chức Trường THPT Yên Khánh B điền bảng KPI 70 điểm (theo NĐ 233/2026/NĐ-CP và QĐ 195).
Hãy học thật kỹ cách viết và quy đổi ở [HÀNG 1 LÀM MẪU]:
- Dựa vào nội dung Cột [4] Nhiệm vụ, [5] Sản phẩm đầu ra, [6] Số lượng/ĐVT, [7] Yêu cầu SL/CL/Tiến độ của từng hàng từ Hàng 2 trở đi.
- Viết nội dung Cột [10] (tự động đồng bộ sang Cột [9]) gồm 3 ý ngắn gọn, bám sát số liệu thực tế trong Cột 6 & Cột 7:
  + slHint: kết quả Số lượng đạt được thực tế.
  + clHint: kết quả Chất lượng thực tế.
  + tdHint: kết quả Tiến độ / thời hạn hoàn thành.
- Điền Cột [11] (Mức chấm chi tiết dạng phân số) tương ứng với mức ở Hàng 1 mẫu:
  + slMult, clMult, tdMult: số 90 (Đạt yêu cầu) hoặc 100 (Vượt yêu cầu).
  + slFracs, clFracs, tdFracs: mảng phân số [{ "num": "...", "den": "..." }] đúng theo số lượng chỉ tiêu của hàng đó (ví dụ giao 4 lớp/đợt thì viết 4/4 hoặc 1/1).`,

  _isRunning: false,

  async getConfig() {
    if (window.DataService?.getGeminiConfig) {
      return await window.DataService.getGeminiConfig();
    }
    return { prompt: "", keys: ["", "", ""], activeKeyIndex: 0, keyStatuses: ["", "", ""], model: "gemini-3.5-flash-lite" };
  },

  async saveConfig(patch) {
    if (window.DataService?.saveGeminiConfig) {
      return await window.DataService.saveGeminiConfig(patch);
    }
    return { synced: false };
  },

  getValidKeyIndices(cfg) {
    const keys = cfg.keys || [];
    const active = Math.min(2, Math.max(0, Number(cfg.activeKeyIndex || 0)));
    const order = [active, (active + 1) % 3, (active + 2) % 3];
    return order.filter(i => String(keys[i] || "").trim().length > 10);
  },

  async switchNextKey(showToast = true) {
    const cfg = await this.getConfig();
    const keys = cfg.keys || [];
    const nonEmpty = [0, 1, 2].filter(i => String(keys[i] || "").trim().length > 10);
    if (!nonEmpty.length) {
      if (showToast) window.App?.toast("⚠️ Chưa có Gemini Key nào được chèn trong Admin!", "error");
      return -1;
    }
    const cur = cfg.activeKeyIndex || 0;
    const pos = nonEmpty.indexOf(cur);
    const nextIdx = nonEmpty[(pos + 1) % nonEmpty.length];
    await this.saveConfig({ activeKeyIndex: nextIdx });
    if (showToast) {
      window.App?.toast(`🔄 Đã chuyển sang sử dụng Gemini Key ${nextIdx + 1}!`, "success");
    }
    this.updateToolbarSwitchBtn(nextIdx);
    return nextIdx;
  },

  updateToolbarSwitchBtn(activeIdx) {
    const btn = document.getElementById("btn-ai-switch-key");
    if (btn) {
      btn.innerText = `🔄 K${(activeIdx ?? 0) + 1}`;
      btn.title = `Đang dùng Gemini Key ${(activeIdx ?? 0) + 1} — Bấm để chuyển sang Key tiếp theo`;
    }
  },

  async callSingleGemini(apiKey, model, promptText, maxTokens = 8192) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents: [{ role: "user", parts: [{ text: promptText }] }],
      generationConfig: {
        responseMimeType: "application/json",
        maxOutputTokens: maxTokens
      }
    };

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `HTTP ${res.status}`;
      const statusStr = String(data?.error?.status || "");
      const err = new Error(msg);
      err.httpStatus = res.status;
      err.apiStatus = statusStr;
      throw err;
    }

    const text = (data?.candidates?.[0]?.content?.parts || [])
      .map(p => p.text || "")
      .join("\n")
      .trim();
    if (!text) throw new Error("Gemini trả về nội dung rỗng.");
    return text;
  },

  isQuotaOrRateError(err) {
    const st = err?.httpStatus;
    const msg = String(err?.message || "").toLowerCase();
    const apiSt = String(err?.apiStatus || "").toLowerCase();
    return st === 429 || st === 503 || apiSt.includes("resource_exhausted") ||
      msg.includes("quota") || msg.includes("rate") || msg.includes("limit") || msg.includes("exceeded");
  },

  isInvalidKeyError(err) {
    const st = err?.httpStatus;
    const msg = String(err?.message || "").toLowerCase();
    return st === 401 || st === 403 || (st === 400 && msg.includes("api key")) ||
      msg.includes("api_key_invalid") || msg.includes("api key not valid") || msg.includes("blocked");
  },

  isModelNotFoundError(err) {
    const st = err?.httpStatus;
    const msg = String(err?.message || "").toLowerCase();
    return st === 404 || msg.includes("not found for api version") || msg.includes("no longer available");
  },

  async callWithKeyFailover(promptText, maxTokens = 8192) {
    const cfg = await this.getConfig();
    const tryOrder = this.getValidKeyIndices(cfg);
    if (!tryOrder.length) {
      throw new Error("Chưa cấu hình Gemini API Key! Admin vui lòng vào Quản trị Tối cao để chèn ít nhất 1 Key.");
    }

    const keyStatuses = [...(cfg.keyStatuses || ["", "", ""])];
    const modelsToTry = Array.from(new Set([cfg.model || "gemini-3.5-flash-lite", ...this.MODELS_FALLBACK]));
    let lastErr = null;
    let switchedNotice = "";

    for (let t = 0; t < tryOrder.length; t++) {
      const kIdx = tryOrder[t];
      const apiKey = String(cfg.keys[kIdx] || "").trim();

      for (const mdl of modelsToTry) {
        try {
          const text = await this.callSingleGemini(apiKey, mdl, promptText, maxTokens);
          keyStatuses[kIdx] = "ok";
          const patch = { keyStatuses };
          if (kIdx !== cfg.activeKeyIndex) {
            patch.activeKeyIndex = kIdx;
            switchedNotice = `Đã tự động chuyển sang Key ${kIdx + 1}!`;
          }
          if (mdl !== cfg.model) patch.model = mdl;
          await this.saveConfig(patch);
          this.updateToolbarSwitchBtn(kIdx);
          return { text, usedKeyIndex: kIdx, model: mdl, switchedNotice };
        } catch (err) {
          lastErr = err;
          if (this.isModelNotFoundError(err)) {
            continue; // thử model Flash tiếp theo trên cùng Key
          }
          if (this.isQuotaOrRateError(err)) {
            keyStatuses[kIdx] = "quota";
            if (t < tryOrder.length - 1) {
              window.App?.toast(`⚠️ Key ${kIdx + 1} hết hạn mức, đang tự động chuyển sang Key ${tryOrder[t + 1] + 1}...`, "");
            }
            break; // chuyển ngay sang Key tiếp theo
          }
          if (this.isInvalidKeyError(err)) {
            keyStatuses[kIdx] = "invalid";
            if (t < tryOrder.length - 1) {
              window.App?.toast(`⚠️ Key ${kIdx + 1} không hợp lệ/bị chặn, đang thử Key ${tryOrder[t + 1] + 1}...`, "");
            }
            break; // chuyển ngay sang Key tiếp theo
          }
          throw err;
        }
      }
    }

    await this.saveConfig({ keyStatuses });
    throw lastErr || new Error("Tất cả Gemini Key đều gặp lỗi hoặc đã hết hạn mức!");
  },

  async testKey(idx) {
    const cfg = await this.getConfig();
    const apiKey = String(cfg.keys?.[idx] || "").trim();
    if (!apiKey) {
      return window.App?.toast(`⚠️ Bạn chưa nhập Gemini Key ${idx + 1}!`, "error");
    }
    const keyStatuses = [...(cfg.keyStatuses || ["", "", ""])];
    const modelsToTry = Array.from(new Set([cfg.model || "gemini-3.5-flash-lite", ...this.MODELS_FALLBACK]));
    let okModel = "";
    let lastErr = null;

    for (const mdl of modelsToTry) {
      try {
        await this.callSingleGemini(apiKey, mdl, `Trả về đúng JSON: {"ok":true}`, 64);
        okModel = mdl;
        break;
      } catch (err) {
        lastErr = err;
        if (!this.isModelNotFoundError(err)) break;
      }
    }

    if (okModel) {
      keyStatuses[idx] = "ok";
      await this.saveConfig({ keyStatuses, model: okModel });
      window.App?.toast(`✅ Key ${idx + 1} hoạt động tốt (${okModel})!`, "success");
    } else {
      keyStatuses[idx] = this.isQuotaOrRateError(lastErr) ? "quota" : "invalid";
      await this.saveConfig({ keyStatuses });
      window.App?.toast(`❌ Key ${idx + 1} lỗi: ${lastErr?.message || "Không xác định"}`, "error");
    }
  },

  cleanFracsForPrompt(fracs) {
    return (Array.isArray(fracs) ? fracs : [])
      .filter(f => f && String(f.num ?? "").trim() !== "" && String(f.den ?? "").trim() !== "")
      .map(f => ({ num: String(f.num).trim(), den: String(f.den).trim() }));
  },

  parseJsonArraySafe(rawText) {
    let cleaned = String(rawText || "").trim();
    cleaned = cleaned.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
    const firstBracket = cleaned.indexOf("[");
    const lastBracket = cleaned.lastIndexOf("]");
    if (firstBracket >= 0 && lastBracket > firstBracket) {
      cleaned = cleaned.slice(firstBracket, lastBracket + 1);
    }
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.rows)) return parsed.rows;
    if (parsed && Array.isArray(parsed.items)) return parsed.items;
    throw new Error("AI không trả về đúng định dạng mảng JSON.");
  },

  normalizeFracsFromAi(rawFracs, fallbackMult = 90) {
    const out = [];
    if (Array.isArray(rawFracs)) {
      rawFracs.forEach(item => {
        if (!item) return;
        if (typeof item === "string" && item.includes("/")) {
          const [n, d] = item.split("/");
          const nv = parseFloat(String(n).replace(",", "."));
          const dv = parseFloat(String(d).replace(",", "."));
          if (!isNaN(nv) && !isNaN(dv) && dv > 0 && nv >= 0) {
            out.push({ num: String(nv), den: String(dv) });
          }
        } else if (typeof item === "object") {
          const nv = parseFloat(String(item.num ?? "").replace(",", "."));
          const dv = parseFloat(String(item.den ?? "").replace(",", "."));
          if (!isNaN(nv) && !isNaN(dv) && dv > 0 && nv >= 0) {
            out.push({ num: String(nv), den: String(dv) });
          }
        }
      });
    } else if (typeof rawFracs === "string" && rawFracs.includes("/")) {
      const [n, d] = rawFracs.split("/");
      const nv = parseFloat(String(n).replace(",", "."));
      const dv = parseFloat(String(d).replace(",", "."));
      if (!isNaN(nv) && !isNaN(dv) && dv > 0 && nv >= 0) {
        out.push({ num: String(nv), den: String(dv) });
      }
    }
    if (!out.length) {
      out.push({ num: "1", den: "1" });
    }
    out.push({ num: "", den: "" });
    return out;
  },

  buildChunkPrompt(adminPrompt, samplePayload, targetRows) {
    const instruction = String(adminPrompt || "").trim() || this.DEFAULT_PROMPT;
    return `${instruction}

=== QUY TẮC BẮT BUỘC ===
1. Chỉ trả về DUY NHẤT một mảng JSON hợp lệ (không giải thích thêm ngoài JSON).
2. Điền đầy đủ cho tất cả ${targetRows.length} hàng trong [DANH SÁCH HÀNG CẦN ĐIỀN] bên dưới.
3. Mỗi phần tử JSON phải có đúng cấu trúc:
{
  "rowIndex": <số nguyên đúng bằng rowIndex đầu vào>,
  "slHint": "<nội dung Số lượng thực tế (Cột 9 & 10)>",
  "clHint": "<nội dung Chất lượng thực tế (Cột 9 & 10)>",
  "tdHint": "<nội dung Tiến độ thực tế (Cột 9 & 10)>",
  "slMult": 90,
  "slFracs": [{"num": "1", "den": "1"}],
  "clMult": 90,
  "clFracs": [{"num": "1", "den": "1"}],
  "tdMult": 90,
  "tdFracs": [{"num": "1", "den": "1"}]
}
4. Mức slMult / clMult / tdMult chỉ dùng 90 (Đạt) hoặc 100 (Vượt) trừ khi câu lệnh Admin yêu cầu khác. Tử và mẫu phân số (num, den) là số hợp lệ (den > 0).

=== HÀNG 1 LÀM MẪU (ĐÃ ĐIỀN SẴN CỘT 4, 5, 6, 7 VÀ CỘT 9, 10, 11) ===
${JSON.stringify(samplePayload, null, 2)}

=== DANH SÁCH HÀNG CẦN ĐIỀN (TỪ HÀNG 2 TRỞ ĐI) ===
${JSON.stringify(targetRows, null, 2)}`;
  },

  async runAutoFillKpi() {
    if (this._isRunning) return;
    const mk = window.ModalKPI;
    if (!mk) return;

    if (!mk.isAdminUser() && mk.isPeriodLockedForUser) {
      return window.App?.toast("🔒 Kỳ này đã bị Admin khóa, không thể điền tự động!", "error");
    }

    const tasks = mk.tasks || [];
    if (tasks.length < 2) {
      return window.App?.toast("⚠️ Cần ít nhất 2 hàng công việc (Hàng 1 làm mẫu, Hàng 2 trở đi để AI điền)!", "error");
    }

    const cfg = await this.getConfig();
    if (!this.getValidKeyIndices(cfg).length) {
      return window.App?.toast("⚠️ Chưa có Gemini API Key! Vui lòng vào Quản trị Tối cao để chèn Key.", "error");
    }

    // 1. Lấy dữ liệu mẫu Hàng 1 (index 0): Cột 4, 5, 6, 7 + Cột 9, 10, 11
    const t0 = tasks[0];
    const k0 = t0.code || "ROW_0";
    const e0 = mk.ensureEntryNormalized(k0, t0.storageNote);

    const sampleCol10 = {
      slHint: String(e0.slHint || "").trim(),
      clHint: String(e0.clHint || "").trim(),
      tdHint: String(e0.tdHint || "").trim()
    };
    const sampleCol11 = {
      slMult: Number(e0.slMult ?? 90),
      slFracs: this.cleanFracsForPrompt(e0.slFracs),
      clMult: Number(e0.clMult ?? 90),
      clFracs: this.cleanFracsForPrompt(e0.clFracs),
      tdMult: Number(e0.tdMult ?? 90),
      tdFracs: this.cleanFracsForPrompt(e0.tdFracs)
    };

    const hasSampleRow1 = Boolean(
      sampleCol10.slHint || sampleCol10.clHint || sampleCol10.tdHint ||
      sampleCol11.slFracs.length || sampleCol11.clFracs.length || sampleCol11.tdFracs.length
    );

    if (!hasSampleRow1) {
      const okProceed = confirm(
        "Hàng 1 (làm mẫu) ở Cột 9, 10, 11 hiện đang trống.\n" +
        "Bạn nên tự điền mẫu Hàng 1 trước để AI học đúng văn phong & tỷ lệ.\n\n" +
        "Bấm OK nếu vẫn muốn AI tự điền từ Hàng 2 trở đi dựa trên Prompt của Admin, hoặc Hủy để điền Hàng 1 trước."
      );
      if (!okProceed) {
        document.getElementById("ht-0-sl")?.focus();
        return;
      }
    }

    // 2. Gom các hàng chưa khóa từ Hàng 2 trở đi (index >= 1)
    const unlockedTargets = [];
    let hasExistingData = false;
    for (let idx = 1; idx < tasks.length; idx++) {
      const t = tasks[idx];
      const key = t.code || `ROW_${idx}`;
      const e = mk.ensureEntryNormalized(key, t.storageNote);
      if (mk.isRowLockedForCurrentUser(e)) continue;

      if (
        String(e.slHint || "").trim() ||
        String(e.clHint || "").trim() ||
        String(e.tdHint || "").trim() ||
        this.cleanFracsForPrompt(e.slFracs).length > 0
      ) {
        hasExistingData = true;
      }

      unlockedTargets.push({
        rowIndex: idx,
        stt: t.customStt || (idx + 1),
        col3_maSP: t.code || "",
        col4_nhiemVu: t.task || "",
        col5_sanPham: t.output || "",
        col6_soLuongDVT: t.qtyUnit || "",
        col7_yeuCauSLCLTD: t.qualityProgress || "",
        col8_diemGiao: Number(t.points || 0)
      });
    }

    if (!unlockedTargets.length) {
      return window.App?.toast("🔒 Tất cả các hàng từ Hàng 2 trở đi đều đã khóa duyệt!", "error");
    }

    if (hasExistingData) {
      const okOverwrite = confirm(
        `AI sẽ học mẫu từ Hàng 1 và tự động điền lại Cột 9, 10, 11 cho ${unlockedTargets.length} hàng (từ Hàng 2 trở đi).\n` +
        `Các hàng đã khóa duyệt (🔒) sẽ được giữ nguyên.\n\nTiếp tục chạy AI?`
      );
      if (!okOverwrite) return;
    }

    const samplePayload = {
      rowIndex: 0,
      col3_maSP: t0.code || "",
      col4_nhiemVu: t0.task || "",
      col5_sanPham: t0.output || "",
      col6_soLuongDVT: t0.qtyUnit || "",
      col7_yeuCauSLCLTD: t0.qualityProgress || "",
      col8_diemGiao: Number(t0.points || 0),
      col9_va_col10_mau: sampleCol10,
      col11_mau: sampleCol11
    };

    const btn = document.getElementById("btn-ai-autofill");
    this._isRunning = true;
    if (btn) {
      btn.disabled = true;
      btn.innerText = "⏳ AI đang điền...";
    }
    window.App?.toast(`🤖 Gemini đang đọc mẫu Hàng 1 & điền ${unlockedTargets.length} hàng...`, "");

    try {
      // Chia lô tối đa 15 hàng/lượt để tránh cắt ngắn JSON ở các mẫu 27 đầu việc
      const CHUNK_SIZE = 15;
      const allResults = [];
      let lastSwitchNote = "";

      for (let i = 0; i < unlockedTargets.length; i += CHUNK_SIZE) {
        const chunk = unlockedTargets.slice(i, i + CHUNK_SIZE);
        if (unlockedTargets.length > CHUNK_SIZE && btn) {
          btn.innerText = `⏳ AI (${Math.min(i + CHUNK_SIZE, unlockedTargets.length)}/${unlockedTargets.length})...`;
        }
        const promptText = this.buildChunkPrompt(cfg.prompt, samplePayload, chunk);
        const res = await this.callWithKeyFailover(promptText, 8192);
        if (res.switchedNotice) lastSwitchNote = res.switchedNotice;
        const arr = this.parseJsonArraySafe(res.text);
        allResults.push(...arr);
      }

      const appliedCount = mk.applyAiAutoFillRows(allResults);
      window.App?.toast(
        `✅ AI đã điền xong ${appliedCount} hàng vào Cột 9, 10, 11!${lastSwitchNote ? " (" + lastSwitchNote + ")" : ""} Hãy kiểm tra lại trước khi Lưu KPI.`,
        "success"
      );
    } catch (err) {
      console.error("GeminiAI error:", err);
      window.App?.toast("❌ Lỗi AI điền tự động: " + (err.message || err), "error");
    } finally {
      this._isRunning = false;
      if (btn) {
        btn.disabled = false;
        btn.innerText = "🤖 AI điền tự động";
      }
    }
  }
};