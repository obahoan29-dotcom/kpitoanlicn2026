// Tạo sẵn 2 ảnh Banner & Ảnh bìa mặc định dạng SVG sắc nét cho Trường THPT Yên Khánh B
const DEFAULT_TOP_BANNER_SVG = "data:image/svg+xml;utf8," + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="220" viewBox="0 0 1600 220">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="0.4">
      <stop offset="0%" stop-color="#0b4da2"/>
      <stop offset="55%" stop-color="#1d6fd8"/>
      <stop offset="100%" stop-color="#0a3678"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="220" fill="url(#bg)"/>
  <circle cx="1450" cy="40" r="140" fill="rgba(255,255,255,0.06)"/>
  <circle cx="1320" cy="180" r="110" fill="rgba(255,255,255,0.05)"/>
  <path d="M0,180 Q400,120 800,175 T1600,150 L1600,220 L0,220 Z" fill="rgba(255,255,255,0.07)"/>
</svg>`);

const DEFAULT_COVER_PHOTO_SVG = "data:image/svg+xml;utf8," + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="420" viewBox="0 0 1400 420">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1e40af"/>
      <stop offset="60%" stop-color="#3b82f6"/>
      <stop offset="100%" stop-color="#93c5fd"/>
    </linearGradient>
    <linearGradient id="stage" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#991b1b"/>
      <stop offset="50%" stop-color="#dc2626"/>
      <stop offset="100%" stop-color="#991b1b"/>
    </linearGradient>
  </defs>
  <rect width="1400" height="420" fill="url(#sky)"/>
  <rect x="60" y="36" width="1280" height="290" rx="14" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>
  <rect x="0" y="326" width="1400" height="94" fill="url(#stage)"/>
  <text x="700" y="130" font-family="Plus Jakarta Sans, Segoe UI, Arial" font-size="38" font-weight="800" fill="#fde047" text-anchor="middle">TRƯỜNG THPT YÊN KHÁNH B</text>
  <text x="700" y="182" font-family="Plus Jakarta Sans, Segoe UI, Arial" font-size="24" font-weight="700" fill="#ffffff" text-anchor="middle">HỘI ĐỒNG SƯ PHẠM NHÀ TRƯỜNG • NĂM HỌC 2026 – 2027</text>
  <text x="700" y="232" font-family="Plus Jakarta Sans, Segoe UI, Arial" font-size="18" fill="#e0f2fe" text-anchor="middle">ĐOÀN KẾT – KỶ CƯƠNG – SÁNG TẠO – PHÁT TRIỂN (Admin có thể thay ảnh chụp thật của trường)</text>
  <circle cx="240" cy="275" r="24" fill="#fca5a5"/><circle cx="310" cy="275" r="24" fill="#fde047"/>
  <circle cx="380" cy="275" r="24" fill="#93c5fd"/><circle cx="450" cy="275" r="24" fill="#86efac"/>
  <circle cx="950" cy="275" r="24" fill="#fde047"/><circle cx="1020" cy="275" r="24" fill="#fca5a5"/>
  <circle cx="1090" cy="275" r="24" fill="#93c5fd"/><circle cx="1160" cy="275" r="24" fill="#86efac"/>
</svg>`);

