import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { UsersManager } from "@/components/users/users-manager";

export const metadata = { title: "Utilisateurs" };

export default async function UsersPage() {
  await requireRole(["ADMIN"]);
  const { dict } = await getDictionary();

  const users = await prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      fullName: true,
      username: true,
      email: true,
      role: true,
      department: true,
      phone: true,
      notes: true,
      isActive: true,
      createdAt: true,
    },
  });

  return (
    <div className="page max-w-6xl">
      <div>
        <h1 className="page-title">{dict.users.title}</h1>
        <p className="page-subtitle">{dict.users.subtitle}</p>
      </div>

      <UsersManager
        users={users.map((u) => ({
          ...u,
          createdAt: u.createdAt.toISOString(),
        }))}
        dict={dict}
      />
    </div>
  );
}
