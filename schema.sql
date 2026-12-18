-- 1. TỔ CHUYÊN MÔN
CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

INSERT INTO departments (id, name) VALUES
  ('TO_TOAN_LY', 'Tổ Toán - Lý - Công nghệ'),
  ('TO_VAN_SU', 'Tổ Văn - Sử - Địa'),
  ('TO_HOA_SINH', 'Tổ Hóa - Sinh'),
  ('TO_ANH', 'Tổ Ngoại ngữ'),
  ('TO_TD_GDQP', 'Tổ Thể dục - GDQP'),
  ('TO_VP', 'Tổ Văn phòng')
ON CONFLICT (id) DO NOTHING;

-- 2. HỒ SƠ VIÊN CHỨC (80 NGƯỜI)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  birth_year INT,
  degree TEXT,
  hsl TEXT,
  department_id TEXT REFERENCES departments(id),
  role TEXT NOT NULL CHECK (role IN ('teacher', 'dept_head', 'admin')) DEFAULT 'teacher',
  job_title TEXT,
  emulation TEXT,
  assignment_note TEXT,
  must_change_password BOOLEAN DEFAULT TRUE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. CẤU HÌNH TRƯỜNG (ẢNH NỀN)
CREATE TABLE IF NOT EXISTS school_settings (
  id INT PRIMARY KEY DEFAULT 1,
  school_bg_url TEXT
);
INSERT INTO school_settings (id, school_bg_url) VALUES (1, '') ON CONFLICT DO NOTHING;

-- 4. KỲ ĐÁNH GIÁ
CREATE TABLE IF NOT EXISTS kpi_periods (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'locked'))
);

-- 5. DANH MỤC CÔNG VIỆC FILE 1
CREATE TABLE IF NOT EXISTS user_tasks (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. BÀI CHẤM KPI THÁNG / QUÝ (FILE 2)
CREATE TABLE IF NOT EXISTS kpi_submissions (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  period_id TEXT NOT NULL,
  entries JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_b NUMERIC(5,2) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, period_id)
);

-- 7. TIÊU CHÍ CHUNG 30 ĐIỂM (FILE 3)
CREATE TABLE IF NOT EXISTS common_criteria_scores (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  period_id TEXT NOT NULL,
  scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, period_id)
);

-- 8. NHẬN XÉT CUỐI NĂM
CREATE TABLE IF NOT EXISTS yearly_remarks (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  dept_pros TEXT, dept_cons TEXT, prin_pros TEXT, prin_cons TEXT
);

-- BẬT ROW LEVEL SECURITY (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE kpi_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE kpi_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE common_criteria_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE yearly_remarks ENABLE ROW LEVEL SECURITY;

-- HÀM TRỢ GIÚP LẤY ROLE & TỔ HIỆN TẠI
CREATE OR REPLACE FUNCTION my_role() RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION my_dept() RETURNS TEXT AS $$
  SELECT department_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- CHÍNH SÁCH BẢO MẬT
CREATE POLICY "Read profiles" ON profiles FOR SELECT USING (
  id = auth.uid() OR my_role() = 'admin' OR (my_role() = 'dept_head' AND department_id = my_dept())
);
CREATE POLICY "Update own profile" ON profiles FOR UPDATE USING (id = auth.uid() OR my_role() = 'admin');

CREATE POLICY "Anyone read settings" ON school_settings FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admin write settings" ON school_settings FOR ALL USING (my_role() = 'admin');

CREATE POLICY "Anyone read periods" ON kpi_periods FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admin manage periods" ON kpi_periods FOR ALL USING (my_role() = 'admin');

CREATE POLICY "Manage user_tasks" ON user_tasks FOR ALL USING (
  user_id = auth.uid() OR my_role() = 'admin'
  OR (my_role() = 'dept_head' AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = user_tasks.user_id AND p.department_id = my_dept()))
);

CREATE POLICY "Manage kpi_submissions" ON kpi_submissions FOR ALL USING (
  user_id = auth.uid() OR my_role() = 'admin'
  OR (my_role() = 'dept_head' AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = kpi_submissions.user_id AND p.department_id = my_dept()))
);

CREATE POLICY "Manage common_criteria" ON common_criteria_scores FOR ALL USING (
  user_id = auth.uid() OR my_role() = 'admin'
  OR (my_role() = 'dept_head' AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = common_criteria_scores.user_id AND p.department_id = my_dept()))
);

CREATE POLICY "Manage yearly_remarks" ON yearly_remarks FOR ALL USING (
  user_id = auth.uid() OR my_role() = 'admin' OR my_role() = 'dept_head'
);