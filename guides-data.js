window.GuidesData = {
  renderGuideHtml(tab) {
    if (tab === "file8") {
      return `
        <div class="guide-doc-box">
          <h4>📘 FILE 8: CÁCH TÍNH ĐIỂM VÀ VÍ DỤ MINH HỌA (TRƯỜNG THPT YÊN KHÁNH B)</h4>
          <p><b>1. Công thức chuẩn (Điều 10 &amp; 11 Nghị định 233/2026/NĐ-CP):</b><br/>
          • <code>KPI (%) = SL × 20% + CL × 65% + TĐ × 15%</code><br/>
          • <code>Điểm công việc = Điểm giao × KPI ÷ 100</code> (Làm tròn từng dòng đến 02 chữ số thập phân rồi cộng theo trục).<br/>
          • <b>Mức quy đổi:</b> Vượt yêu cầu: <b>100%</b> | Đạt yêu cầu: <b>90%</b> | Chưa đạt: <b>90% × tỷ lệ đáp ứng</b>.<br/>
          • <i>Lưu ý:</i> Sai sót kỹ thuật nhỏ sửa trước xác nhận vẫn chấm mức đạt (90%). Phải sửa nội dung chính nhưng được chấp nhận: CL ≤ 70%. Không có sản phẩm: 0 điểm.</p>

          <p><b>2. Ví dụ tính chi tiết — Mã PT4.304 (Bồi dưỡng HSG Vật lí 12, điểm giao 6,00):</b><br/>
          • Chỉ tiêu: 12 chuyên đề, 24 buổi, 06 khảo sát; Mục tiêu: ≥ 08/10 HS tiến bộ &amp; 01 giải.<br/>
          • Kết quả: 11/12 chuyên đề, 22/24 buổi (20 đúng hạn, 2 chậm), 05/06 khảo sát; 08/10 tiến bộ, đạt 02 giải Nhì + 01 Khuyến khích.<br/>
          • <b>SL (20%):</b> Bình quân (11/12 + 22/24 + 5/6)÷3 = 88,89% → <code>90% × 88,89% = 80,00%</code> (đóng góp 16,00%).<br/>
          • <b>CL (65%):</b> Đạt chuẩn, có giải → <b>90,00%</b> (đóng góp 58,50%).<br/>
          • <b>TĐ (15%):</b> 20/22 buổi đã làm đúng hạn → <code>90% × 20/22 = 81,82%</code> (đóng góp 12,27%).<br/>
          • <b>Tổng KPI:</b> 80×20% + 90×65% + (90×20/22)×15% = <b>86,77%</b> → Điểm đạt = 6,00 × 86,77% = <b>5,21 điểm</b>.</p>

          <table class="kpi-table" style="font-size:0.78rem;margin-top:6px">
            <thead><tr><th>STT</th><th>Mã</th><th>Điểm giao</th><th>Kết quả thực hiện</th><th>SL (%)</th><th>CL (%)</th><th>TĐ (%)</th><th>KPI (%)</th><th>Điểm đạt</th></tr></thead>
            <tbody>
              <tr><td>1</td><td>T1·PT4.102</td><td>6,00</td><td>28/28 KH (2 sửa nhỏ); 27/28 đúng hạn</td><td>90,00</td><td>90,00</td><td>86,79</td><td>89,52</td><td>5,37</td></tr>
              <tr><td>2</td><td>T1·PT4.103</td><td>19,00</td><td>210/210 tiết đúng lịch, đủ nội dung</td><td>90,00</td><td>90,00</td><td>90,00</td><td>90,00</td><td>17,10</td></tr>
              <tr><td>5</td><td>T2·PT4.203</td><td>4,00</td><td>12/12 lượt chấm; 11/12 đúng hạn</td><td>90,00</td><td>90,00</td><td>82,50</td><td>88,88</td><td>3,56</td></tr>
              <tr><td>6</td><td>T2·PT4.204</td><td>2,00</td><td>04/04 lần; 03 đủ nội dung; 03/04 đúng hạn</td><td>90,00</td><td>67,50</td><td>67,50</td><td>72,00</td><td>1,44</td></tr>
              <tr><td>7</td><td>T3·PT4.301</td><td>4,00</td><td>Chủ nhiệm đủ năm; lớp xếp thứ 10/20 (vượt 15/20)</td><td>90,00</td><td>100,00</td><td>90,00</td><td>96,50</td><td>3,86</td></tr>
              <tr><td>11</td><td>T5·PT4.501</td><td>3,00</td><td>01/01 giải pháp; lỗi giảm 17/20 điểm %</td><td>90,00</td><td>76,50</td><td>90,00</td><td>81,23</td><td>2,44</td></tr>
              <tr><td>12</td><td>T5·PT4.503(1)</td><td>2,00</td><td>Sửa công thức chính; 09/10 mốc đúng hạn</td><td>90,00</td><td>70,00</td><td>81,00</td><td>75,65</td><td>1,51</td></tr>
            </tbody>
          </table>
        </div>`;
    }
    if (tab === "qd195") {
      return `
        <div class="guide-doc-box">
          <h4>📜 QUYẾT ĐỊNH 195/QĐ-YKB &amp; XẾP LOẠI THEO NGHỊ ĐỊNH 233/2026/NĐ-CP</h4>
          <p>• <b>Cấu trúc 100 điểm:</b> Tiêu chí chung <b>30 điểm</b> (Nhóm 1: 10đ, Nhóm 2: 15đ, Nhóm 3: 5đ) + Kết quả nhiệm vụ <b>70 điểm</b> (6 trục: T1=25, T2=10, T3=10, T4=10, T5=8, T6=7).</p>
          <p>• <b>Tổng hợp năm (Biểu mẫu 04):</b><br/>
          - Quý I (Tháng 9, 10, 11) đánh giá gộp 3 tháng (nhân hệ số 3).<br/>
          - Sơ kết HK I = <code>(Quý I × 3 + Tháng 12) ÷ 4</code>.<br/>
          - Học kỳ II = <code>Tổng điểm tháng 1 đến tháng 6 ÷ 6</code>.<br/>
          - Cả năm = <code>(Quý I × 3 + Tháng 12 + Tháng 1..6) ÷ 10</code>.</p>
          <p>• <b>4 Điều kiện Hoàn thành xuất sắc nhiệm vụ (Khoản 6 Điều 23):</b> (1) Tổng ≥ 90đ &amp; Tiêu chí chung ≥ 27đ, A1 = 10đ; (2) Hoàn thành 100% mục tiêu trọng tâm (*); (3) ≥ 30% lượt việc vượt mục tiêu; (4) Không có quý không hoàn thành nhiệm vụ.</p>
        </div>`;
    }
    return `
      <div class="guide-doc-box">
        <h4>📄 MỞ FILE PDF HƯỚNG DẪN TRỰC TIẾP TỪ MÁY ĐỂ ĐỐI CHIẾU &amp; GÕ KPI</h4>
        <p class="muted">Chọn file PDF (ví dụ: <i>8. Vi du cach Tinh diem THPT Yen Khanh B.pdf</i> hoặc công văn QĐ 195) để hiển thị ngay ở nửa trên này trong khi bạn nhập liệu ở nửa dưới:</p>
        <div class="btn-group" style="margin:8px 0">
          <label class="btn btn-primary btn-sm btn-file">
            📂 Chọn file PDF từ máy tính
            <input type="file" accept="application/pdf" hidden onchange="ModalKPI.loadPdfIntoGuide(this)" />
          </label>
        </div>
        <div id="pdf-viewer-frame-wrap" style="height:260px;border:1px dashed #94a3b8;border-radius:8px;display:flex;align-items:center;justify-content:center;background:#f8fafc">
          <span class="muted">Chưa chọn file PDF. Hãy bấm nút "Chọn file PDF từ máy tính" ở trên.</span>
        </div>
      </div>`;
  }
};