import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { SitesManager } from "@/components/sites/sites-manager";

export const metadata = { title: "Sites" };

export default async function SitesPage() {
  await requireRole(["ADMIN"]);
  const { dict } = await getDictionary();

  const sites = await prisma.site.findMany({
    include: { _count: { select: { rooms: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="page max-w-6xl">
      <h1 className="page-title">{dict.sites.title}</h1>
      <SitesManager
        sites={sites.map((s) => ({
          id: s.id,
          name: s.name,
          address: s.address,
          roomsCount: s._count.rooms,
        }))}
        dict={dict}
      />
    </div>
  );
}
