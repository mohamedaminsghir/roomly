import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { listSecretaries } from "@/lib/settings-service";
import { roomOccupancyToday } from "@/lib/booking-service";
import { Stars, EmptyState } from "@/components/ui/core";
import { RoomsManager } from "@/components/rooms/rooms-manager";
import { formatTime12 } from "@/lib/utils";
import { DoorOpen, MapPin, Star, Users, MonitorPlay, ArrowRight } from "lucide-react";

export const metadata = { title: "Salles" };

export default async function RoomsPage() {
  const session = await requireSession();
  const { dict } = await getDictionary();

  const rooms = await prisma.room.findMany({
    include: { site: true },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });

  const ratingAgg = await prisma.rating.groupBy({
    by: ["roomId"],
    where: { status: "APPROVED" },
    _avg: { stars: true },
    _count: { _all: true },
  });
  const ratingMap = new Map(ratingAgg.map((r) => [r.roomId, r]));

  const todaySchedule = await prisma.booking.findMany({
    where: { status: "APPROVED", date: new Date().toISOString().slice(0, 10) },
    select: { roomId: true, startTime: true, endTime: true },
  });
  const nowHM = new Date().toTimeString().slice(0, 5);
  const busyRoomIds = new Set(
    todaySchedule
      .filter((b) => b.startTime <= nowHM && nowHM < b.endTime)
      .map((b) => b.roomId)
  );

  const sites = await prisma.site.findMany({ orderBy: { name: "asc" } });
  const secretaries = await listSecretaries();

  return (
    <div className="page">
      <div>
        <h1 className="page-title">{dict.rooms.title}</h1>
        <p className="page-subtitle">{dict.rooms.subtitle}</p>
      </div>

      {/* Browse grid — visible to everyone -------------------------------------- */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {rooms
          .filter((r) => r.isActive)
          .map((room) => {
            const rating = ratingMap.get(room.id);
            const busy = busyRoomIds.has(room.id);
            return (
              <Link
                key={room.id}
                href={`/rooms/${room.id}`}
                className="card card-hover card-body group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`grid h-11 w-11 place-items-center rounded-2xl ${
                        busy
                          ? "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300"
                          : "bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300"
                      }`}
                    >
                      <DoorOpen className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-semibold leading-tight">{room.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="h-3 w-3" />
                        {room.site.name}
                        {room.floor ? ` · ${room.floor}` : ""}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`badge shrink-0 ${
                      busy
                        ? "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30"
                        : "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30"
                    }`}
                  >
                    {busy ? dict.rooms.busyNow : dict.rooms.freeNow}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    {room.capacity} {dict.common.people}
                  </span>
                  {room.equipment && (
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <MonitorPlay className="h-3.5 w-3.5" />
                      <span className="truncate">{room.equipment}</span>
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  {rating ? (
                    <span className="flex items-center gap-1.5 text-sm">
                      <Stars value={rating._avg.stars ?? 0} />
                      <span className="font-semibold tabular-nums">
                        {(rating._avg.stars ?? 0).toFixed(1)}
                      </span>
                      <span className="text-xs text-slate-400">
                        {dict.rooms.ratingsCount.replace("{count}", String(rating._count._all))}
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">{dict.rooms.noRatings}</span>
                  )}
                  <span className="flex items-center gap-1 text-xs font-medium text-teal-600 opacity-0 transition group-hover:opacity-100 dark:text-teal-300">
                    {dict.common.details}
                    <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                  </span>
                </div>
              </Link>
            );
          })}
        {rooms.filter((r) => r.isActive).length === 0 && (
          <EmptyState title={dict.rooms.noRatings} icon={<DoorOpen className="h-10 w-10" />} />
        )}
      </div>

      {/* Admin management -------------------------------------------------------- */}
      {session.role === "ADMIN" && (
        <RoomsManager
          rooms={rooms.map((r) => ({
            id: r.id,
            name: r.name,
            siteId: r.siteId,
            siteName: r.site.name,
            capacity: r.capacity,
            floor: r.floor,
            equipment: r.equipment,
            secretaryId: r.secretaryId,
            isActive: r.isActive,
          }))}
          sites={sites.map((s) => ({ id: s.id, name: s.name }))}
          secretaries={secretaries.map((s) => ({ id: s.id, fullName: s.fullName }))}
          dict={dict}
        />
      )}
    </div>
  );
}
