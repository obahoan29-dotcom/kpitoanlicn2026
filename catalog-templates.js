window.CatalogTemplates = {
  // 1. MẪU TỔ PHÓ TOÁN - PHẠM CÔNG HOAN (FILE 1 - ĐẦY ĐỦ 21 ĐẦU VIỆC, 70 ĐIỂM)
  hoan_tp: [
    { axis: "T1", code: "TC1.01", isFocus: true, task: "Thực hiện nhiệm vụ chính của vị trí đang đảm nhiệm: giảng dạy môn Toán các lớp 11A, 11C, 11E, 10P và HĐTNHN lớp 11A, 11C", output: "Giờ dạy môn Toán, kế hoạch bài dạy, hồ sơ HĐTNHN", qtyUnit: "Đủ số tiết theo TKB cả năm (4 lớp Toán + HĐTNHN 11A, 11C; 17 tiết/tuần)", qualityProgress: "Đủ khối lượng, đúng vị trí và phân công; bảo đảm chất lượng giảng dạy | Theo lịch năm/quý", points: 8.5, storageNote: "Phân công chuyên môn, TKB, sổ đầu bài, giáo án" },
    { axis: "T1", code: "TC1.02", isFocus: true, task: "Kiểm tra, đánh giá học sinh các lớp được giao và đối chiếu kết quả phần việc cá nhân", output: "Kết quả đánh giá học sinh và hồ sơ nghiệp vụ đã đối chiếu", qtyUnit: "Đủ lượt kiểm tra thường xuyên, định kỳ theo quy định", qualityProgress: "Chính xác, đúng quy trình, có xác nhận | Theo lịch năm/quý", points: 8.5, storageNote: "Hồ sơ điểm, sổ theo dõi hoặc dữ liệu đối chiếu" },
    { axis: "T1", code: "BP.01", isFocus: true, task: "Thực hiện phần việc bồi dưỡng học sinh giỏi Toán lớp 11 theo phân công", output: "Chuyên đề, hồ sơ bồi dưỡng và kết quả đội tuyển HSG Toán 11", qtyUnit: "Đủ chuyên đề, số buổi bồi dưỡng và các đợt khảo sát theo kế hoạch", qualityProgress: "Đúng yêu cầu; tách riêng với phần việc giảng dạy chính khóa | Theo lịch năm/quý", points: 8.0, storageNote: "Phân công, giáo án chuyên đề, sổ buổi dạy, kết quả thi" },
    { axis: "T2", code: "TC2.02", isFocus: false, task: "Tham gia cùng Tổ trưởng đề xuất phân công chuyên môn và theo dõi phần việc được giao phụ trách", output: "Ý kiến đề xuất phân công và bảng theo dõi thực hiện", qtyUnit: "Theo quý/học kỳ theo phân công của Tổ trưởng", qualityProgress: "Đúng người, đúng nhiệm vụ, đúng thẩm quyền | Theo lịch năm/quý", points: 3.5, storageNote: "Phương án phân công, bảng theo dõi" },
    { axis: "T2", code: "TC2.03", isFocus: false, task: "Theo dõi tiến độ thực hiện chương trình của khối/nhóm được phân công và đề xuất điều chỉnh", output: "Kết quả theo dõi, đề xuất điều chỉnh tiến độ", qtyUnit: "Theo tháng/quý và sau mỗi đợt kiểm tra", qualityProgress: "Có căn cứ số liệu, báo cáo đúng hạn | Theo lịch năm/quý", points: 3.5, storageNote: "Kế hoạch, dữ liệu tiến độ" },
    { axis: "T2", code: "BP.02", isFocus: false, task: "Phối hợp chuẩn bị điều kiện phục vụ sinh hoạt tổ, kiểm tra, hội thi theo phân công", output: "Lịch phục vụ, hồ sơ bàn giao hoặc xác nhận điều kiện", qtyUnit: "Theo quý/học kỳ và các đợt kiểm tra của tổ", qualityProgress: "Đúng lịch, đủ điều kiện, an toàn | Theo lịch năm/quý", points: 3.0, storageNote: "Lịch, biên bản, xác nhận" },
    { axis: "T3", code: "TC3.01", isFocus: false, task: "Tham gia thống nhất yêu cầu chuyên môn, PPCT, tiêu chí chấm kiểm tra của tổ Toán", output: "Nội dung thống nhất và tài liệu hướng dẫn phần việc phụ trách", qtyUnit: "Theo đợt/quý theo kế hoạch sinh hoạt tổ", qualityProgress: "Đúng quy định chương trình và chức năng tổ | Theo lịch năm/quý", points: 2.5, storageNote: "Biên bản họp tổ, tài liệu hướng dẫn" },
    { axis: "T3", code: "TC3.02", isFocus: false, task: "Rà soát công cụ đánh giá (ma trận, đặc tả, đề kiểm tra) hoặc biểu mẫu nghiệp vụ được giao", output: "Ma trận, đề kiểm tra hoặc biểu mẫu đã đối chiếu, phản biện", qtyUnit: "Theo các đợt kiểm tra định kỳ/khảo sát theo phân công", qualityProgress: "Đúng yêu cầu cần đạt, khách quan, bảo mật | Theo lịch năm/quý", points: 2.5, storageNote: "Hồ sơ rà soát, biên bản góp ý đề" },
    { axis: "T3", code: "TC3.04", isFocus: false, task: "Theo dõi và hỗ trợ thành viên tổ thực hiện quy định chuyên môn, hồ sơ theo phân công", output: "Kết quả theo dõi, hướng dẫn và xử lý", qtyUnit: "Định kỳ hằng quý theo phân công phụ trách", qualityProgress: "Đúng trách nhiệm, có xác nhận kết quả | Theo lịch năm/quý", points: 2.5, storageNote: "Hồ sơ theo dõi, xác nhận" },
    { axis: "T3", code: "BP.03", isFocus: false, task: "Phối hợp kiểm tra hồ sơ chuyên môn, sổ điểm, giáo án của thành viên thuộc tổ", output: "Phiếu kiểm tra hồ sơ và kết quả theo dõi khắc phục", qtyUnit: "Theo đợt/quý theo kế hoạch kiểm tra nội bộ của tổ", qualityProgress: "Có căn cứ, đúng phạm vi, bảo mật | Theo lịch năm/quý", points: 2.5, storageNote: "Phiếu kiểm tra, báo cáo" },
    { axis: "T4", code: "TC4.01", isFocus: false, task: "Chuẩn bị, điều hành nội dung sinh hoạt chuyên môn hoặc chuyên đề khi được Tổ trưởng giao", output: "Nội dung chuẩn bị, kết luận sinh hoạt và phần việc tiếp theo", qtyUnit: "Theo kế hoạch sinh hoạt tổ cả năm học", qualityProgress: "Đúng chế độ sinh hoạt và có kết quả cụ thể | Theo lịch năm/quý", points: 3.5, storageNote: "Lịch, tài liệu, biên bản sinh hoạt" },
    { axis: "T4", code: "TC4.02", isFocus: false, task: "Tổ chức hoặc tham gia bồi dưỡng, dự giờ, hỗ trợ chuyên môn cho thành viên tổ", output: "Tài liệu hỗ trợ, phiếu dự giờ và sản phẩm vận dụng", qtyUnit: "Định kỳ hằng quý theo kế hoạch bồi dưỡng của tổ", qualityProgress: "Phù hợp nhu cầu chuyên môn và có xác nhận | Theo lịch năm/quý", points: 3.5, storageNote: "Kế hoạch, tài liệu, phiếu dự giờ" },
    { axis: "T4", code: "BP.04", isFocus: false, task: "Theo dõi phần việc được phân công (hồ sơ, bồi dưỡng HSG, HĐTNHN) và hỗ trợ thành viên", output: "Bảng theo dõi và kết quả hỗ trợ", qtyUnit: "Định kỳ hằng quý trong năm học", qualityProgress: "Đúng phạm vi, có kết quả cụ thể | Theo lịch năm/quý", points: 3.0, storageNote: "Bảng phân công, xác nhận" },
    { axis: "T5", code: "TC5.01", isFocus: false, task: "Xây dựng học liệu, chuyên đề bồi dưỡng HSG hoặc biểu mẫu dùng chung của tổ Toán", output: "Học liệu, chuyên đề hoặc biểu mẫu đã sử dụng", qtyUnit: "Theo quý/học kỳ theo phân công của tổ", qualityProgress: "Phù hợp chức năng, chính xác, dễ sử dụng | Theo lịch năm/quý", points: 2.0, storageNote: "Học liệu, biểu mẫu, xác nhận sử dụng" },
    { axis: "T5", code: "TC5.02", isFocus: false, task: "Áp dụng biện pháp cải tiến phương pháp dạy học/bồi dưỡng HSG hoặc công việc của tổ", output: "Kết quả áp dụng và nội dung rút kinh nghiệm", qtyUnit: "01 biện pháp cải tiến theo mốc kế hoạch năm học", qualityProgress: "Có căn cứ đối chiếu trước và sau khi áp dụng | Theo lịch năm/quý", points: 2.0, storageNote: "Minh chứng áp dụng, biên bản" },
    { axis: "T5", code: "TC5.03", isFocus: false, task: "Ứng dụng công nghệ số trong dạy học Toán, quản lý điểm và công việc điều hành tổ", output: "Công cụ số, dữ liệu hoặc quy trình đã sử dụng", qtyUnit: "Thực hiện theo các mốc kế hoạch chuyển đổi số của tổ/trường", qualityProgress: "Đúng phân quyền, bảo mật, có hiệu quả | Theo lịch năm/quý", points: 2.0, storageNote: "Công cụ, nhật ký sử dụng, xác nhận" },
    { axis: "T5", code: "BP.05", isFocus: false, task: "Phối hợp rà soát và hoàn thiện quy trình nghiệp vụ của tổ theo phân công", output: "Quy trình hoặc biểu mẫu góp ý, hoàn thiện và áp dụng", qtyUnit: "Theo sản phẩm/đợt rà soát của tổ", qualityProgress: "Rõ trách nhiệm và tiến độ xử lý | Theo lịch năm/quý", points: 2.0, storageNote: "Quy trình, kết quả áp dụng" },
    { axis: "T6", code: "TC6.02", isFocus: false, task: "Thực hiện chế độ báo cáo phần việc phụ trách và phối hợp quản lý hồ sơ hoạt động tổ", output: "Báo cáo định kỳ và danh mục hồ sơ lưu trữ", qtyUnit: "Đầy đủ theo tháng/quý đúng hạn của tổ", qualityProgress: "Đầy đủ, đúng thời hạn, tra cứu được | Theo lịch năm/quý", points: 2.0, storageNote: "Báo cáo, danh mục hồ sơ" },
    { axis: "T6", code: "TC6.03", isFocus: false, task: "Phối hợp tổ chức kiểm tra, thi, tuyển sinh hoặc các nhiệm vụ chung của trường/tổ", output: "Hồ sơ, kết quả phần việc phối hợp", qtyUnit: "Theo các đợt kiểm tra, kỳ thi chung", qualityProgress: "Đúng phân công, quy trình và thời hạn | Theo lịch năm/quý", points: 2.0, storageNote: "Kế hoạch, biên bản, xác nhận" },
    { axis: "T6", code: "TC6.04", isFocus: false, task: "Thực hiện nhiệm vụ phát sinh đột xuất được Tổ trưởng/Ban Giám hiệu giao", output: "Sản phẩm, kết quả theo yêu cầu nhiệm vụ", qtyUnit: "Hoàn thành 100% nhiệm vụ phát sinh được giao", qualityProgress: "Đúng phạm vi và thời hạn | Theo lịch năm/quý", points: 1.5, storageNote: "Phiếu giao việc, sản phẩm" },
    { axis: "T6", code: "BP.06", isFocus: false, task: "Phối hợp với Tổ trưởng, lãnh đạo nhà trường và bộ phận liên quan thực hiện nhiệm vụ chung", output: "Ý kiến, báo cáo hoặc kết quả phối hợp", qtyUnit: "Theo đợt/quý công tác", qualityProgress: "Đúng đầu mối, có kết quả xác nhận | Theo lịch năm/quý", points: 1.5, storageNote: "Văn bản, biên bản, báo cáo" }
  ],

  // 2. MẪU GIÁO VIÊN THPT BẬC 4 (FILE 7 - NGUYỄN VĂN A, 15 ĐẦU VIỆC, 70 ĐIỂM)
  gv_bac4: [
    { axis: "T1", code: "PT4.102", isFocus: true, task: "Chuẩn bị kế hoạch bài dạy, học liệu và thiết bị.", output: "Kế hoạch bài dạy và học liệu dùng trong các lớp được giao.", qtyUnit: "28 kế hoạch theo bài/chủ đề (16 khối 10, 12 khối 12)", qualityProgress: "Bám yêu cầu cần đạt, có điều chỉnh theo lớp; chuẩn bị trước mốc dạy", points: 6.0, storageNote: "Kế hoạch bài dạy, học liệu, lịch thực hiện" },
    { axis: "T1", code: "PT4.103", isFocus: true, task: "Dạy học và quản lý học sinh trong tiết học.", output: "Tiết dạy, nội dung đã thực hiện và ghi nhận kết quả học tập.", qtyUnit: "210 tiết theo thời khóa biểu: mỗi lớp 70 tiết", qualityProgress: "Đủ nội dung theo kế hoạch; bảo đảm an toàn thực hành", points: 19.0, storageNote: "Thời khóa biểu, sổ đầu bài, hồ sơ dạy học" },
    { axis: "T2", code: "PT4.201", isFocus: false, task: "Xây dựng công cụ kiểm tra, đánh giá định kỳ.", output: "Ma trận, đặc tả, đề, đáp án và hướng dẫn chấm.", qtyUnit: "08 bộ công cụ (04 bộ khối 10, 04 bộ khối 12)", qualityProgress: "Đáp ứng yêu cầu cần đạt, được rà soát và bảo mật", points: 2.0, storageNote: "Bộ đề, ma trận, đặc tả và xác nhận duyệt" },
    { axis: "T2", code: "PT4.202", isFocus: false, task: "Tổ chức kiểm tra, đánh giá học sinh theo kế hoạch.", output: "Các lượt đánh giá và hồ sơ thực hiện.", qtyUnit: "12 lượt đánh giá định kỳ, 04 lượt/lớp", qualityProgress: "Đúng đối tượng, hình thức và quy trình; khách quan", points: 2.0, storageNote: "Lịch kiểm tra, bài làm hoặc biên bản" },
    { axis: "T2", code: "PT4.203", isFocus: false, task: "Chấm, nhận xét và cập nhật kết quả đánh giá.", output: "Bài đã chấm, nhận xét và dữ liệu điểm.", qtyUnit: "Chấm và cập nhật đủ kết quả của 12 lượt", qualityProgress: "Chấm chính xác; nhận xét phù hợp; hoàn thành đúng hạn", points: 4.0, storageNote: "Bài chấm, sổ theo dõi và dữ liệu nhập điểm" },
    { axis: "T2", code: "PT4.204", isFocus: false, task: "Phân tích kết quả và điều chỉnh dạy học.", output: "Nội dung phân tích và điều chỉnh ghi trong hồ sơ.", qtyUnit: "04 lần: mỗi khối 01 lần sau mỗi học kỳ", qualityProgress: "Có dữ liệu, chỉ ra nội dung chưa đạt và biện pháp điều chỉnh", points: 2.0, storageNote: "Dữ liệu kết quả, biên bản tổ hoặc KHBD" },
    { axis: "T3", code: "PT4.301", isFocus: false, task: "Chủ nhiệm lớp và phối hợp gia đình.", output: "Hồ sơ chủ nhiệm, kết quả hỗ trợ và theo dõi lớp.", qtyUnit: "01 nhiệm vụ chủ nhiệm cả năm; lớp trong top 15/20", qualityProgress: "Hồ sơ, theo dõi và hỗ trợ học sinh đầy đủ", points: 4.0, storageNote: "Phân công, sổ chủ nhiệm, bảng xếp hạng" },
    { axis: "T3", code: "PT4.304", isFocus: false, task: "Phụ trách bồi dưỡng đội tuyển học sinh giỏi.", output: "Chuyên đề, buổi bồi dưỡng, bài khảo sát và kết quả đội tuyển.", qtyUnit: "12 chuyên đề, 24 buổi, 06 khảo sát; ít nhất 08/10 HS tiến bộ, 01 giải", qualityProgress: "Chuyên đề và khảo sát đạt yêu cầu; có xác nhận kết quả thi", points: 6.0, storageNote: "Phân công, lịch, học liệu, bài khảo sát" },
    { axis: "T4", code: "PT4.402", isFocus: false, task: "Chủ trì chuyên đề đổi mới dạy học khi được giao.", output: "Chuyên đề, bài dạy minh họa và kết quả sinh hoạt tổ.", qtyUnit: "01 chuyên đề cấp trường đúng mốc; 04 nội dung trao đổi", qualityProgress: "Có minh họa, góp ý và hoàn thiện sau sinh hoạt", points: 6.0, storageNote: "Phân công, kế hoạch, tài liệu, biên bản SH" },
    { axis: "T4", code: "PT4.401", isFocus: false, task: "Bồi dưỡng, tự bồi dưỡng và vận dụng vào dạy học.", output: "Kết quả bồi dưỡng và bài dạy hoặc chuyên đề đã vận dụng.", qtyUnit: "02 nội dung bồi dưỡng, vận dụng vào 02 bài dạy/chuyên đề", qualityProgress: "Phù hợp nhiệm vụ; có nhận xét về kết quả vận dụng", points: 4.0, storageNote: "Hồ sơ bồi dưỡng, bài dạy, nhận xét tổ" },
    { axis: "T5", code: "PT4.501", isFocus: false, task: "Thử nghiệm giải pháp giảm lỗi khi giải bài tập.", output: "Giải pháp đã áp dụng và kết quả trước, sau.", qtyUnit: "01 giải pháp; tỷ lệ lỗi giảm ít nhất 20 điểm phần trăm", qualityProgress: "Số liệu so sánh được; ghi rõ kết quả và hạn chế", points: 3.0, storageNote: "Bảng theo dõi lỗi, dữ liệu trước-sau" },
    { axis: "T5", code: "PT4.503 (1)", isFocus: false, task: "Áp dụng công cụ số hỗ trợ nhận xét bài tập.", output: "Bảng tính phản hồi được áp dụng và kiểm tra.", qtyUnit: "01 công cụ; 10 mốc phản hồi; >=32/40 HS sửa lỗi", qualityProgress: "Kiểm tra công thức trước khi dùng; bảo vệ dữ liệu HS", points: 2.0, storageNote: "Bảng tính, nhật ký phản hồi" },
    { axis: "T5", code: "PT4.503 (2)", isFocus: false, task: "Xây dựng ngân hàng câu hỏi, bài tập dùng chung.", output: "Kho câu hỏi, bài tập số có đáp án và phân loại.", qtyUnit: "120 câu/bài tập; thực hiện 10 mốc biên soạn, rà soát", qualityProgress: "Xác nhận chính xác, dễ tra cứu; tách sản phẩm với T2", points: 3.0, storageNote: "Ngân hàng câu hỏi, nhật ký, xác nhận" },
    { axis: "T6", code: "PT4.601", isFocus: false, task: "Tham gia đợt kiểm tra, khảo sát chung của trường.", output: "Phần việc được giao trong các đợt kiểm tra chung.", qtyUnit: "02 đợt theo lịch trường; 12 lượt đánh giá tại các lớp", qualityProgress: "Hoàn thành đúng phần việc, an toàn và bảo mật", points: 3.0, storageNote: "Văn bản phân công, biên bản, xác nhận" },
    { axis: "T6", code: "PT4.603", isFocus: false, task: "Phối hợp rà soát thiết bị thực hành theo phân công.", output: "Ghi nhận hiện trạng và đề xuất xử lý trên hồ sơ thiết bị.", qtyUnit: "02 lần rà soát (mỗi học kỳ 01 lần)", qualityProgress: "Phản ánh đúng hiện trạng, chỉ rõ thiết bị cần xử lý", points: 4.0, storageNote: "Phân công, danh mục thiết bị, biên bản" }
  ],

  // Helper tạo nhanh mẫu từ Phụ lục 1, 2, 4 (rút gọn chuẩn QĐ 195 để chọn nhanh và tùy biến)
  buildFromRaw(rows) {
    return rows.map(r => ({
      axis: r[0], code: r[1], isFocus: r[0] === "T1",
      task: r[2], output: r[3], qtyUnit: r[4],
      qualityProgress: r[5], points: r[6], storageNote: r[7]
    }));
  },

  getTemplate(key) {
    if (this[key] && Array.isArray(this[key])) {
      return JSON.parse(JSON.stringify(this[key]));
    }
    const sets = {
      ht_vcql01: this.buildFromRaw([
        ["T1","QL1.01","Xây dựng, tổ chức thực hiện kế hoạch phát triển và nhiệm vụ năm","Kế hoạch phát triển, chỉ tiêu và báo cáo kết quả","Kế hoạch/năm-quý","Khả thi, đúng thẩm quyền, bám nhiệm vụ cấp trên",8.5,"Kế hoạch, nghị quyết, báo cáo tiến độ"],
        ["T1","QL1.02","Xây dựng, ban hành/rà soát quy chế tổ chức và hoạt động, quy trình nội bộ","Quy chế/quy trình được ban hành, cập nhật","Văn bản/khi phát sinh","Đúng pháp luật, rõ trách nhiệm-thẩm quyền",8.5,"Quyết định, quy chế, quy trình"],
        ["T1","QL1.03","Bố trí viên chức theo vị trí việc làm được phê duyệt","Phương án bố trí, phân công và hồ sơ theo dõi","Đợt/năm-quý","Rõ người, rõ việc, rõ thời hạn; phù hợp VTVL",8.0,"Danh mục VTVL, phương án phân công"],
        ["T2","QL2.01","Tổ chức kế hoạch giáo dục nhà trường; thực hiện nhiệm vụ dạy học","Kế hoạch giáo dục, kết quả thực hiện","Năm/quý","Đúng chương trình, phân công và chế độ làm việc",3.5,"Kế hoạch, báo cáo, TKB"],
        ["T2","QL2.04","Quản lý kiểm tra, đánh giá, thi, tuyển sinh và kết quả người học","Kế hoạch/quy trình; kết quả kỳ thi/đánh giá","Đợt","Đúng quy chế, khách quan, bảo mật, chính xác",3.5,"Quyết định, biên bản, dữ liệu kết quả"],
        ["T2","QL2.05","Bảo đảm chất lượng, tự đánh giá/kiểm định và cải tiến","Báo cáo tự đánh giá, kế hoạch cải tiến","Năm/quý","Dữ liệu tin cậy; xác định đúng vấn đề",3.0,"Báo cáo, minh chứng, biên bản"],
        ["T3","QL3.01","Tổ chức hoặc tham mưu tuyển dụng, hợp đồng và bố trí viên chức","Hồ sơ tuyển dụng, hợp đồng hoặc hồ sơ trình","Đợt","Đúng VTVL, tiêu chuẩn, thẩm quyền và quy trình",2.5,"Hồ sơ, quyết định, hợp đồng"],
        ["T3","QL3.02","Đánh giá, xếp loại; đào tạo-bồi dưỡng; phát triển đội ngũ","Kế hoạch phát triển đội ngũ; hồ sơ đánh giá","Quý/năm","Gắn nhiệm vụ-sản phẩm; công bằng, có minh chứng",2.5,"Phiếu đánh giá, kế hoạch, quyết định"],
        ["T3","QL3.03","Tổ chức sinh hoạt, điều hành, kiểm tra việc thực hiện nhiệm vụ bộ phận","Biên bản/phiếu theo dõi; kết quả xử lý tồn đọng","Tháng/quý","Phát hiện và xử lý kịp thời",2.5,"Biên bản, giao việc, báo cáo"],
        ["T3","QL3.04","Thực hiện chế độ, chính sách, thi đua-khen thưởng, kỷ luật","Hồ sơ/quyết định/kết quả giải quyết","Đợt","Đúng đối tượng, quy trình, thời hạn",2.5,"Hồ sơ, quyết định, thông báo"],
        ["T4","QL4.01","Lập, điều hành và công khai tài chính; quản lý nguồn thu-chi","Dự toán/quyết toán/báo cáo công khai","Quý/năm","Đúng chế độ, tiết kiệm, minh bạch; số liệu khớp",2.5,"Dự toán, sổ sách, báo cáo"],
        ["T4","QL4.02","Quản lý tài sản, mua sắm, cơ sở vật chất, thiết bị","Kế hoạch mua sắm/bảo trì; biên bản kiểm kê","Quý/năm","Đúng quy định, an toàn, hiệu quả",2.5,"Hồ sơ mua sắm, kiểm kê, nhật ký"],
        ["T4","QL4.03","Bảo đảm an toàn trường học, an ninh, PCCC, y tế, phòng ngừa rủi ro","Kế hoạch/phương án/diễn tập/biên bản xử lý","Đợt/quý","Nhận diện rủi ro, ứng phó kịp thời",2.5,"Kế hoạch, biên bản, nhật ký"],
        ["T4","QL4.04","Quản trị dữ liệu, công khai, bảo mật, trách nhiệm giải trình","Bộ dữ liệu/báo cáo công khai/phiếu giải trình","Quý/năm","Chính xác, đúng hạn, bảo mật; truy xuất được",2.5,"CSDL, báo cáo, nhật ký hệ thống"],
        ["T5","QL5.01","Xây dựng và triển khai kế hoạch chuyển đổi số, quản trị dữ liệu","Kế hoạch số hóa; quy trình số; kho dữ liệu","Quý/năm","Giảm thao tác, tăng khả năng theo dõi",4.0,"Kế hoạch, sản phẩm số, số liệu sử dụng"],
        ["T5","QL5.02","Tổ chức áp dụng giải pháp số, cải tiến quy trình theo nhiệm vụ","Quy trình, công cụ đã sử dụng; kết quả đối chiếu","Thí điểm/quý","Có kết quả kiểm chứng, bảo mật và đúng thẩm quyền",4.0,"Công cụ, nhật ký sử dụng, báo cáo"],
        ["T6","QL6.01","Tổ chức kiểm tra nội bộ, theo dõi kết luận và khắc phục","Kế hoạch/biên bản/kết luận/báo cáo khắc phục","Quý/đợt","Kiểm tra đúng trọng tâm; khắc phục được xác nhận",2.0,"Kế hoạch, biên bản, báo cáo"],
        ["T6","QL6.02","Phối hợp với cơ quan, gia đình và lực lượng giáo dục theo chức năng","Kế hoạch, biên bản và kết quả phối hợp","Đợt/quý","Đúng thẩm quyền, có kết quả cụ thể",2.0,"Văn bản, biên bản, hợp đồng"],
        ["T6","QL6.03","Thực hiện chế độ báo cáo, truyền thông, xử lý phản ánh","Báo cáo/thông tin chính thức/kết quả xử lý","Tháng/quý/đột xuất","Đúng hạn, chính xác, thống nhất",1.5,"Báo cáo, thông báo, hồ sơ xử lý"],
        ["T6","QL6.04","Thực hiện nhiệm vụ đột xuất/cấp trên giao ngoài kế hoạch","Sản phẩm/kết quả theo giao việc","Nhiệm vụ","Đúng mục tiêu, thẩm quyền, thời hạn",1.5,"Văn bản giao việc, sản phẩm, xác nhận"]
      ]),
      pht_vcql02: this.buildFromRaw([
        ["T1","QL1.01","Tham mưu kế hoạch phát triển và chỉ tiêu lĩnh vực phụ trách","Dự thảo, đề xuất chỉ tiêu và báo cáo tiến độ","Kế hoạch/năm-quý","Khả thi, đúng thẩm quyền",8.5,"Kế hoạch, quyết định, báo cáo tiến độ"],
        ["T1","QL1.03","Rà soát, đề xuất bố trí nhân sự theo vị trí việc làm được duyệt","Phương án đề xuất bố trí, phân công","Đợt/năm-quý","Rõ người, rõ việc, rõ thời hạn",8.5,"Danh mục VTVL, phương án phân công"],
        ["T1","QL1.04","Lập và điều hành kế hoạch lĩnh vực/đơn vị phụ trách","Kế hoạch lĩnh vực và báo cáo thực hiện","Quý/học kỳ","Bám mục tiêu chung, kiểm soát tiến độ",8.0,"Kế hoạch, báo cáo, dữ liệu theo dõi"],
        ["T2","QL2.01","Điều hành kế hoạch giáo dục theo phân công; thực hiện nhiệm vụ dạy học","Kết quả lĩnh vực phụ trách; minh chứng dạy học","Năm/quý","Đúng chương trình, phân công và chế độ",3.5,"Kế hoạch, báo cáo, TKB"],
        ["T2","QL2.04","Tổ chức kiểm tra, đánh giá, thi hoặc tuyển sinh theo phân công","Hồ sơ, dữ liệu và kết quả phần việc phụ trách","Đợt","Đúng quy chế, khách quan, bảo mật",3.5,"Quyết định, biên bản, dữ liệu kết quả"],
        ["T2","QL2.05","Bảo đảm chất lượng, tự đánh giá/kiểm định và cải tiến","Báo cáo tự đánh giá, kế hoạch cải tiến","Năm/quý","Dữ liệu tin cậy; cải tiến có kết quả",3.0,"Báo cáo, minh chứng, biên bản"],
        ["T3","QL3.02","Theo dõi, nhận xét viên chức và tổ chức bồi dưỡng lĩnh vực phụ trách","Phiếu nhận xét, kết quả bồi dưỡng, đề xuất","Quý/năm","Gắn nhiệm vụ-sản phẩm; công bằng",5.0,"Phiếu nhận xét, kế hoạch, minh chứng"],
        ["T3","QL3.03","Tổ chức sinh hoạt, điều hành, kiểm tra việc thực hiện nhiệm vụ bộ phận","Biên bản/phiếu theo dõi; kết quả xử lý tồn đọng","Tháng/quý","Phát hiện và xử lý kịp thời",5.0,"Biên bản, giao việc, báo cáo"],
        ["T4","QL4.01","Tham mưu và theo dõi công việc tài chính được giao","Hồ sơ tham mưu, kết quả theo dõi","Quý/năm","Đúng phạm vi phân công, thẩm quyền",2.5,"Hồ sơ trình, dữ liệu đối chiếu"],
        ["T4","QL4.02","Theo dõi tài sản, cơ sở vật chất và thiết bị theo phân công","Kết quả kiểm tra, hồ sơ đề xuất hoặc bàn giao","Quý/năm","Đúng quy định, an toàn, hiệu quả",2.5,"Hồ sơ mua sắm, kiểm kê, nhật ký"],
        ["T4","QL4.03","Bảo đảm an toàn trường học, an ninh, PCCC, y tế, phòng ngừa rủi ro","Kế hoạch/phương án/diễn tập/biên bản xử lý","Đợt/quý","Nhận diện rủi ro, ứng phó kịp thời",2.5,"Kế hoạch, biên bản, nhật ký"],
        ["T4","QL4.04","Quản trị dữ liệu, công khai, bảo mật, trách nhiệm giải trình","Bộ dữ liệu/báo cáo công khai/phiếu giải trình","Quý/năm","Chính xác, đúng hạn, bảo mật",2.5,"CSDL, báo cáo, nhật ký hệ thống"],
        ["T5","QL5.01","Xây dựng và triển khai kế hoạch chuyển đổi số, quản trị dữ liệu","Kế hoạch số hóa; quy trình số; kho dữ liệu","Quý/năm","Giảm thao tác, tăng khả năng theo dõi",4.0,"Kế hoạch, sản phẩm số, số liệu sử dụng"],
        ["T5","QL5.02","Triển khai giải pháp số hoặc cải tiến quy trình trong phạm vi phụ trách","Quy trình, công cụ đã sử dụng; kết quả đối chiếu","Thí điểm/quý","Có kết quả kiểm chứng, bảo mật",4.0,"Công cụ, nhật ký sử dụng, báo cáo"],
        ["T6","QL6.01","Tổ chức kiểm tra nội bộ, theo dõi kết luận và khắc phục","Kế hoạch/biên bản/kết luận/báo cáo khắc phục","Quý/đợt","Kiểm tra đúng trọng tâm",2.0,"Kế hoạch, biên bản, báo cáo"],
        ["T6","QL6.02","Phối hợp với cơ quan, gia đình và lực lượng giáo dục theo chức năng","Kế hoạch, biên bản và kết quả phối hợp","Đợt/quý","Đúng thẩm quyền, có kết quả cụ thể",2.0,"Văn bản, biên bản, hợp đồng"],
        ["T6","QL6.03","Thực hiện chế độ báo cáo, truyền thông, xử lý phản ánh","Báo cáo/thông tin chính thức/kết quả xử lý","Tháng/quý/đột xuất","Đúng hạn, chính xác, thống nhất",1.5,"Báo cáo, thông báo, hồ sơ xử lý"],
        ["T6","QL6.04","Thực hiện nhiệm vụ đột xuất/cấp trên giao ngoài kế hoạch","Sản phẩm/kết quả theo giao việc","Nhiệm vụ","Đúng mục tiêu, thẩm quyền, thời hạn",1.5,"Văn bản giao việc, sản phẩm, xác nhận"]
      ]),
      tt_vcql03: this.buildFromRaw([
        ["T1","TC1.01","Thực hiện nhiệm vụ chính của vị trí đang đảm nhiệm","Giờ dạy, sản phẩm chuyên môn hoặc hồ sơ nghiệp vụ","Theo kỳ","Đủ khối lượng, đúng vị trí và phân công",8.5,"Phân công, sổ theo dõi, sản phẩm"],
        ["T1","TC1.02","Kiểm tra, đánh giá hoặc đối chiếu kết quả phần việc cá nhân","Kết quả đánh giá người học hoặc hồ sơ đã đối chiếu","Theo kỳ","Chính xác, đúng quy trình, có xác nhận",8.5,"Hồ sơ, sổ hoặc dữ liệu đối chiếu"],
        ["T1","BP.01","Thực hiện phần việc hỗ trợ, phục vụ theo vị trí đang đảm nhiệm","Kết quả hỗ trợ người học hoặc phục vụ hoạt động đơn vị","Theo kỳ","Đúng yêu cầu; tách với phần việc đã chấm",8.0,"Phiếu giao việc, sản phẩm"],
        ["T2","TC2.01","Xây dựng kế hoạch hoạt động của tổ; tham gia kế hoạch nhà trường","Kế hoạch tổ và ý kiến tham gia","Tháng/quý","Rõ nhiệm vụ, mốc, phù hợp chức năng tổ",2.0,"Kế hoạch, ý kiến góp ý"],
        ["T2","TC2.02","Đề xuất phân công; điều phối nhiệm vụ theo phương án được duyệt","Phương án đề xuất và bảng theo dõi thực hiện","Quý","Đúng người, đúng nhiệm vụ, đúng thẩm quyền",2.0,"Phân công, bảng theo dõi"],
        ["T2","TC2.03","Theo dõi tiến độ và đề xuất điều chỉnh kế hoạch","Kết quả theo dõi, đề xuất điều chỉnh","Tháng/quý","Có căn cứ, báo cáo đúng hạn",2.0,"Kế hoạch, dữ liệu tiến độ"],
        ["T2","TC2.04","Đề xuất học liệu hoặc điều kiện phục vụ theo chức năng tổ","Danh mục học liệu hoặc đề xuất điều kiện làm việc","Đợt","Đúng nhu cầu, quy định và phân công",2.0,"Danh mục, hồ sơ đề xuất"],
        ["T2","BP.02","Tổ chức điều kiện phục vụ theo kế hoạch của tổ","Lịch phục vụ, hồ sơ bàn giao hoặc xác nhận","Quý/học kỳ","Đúng lịch, đủ điều kiện, an toàn",2.0,"Lịch, biên bản, xác nhận"],
        ["T3","TC3.01","Thống nhất yêu cầu chuyên môn hoặc nghiệp vụ của tổ","Nội dung thống nhất và tài liệu hướng dẫn","Đợt/quý","Đúng quy định và chức năng tổ",2.0,"Biên bản, tài liệu hướng dẫn"],
        ["T3","TC3.02","Rà soát công cụ đánh giá hoặc biểu mẫu nghiệp vụ","Ma trận, đề kiểm tra hoặc biểu mẫu đã đối chiếu","Đợt","Đúng yêu cầu, khách quan, bảo mật",2.0,"Hồ sơ rà soát, biểu mẫu"],
        ["T3","TC3.03","Phân tích kết quả công việc và đề xuất cải tiến","Báo cáo phân tích, đề xuất xử lý","Quý/học kỳ","Đúng số liệu, rõ nguyên nhân và biện pháp",2.0,"Báo cáo, dữ liệu nguồn"],
        ["T3","TC3.04","Theo dõi và hỗ trợ thành viên thực hiện quy định nghiệp vụ","Kết quả theo dõi, hướng dẫn và xử lý","Quý","Đúng trách nhiệm, có xác nhận kết quả",2.0,"Hồ sơ theo dõi, xác nhận"],
        ["T3","BP.03","Kiểm tra hồ sơ, chất lượng phần việc thuộc tổ","Phiếu kiểm tra, kết quả khắc phục","Đợt/quý","Có căn cứ, đúng phạm vi, bảo mật",2.0,"Phiếu kiểm tra, báo cáo"],
        ["T4","TC4.01","Tổ chức sinh hoạt tổ theo quy định và kế hoạch","Nội dung, kết luận sinh hoạt, phần việc tiếp theo","Theo kế hoạch","Đúng chế độ sinh hoạt và có kết quả",2.5,"Lịch, biên bản sinh hoạt"],
        ["T4","TC4.02","Tổ chức hoặc tham gia bồi dưỡng, hỗ trợ thành viên","Tài liệu, nội dung hỗ trợ và sản phẩm vận dụng","Quý","Phù hợp nhu cầu và có xác nhận",2.5,"Kế hoạch, tài liệu, sản phẩm"],
        ["T4","TC4.03","Tham gia nhận xét, đánh giá thành viên theo phân công","Ý kiến nhận xét, minh chứng đối chiếu","Đợt","Khách quan, đúng thẩm quyền, bảo mật",2.5,"Phiếu nhận xét, biên bản"],
        ["T4","BP.04","Theo dõi việc thực hiện phân công và hỗ trợ thành viên","Bảng theo dõi, kết quả hỗ trợ","Quý","Đúng phạm vi, có kết quả cụ thể",2.5,"Bảng phân công, xác nhận"],
        ["T5","TC5.01","Xây dựng học liệu hoặc biểu mẫu dùng chung của tổ","Học liệu, biểu mẫu hoặc dữ liệu đã sử dụng","Quý/học kỳ","Phù hợp chức năng, dễ sử dụng",2.0,"Học liệu, biểu mẫu, xác nhận"],
        ["T5","TC5.02","Áp dụng biện pháp cải tiến công việc của tổ","Kết quả áp dụng, nội dung rút kinh nghiệm","Theo mốc","Có căn cứ đối chiếu trước và sau",1.5,"Minh chứng, biên bản"],
        ["T5","TC5.03","Ứng dụng công nghệ số trong công việc của tổ","Công cụ, dữ liệu hoặc quy trình đã sử dụng","Theo mốc","Đúng phân quyền, bảo mật, có hiệu quả",1.5,"Công cụ, nhật ký, xác nhận"],
        ["T5","TC5.04","Phối hợp nghiên cứu chuyên môn hoặc cải tiến nghiệp vụ","Tài liệu, sản phẩm hoặc kết quả thử nghiệm","Theo kế hoạch","Theo nhiệm vụ được giao, có kết quả",1.5,"Đề xuất, hồ sơ áp dụng"],
        ["T5","BP.05","Rà soát và hoàn thiện quy trình nghiệp vụ của tổ","Quy trình hoặc biểu mẫu được sử dụng","Sản phẩm","Rõ trách nhiệm và tiến độ xử lý",1.5,"Quy trình, kết quả áp dụng"],
        ["T6","TC6.01","Tham mưu về kế hoạch, phân công và xử lý vướng mắc","Ý kiến, phương án hoặc báo cáo tham mưu","Quý/đột xuất","Đúng thẩm quyền, có căn cứ",1.5,"Hồ sơ trình, ý kiến tiếp nhận"],
        ["T6","TC6.02","Thực hiện chế độ báo cáo và quản lý hồ sơ hoạt động tổ","Báo cáo, danh mục hồ sơ","Tháng/quý","Đầy đủ, đúng thời hạn, tra cứu được",1.5,"Báo cáo, danh mục hồ sơ"],
        ["T6","TC6.03","Phối hợp kiểm tra, thi, tuyển sinh hoặc nhiệm vụ chung","Hồ sơ, kết quả phần việc phối hợp","Đợt","Đúng phân công, quy trình và thời hạn",1.5,"Kế hoạch, biên bản, xác nhận"],
        ["T6","TC6.04","Thực hiện nhiệm vụ phát sinh được giao","Sản phẩm, kết quả theo yêu cầu","Nhiệm vụ","Đúng phạm vi và thời hạn",1.5,"Phiếu giao việc, sản phẩm"],
        ["T6","BP.06","Phối hợp với lãnh đạo và bộ phận có liên quan","Ý kiến, báo cáo hoặc kết quả phối hợp","Đợt/quý","Đúng đầu mối, có kết quả xác nhận",1.0,"Văn bản, biên bản, báo cáo"]
      ]),
      gvu_vcht03: this.buildFromRaw([
        ["T1","GVU1.01","Tham gia lập, cập nhật thời khóa biểu và lịch kiểm tra","Lịch học, lịch kiểm tra được phê duyệt","Theo đợt","Đúng chương trình, không trùng lịch",12.5,"Lịch, thông báo"],
        ["T1","GVU1.02","Tiếp nhận, kiểm tra hồ sơ tuyển sinh và lập danh sách lớp","Hồ sơ, danh sách người học đã đối chiếu","Theo đợt","Đủ thành phần; đúng điều kiện, chỉ tiêu",12.5,"Hồ sơ, danh sách lớp"],
        ["T2","GVU2.01","Theo dõi hồ sơ học tập và dữ liệu kết quả","Sổ, hồ sơ người học và bảng dữ liệu cập nhật","Học kỳ","Khớp hồ sơ gốc; đúng phân quyền",10.0,"Sổ, dữ liệu, biên bản đối chiếu"],
        ["T3","GVU3.01","Hướng dẫn, tiếp nhận và chuyển xử lý yêu cầu học vụ","Hồ sơ yêu cầu và kết quả trả lời","Theo yêu cầu","Đúng thủ tục, đầu mối và thời hạn",10.0,"Sổ tiếp nhận, hồ sơ trả lời"],
        ["T4","GVU4.01","Phối hợp phục vụ kiểm tra, thi, xác nhận kết quả","Danh sách, biên bản và hồ sơ được bàn giao","Theo đợt","Đúng quy chế, bảo mật, đầy đủ",10.0,"Kế hoạch, biên bản giao nhận"],
        ["T5","GVU5.01","Chuẩn hóa công cụ theo dõi học vụ","Bảng theo dõi, biểu mẫu đã sử dụng","Theo nhiệm vụ","Giảm sai lệch, tra cứu được, bảo mật",8.0,"Biểu mẫu, dữ liệu sử dụng"],
        ["T6","GVU6.01","Thực hiện nhiệm vụ giáo vụ khác được giao","Hồ sơ hoặc báo cáo kết quả","Theo nhiệm vụ","Đúng phạm vi, tiến độ và yêu cầu",7.0,"Phiếu giao việc, hồ sơ"]
      ]),
      tbt_vcht04: this.buildFromRaw([
        ["T1","TBT1.01","Chuẩn bị phòng, thiết bị và vật tư thực hành, thí nghiệm","Phiếu chuẩn bị, thiết bị đủ điều kiện sử dụng","Theo tiết/đợt","Đúng bài học, đủ số lượng, bảo đảm an toàn",12.5,"Lịch, phiếu chuẩn bị"],
        ["T1","TBT1.02","Giao nhận, thu hồi, bảo quản thiết bị và vật tư","Sổ giao nhận, nhật ký sử dụng","Tháng/quý","Đúng đối tượng, đủ số lượng, rõ tình trạng",12.5,"Sổ giao nhận, nhật ký"],
        ["T2","TBT2.01","Kiểm kê và đề xuất bảo trì, sửa chữa, bổ sung","Biên bản kiểm kê và danh mục đề xuất","Theo kỳ","Khớp sổ và hiện trạng, có thứ tự ưu tiên",10.0,"Sổ thiết bị, biên bản"],
        ["T3","TBT3.01","Phối hợp hướng dẫn sử dụng thiết bị, xử lý nguy cơ mất an toàn","Hướng dẫn, biên bản kiểm tra hoặc đề xuất","Theo đợt","Đúng quy trình; kịp thời báo cáo rủi ro",10.0,"Hướng dẫn, biên bản"],
        ["T4","TBT4.01","Phối hợp kiểm tra điều kiện phòng thực hành","Kết quả rà soát, kiến nghị khắc phục","Theo kỳ","Rõ hạng mục, người xử lý và thời hạn",10.0,"Phiếu rà soát, báo cáo"],
        ["T5","TBT5.01","Số hóa danh mục và theo dõi sử dụng thiết bị","Danh mục, công cụ theo dõi đã cập nhật","Theo nhiệm vụ","Dễ tra cứu, khớp sổ, đúng phân quyền",8.0,"Dữ liệu, nhật ký"],
        ["T6","TBT6.01","Thực hiện nhiệm vụ thiết bị khác được giao","Hồ sơ hoặc báo cáo kết quả","Theo nhiệm vụ","Đúng nghiệp vụ, an toàn, đúng hạn",7.0,"Phiếu giao việc, xác nhận"]
      ]),
      yt_vcht06: this.buildFromRaw([
        ["T1","YT1.01","Lập và thực hiện kế hoạch y tế trường học","Kế hoạch, lịch hoạt động và báo cáo kết quả","Năm/học kỳ","Đúng chuyên môn, có đầu mối phối hợp",12.5,"Kế hoạch, báo cáo"],
        ["T1","YT1.02","Sơ cứu, xử trí ban đầu và phối hợp chuyển cơ sở y tế","Sổ xử trí, phiếu bàn giao","Theo tình huống","Kịp thời, đúng phạm vi nghiệp vụ",12.5,"Sổ y tế, phiếu bàn giao"],
        ["T2","YT2.01","Theo dõi sức khỏe người học và quản lý vật tư y tế","Hồ sơ sức khỏe, sổ theo dõi vật tư","Học kỳ","Đủ, cập nhật, bảo mật; kiểm soát hạn dùng",10.0,"Sổ, dữ liệu phân quyền"],
        ["T3","YT3.01","Phối hợp kiểm tra sức khỏe và truyền thông","Danh sách theo dõi, tài liệu và kết quả","Theo đợt","Đúng đối tượng, nội dung và lịch",10.0,"Kế hoạch, tài liệu, xác nhận"],
        ["T4","YT4.01","Phối hợp phòng dịch, vệ sinh và an toàn trường học","Biên bản, báo cáo theo dõi và xử lý","Theo đợt","Phát hiện, báo cáo và chuyển xử lý kịp thời",10.0,"Biên bản, thông tin báo cáo"],
        ["T5","YT5.01","Cải tiến biểu mẫu theo dõi sức khỏe","Biểu mẫu, công cụ đã sử dụng","Theo nhiệm vụ","Dễ đối chiếu, bảo mật thông tin sức khỏe",8.0,"Biểu mẫu, sổ theo dõi"],
        ["T6","YT6.01","Thực hiện nhiệm vụ y tế khác được giao","Kết quả xử lý hoặc báo cáo","Theo nhiệm vụ","Đúng chuyên môn, thời hạn, có xác nhận",7.0,"Phiếu giao việc, hồ sơ"]
      ]),
      tv_vcht07: this.buildFromRaw([
        ["T1","TV1.01","Tham mưu bổ sung, biên mục và sắp xếp tài nguyên thư viện","Danh mục tài liệu cập nhật, hồ sơ bổ sung","Theo đợt","Đúng nghiệp vụ, dễ tra cứu, phù hợp nhu cầu",12.5,"Danh mục, phần mềm thư viện"],
        ["T1","TV1.02","Tổ chức phục vụ bạn đọc, theo dõi mượn và trả tài liệu","Sổ mượn trả, số liệu phục vụ","Tháng/quý","Ghi nhận đầy đủ; xử lý quá hạn đúng quy trình",12.5,"Sổ mượn trả, dữ liệu phục vụ"],
        ["T2","TV2.01","Kiểm kê, bảo quản và đề xuất xử lý tài liệu","Biên bản, danh mục tài liệu cần xử lý","Theo kỳ","Khớp số liệu, rõ tình trạng và đề xuất",10.0,"Sổ thư viện, biên bản"],
        ["T3","TV3.01","Hướng dẫn tra cứu và tổ chức hoạt động phát triển văn hóa đọc","Tài liệu hướng dẫn, kết quả hoạt động đọc","Theo đợt","Phù hợp người đọc, có ghi nhận kết quả",10.0,"Kế hoạch, sản phẩm hoạt động"],
        ["T4","TV4.01","Phối hợp cung cấp tài liệu phục vụ dạy học, học tập","Danh mục học liệu và kết quả phục vụ","Học kỳ","Đáp ứng yêu cầu, đúng quy định",10.0,"Phiếu yêu cầu, danh mục"],
        ["T5","TV5.01","Số hóa danh mục và tài nguyên được phép","Dữ liệu thư viện số đã kiểm tra","Theo nhiệm vụ","Đúng quyền sử dụng, tra cứu được",8.0,"Kho dữ liệu, nhật ký cập nhật"],
        ["T6","TV6.01","Thực hiện nhiệm vụ thư viện khác được giao","Hồ sơ hoặc báo cáo kết quả","Theo nhiệm vụ","Đúng nghiệp vụ và thời hạn",7.0,"Phiếu giao việc, xác nhận"]
      ]),
      ktt_vcht11: this.buildFromRaw([
        ["T1","KTT1.01","Tổ chức công tác kế toán và phân công nghiệp vụ theo thẩm quyền","Quy trình, phương án phân công và kết quả","Năm/quý","Rõ trách nhiệm, đúng chế độ kế toán",12.5,"Phân công, quy trình"],
        ["T1","KTT1.02","Kiểm soát chứng từ, sổ kế toán và báo cáo tài chính","Chứng từ, báo cáo đã kiểm tra hoặc trình ký","Theo kỳ","Chính xác, đủ căn cứ, đúng phạm vi ký",12.5,"Chứng từ, sổ, báo cáo"],
        ["T2","KTT2.01","Tham mưu dự toán, quyết toán và xử lý sai lệch","Hồ sơ tham mưu, bảng đối chiếu, kiến nghị","Theo kỳ","Khớp nguồn, có giải trình và thời hạn",10.0,"Dự toán, quyết toán, biên bản"],
        ["T3","KTT3.01","Kiểm tra việc chấp hành chế độ tài chính, kế toán","Kết quả kiểm tra và theo dõi khắc phục","Theo đợt","Đúng thẩm quyền, rõ nội dung cần xử lý",10.0,"Biên bản, kết quả khắc phục"],
        ["T4","KTT4.01","Phối hợp kiểm kê, công khai và cung cấp số liệu","Số liệu đã kiểm tra, hồ sơ trình công khai","Theo đợt","Chính xác, đúng đối tượng và phạm vi",10.0,"Biên bản, báo cáo, hồ sơ trình"],
        ["T5","KTT5.01","Hoàn thiện quy trình kiểm soát số liệu kế toán","Quy trình, biểu mẫu đã áp dụng","Theo nhiệm vụ","Hạn chế sai sót, truy vết, phân quyền",8.0,"Quy trình, nhật ký áp dụng"],
        ["T6","KTT6.01","Thực hiện nhiệm vụ phụ trách kế toán khác được giao","Hồ sơ, ý kiến chuyên môn hoặc báo cáo","Theo nhiệm vụ","Đúng trách nhiệm, thẩm quyền và thời hạn",7.0,"Phiếu giao việc, báo cáo"]
      ]),
      tq_vcht13: this.buildFromRaw([
        ["T1","TQ1.01","Thu, chi tiền mặt theo chứng từ đã được duyệt","Phiếu thu, phiếu chi và sổ quỹ","Theo nghiệp vụ","Đúng chứng từ, số tiền và người giao nhận",12.5,"Phiếu thu chi, sổ quỹ"],
        ["T1","TQ1.02","Bảo quản tiền mặt và giấy tờ có giá được giao","Sổ theo dõi, kết quả giao nhận và bảo quản","Thường xuyên","An toàn, đầy đủ, đúng quy trình",12.5,"Sổ quỹ, biên bản giao nhận"],
        ["T2","TQ2.01","Đối chiếu quỹ với kế toán và tham gia kiểm kê","Biên bản, số dư đã đối chiếu","Theo kỳ","Khớp thực tế, báo cáo chênh lệch kịp thời",10.0,"Sổ quỹ, biên bản"],
        ["T3","TQ3.01","Bàn giao chứng từ và thông tin nghiệp vụ quỹ","Chứng từ đã bàn giao, xác nhận tiếp nhận","Theo kỳ","Đủ, đúng hạn, tra cứu được",10.0,"Sổ giao nhận, chứng từ"],
        ["T4","TQ4.01","Phối hợp thực hiện quy trình quản lý quỹ","Kết quả rà soát và kiến nghị xử lý","Theo đợt","Đúng phân công, không vượt thẩm quyền",10.0,"Quy trình, biên bản"],
        ["T5","TQ5.01","Chuẩn hóa bảng theo dõi và đối chiếu quỹ","Biểu mẫu đã sử dụng, số liệu đã kiểm tra","Theo nhiệm vụ","Nhất quán, bảo mật, dễ kiểm tra",8.0,"Biểu mẫu, bảng đối chiếu"],
        ["T6","TQ6.01","Thực hiện nhiệm vụ quỹ khác được giao","Hồ sơ hoặc kết quả được xác nhận","Theo nhiệm vụ","Đúng phạm vi và thời hạn",7.0,"Phiếu giao việc, xác nhận"]
      ]),
      vt_vcht14: this.buildFromRaw([
        ["T1","VT1.01","Tiếp nhận, đăng ký và chuyển giao văn bản đến","Văn bản được cập nhật, chuyển đúng nơi xử lý","Theo văn bản","Đúng đầu mối, thời hạn, độ mật",12.5,"Sổ đến, dữ liệu giao nhận"],
        ["T1","VT1.02","Kiểm tra thể thức và phát hành văn bản đi","Văn bản đã phát hành và bản lưu","Theo văn bản","Đúng quy trình, số, ký hiệu, nơi nhận",12.5,"Sổ đi, dữ liệu phát hành"],
        ["T2","VT2.01","Quản lý con dấu, thiết bị lưu khóa bí mật theo phân công","Sổ theo dõi, kết quả sử dụng và bàn giao","Thường xuyên","Đúng thẩm quyền, quy trình, bảo mật",10.0,"Sổ, biên bản giao nhận"],
        ["T3","VT3.01","Hướng dẫn lập hồ sơ, thu nộp hồ sơ vào lưu trữ","Danh mục, biên bản giao nhận hồ sơ","Theo kỳ","Đủ thành phần, đúng hạn, dễ tra cứu",10.0,"Danh mục, hồ sơ giao nộp"],
        ["T4","VT4.01","Phối hợp khai thác hồ sơ và theo dõi việc xử lý văn bản","Phiếu cung cấp, báo cáo tình trạng xử lý","Theo yêu cầu","Đúng quyền tiếp cận và phạm vi sử dụng",10.0,"Phiếu, nhật ký, báo cáo"],
        ["T5","VT5.01","Số hóa hồ sơ và chuẩn hóa dữ liệu văn thư","Hồ sơ số, dữ liệu cập nhật","Theo nhiệm vụ","Khớp bản gốc, đúng phân quyền",8.0,"Dữ liệu, nhật ký cập nhật"],
        ["T6","VT6.01","Thực hiện nhiệm vụ văn thư khác được giao","Văn bản, hồ sơ hoặc báo cáo kết quả","Theo nhiệm vụ","Đúng thể thức, thẩm quyền và thời hạn",7.0,"Phiếu giao việc, xác nhận"]
      ])
    };
    return JSON.parse(JSON.stringify(sets[key] || []));
  }
};