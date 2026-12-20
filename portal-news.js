window.PortalNews = {
  LAYOUT_META: {
    hero: {
      label: "Tiêu điểm lớn (Ảnh lớn trên – Tiêu đề & Tóm tắt dưới)",
      hintPx: "1200 × 750 px (Tỷ lệ 16:10)",
      defaultWidth: 1200,
      defaultRatio: "16:10"
    },
    card_top: {
      label: "Khung vừa (Ảnh trên – Tiêu đề dưới)",
      hintPx: "600 × 400 px (Tỷ lệ 3:2)",
      defaultWidth: 800,
      defaultRatio: "3:2"
    },
    row_right_thumb: {
      label: "Tin ngang (Tiêu đề trái – Ảnh chữ nhật phải)",
      hintPx: "360 × 240 px (Tỷ lệ 3:2)",
      defaultWidth: 600,
      defaultRatio: "3:2"
    },
    row_left_thumb: {
      label: "Tin ngang (Ảnh trái – Tiêu đề & Tóm tắt phải)",
      hintPx: "480 × 320 px (Tỷ lệ 3:2)",
      defaultWidth: 600,
      defaultRatio: "3:2"
    },
    spotlight: {
      label: "Tâm điểm (Nhãn + Tiêu đề trái – Ảnh tròn phải)",
      hintPx: "300 × 300 px (Tỷ lệ vuông 1:1)",
      defaultWidth: 600,
      defaultRatio: "1:1"
    },
    full_banner: {
      label: "Thẻ nổi bật ngang toàn chiều rộng",
      hintPx: "1200 × 480 px (Tỷ lệ 16:9)",
      defaultWidth: 1400,
      defaultRatio: "16:9"
    }
  },

  SIZE_PRESETS: [
    { id: "auto", label: "Tự động chuẩn theo khung" },
    { id: "small", label: "Nhẹ gọn (Rộng 600px — tải cực nhanh)" },
    { id: "medium", label: "Tiêu chuẩn (Rộng 1000px — cân bằng nét & nhẹ)" },
    { id: "large", label: "Sắc nét (Rộng 1400px — ảnh sự kiện chất lượng cao)" }
  ],

  RATIO_PRESETS: [
    { id: "fit", label: "Tự cắt khớp tỷ lệ khung đang chọn" },
    { id: "original", label: "Giữ nguyên tỷ lệ ảnh gốc" },
    { id: "16:10", label: "16:10 (Khung tiêu điểm)" },
    { id: "16:9", label: "16:9 (Rộng màn hình)" },
    { id: "3:2", label: "3:2 (Khung báo chuẩn)" },
    { id: "1:1", label: "1:1 (Vuông / Ảnh tròn Tâm điểm)" }
  ],

  data: null,
  adminEditEnabled: true,
  _editingBlockId: null,
  _editingArticleId: null,
  _draftCover: null,
  _draftAttachments: [],
  _blobCache: {},

  init() {
    this.ensureDefaultData();
  },

  isAdmin() {
    const cur = window.App?.currentUser;
    return Boolean(cur && cur.role === "admin" && !window.App?._guestGuideMode);
  },

  isEditingMode() {
    return this.isAdmin() && this.adminEditEnabled;
  },

  makeDefaultCoverSvg(title, c1 = "#1e3a8a", c2 = "#2563eb", isCircle = false) {
    const safeTitle = String(title || "TIN TỨC YKB")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .slice(0, 36);
    const svg = isCircle
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
          <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
          <rect width="320" height="320" fill="url(#g)"/>
          <circle cx="160" cy="122" r="46" fill="rgba(255,255,255,0.9)"/>
          <path d="M84,268 C84,205 236,205 236,268" fill="rgba(255,255,255,0.9)"/>
          <text x="160" y="302" font-family="Arial" font-size="16" font-weight="bold" fill="#fde047" text-anchor="middle">THPT YÊN KHÁNH B</text>
        </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
          <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
          <rect width="800" height="500" fill="url(#g)"/>
          <circle cx="710" cy="90" r="120" fill="rgba(255,255,255,0.08)"/>
          <circle cx="110" cy="430" r="140" fill="rgba(255,255,255,0.06)"/>
          <rect x="48" y="48" width="704" height="404" rx="18" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>
          <text x="400" y="210" font-family="Arial" font-size="24" font-weight="bold" fill="#fde047" text-anchor="middle">TRƯỜNG THPT YÊN KHÁNH B</text>
          <text x="400" y="260" font-family="Arial" font-size="28" font-weight="bold" fill="#ffffff" text-anchor="middle">${safeTitle}</text>
          <text x="400" y="315" font-family="Arial" font-size="17" fill="#e0f2fe" text-anchor="middle">Bấm vào để xem chi tiết • Admin có thể thay ảnh đại diện</text>
        </svg>`;
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  },

  buildSeedData() {
    const today = new Date().toLocaleDateString("vi-VN");
    return {
      version: 1,
      blocks: [
        {
          id: "blk_dantri_main",
          title: "BẢN TIN CHUYÊN MÔN & VĂN BẢN CHỈ ĐẠO — TRƯỜNG THPT YÊN KHÁNH B",
          blockMode: "dantri_3col",
          articles: [
            {
              id: "art_l1",
              column: "left",
              layoutType: "card_top",
              category: "HƯỚNG DẪN KPI",
              title: "Hướng dẫn quy trình chấm điểm 30 – 70 chuẩn Nghị định 233/2026/NĐ-CP",
              summary: "Quy trình 3 bước dành cho giáo viên tự chấm, tổ trưởng đề xuất và Hiệu trưởng phê duyệt cuối quý.",
              content: "Nhằm thống nhất quy trình theo dõi, đánh giá và xếp loại chất lượng viên chức năm học 2026–2027, nhà trường hướng dẫn giáo viên thực hiện đầy đủ 2 phần:\n\n1. Phần Tiêu chí chung (30 điểm) theo Biểu mẫu 07, hoàn thành trước ngày cuối mỗi quý.\n\n2. Phần Kết quả thực hiện nhiệm vụ (70 điểm) theo danh mục công việc được giao, nhập tỷ lệ SL (20%), CL (65%), TĐ (15%) và đính kèm minh chứng trực tiếp tại Cột 16.",
              author: "Ban Giám hiệu",
              publishedAt: today,
              clickAction: "article",
              externalUrl: "",
              cover: {
                url: this.makeDefaultCoverSvg("HƯỚNG DẪN CHẤM KPI 30-70", "#0f766e", "#10b981"),
                width: 800,
                height: 500
              },
              attachments: []
            },
            {
              id: "art_l2",
              column: "left",
              layoutType: "card_top",
              category: "CHUYÊN MÔN",
              title: "Kế hoạch sinh hoạt chuyên môn cụm và hội giảng năm học 2026–2027",
              summary: "Các tổ chuyên môn chủ động xây dựng chuyên đề đổi mới phương pháp dạy học và kiểm tra đánh giá.",
              content: "Thực hiện nhiệm vụ năm học 2026–2027, các tổ chuyên môn xây dựng kế hoạch thao giảng, dự giờ và trao đổi chuyên đề ứng dụng công nghệ số trong giảng dạy.\n\nMinh chứng biên bản sinh hoạt tổ và phiếu dự giờ được lưu trực tiếp lên hệ thống KPI theo từng quý.",
              author: "Tổ Toán - Lý - CN",
              publishedAt: today,
              clickAction: "article",
              externalUrl: "",
              cover: {
                url: this.makeDefaultCoverSvg("SINH HOẠT CHUYÊN MÔN", "#4338ca", "#6366f1"),
                width: 800,
                height: 500
              },
              attachments: []
            },
            {
              id: "art_c1",
              column: "center",
              layoutType: "hero",
              category: "TIN NỔI BẬT",
              title: "Triển khai Hệ thống Đánh giá & Tổng hợp KPI trực tuyến tại Trường THPT Yên Khánh B",
              summary: "Hệ thống giúp minh bạch hóa kết quả thực hiện nhiệm vụ theo Quyết định 195/QĐ-YKB, tự động tổng hợp 6 biểu mẫu Word (.docx) và lưu trữ minh chứng đồng bộ.",
              content: "Trường THPT Yên Khánh B chính thức vận hành Hệ thống Đánh giá & Tổng hợp KPI trực tuyến phục vụ toàn thể cán bộ, giáo viên và nhân viên nhà trường.\n\nHệ thống tự động quy đổi điểm số theo 6 trục công việc (T1 đến T6), tổng hợp điểm cộng dồn từng quý và cả năm học theo đúng chu kỳ 10 tháng quy định tại Nghị định 233/2026/NĐ-CP.\n\nGiáo viên có thể đính kèm minh chứng ảnh, video, file PDF hoặc Word trực tiếp vào từng đầu việc và xuất trọn bộ 6 biểu mẫu Word (.docx) chỉ với một cú bấm.",
              author: "Ban Quản trị KPI",
              publishedAt: today,
              clickAction: "article",
              externalUrl: "",
              cover: {
                url: this.makeDefaultCoverSvg("HỆ THỐNG KPI TRỰC TUYẾN", "#0b4da2", "#1d4ed8"),
                width: 1200,
                height: 750
              },
              attachments: []
            },
            {
              id: "art_r1",
              column: "right",
              layoutType: "row_right_thumb",
              category: "VĂN BẢN",
              title: "Quyết định 195/QĐ-YKB ban hành bộ tiêu chí đánh giá viên chức",
              summary: "Quy định chi tiết thang điểm 30–70 và danh mục sản phẩm giao theo từng vị trí việc làm.",
              content: "Quyết định 195/QĐ-YKB quy định khung điểm chuẩn cho Hiệu trưởng, Phó Hiệu trưởng, Tổ trưởng, Tổ phó, Giáo viên và Nhân viên hành chính – phục vụ.\n\nAdmin có thể đính kèm file PDF hoặc Word bản chính thức của Quyết định 195 vào bài viết này và chọn chế độ mở thẳng PDF/Word.",
              author: "Văn thư",
              publishedAt: today,
              clickAction: "article",
              externalUrl: "",
              cover: {
                url: this.makeDefaultCoverSvg("QUYẾT ĐỊNH 195", "#b45309", "#f59e0b"),
                width: 600,
                height: 400
              },
              attachments: []
            },
            {
              id: "art_r2",
              column: "right",
              layoutType: "row_right_thumb",
              category: "THÔNG BÁO",
              title: "Lịch nộp minh chứng và phê duyệt KPI Quý II (12/2026 – 02/2027)",
              summary: "Lưu ý các mốc thời gian hoàn thiện tự chấm và phê duyệt cấp Tổ, cấp Trường.",
              content: "Giáo viên các tổ hoàn thiện tự chấm Phần 30đ và Phần 70đ kèm minh chứng trước ngày 25 của tháng cuối quý.\n\nTổ trưởng rà soát và khóa duyệt cấp Tổ trước ngày 28 để Ban Giám hiệu tổng hợp, phê duyệt toàn trường.",
              author: "Ban Giám hiệu",
              publishedAt: today,
              clickAction: "article",
              externalUrl: "",
              cover: {
                url: this.makeDefaultCoverSvg("LỊCH DUYỆT QUÝ II", "#be123c", "#f43f5e"),
                width: 600,
                height: 400
              },
              attachments: []
            },
            {
              id: "art_r3",
              column: "right",
              layoutType: "row_right_thumb",
              category: "CHUYỂN ĐỔI SỐ",
              title: "Tổng hợp sáng kiến ứng dụng công nghệ số trong dạy học và quản lý",
              summary: "Khuyến khích giáo viên chia sẻ học liệu số, ngân hàng câu hỏi và công cụ chấm phản hồi.",
              content: "Các sản phẩm đổi mới sáng tạo thuộc Trục T5 được ghi nhận minh chứng trực tiếp qua đường link học liệu, bảng tính theo dõi hoặc báo cáo đối chiếu trước – sau khi áp dụng giải pháp.",
              author: "Tổ Toán - Lý - CN",
              publishedAt: today,
              clickAction: "article",
              externalUrl: "",
              cover: {
                url: this.makeDefaultCoverSvg("CHUYỂN ĐỔI SỐ", "#0369a1", "#0ea5e9"),
                width: 600,
                height: 400
              },
              attachments: []
            },
            {
              id: "art_r4",
              column: "right",
              layoutType: "spotlight",
              category: "Tâm điểm",
              title: "Đổi mới đánh giá gắn với sản phẩm thực tế: Công bằng, minh bạch và hiệu quả",
              summary: "Góc nhìn chuyên môn về việc gắn kết kết quả giảng dạy, bồi dưỡng HSG và chuyển đổi số vào công tác thi đua khen thưởng.",
              content: "Việc đánh giá viên chức theo sản phẩm đầu ra (KPI) giúp ghi nhận sát thực tế những đóng góp thầm lặng của từng thầy cô trong suốt năm học, tạo động lực nâng cao chất lượng giáo dục toàn diện tại Trường THPT Yên Khánh B.",
              author: "Ban Giám hiệu",
              publishedAt: today,
              clickAction: "article",
              externalUrl: "",
              cover: {
                url: this.makeDefaultCoverSvg("TÂM ĐIỂM", "#6d28d9", "#8b5cf6", true),
                width: 320,
                height: 320
              },
              attachments: []
            }
          ]
        }
      ]
    };
  },

  async ensureDefaultData() {
    if (this.data && Array.isArray(this.data.blocks) && this.data.blocks.length) return this.data;
    try {
      const saved = await window.DataService?.getPortalNews?.();
      if (saved && Array.isArray(saved.blocks) && saved.blocks.length) {
        this.data = saved;
      } else {
        this.data = this.buildSeedData();
      }
    } catch (_) {
      this.data = this.buildSeedData();
    }
    return this.data;
  },

  async refreshFromStorage() {
    try {
      const saved = await window.DataService?.getPortalNews?.();
      if (saved && Array.isArray(saved.blocks) && saved.blocks.length) {
        this.data = saved;
      } else if (!this.data || !Array.isArray(this.data.blocks) || !this.data.blocks.length) {
        this.data = this.buildSeedData();
      }
    } catch (_) {
      if (!this.data) this.data = this.buildSeedData();
    }
  },

  async persistData(showToastMsg = false) {
    if (!this.data) return;
    if (window.DataService?.savePortalNews) {
      await window.DataService.savePortalNews(this.data, showToastMsg);
    } else {
      const db = window.DataService?.getLocalDB?.();
      if (db) {
        db.portalNews = this.data;
        window.DataService.saveLocalDB(db);
      }
    }
  },

  toggleAdminPreview() {
    this.adminEditEnabled = !this.adminEditEnabled;
    this.render();
    window.App?.toast(
      this.adminEditEnabled
        ? "✏️ Đã bật Chế độ Biên tập Báo Dân Trí!"
        : "👁️ Đang xem trước đúng như giao diện Giáo viên!",
      "success"
    );
  },

  getCoverUrl(art) {
    const c = art?.cover;
    if (!c) return this.makeDefaultCoverSvg(art?.title || "YKB");
    return c.url || c.imageUrl || c.thumbDataUrl || c.driveUrl || this.makeDefaultCoverSvg(art?.title || "YKB");
  },

  getCoverFallbackUrl(art) {
    const c = art?.cover;
    if (!c) return this.makeDefaultCoverSvg(art?.title || "YKB");
    return c.thumbDataUrl || this.makeDefaultCoverSvg(art?.title || "YKB");
  },

  async render() {
    const container = document.getElementById("portal-news-section");
    if (!container) return;

    try {
      await this.refreshFromStorage();

      const isAdm = this.isAdmin();
      const editing = this.isEditingMode();
      const blocks = this.data?.blocks || [];

      const adminBarHtml = isAdm
        ? `<div class="dn-admin-bar">
             <div class="dn-admin-bar-left">
               <span class="dn-admin-pill ${editing ? "is-on" : ""}">
                 ${editing ? "✏️ Đang bật Chế độ Biên tập Báo Dân Trí" : "👁️ Đang xem thử chế độ Giáo viên"}
               </span>
               <span class="muted" style="font-size:0.83rem">
                 ${editing ? "Bấm nút 🖼️ Đưa ảnh / ✏️ Sửa trên bất kỳ khung nào bên dưới để upload ảnh đại diện, bài viết & PDF/Word." : "Giáo viên & khách chỉ xem bài, không thấy nút chỉnh sửa."}
               </span>
             </div>
             <div class="btn-group">
               <button type="button" class="btn btn-xs ${editing ? "btn-glass-cyan" : "btn-glass-amber"}" onclick="PortalNews.toggleAdminPreview()">
                 ${editing ? "👁️ Xem như Giáo viên" : "✏️ Bật Biên tập"}
               </button>
               ${editing ? `
                 <button type="button" class="btn btn-glass-emerald btn-xs" onclick="PortalNews.openEditor(null, null)">➕ Thêm khung bài &amp; Ảnh</button>
                 <button type="button" class="btn btn-glass-blue btn-xs" onclick="PortalNews.addNewBlock()">📰 Thêm cụm Báo mới</button>
                 <button type="button" class="btn btn-glass-rose btn-xs" onclick="PortalNews.resetSeedLayout()">🔄 Mẫu Dân Trí gốc</button>
               ` : ""}
               <button type="button" class="btn btn-glass-dark btn-xs" onclick="App.openSubModal('admin-modal')">👑 Mở Quản trị Tối cao</button>
             </div>
           </div>`
        : "";

      const blocksHtml = blocks.map((blk, bIdx) => {
        const arts = blk.articles || [];
        const fullTop = arts.filter(a => a.column === "full" || a.layoutType === "full_banner");
        const regularArts = arts.filter(a => a.column !== "full" && a.layoutType !== "full_banner");

        let bodyHtml = "";
        if (blk.blockMode === "grid_3") {
          bodyHtml = `<div class="dn-grid-equal-3">${regularArts.map((a, idx) => this.renderArticleCard(blk.id, a, editing, idx, regularArts.length)).join("")}</div>`;
        } else if (blk.blockMode === "list_1col") {
          bodyHtml = `<div class="dn-list-1col">${regularArts.map((a, idx) => this.renderArticleCard(blk.id, a, editing, idx, regularArts.length)).join("")}</div>`;
        } else {
          const leftArts = regularArts.filter(a => a.column === "left");
          const centerArts = regularArts.filter(a => a.column === "center");
          const rightArts = regularArts.filter(a => a.column === "right" || (!["left", "center", "full"].includes(a.column)));

          bodyHtml = `
            <div class="dn-dantri-3col">
              <div class="dn-col dn-col-left">
                ${leftArts.map((a, i) => this.renderArticleCard(blk.id, a, editing, i, leftArts.length)).join("") || (editing ? `<div class="dn-empty-col">Cột Trái chưa có bài.<br/><button class="btn btn-outline btn-xs" onclick="PortalNews.openEditor('${blk.id}', null, 'left')">➕ Thêm vào Cột Trái</button></div>` : "")}
              </div>
              <div class="dn-col dn-col-center">
                ${centerArts.map((a, i) => this.renderArticleCard(blk.id, a, editing, i, centerArts.length)).join("") || (editing ? `<div class="dn-empty-col">Cột Giữa chưa có bài tiêu điểm.<br/><button class="btn btn-outline btn-xs" onclick="PortalNews.openEditor('${blk.id}', null, 'center')">➕ Thêm vào Cột Giữa</button></div>` : "")}
              </div>
              <div class="dn-col dn-col-right">
                ${rightArts.map((a, i) => this.renderArticleCard(blk.id, a, editing, i, rightArts.length)).join("") || (editing ? `<div class="dn-empty-col">Cột Phải chưa có bài.<br/><button class="btn btn-outline btn-xs" onclick="PortalNews.openEditor('${blk.id}', null, 'right')">➕ Thêm vào Cột Phải</button></div>` : "")}
              </div>
            </div>`;
        }

        const fullHtml = fullTop.length
          ? `<div class="dn-full-stack">${fullTop.map((a, i) => this.renderArticleCard(blk.id, a, editing, i, fullTop.length)).join("")}</div>`
          : "";

        const blockHeaderCtrl = editing
          ? `<div class="dn-block-ctrl">
               <input type="text" class="dn-block-title-inp" value="${this.esc(blk.title)}" onchange="PortalNews.renameBlock('${blk.id}', this.value)" />
               <div class="btn-group">
                 <select class="select-compact select-xs" onchange="PortalNews.changeBlockMode('${blk.id}', this.value)">
                   <option value="dantri_3col" ${blk.blockMode === "dantri_3col" ? "selected" : ""}>Bố cục Báo Dân Trí 3 cột</option>
                   <option value="grid_3" ${blk.blockMode === "grid_3" ? "selected" : ""}>Lưới 3 cột đều nhau</option>
                   <option value="list_1col" ${blk.blockMode === "list_1col" ? "selected" : ""}>Danh sách báo 1 cột</option>
                 </select>
                 <button type="button" class="btn btn-glass-emerald btn-xs" onclick="PortalNews.openEditor('${blk.id}', null)">➕ Thêm bài cụm này</button>
                 ${blocks.length > 1 ? `<button type="button" class="btn btn-danger btn-xs" onclick="PortalNews.deleteBlock('${blk.id}')">🗑️ Xóa cụm</button>` : ""}
               </div>
             </div>`
          : `<div class="dn-section-heading">
               <span>📰 ${this.esc(blk.title)}</span>
               <span class="dn-heading-sub">Cập nhật &amp; Văn bản nhà trường</span>
             </div>`;

        return `
          <div class="dn-block" data-block-id="${this.esc(blk.id)}" style="${bIdx > 0 ? "margin-top:18px;padding-top:16px;border-top:2px solid var(--border)" : ""}">
            ${blockHeaderCtrl}
            ${bodyHtml}
            ${fullHtml}
          </div>`;
      }).join("");

      container.innerHTML = `
        ${adminBarHtml}
        ${blocksHtml || `<div class="text-center muted" style="padding:20px">Chưa có bản tin nào.</div>`}
      `;
    } catch (err) {
      console.error("PortalNews render error:", err);
      container.innerHTML = `<div class="error-box">⚠️ Lỗi hiển thị khu vực Báo Dân Trí: ${this.esc(err.message || err)}</div>`;
    }
  },

  async renderAdminMiniManagerHtml() {
    await this.ensureDefaultData();
    const blocks = this.data?.blocks || [];
    let rows = "";
    blocks.forEach((blk) => {
      (blk.articles || []).forEach((art, idx) => {
        const meta = this.LAYOUT_META[art.layoutType] || this.LAYOUT_META.card_top;
        rows += `
          <tr>
            <td class="text-center">${idx + 1}</td>
            <td><b>${this.esc(art.title)}</b><div class="muted" style="font-size:0.75rem">${this.esc(meta.label.split("(")[0].trim())} • Gợi ý ảnh: ${this.esc(meta.hintPx)}</div></td>
            <td class="text-center">
              <div class="btn-group" style="justify-content:center">
                <button type="button" class="btn btn-glass-blue btn-xs" onclick="PortalNews.openEditor('${blk.id}','${art.id}')">🖼️ Đưa ảnh / ✏️ Sửa</button>
                <button type="button" class="btn btn-danger btn-xs" onclick="PortalNews.deleteArticle('${blk.id}','${art.id}')">🗑️</button>
              </div>
            </td>
          </tr>`;
      });
    });

    return `
      <div class="admin-card" style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <h3 style="margin:0">📰 Bố cục Báo Dân Trí Trang chủ (Đưa ảnh, Bài viết, PDF/Word)</h3>
          <div class="btn-group">
            <button type="button" class="btn btn-glass-emerald btn-xs" onclick="PortalNews.openEditor(null, null)">➕ Thêm khung bài &amp; Upload ảnh</button>
            <button type="button" class="btn btn-glass-violet btn-xs" onclick="App.openHomepageNewsEditor()">✏️ Xem &amp; Sửa trực tiếp trên Trang chủ</button>
          </div>
        </div>
        <div class="table-scroll" style="max-height:220px">
          <table class="kpi-table" style="font-size:0.84rem">
            <thead><tr><th style="width:40px">TT</th><th>Tiêu đề khung bài &amp; Gợi ý pixel ảnh</th><th style="width:190px">Thao tác</th></tr></thead>
            <tbody>${rows || `<tr><td colspan="3" class="text-center muted">Chưa có bài viết.</td></tr>`}</tbody>
          </table>
        </div>
      </div>`;
  },

  getActionChip(art) {
    const atts = art.attachments || [];
    const pdfCount = atts.filter(x => x.kind === "pdf").length;
    const wordCount = atts.filter(x => x.kind === "word").length;
    if (art.clickAction === "pdf") return `<span class="dn-type-pill is-pdf">📕 Mở thẳng PDF</span>`;
    if (art.clickAction === "word") return `<span class="dn-type-pill is-word">📝 Mở thẳng Word</span>`;
    if (art.clickAction === "link") return `<span class="dn-type-pill is-link">🔗 Liên kết ngoài</span>`;
    if (pdfCount || wordCount) {
      const parts = [];
      if (pdfCount) parts.push(`${pdfCount} PDF`);
      if (wordCount) parts.push(`${wordCount} Word`);
      return `<span class="dn-type-pill">📎 ${parts.join(" · ")}</span>`;
    }
    return "";
  },

  renderArticleCard(blockId, art, editing, idx, totalInCol) {
    const coverSrc = this.getCoverUrl(art);
    const fallbackSrc = this.getCoverFallbackUrl(art);
    const layout = art.layoutType || "card_top";
    const metaInfo = this.LAYOUT_META[layout] || this.LAYOUT_META.card_top;
    const actionChip = this.getActionChip(art);
    const imgOnErr = `this.onerror=null;this.src='${fallbackSrc.replace(/'/g, "\\'")}'`;

    const adminOverlayHtml = editing
      ? `<div class="dn-card-admin-bar" onclick="event.stopPropagation()">
           <select class="dn-mini-sel" title="Đổi kiểu bố trí khung này" onchange="PortalNews.quickChangeLayout('${blockId}','${art.id}', this.value)">
             ${Object.entries(this.LAYOUT_META).map(([k, v]) =>
               `<option value="${k}" ${layout === k ? "selected" : ""}>${v.label.split("(")[0].trim()}</option>`
             ).join("")}
           </select>
           <div class="btn-group" style="gap:3px">
             <button type="button" class="dn-mini-btn is-edit" title="Đưa ảnh đại diện, sửa bài viết & đính kèm PDF/Word" onclick="PortalNews.openEditor('${blockId}','${art.id}')">🖼️ Ảnh / Sửa</button>
             <button type="button" class="dn-mini-btn" title="Đưa lên" ${idx === 0 ? "disabled" : ""} onclick="PortalNews.moveArticle('${blockId}','${art.id}', -1)">⬆️</button>
             <button type="button" class="dn-mini-btn" title="Đưa xuống" ${idx >= totalInCol - 1 ? "disabled" : ""} onclick="PortalNews.moveArticle('${blockId}','${art.id}', 1)">⬇️</button>
             <button type="button" class="dn-mini-btn is-del" title="Xóa khung này" onclick="PortalNews.deleteArticle('${blockId}','${art.id}')">🗑️</button>
           </div>
         </div>`
      : "";

    let innerHtml = "";
    if (layout === "hero") {
      innerHtml = `
        <div class="dn-thumb-wrap dn-ratio-hero">
          <img src="${this.esc(coverSrc)}" alt="${this.esc(art.title)}" onerror="${imgOnErr}" loading="lazy" />
        </div>
        <div class="dn-card-body">
          <div class="dn-meta-line">
            ${art.category ? `<span class="dn-cat-tag">${this.esc(art.category)}</span>` : ""}
            ${actionChip}
          </div>
          <h3 class="dn-title dn-title-hero">${this.esc(art.title)}</h3>
          ${art.summary ? `<p class="dn-sapo">${this.esc(art.summary)}</p>` : ""}
        </div>`;
    } else if (layout === "row_right_thumb") {
      innerHtml = `
        <div class="dn-row-split">
          <div class="dn-row-text">
            <h4 class="dn-title dn-title-sm">${this.esc(art.title)}</h4>
            <div class="dn-meta-line" style="margin-top:4px">
              ${actionChip || (art.category ? `<span class="dn-cat-muted">${this.esc(art.category)}</span>` : "")}
            </div>
          </div>
          <div class="dn-thumb-wrap dn-thumb-sm-rect">
            <img src="${this.esc(coverSrc)}" alt="${this.esc(art.title)}" onerror="${imgOnErr}" loading="lazy" />
          </div>
        </div>`;
    } else if (layout === "row_left_thumb") {
      innerHtml = `
        <div class="dn-row-split dn-row-left">
          <div class="dn-thumb-wrap dn-thumb-md-rect">
            <img src="${this.esc(coverSrc)}" alt="${this.esc(art.title)}" onerror="${imgOnErr}" loading="lazy" />
          </div>
          <div class="dn-row-text">
            <div class="dn-meta-line">
              ${art.category ? `<span class="dn-cat-tag">${this.esc(art.category)}</span>` : ""}
              ${actionChip}
            </div>
            <h4 class="dn-title dn-title-md">${this.esc(art.title)}</h4>
            ${art.summary ? `<p class="dn-sapo dn-sapo-sm">${this.esc(art.summary)}</p>` : ""}
          </div>
        </div>`;
    } else if (layout === "spotlight") {
      innerHtml = `
        <div class="dn-spotlight-box">
          <div class="dn-spotlight-head">
            <span class="dn-spotlight-badge">${this.esc(art.category || "Tâm điểm")}</span>
            ${actionChip}
          </div>
          <div class="dn-spotlight-body">
            <div class="dn-spotlight-text">
              <h4 class="dn-title dn-title-sm">${this.esc(art.title)}</h4>
            </div>
            <div class="dn-spotlight-avatar-wrap">
              <div class="dn-spotlight-avatar">
                <img src="${this.esc(coverSrc)}" alt="${this.esc(art.author || art.title)}" onerror="${imgOnErr}" loading="lazy" />
              </div>
              <div class="dn-spotlight-author">${this.esc(art.author || "Ban Giám hiệu")}</div>
            </div>
          </div>
        </div>`;
    } else if (layout === "full_banner") {
      innerHtml = `
        <div class="dn-full-banner-grid">
          <div class="dn-thumb-wrap dn-ratio-banner">
            <img src="${this.esc(coverSrc)}" alt="${this.esc(art.title)}" onerror="${imgOnErr}" loading="lazy" />
          </div>
          <div class="dn-card-body">
            <div class="dn-meta-line">
              ${art.category ? `<span class="dn-cat-tag">${this.esc(art.category)}</span>` : ""}
              ${actionChip}
            </div>
            <h3 class="dn-title dn-title-hero">${this.esc(art.title)}</h3>
            ${art.summary ? `<p class="dn-sapo">${this.esc(art.summary)}</p>` : ""}
            <div class="dn-author-date">${this.esc(art.author || "Trường THPT Yên Khánh B")} • ${this.esc(art.publishedAt || "")}</div>
          </div>
        </div>`;
    } else {
      innerHtml = `
        <div class="dn-thumb-wrap dn-ratio-card">
          <img src="${this.esc(coverSrc)}" alt="${this.esc(art.title)}" onerror="${imgOnErr}" loading="lazy" />
        </div>
        <div class="dn-card-body">
          <div class="dn-meta-line">
            ${art.category ? `<span class="dn-cat-tag">${this.esc(art.category)}</span>` : ""}
            ${actionChip}
          </div>
          <h4 class="dn-title dn-title-md">${this.esc(art.title)}</h4>
          ${art.summary ? `<p class="dn-sapo dn-sapo-sm">${this.esc(art.summary)}</p>` : ""}
        </div>`;
    }

    const hintLine = editing
      ? `<div class="dn-card-px-hint">📐 Gợi ý ảnh khung này: <b>${metaInfo.hintPx}</b></div>`
      : "";

    return `
      <article class="dn-card dn-card-${layout} ${editing ? "is-admin-editing" : ""}" onclick="PortalNews.openArticle('${blockId}','${art.id}')">
        ${adminOverlayHtml}
        ${innerHtml}
        ${hintLine}
      </article>`;
  },

  findBlockAndArticle(blockId, articleId) {
    const blocks = this.data?.blocks || [];
    const blk = blocks.find(b => b.id === blockId) || blocks[0];
    if (!blk) return { blk: null, art: null };
    const art = articleId ? (blk.articles || []).find(a => a.id === articleId) : null;
    return { blk, art };
  },

  async openArticle(blockId, articleId) {
    const { art } = this.findBlockAndArticle(blockId, articleId);
    if (!art) return;

    const atts = art.attachments || [];
    const firstPdf = atts.find(a => a.kind === "pdf");
    const firstWord = atts.find(a => a.kind === "word");

    if (art.clickAction === "link" && art.externalUrl) {
      window.open(art.externalUrl, "_blank", "noopener");
      return;
    }

    if (art.clickAction === "pdf") {
      if (firstPdf) {
        await this.openPdfAttachment(firstPdf);
        return;
      }
      if (art.externalUrl) {
        await this.openExternalPdf(art.title, art.externalUrl);
        return;
      }
    }

    if (art.clickAction === "word" && firstWord) {
      await this.openWordReaderModal(art, firstWord);
      return;
    }

    await this.openArticleReaderModal(art);
  },

  async resolveAttachmentSource(att) {
    if (!att) return "";
    if (att.localVaultId && window.LocalVault) {
      const rec = await window.LocalVault.getFile(att.localVaultId);
      if (rec?.dataUrl) return rec.dataUrl;
    }
    if (att.inlineDataUrl) return att.inlineDataUrl;
    if (att.drivePreviewUrl) return att.drivePreviewUrl;
    if (att.driveUrl) return att.driveUrl;
    return "";
  },

  async openPdfAttachment(att) {
    const src = await this.resolveAttachmentSource(att);
    if (!src) return window.App?.toast("Không tìm thấy tệp PDF đính kèm!", "error");

    const modal = document.getElementById("pdf-fullscreen-modal");
    const titleEl = document.getElementById("pdf-fs-title");
    const bodyEl = document.getElementById("pdf-fs-body");
    const newTabBtn = document.getElementById("pdf-fs-newtab");

    let viewSrc = src;
    if (src.startsWith("data:") && window.PdfGuideViewer) {
      viewSrc = window.PdfGuideViewer.dataUrlToBlobUrl(src, "news_" + (att.id || att.name));
    } else if (src.includes("drive.google.com") && window.PdfGuideViewer) {
      viewSrc = window.PdfGuideViewer.toEmbedDriveUrl(src);
    }

    if (titleEl) titleEl.innerText = `📕 ${att.name}`;
    if (bodyEl) {
      bodyEl.innerHTML = `<iframe src="${this.esc(viewSrc)}" style="width:100%;height:100%;border:none;display:block;background:#525659" allow="autoplay"></iframe>`;
    }
    if (newTabBtn) {
      newTabBtn.href = att.driveUrl || viewSrc;
      newTabBtn.classList.remove("hidden");
    }
    modal?.classList.remove("hidden");
  },

  async openExternalPdf(title, url) {
    const modal = document.getElementById("pdf-fullscreen-modal");
    const titleEl = document.getElementById("pdf-fs-title");
    const bodyEl = document.getElementById("pdf-fs-body");
    const newTabBtn = document.getElementById("pdf-fs-newtab");

    const viewSrc = (url.includes("drive.google.com") && window.PdfGuideViewer)
      ? window.PdfGuideViewer.toEmbedDriveUrl(url)
      : url;

    if (titleEl) titleEl.innerText = `📕 ${title}`;
    if (bodyEl) {
      bodyEl.innerHTML = `<iframe src="${this.esc(viewSrc)}" style="width:100%;height:100%;border:none;display:block;background:#525659" allow="autoplay"></iframe>`;
    }
    if (newTabBtn) {
      newTabBtn.href = url;
      newTabBtn.classList.remove("hidden");
    }
    modal?.classList.remove("hidden");
  },

  async openWordReaderModal(art, att) {
    const src = await this.resolveAttachmentSource(att);
    const modal = document.getElementById("portal-news-reader-modal");
    const body = document.getElementById("dn-reader-body");
    const titleEl = document.getElementById("dn-reader-modal-title");
    if (!modal || !body) return;

    if (titleEl) titleEl.innerText = `📝 ${att.name}`;

    let docHtml = "";
    if (src.startsWith("data:") && typeof window.mammoth !== "undefined" && window.PdfGuideViewer) {
      try {
        const blob = window.PdfGuideViewer.dataUrlToBlob(src);
        const res = await window.mammoth.convertToHtml({ arrayBuffer: await blob.arrayBuffer() });
        docHtml = `<div class="dn-word-render">${res.value}</div>`;
      } catch (err) {
        docHtml = `<div class="notice-amber">Không đọc trực tiếp được định dạng file này (${this.esc(err.message)}). Vui lòng tải xuống để mở bằng Microsoft Word.</div>`;
      }
    } else if (att.drivePreviewUrl || att.driveUrl) {
      const embed = window.PdfGuideViewer ? window.PdfGuideViewer.toEmbedDriveUrl(att.drivePreviewUrl || att.driveUrl) : (att.drivePreviewUrl || att.driveUrl);
      docHtml = `<iframe src="${this.esc(embed)}" style="width:100%;height:68vh;border:1px solid #cbd5e1;border-radius:8px;background:#fff" allow="autoplay"></iframe>`;
    } else {
      docHtml = `<div class="notice-amber">Tài liệu Word: <b>${this.esc(att.name)}</b>. Bấm nút Tải xuống bên trên để mở.</div>`;
    }

    const dlHref = src || att.driveUrl || "#";
    body.innerHTML = `
      <div class="dn-reader-article">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--border)">
          <div>
            <span class="dn-cat-tag">${this.esc(art.category || "TÀI LIỆU WORD")}</span>
            <h2 style="margin:6px 0 0;font-size:1.3rem">${this.esc(art.title)}</h2>
          </div>
          <div class="btn-group">
            ${dlHref !== "#" ? `<a class="btn btn-primary btn-sm" href="${this.esc(dlHref)}" download="${this.esc(att.name)}" target="_blank" style="text-decoration:none">⬇️ Tải file Word gốc</a>` : ""}
            ${att.driveUrl ? `<a class="btn btn-outline btn-sm" href="${this.esc(att.driveUrl)}" target="_blank" style="text-decoration:none">☁️ Mở trên Drive</a>` : ""}
          </div>
        </div>
        ${docHtml}
      </div>`;

    modal.classList.remove("hidden");
  },

  async openArticleReaderModal(art) {
    const modal = document.getElementById("portal-news-reader-modal");
    const body = document.getElementById("dn-reader-body");
    const titleEl = document.getElementById("dn-reader-modal-title");
    if (!modal || !body) return;

    if (titleEl) titleEl.innerText = `📰 ${art.category || "Bản tin Trường THPT Yên Khánh B"}`;

    const coverSrc = this.getCoverUrl(art);
    const fallbackSrc = this.getCoverFallbackUrl(art);
    const atts = art.attachments || [];

    const paragraphsHtml = String(art.content || art.summary || "")
      .split(/\n{2,}/)
      .map(block => block.trim())
      .filter(Boolean)
      .map(block => `<p>${this.esc(block).replace(/\n/g, "<br/>")}</p>`)
      .join("");

    const attsHtml = atts.length
      ? `<div class="dn-reader-attachments">
           <h4>📎 Tệp đính kèm (${atts.length} tài liệu)</h4>
           <div class="dn-att-grid">
             ${atts.map((a, idx) => {
               const icon = a.kind === "pdf" ? "📕" : a.kind === "word" ? "📝" : a.kind === "image" ? "🖼️" : "📄";
               return `
                 <div class="dn-att-card">
                   <div class="dn-att-info">
                     <span style="font-size:1.3rem">${icon}</span>
                     <div>
                       <div style="font-weight:700;font-size:0.9rem">${this.esc(a.name)}</div>
                       <div class="muted" style="font-size:0.78rem">${a.sizeKB ? `${a.sizeKB} KB` : "Tệp đính kèm"} ${a.driveUrl ? "• ☁️ Google Drive" : ""}</div>
                     </div>
                   </div>
                   <div class="btn-group">
                     <button type="button" class="btn btn-glass-blue btn-xs" onclick="PortalNews.openReaderAttachment('${this.esc(art.id)}', ${idx})">👁️ Xem ngay</button>
                     ${a.driveUrl ? `<a class="btn btn-outline btn-xs" href="${this.esc(a.driveUrl)}" target="_blank" style="text-decoration:none">⬇️ Drive</a>` : ""}
                   </div>
                 </div>`;
             }).join("")}
           </div>
         </div>`
      : "";

    const extLinkHtml = art.externalUrl
      ? `<div style="margin-top:12px">
           <a class="btn btn-glass-violet btn-sm" href="${this.esc(art.externalUrl)}" target="_blank" rel="noopener" style="text-decoration:none">🔗 Mở liên kết đính kèm</a>
         </div>`
      : "";

    this._readingArticle = art;
    body.innerHTML = `
      <article class="dn-reader-article">
        <div class="dn-reader-breadcrumb">
          <span class="dn-cat-tag">${this.esc(art.category || "TIN TỨC")}</span>
          <span class="muted">• ${this.esc(art.publishedAt || "")}</span>
        </div>
        <h1 class="dn-reader-h1">${this.esc(art.title)}</h1>
        <div class="dn-reader-author-bar">
          <span>✍️ <b>${this.esc(art.author || "Trường THPT Yên Khánh B")}</b></span>
          <span>🏫 Trường THPT Yên Khánh B</span>
        </div>
        ${art.summary ? `<p class="dn-reader-sapo">${this.esc(art.summary)}</p>` : ""}
        <figure class="dn-reader-figure">
          <img src="${this.esc(coverSrc)}" alt="${this.esc(art.title)}" onerror="this.onerror=null;this.src='${fallbackSrc.replace(/'/g, "\\'")}'" />
        </figure>
        <div class="dn-reader-content">
          ${paragraphsHtml || "<p>Chưa có nội dung chi tiết.</p>"}
        </div>
        ${extLinkHtml}
        ${attsHtml}
      </article>`;

    modal.classList.remove("hidden");
  },

  async openReaderAttachment(articleId, attIdx) {
    let art = this._readingArticle;
    if (!art || art.id !== articleId) {
      for (const b of (this.data?.blocks || [])) {
        const found = (b.articles || []).find(x => x.id === articleId);
        if (found) { art = found; break; }
      }
    }
    const att = art?.attachments?.[attIdx];
    if (!att) return;

    if (att.kind === "pdf") {
      await this.openPdfAttachment(att);
    } else if (att.kind === "word") {
      await this.openWordReaderModal(art, att);
    } else if (att.kind === "image") {
      const src = await this.resolveAttachmentSource(att);
      window.App?.openEvidenceModal(att.name, src, att.mimeType || "image/jpeg", att);
    } else {
      const src = await this.resolveAttachmentSource(att);
      if (src) window.open(src, "_blank");
    }
  },

  closeReaderModal() {
    document.getElementById("portal-news-reader-modal")?.classList.add("hidden");
    const body = document.getElementById("dn-reader-body");
    if (body) body.innerHTML = "";
  },

  async quickChangeLayout(blockId, articleId, newLayout) {
    if (!this.isAdmin()) return;
    const { art } = this.findBlockAndArticle(blockId, articleId);
    if (!art) return;
    art.layoutType = newLayout;
    if (newLayout === "full_banner") art.column = "full";
    else if (art.column === "full") art.column = "center";
    await this.persistData(false);
    await this.render();
    if (!document.getElementById("admin-modal")?.classList.contains("hidden")) {
      window.AdminPanel?.render?.();
    }
    window.App?.toast(`Đã đổi kiểu bố trí khung sang "${this.LAYOUT_META[newLayout]?.label.split("(")[0].trim()}"`, "success");
  },

  async moveArticle(blockId, articleId, dir) {
    if (!this.isAdmin()) return;
    const { blk, art } = this.findBlockAndArticle(blockId, articleId);
    if (!blk || !art) return;
    const colArts = blk.articles.filter(a => a.column === art.column);
    const pos = colArts.findIndex(a => a.id === articleId);
    const targetPos = pos + dir;
    if (targetPos < 0 || targetPos >= colArts.length) return;

    const otherArt = colArts[targetPos];
    const idxA = blk.articles.indexOf(art);
    const idxB = blk.articles.indexOf(otherArt);
    if (idxA >= 0 && idxB >= 0) {
      [blk.articles[idxA], blk.articles[idxB]] = [blk.articles[idxB], blk.articles[idxA]];
      await this.persistData(false);
      await this.render();
    }
  },

  async deleteArticle(blockId, articleId) {
    if (!this.isAdmin()) return;
    const { blk, art } = this.findBlockAndArticle(blockId, articleId);
    if (!blk || !art) return;
    if (!confirm(`Xác nhận xóa khung bài "${art.title}"?`)) return;

    if (art.cover?.driveFileId && window.StorageDual?.trashDriveFile) {
      window.StorageDual.trashDriveFile(art.cover.driveFileId);
    }
    for (const att of (art.attachments || [])) {
      if (att.driveFileId && window.StorageDual?.trashDriveFile) {
        window.StorageDual.trashDriveFile(att.driveFileId);
      }
    }

    blk.articles = blk.articles.filter(a => a.id !== articleId);
    await this.persistData(false);
    await this.render();
    if (!document.getElementById("admin-modal")?.classList.contains("hidden")) {
      window.AdminPanel?.render?.();
    }
    window.App?.toast("🗑️ Đã xóa khung bài viết!", "success");
  },

  async addNewBlock() {
    if (!this.isAdmin()) return;
    await this.ensureDefaultData();
    const newBlkId = "blk_" + Date.now();
    this.data.blocks.push({
      id: newBlkId,
      title: `CHUYÊN MỤC BÀI VIẾT MỚI (${this.data.blocks.length + 1})`,
      blockMode: "grid_3",
      articles: [
        {
          id: "art_" + Date.now(),
          column: "left",
          layoutType: "card_top",
          category: "TIN MỚI",
          title: "Bài viết mẫu mới — Bấm 🖼️ Ảnh / Sửa để nhập nội dung & ảnh",
          summary: "Admin có thể thay ảnh đại diện, nội dung và file PDF/Word đính kèm.",
          content: "Nội dung chi tiết bài viết...",
          author: window.App.currentUser?.fullName || "Admin",
          publishedAt: new Date().toLocaleDateString("vi-VN"),
          clickAction: "article",
          externalUrl: "",
          cover: { url: this.makeDefaultCoverSvg("BÀI VIẾT MỚI", "#0369a1", "#2563eb"), width: 800, height: 500 },
          attachments: []
        }
      ]
    });
    await this.persistData(false);
    await this.render();
    window.App?.toast("📰 Đã thêm cụm Báo mới bên dưới!", "success");
  },

  async renameBlock(blockId, newTitle) {
    if (!this.isAdmin()) return;
    const blk = (this.data?.blocks || []).find(b => b.id === blockId);
    if (!blk) return;
    blk.title = String(newTitle || "").trim() || blk.title;
    await this.persistData(false);
    window.App?.toast("✅ Đã cập nhật tiêu đề cụm bài!", "success");
  },

  async changeBlockMode(blockId, mode) {
    if (!this.isAdmin()) return;
    const blk = (this.data?.blocks || []).find(b => b.id === blockId);
    if (!blk) return;
    blk.blockMode = mode;
    await this.persistData(false);
    await this.render();
  },

  async deleteBlock(blockId) {
    if (!this.isAdmin()) return;
    if ((this.data?.blocks || []).length <= 1) {
      return window.App?.toast("Cần giữ lại ít nhất 1 cụm bài viết chính!", "error");
    }
    if (!confirm("Xác nhận xóa toàn bộ cụm bài viết này?")) return;
    this.data.blocks = this.data.blocks.filter(b => b.id !== blockId);
    await this.persistData(false);
    await this.render();
    window.App?.toast("🗑️ Đã xóa cụm bài viết!", "success");
  },

  async resetSeedLayout() {
    if (!this.isAdmin()) return;
    if (!confirm("Khôi phục lại bố cục 7 khung chuẩn Báo Dân Trí ban đầu? (Các bài bạn đã tạo riêng sẽ bị thay thế)")) return;
    this.data = this.buildSeedData();
    await this.persistData(false);
    await this.render();
    if (!document.getElementById("admin-modal")?.classList.contains("hidden")) {
      window.AdminPanel?.render?.();
    }
    window.App?.toast("🔄 Đã khôi phục bố cục mẫu Báo Dân Trí 7 khung!", "success");
  },

  async openEditor(blockId = null, articleId = null, defaultCol = "center") {
    if (!this.isAdmin()) return;
    await this.ensureDefaultData();
    const blocks = this.data?.blocks || [];
    const targetBlk = (blockId && blocks.find(b => b.id === blockId)) || blocks[0];
    if (!targetBlk) return;

    const existing = articleId ? (targetBlk.articles || []).find(a => a.id === articleId) : null;
    this._editingBlockId = targetBlk.id;
    this._editingArticleId = existing ? existing.id : null;

    this._draftCover = existing?.cover
      ? JSON.parse(JSON.stringify(existing.cover))
      : { url: this.makeDefaultCoverSvg("TIN TỨC MỚI", "#1e3a8a", "#2563eb"), width: 800, height: 500 };

    this._draftAttachments = existing?.attachments
      ? JSON.parse(JSON.stringify(existing.attachments))
      : [];

    document.getElementById("dn-editor-modal-title").innerText = existing
      ? "✏️ Chỉnh sửa Khung & Bài viết"
      : "➕ Tạo Khung & Bài viết mới";

    const layoutSel = document.getElementById("dn-ed-layout");
    layoutSel.innerHTML = Object.entries(this.LAYOUT_META)
      .map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("");
    layoutSel.value = existing?.layoutType || (defaultCol === "center" ? "hero" : "card_top");

    document.getElementById("dn-ed-column").value = existing?.column || defaultCol;
    document.getElementById("dn-ed-category").value = existing?.category || "TIN TỨC";
    document.getElementById("dn-ed-author").value = existing?.author || window.App.currentUser?.fullName || "Ban Giám hiệu";
    document.getElementById("dn-ed-title").value = existing?.title || "";
    document.getElementById("dn-ed-summary").value = existing?.summary || "";
    document.getElementById("dn-ed-content").value = existing?.content || "";
    document.getElementById("dn-ed-click-action").value = existing?.clickAction || "article";
    document.getElementById("dn-ed-ext-url").value = existing?.externalUrl || "";

    const sizeSel = document.getElementById("dn-ed-img-size");
    sizeSel.innerHTML = this.SIZE_PRESETS.map(p => `<option value="${p.id}">${p.label}</option>`).join("");
    sizeSel.value = "auto";

    const ratioSel = document.getElementById("dn-ed-img-ratio");
    ratioSel.innerHTML = this.RATIO_PRESETS.map(p => `<option value="${p.id}">${p.label}</option>`).join("");
    ratioSel.value = "fit";

    this.onEditorLayoutChange();
    this.renderEditorCoverPreview();
    this.renderEditorAttachments();

    document.getElementById("portal-news-editor-modal").classList.remove("hidden");
  },

  closeEditor() {
    document.getElementById("portal-news-editor-modal")?.classList.add("hidden");
  },

  onEditorLayoutChange() {
    const layout = document.getElementById("dn-ed-layout")?.value || "card_top";
    const meta = this.LAYOUT_META[layout] || this.LAYOUT_META.card_top;
    const hintBox = document.getElementById("dn-ed-px-hint");
    if (hintBox) {
      hintBox.innerHTML = `📐 Gợi ý cỡ pixel ảnh đẹp nhất cho kiểu khung này: <b>${meta.hintPx}</b>`;
    }
    if (layout === "full_banner") {
      const colSel = document.getElementById("dn-ed-column");
      if (colSel) colSel.value = "full";
    }
  },

  renderEditorCoverPreview() {
    const wrap = document.getElementById("dn-ed-cover-preview");
    if (!wrap) return;
    const c = this._draftCover || {};
    const src = c.url || c.imageUrl || c.thumbDataUrl || c.driveUrl || "";
    const metaTxt = [
      c.width && c.height ? `${c.width} × ${c.height} px` : "",
      c.sizeKB ? `${c.sizeKB} KB` : "",
      c.driveUrl ? "☁️ Đã lưu trên Google Drive (GAS)" : (src.startsWith("data:image/svg") ? "Ảnh mặc định" : "Lưu nội bộ")
    ].filter(Boolean).join(" • ");

    wrap.innerHTML = src
      ? `<img src="${this.esc(src)}" alt="Preview" style="max-height:150px;max-width:100%;border-radius:8px;object-fit:contain;border:1px solid #94a3b8" />
         <div class="muted" style="font-size:0.78rem;margin-top:4px">${this.esc(metaTxt)}</div>`
      : `<div class="muted">Chưa có ảnh đại diện</div>`;
  },

  async onCoverUploadChange(inp) {
    const file = inp.files?.[0];
    if (!file) return;

    const layout = document.getElementById("dn-ed-layout")?.value || "card_top";
    const meta = this.LAYOUT_META[layout] || this.LAYOUT_META.card_top;
    const sizePreset = document.getElementById("dn-ed-img-size")?.value || "auto";
    const ratioPreset = document.getElementById("dn-ed-img-ratio")?.value || "fit";

    let maxWidth = meta.defaultWidth;
    if (sizePreset === "small") maxWidth = 600;
    else if (sizePreset === "medium") maxWidth = 1000;
    else if (sizePreset === "large") maxWidth = 1400;

    const aspectRatio = (ratioPreset === "fit") ? meta.defaultRatio : ratioPreset;

    const statusEl = document.getElementById("dn-ed-upload-status");
    if (statusEl) statusEl.innerText = "⏳ Đang nén ảnh & đẩy lên Google Drive (GAS)...";

    try {
      const res = await window.StorageDual.uploadPortalImage(file, {
        maxWidth,
        aspectRatio,
        quality: 0.78,
        subFolder: "anh_dai_dien"
      });

      this._draftCover = {
        url: res.imageUrl || res.driveUrl || res.thumbDataUrl,
        imageUrl: res.imageUrl || "",
        driveUrl: res.driveUrl || "",
        driveFileId: res.driveFileId || "",
        thumbDataUrl: res.thumbDataUrl || "",
        localVaultId: res.localVaultId || "",
        width: res.width,
        height: res.height,
        sizeKB: res.sizeKB
      };
      this.renderEditorCoverPreview();
      if (statusEl) {
        statusEl.innerText = res.driveUrl
          ? `✅ Đã nén (${res.width}×${res.height}px · ${res.sizeKB}KB) & đẩy lên GAS thành công!`
          : `✅ Đã nén (${res.width}×${res.height}px · ${res.sizeKB}KB) & lưu cục bộ!`;
      }
      window.App?.toast("✅ Đã tải lên & xử lý ảnh đại diện!", "success");
    } catch (err) {
      if (statusEl) statusEl.innerText = "❌ Lỗi upload ảnh: " + (err.message || err);
      window.App?.toast("❌ Lỗi upload ảnh: " + (err.message || err), "error");
    } finally {
      inp.value = "";
    }
  },

  setCoverByUrlPrompt() {
    const cur = this._draftCover?.url && !this._draftCover.url.startsWith("data:") ? this._draftCover.url : "";
    const url = prompt("Dán đường dẫn ảnh đại diện (URL công khai hoặc link ảnh Drive):", cur);
    if (url === null) return;
    const clean = url.trim();
    if (!clean) return;
    const id = window.StorageDual?.extractDriveFileId?.(clean);
    this._draftCover = {
      url: id ? `https://lh3.googleusercontent.com/d/${id}` : clean,
      driveUrl: clean,
      driveFileId: id || ""
    };
    this.renderEditorCoverPreview();
  },

  resetDraftCover() {
    const layout = document.getElementById("dn-ed-layout")?.value || "card_top";
    const title = document.getElementById("dn-ed-title")?.value || "TIN TỨC YKB";
    this._draftCover = {
      url: this.makeDefaultCoverSvg(title, "#1e3a8a", "#2563eb", layout === "spotlight"),
      width: 800,
      height: 500
    };
    this.renderEditorCoverPreview();
  },

  renderEditorAttachments() {
    const wrap = document.getElementById("dn-ed-att-list");
    if (!wrap) return;
    if (!this._draftAttachments.length) {
      wrap.innerHTML = `<div class="muted" style="font-size:0.82rem">Chưa có tệp đính kèm (có thể upload PDF, Word .docx/.doc, Ảnh).</div>`;
      return;
    }
    wrap.innerHTML = this._draftAttachments.map((a, idx) => {
      const icon = a.kind === "pdf" ? "📕" : a.kind === "word" ? "📝" : a.kind === "image" ? "🖼️" : "📄";
      return `
        <div class="dn-ed-att-row">
          <span>${icon} <b>${this.esc(a.name)}</b> <span class="muted">(${a.sizeKB || "?"} KB${a.driveUrl ? " · ☁️ Drive" : ""})</span></span>
          <button type="button" class="btn btn-danger btn-xs" onclick="PortalNews.removeDraftAttachment(${idx})">✕</button>
        </div>`;
    }).join("");
  },

  async onAttachmentsUploadChange(inp) {
    const files = Array.from(inp.files || []);
    if (!files.length) return;
    const statusEl = document.getElementById("dn-ed-att-status");
    if (statusEl) statusEl.innerText = `⏳ Đang tải ${files.length} tệp đính kèm lên hệ thống & GAS...`;

    try {
      for (const f of files) {
        const uploaded = await window.StorageDual.uploadPortalAttachment(f);
        this._draftAttachments.push(uploaded);
      }
      this.renderEditorAttachments();
      if (statusEl) statusEl.innerText = `✅ Đã đính kèm xong ${files.length} tệp!`;
      window.App?.toast(`✅ Đã thêm ${files.length} tệp đính kèm!`, "success");
    } catch (err) {
      if (statusEl) statusEl.innerText = "❌ Lỗi đính kèm: " + (err.message || err);
      window.App?.toast("❌ Lỗi upload tệp đính kèm: " + (err.message || err), "error");
    } finally {
      inp.value = "";
    }
  },

  removeDraftAttachment(idx) {
    this._draftAttachments.splice(idx, 1);
    this.renderEditorAttachments();
  },

  async saveEditorForm(e) {
    if (e) e.preventDefault();
    if (!this.isAdmin()) return;
    await this.ensureDefaultData();

    const blk = (this.data.blocks || []).find(b => b.id === this._editingBlockId) || this.data.blocks[0];
    if (!blk) return;

    const title = document.getElementById("dn-ed-title").value.trim();
    if (!title) return window.App?.toast("Vui lòng nhập tiêu đề bài viết!", "error");

    const layoutType = document.getElementById("dn-ed-layout").value || "card_top";
    const column = (layoutType === "full_banner") ? "full" : (document.getElementById("dn-ed-column").value || "center");

    const articleObj = {
      id: this._editingArticleId || ("art_" + Date.now()),
      column,
      layoutType,
      category: document.getElementById("dn-ed-category").value.trim() || "TIN TỨC",
      author: document.getElementById("dn-ed-author").value.trim() || "Ban Giám hiệu",
      publishedAt: new Date().toLocaleDateString("vi-VN"),
      title,
      summary: document.getElementById("dn-ed-summary").value.trim(),
      content: document.getElementById("dn-ed-content").value.trim(),
      clickAction: document.getElementById("dn-ed-click-action").value || "article",
      externalUrl: document.getElementById("dn-ed-ext-url").value.trim(),
      cover: this._draftCover,
      attachments: this._draftAttachments
    };

    const idx = (blk.articles || []).findIndex(a => a.id === articleObj.id);
    if (idx >= 0) {
      articleObj.publishedAt = blk.articles[idx].publishedAt || articleObj.publishedAt;
      blk.articles[idx] = articleObj;
    } else {
      blk.articles.push(articleObj);
    }

    await this.persistData(true);
    this.closeEditor();
    await this.render();
    if (!document.getElementById("admin-modal")?.classList.contains("hidden")) {
      window.AdminPanel?.render?.();
    }
  },

  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};

// Tự khởi tạo an toàn ngay khi file tải xong (dù app.js cũ chưa kịp gọi)
(function bootstrapPortalNewsSelf() {
  const tryBoot = () => {
    const sec = document.getElementById("portal-news-section");
    if (sec && !sec.innerHTML.trim()) {
      window.PortalNews?.init?.();
      window.PortalNews?.render?.();
    }
  };
  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", () => setTimeout(tryBoot, 120));
  } else {
    setTimeout(tryBoot, 120);
  }
})();
