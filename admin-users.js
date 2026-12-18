import { createClient } from "@supabase/supabase-js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const supabaseAdmin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  // Xác thực người gọi phải có role = 'admin'
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Thiếu token xác thực" });

  const { data: callerAuth, error: authErr } = await supabaseAdmin.auth.getUser(token);
  if (authErr || !callerAuth?.user) return res.status(401).json({ error: "Token không hợp lệ" });

  const { data: callerProf } = await supabaseAdmin
    .from("profiles").select("role").eq("id", callerAuth.user.id).single();
  if (callerProf?.role !== "admin") return res.status(403).json({ error: "Không có quyền Admin" });

  const domain = process.env.INTERNAL_EMAIL_DOMAIN || "yenkhanhb.noibo.edu.vn";
  const body = req.body || {};

  try {
    if (body.action === "create_user") {
      const email = `${body.username.trim().toLowerCase()}@${domain}`;
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email, password: body.password || "123456", email_confirm: true
      });
      if (error) return res.status(400).json({ error: error.message });

      await supabaseAdmin.from("profiles").insert({
        id: created.user.id, username: body.username.trim().toLowerCase(),
        full_name: body.fullName, department_id: body.departmentId,
        role: body.role || "teacher", job_title: body.jobTitle || "",
        must_change_password: true, is_active: true
      });
      return res.status(200).json({ ok: true, id: created.user.id });
    }

    if (body.action === "reset_password") {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(body.userId, {
        password: body.newPassword
      });
      if (error) return res.status(400).json({ error: error.message });
      await supabaseAdmin.from("profiles").update({ must_change_password: true }).eq("id", body.userId);
      return res.status(200).json({ ok: true });
    }

    if (body.action === "bulk_create" && Array.isArray(body.users)) {
      const results = [];
      for (const u of body.users) {
        const un = String(u.username || "").trim().toLowerCase();
        if (!un) continue;
        const { data: created } = await supabaseAdmin.auth.admin.createUser({
          email: `${un}@${domain}`, password: u.password || "123456", email_confirm: true
        });
        if (created?.user) {
          await supabaseAdmin.from("profiles").insert({
            id: created.user.id, username: un, full_name: u.fullName || un,
            department_id: u.deptId || "TO_TOAN_LY", role: u.role || "teacher",
            job_title: u.jobTitle || "", must_change_password: true, is_active: true
          });
          results.push(un);
        }
      }
      return res.status(200).json({ ok: true, count: results.length });
    }

    return res.status(400).json({ error: "Action không hợp lệ" });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}