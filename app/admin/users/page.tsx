import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin/users/handlers";
import { AppShell } from "@/components/projects/app-shell";
import { LOGIN_PATH } from "@/lib/auth/routes";
import {
  DEPARTMENT_COLUMNS,
  toDepartment,
  type DepartmentRow,
} from "@/lib/departments/model";
import { strings } from "@/lib/strings";
import { createClient } from "@/lib/supabase/server";
import { UsersScreen } from "./users-screen";

export const metadata: Metadata = {
  title: `${strings.adminUsers.pageTitle} · ${strings.app.name}`,
};

/**
 * S08 Quản lý người dùng, bản Blueprint v3 (docs/03-design/ui-ux/mockups/v3/bp-Admin.dc.html).
 * Chỉ Admin vào được: người khác nhận trang "không tìm thấy" (không lộ trang tồn tại, BR-10).
 * Dữ liệu bảng lấy qua /api/v1/users ở trình duyệt; máy chủ kiểm quyền lần nữa ở từng request.
 */
export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-6">
          {strings.home.loading}
        </p>
      }
    >
      <AdminUsersGate />
    </Suspense>
  );
}

async function AdminUsersGate() {
  await connection();
  const supabase = await createClient();
  const gate = await requireAdmin(supabase);
  if (!gate.ok) {
    if (gate.error.code === "unauthenticated") {
      redirect(LOGIN_PATH);
    }
    notFound();
  }

  // Admin đọc được qua RLS; không cần service_role cho hai truy vấn này.
  const [{ data: departments }, { data: me }] = await Promise.all([
    supabase
      .from("departments")
      .select(DEPARTMENT_COLUMNS)
      .order("position")
      .order("name"),
    supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", gate.userId)
      .maybeSingle(),
  ]);

  return (
    <AppShell
      current="users"
      userName={me?.full_name?.trim() ?? ""}
      email={me?.email ?? ""}
      roleLabel={strings.projects.roles.admin}
      isAdmin
    >
      <UsersScreen
        currentUserId={gate.userId}
        initialDepartments={((departments ?? []) as DepartmentRow[]).map(
          toDepartment,
        )}
      />
    </AppShell>
  );
}
