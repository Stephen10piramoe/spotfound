"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/features/authentication/context/AuthProvider";
import NotificationBell from "@/features/notifications/components/NotificationBell";

const navigation = [
  {
    label: "Overview",
    href: "/admin",
  },
  {
    label: "Property reviews",
    href: "/admin/properties",
  },
  {
    label: "Image moderation",
    href: "/admin/images",
  },
  {
    label: "User management",
    href: "/admin/users",
  },
  {
    label: "Inspection requests",
    href: "/admin/inspection-requests",
  },
  {
    label: "Rental deal management",
    href: "/admin/rental-deals",
  },
  {
    label: "Commission management",
    href: "/admin/commissions",
  },
  {
    label: "Commission settings",
    href: "/admin/commission-settings",
  },
];

function AdminLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const {
    user,
    isLoading,
    isAuthenticated,
    logout,
  } = useAuth();

  const isAdministrator =
    user?.roles.includes("ADMINISTRATOR") ?? false;

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (!isAdministrator) {
      router.replace("/");
    }
  }, [
    isLoading,
    isAuthenticated,
    isAdministrator,
    router,
  ]);

  async function handleLogout() {
    try {
      await logout();
      router.replace("/login");
    } catch {
      window.alert("Unable to sign out. Please try again.");
    }
  }

  if (isLoading || !isAuthenticated || !isAdministrator || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm text-slate-600">
          Verifying administrator access...
        </p>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 lg:flex">
      <aside className="flex w-full flex-col border-b border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:border-b-0 lg:border-r">
        <div className="border-b border-slate-200 px-6 py-6">
          <Link href="/" className="text-2xl font-bold tracking-tight text-slate-900">
            Spot<span className="text-blue-600">Found</span>
          </Link>

          <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Administration
          </p>
        </div>

        <div className="px-4 py-5">
          <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <nav className="mt-3 flex flex-wrap gap-2 lg:flex-col">
            {navigation.map((item) => {
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Signed in as
          </p>

          <p className="mt-2 text-sm font-semibold text-slate-900">
            {user.firstName} {user.lastName}
          </p>

          <p className="mt-1 break-all text-xs text-slate-500">
            {user.email}
          </p>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 lg:ml-64">
        <header className="border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-500">
                SpotFound Administration
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                Platform management
              </p>
            </div>

            <NotificationBell />
          </div>
        </header>

        <main className="min-h-[calc(100vh-85px)] px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <p className="text-sm text-slate-600">
            Loading administrator workspace...
          </p>
        </main>
      }
    >
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}
