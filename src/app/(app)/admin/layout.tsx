import { AdminTabs } from "@/components/admin-tabs";

// Hak akses tetap dicek di tiap halaman (requireAdmin), bukan di layout.
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-5 animate-fade-up">
      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Admin
      </h1>
      <AdminTabs />
      {children}
    </div>
  );
}
