// Cấu hình trung tâm: điền thông tin thật khi triển khai cho 80 người trên Supabase + Cloudinary + Google Drive.
// Nếu để trống SUPABASE_URL, hệ thống tự chạy ở chế độ Local/Demo để dùng thử ngay.
window.APP_CONFIG = {
  SCHOOL_NAME: "TRƯỜNG THPT YÊN KHÁNH B",
  SCHOOL_YEAR: "2026–2027",
  INTERNAL_EMAIL_DOMAIN: "yenkhanhb.noibo.edu.vn",

  // 1. SUPABASE (Dán URL & Anon Key của bạn vào đây)
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  ADMIN_API_ENDPOINT: "/api/admin-users", // Vercel serverless function

  // 2. CLOUDINARY (Lưu ảnh/file minh chứng tốc độ cao)
  CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_UPLOAD_PRESET: "",

  // 3. GOOGLE DRIVE BACKUP (Web App URL từ file gas/drive-backup.gs)
  GAS_DRIVE_WEBHOOK_URL: "",

  // 4. DANH SÁCH 6 TRỤC CÔNG VIỆC CHUẨN (QĐ 195/QĐ-YKB)
  AXES: [
    { id: "T1", name: "T1. Thực hiện nhiệm vụ chính theo vị trí việc làm", maxPoints: 25 },
    { id: "T2", name: "T2. Lập kế hoạch, quản lý hồ sơ và đánh giá kết quả", maxPoints: 10 },
    { id: "T3", name: "T3. Tổ chức hoạt động, hỗ trợ và bảo đảm chất lượng", maxPoints: 10 },
    { id: "T4", name: "T4. Phát triển chuyên môn và bảo đảm nguồn lực", maxPoints: 10 },
    { id: "T5", name: "T5. Nghiên cứu, đổi mới và chuyển đổi số", maxPoints: 8 },
    { id: "T6", name: "T6. Kiểm tra, báo cáo và công tác chung", maxPoints: 7 }
  ],

  // 5. CÁC KỲ THEO DÕI THEO BIỂU MẪU 04 (10 tháng + 4 quý)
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