window.APP_CONFIG = {
  SCHOOL_NAME: "TRƯỜNG THPT YÊN KHÁNH B",
  SCHOOL_YEAR: "2026–2027",
  INTERNAL_EMAIL_DOMAIN: "yenkhanhb.noibo.edu.vn",

  DEFAULT_BANNER_IMG: DEFAULT_TOP_BANNER_SVG,
  DEFAULT_COVER_IMG: DEFAULT_COVER_PHOTO_SVG,

  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  ADMIN_API_ENDPOINT: "/api/admin-users",
  CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_UPLOAD_PRESET: "",

  // ĐỂ SẴN ĐƯỜNG DẪN GAS CHỜ KẾT NỐI GOOGLE DRIVE (Cũng có thể dán trực tiếp trong Admin Tối cao)
  GAS_DRIVE_WEBHOOK_URL: "",

  // 4 FILE PDF HƯỚNG DẪN CHẤM KPI CHUẨN (GIỮ NGUYÊN BẢN GỐC KHI HIỂN THỊ)
  GUIDE_PDFS: [
    {
      id: "guide_8",
      title: "8. Vi du cach Tính điểm THPT Yen Khanh B",
      defaultPath: "./8. Vi du cach Tính điểm THPT Yen Khanh B.pdf",
      altPath: "./pdfs/8. Vi du cach Tính điểm THPT Yen Khanh B.pdf",
      driveUrl: ""
    },
    {
      id: "guide_11",
      title: "11. Phụ lục 2. Quản lý bộ phận tổ trưởng tổ phó THPT Yen Khanh B",
      defaultPath: "./11. Phụ lục 2. Quản lý bộ phận tổ trưởng tổ phó THPT Yen Khanh B.pdf",
      altPath: "./pdfs/11. Phụ lục 2. Quản lý bộ phận tổ trưởng tổ phó THPT Yen Khanh B.pdf",
      driveUrl: ""
    },
    {
      id: "guide_12",
      title: "12. Phụ lục 3. Chuyên môn, nghiệp vụ GV THPT Yen Khanh B",
      defaultPath: "./12. Phụ lục 3. Chuyên môn, nghiệp vụ GV THPT Yen Khanh B.pdf",
      altPath: "./pdfs/12. Phụ lục 3. Chuyên môn, nghiệp vụ GV THPT Yen Khanh B.pdf",
      driveUrl: ""
    },
    {
      id: "guide_13",
      title: "13. Phụ lục 4. Vị trí hỗ trợ, phục vụ THPT Yen Khanh B",
      defaultPath: "./13. Phụ lục 4. Vị trí hỗ trợ, phục vụ THPT Yen Khanh B.pdf",
      altPath: "./pdfs/13. Phụ lục 4. Vị trí hỗ trợ, phục vụ THPT Yen Khanh B.pdf",
      driveUrl: ""
    }
  ],

  // TỰ ĐỘNG XÁC ĐỊNH QUÝ HIỆN TẠI THEO THỜI GIAN THỰC
  getCurrentQuarterInfo(date = new Date()) {
    const m = date.getMonth() + 1;
    if (m >= 9 && m <= 11) return { quarterId: "Q1", periodId: "Q1_T9_10_11_2026" };
    if (m === 12 || m <= 2) return { quarterId: "Q2", periodId: "Q2_T12_2026_02_2027" };
    if (m >= 3 && m <= 5) return { quarterId: "Q3", periodId: "Q3_T3_5_2027" };
    return { quarterId: "Q4", periodId: "Q4_T6_2027" };
  },

  JOB_TITLES: [
    "Giáo viên",
    "Hiệu trưởng",
    "Hiệu phó",
    "Tổ trưởng",
    "Tổ phó",
    "Giáo vụ",
    "Thiết bị - Thí nghiệm",
    "Y tế trường học",
    "Thư viện",
    "Kế toán",
    "Thủ quỹ",
    "Văn thư"
  ],

  JOB_TO_TEMPLATE: {
    "Hiệu trưởng": "ht_vcql01",
    "Hiệu phó": "pht_vcql02",
    "Tổ trưởng": "tt_vcql03",
    "Tổ phó": "hoan_tp",
    "Giáo viên": "gv_bac4",
    "Giáo vụ": "gvu_vcht03",
    "Thiết bị - Thí nghiệm": "tbt_vcht04",
    "Y tế trường học": "yt_vcht06",
    "Thư viện": "tv_vcht07",
    "Kế toán": "ktt_vcht11",
    "Thủ quỹ": "tq_vcht13",
    "Văn thư": "vt_vcht14"
  },

  DEPARTMENTS: [
    { id: "BGH", name: "Ban Giám hiệu", icon: "👑", highlight: "gold", locked: false },
    { id: "TO_TOAN_LY_CN", name: "Toán – Lý – CN", icon: "📐", highlight: "blue", locked: false },
    { id: "TO_HOA_SINH", name: "Hóa – Sinh", icon: "🧪", highlight: "normal", locked: false },
    { id: "TO_NGOAI_NGU", name: "Địa – Ngoại ngữ", icon: "🌐", highlight: "normal", locked: false },
    { id: "TO_TD_QP_KTPL", name: "TD – QP – KTPL-TIN", icon: "🏅", highlight: "normal", locked: false },
    { id: "TO_VAN_SU_DIA", name: "Văn – Sử", icon: "📚", highlight: "normal", locked: false },
    { id: "TO_VP", name: "Văn phòng", icon: "🗂️", highlight: "normal", locked: false }
  ],

  QUARTERS: [
    { id: "Q1", title: "Quý I", sub: "Tháng 9–11/2026", defaultPeriodId: "Q1_T9_10_11_2026" },
    { id: "Q2", title: "Quý II", sub: "Tháng 12/2026 – 02/2027", defaultPeriodId: "Q2_T12_2026_02_2027" },
    { id: "Q3", title: "Quý III", sub: "Tháng 3–5/2027", defaultPeriodId: "Q3_T3_5_2027" },
    { id: "Q4", title: "Quý IV", sub: "Tháng 6/2027", defaultPeriodId: "Q4_T6_2027" }
  ],

  AXES: [
    { id: "T1", name: "T1. Thực hiện nhiệm vụ chính theo vị trí việc làm", maxPoints: 25 },
    { id: "T2", name: "T2. Lập kế hoạch, quản lý hồ sơ và đánh giá kết quả", maxPoints: 10 },
    { id: "T3", name: "T3. Tổ chức hoạt động, hỗ trợ và bảo đảm chất lượng", maxPoints: 10 },
    { id: "T4", name: "T4. Phát triển chuyên môn và bảo đảm nguồn lực", maxPoints: 10 },
    { id: "T5", name: "T5. Nghiên cứu, đổi mới và chuyển đổi số", maxPoints: 8 },
    { id: "T6", name: "T6. Kiểm tra, báo cáo và công tác chung", maxPoints: 7 }
  ],

  PERIODS: [
    { id: "Q1_T9_10_11_2026", label: "Quý I: Tháng 9–11/2026 (gộp 3 tháng, hệ số ×3)", group: "4 Quý Năm học 2026–2027", weight: 3, quarter: "Quý I" },
    { id: "Q2_T12_2026_02_2027", label: "Quý II: Tháng 12/2026 – Tháng 1, 2/2027 (gộp 3 tháng, hệ số ×3)", group: "4 Quý Năm học 2026–2027", weight: 3, quarter: "Quý II" },
    { id: "Q3_T3_5_2027", label: "Quý III: Tháng 3–5/2027 (gộp 3 tháng, hệ số ×3)", group: "4 Quý Năm học 2026–2027", weight: 3, quarter: "Quý III" },
    { id: "Q4_T6_2027", label: "Quý IV: Tháng 6/2027 (hệ số ×1)", group: "4 Quý Năm học 2026–2027", weight: 1, quarter: "Quý IV" }
  ]
};
