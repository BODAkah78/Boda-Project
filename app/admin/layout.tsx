import { auth } from "@/auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl gap-0 px-0 md:px-4 md:py-6">
      <AdminSidebar />
      <div className="flex-1 overflow-x-auto px-4 py-6 md:px-6">{children}</div>
    </div>
  );
}
