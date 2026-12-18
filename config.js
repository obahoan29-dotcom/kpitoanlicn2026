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
  <text x="700" y="130" font-family="Segoe UI, Arial" font-size="38" font-weight="800" fill="#fde047" text-anchor="middle">TRƯỜNG THPT YÊN KHÁNH B</text>
  <text x="700" y="182" font-family="Segoe UI, Arial" font-size="24" font-weight="700" fill="#ffffff" text-anchor="middle">HỘI ĐỒNG SƯ PHẠM NHÀ TRƯỜNG • NĂM HỌC 2026 – 2027</text>
  <text x="700" y="232" font-family="Segoe UI, Arial" font-size="18" fill="#e0f2fe" text-anchor="middle">ĐOÀN KẾT – KỶ CƯƠNG – SÁNG TẠO – PHÁT TRIỂN (Admin có thể thay ảnh chụp thật của trường)</text>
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

  // Khi nào lập Supabase / Cloudinary / Drive thì điền vào đây (hiện để trống chạy hoàn toàn tại máy)
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  ADMIN_API_ENDPOINT: "/api/admin-users",
  CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_UPLOAD_PRESET: "",
  GAS_DRIVE_WEBHOOK_URL: "",

  // 8 ĐƠN VỊ / TỔ CHUYÊN MÔN (HIỆN THẺ TRÊN TRANG CHỦ)
  DEPARTMENTS: [
    { id: "BGH", name: "Ban Giám hiệu", icon: "👑", highlight: "gold" },
    { id: "TO_TOAN_LY_CN", name: "Toán – Lý – CN", icon: "📐", highlight: "blue" },
    { id: "TO_HOA_SINH", name: "Hóa – Sinh", icon: "🧪", highlight: "normal" },
    { id: "TO_NGOAI_NGU", name: "Ngoại ngữ", icon: "🌐", highlight: "normal" },
    { id: "TO_TD_QP_KTPL", name: "TD – QP – KTPL", icon: "🏅", highlight: "normal" },
    { id: "TO_TIN_CN", name: "Tin học – CN", icon: "💻", highlight: "normal" },
    { id: "TO_VAN_SU_DIA", name: "Văn – Sử – Địa", icon: "📚", highlight: "normal" },
    { id: "TO_VP", name: "Văn phòng", icon: "🗂️", highlight: "normal" }
  ],

  // 4 QUÝ HIỂN THỊ TRÊN TRANG CHỦ
  QUARTERS: [
    { id: "Q1", title: "Quý I", sub: "Tháng 9 – 11/2026", defaultPeriodId: "Q1_T9_10_11_2026" },
    { id: "Q2", title: "Quý II", sub: "Tháng 12/26 – 02/27", defaultPeriodId: "T12_2026" },
    { id: "Q3", title: "Quý III", sub: "Tháng 3 – 5/2027", defaultPeriodId: "T03_2027" },
    { id: "Q4", title: "Quý IV", sub: "Tháng 6/2027", defaultPeriodId: "T06_2027" }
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
    { id: "Q1_T9_10_11_2026", label: "Quý I: Tháng 9, 10, 11/2026 (đánh giá gộp 03 tháng)", group: "Theo Quý / Gộp", weight: 3, quarter: "Quý I" },
    { id: "T12_2026", label: "Tháng 12/2026 (Quý II)", group: "Quý II (Theo Tháng)", weight: 1, quarter: "Quý II" },
    { id: "T01_2027", label: "Tháng 01/2027 (Quý II)", group: "Quý II (Theo Tháng)", weight: 1, quarter: "Quý II" },
    { id: "T02_2027", label: "Tháng 02/2027 (Quý II)", group: "Quý II (Theo Tháng)", weight: 1, quarter: "Quý II" },
    { id: "Q2_2026_2027", label: "Tổng hợp Quý II (Tháng 12/2026 – 02/2027)", group: "Theo Quý / Gộp", weight: 0, quarter: "Quý II" },
    { id: "T03_2027", label: "Tháng 03/2027 (Quý III)", group: "Quý III (Theo Tháng)", weight: 1, quarter: "Quý III" },
    { id: "T04_2027", label: "Tháng 04/2027 (Quý III)", group: "Quý III (Theo Tháng)", weight: 1, quarter: "Quý III" },
    { id: "T05_2027", label: "Tháng 05/2027 (Quý III)", group: "Quý III (Theo Tháng)", weight: 1, quarter: "Quý III" },
    { id: "Q3_2027", label: "Tổng hợp Quý III (Tháng 03 – 05/2027)", group: "Theo Quý / Gộp", weight: 0, quarter: "Quý III" },
    { id: "T06_2027", label: "Tháng 06/2027 (Quý IV - Cuối năm)", group: "Quý IV (Theo Tháng)", weight: 1, quarter: "Quý IV" },
    { id: "Q4_2027", label: "Tổng hợp Quý IV (Tháng 06/2027)", group: "Theo Quý / Gộp", weight: 0, quarter: "Quý IV" }
  ]
};
