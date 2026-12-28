/* eslint-disable no-console */
/**
 * Roomly — database seed.
 * Creates the default accounts, demo sites/rooms, and a realistic set of bookings
 * so the dashboard and statistics are alive on first run.
 *
 * Default accounts (change the passwords from the Users page after first login):
 *   admin@roomly.local      / Admin@2026   (ADMIN)
 *   secretary@roomly.local  / Secret@2026 (SECRETARY)
 *   karim@roomly.local      / Karim@2026  (EMPLOYEE)
 *   sara@roomly.local       / Sara@2026   (EMPLOYEE)
 *   yassine@roomly.local    / Yassine@2026 (EMPLOYEE)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function iso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function main() {
  console.log("→ Seeding Roomly…");

  // --- Settings ------------------------------------------------------------
  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      organizationName: "Roomly",
      cancellationDeadlineHours: 24,
      ratingLockHours: 24,
      maxAdvanceDays: 60,
      minBookingMinutes: 30,
    },
  });

  // --- Users ----------------------------------------------------------------
  const mkUser = (
    username: string,
    fullName: string,
    email: string,
    password: string,
    role: string,
    department: string | null
  ) => ({
    username,
    fullName,
    email,
    passwordHash: bcrypt.hashSync(password, 10),
    role,
    department,
    isActive: true,
  });

  const [admin, secretary, karim, sara, yassine] = await Promise.all(
    (
      [
        ["rly.admin01", "Amine Bennis", "admin@roomly.local", "Admin@2026", "ADMIN", "Direction générale"],
        ["rly.secret01", "Salma El Idrissi", "secretary@roomly.local", "Secret@2026", "SECRETARY", "Secrétariat"],
        ["rly.employ21", "Karim Haddad", "karim@roomly.local", "Karim@2026", "EMPLOYEE", "Ressources humaines"],
        ["rly.employ32", "Sara Alaoui", "sara@roomly.local", "Sara@2026", "EMPLOYEE", "Finance"],
        ["rly.employ43", "Yassine Cherkaoui", "yassine@roomly.local", "Yassine@2026", "EMPLOYEE", "Informatique"],
      ] as const
    ).map((u) =>
      prisma.user.upsert({
        where: { email: u[2] },
        update: {},
        create: mkUser(u[0], u[1], u[2], u[3], u[4], u[5]),
      })
    )
  );
  console.log("  ✓ 5 comptes utilisateurs");

  // --- Sites -----------------------------------------------------------------
  const [hq, north] = await Promise.all([
    prisma.site.upsert({
      where: { name: "Siège central" },
      update: {},
      create: { name: "Siège central", address: "12, avenue des Nations" },
    }),
    prisma.site.upsert({
      where: { name: "Annexe nord" },
      update: {},
      create: { name: "Annexe nord", address: "45, boulevard de l'Innovation" },
    }),
  ]);
  console.log("  ✓ 2 sites");

  // --- Rooms ------------------------------------------------------------------
  const roomData = [
    {
      name: "Salle Horizon",
      siteId: hq.id,
      capacity: 12,
      floor: "R+1",
      equipment: "Écran 4K, visioconférence, tableau blanc",
      secretaryId: secretary.id,
    },
    {
      name: "Salle Panorama",
      siteId: hq.id,
      capacity: 20,
      floor: "R+3",
      equipment: "Vidéoprojecteur, sonorisation, 2 tableaux",
      secretaryId: secretary.id,
    },
    {
      name: "Salle du Conseil",
      siteId: hq.id,
      capacity: 8,
      floor: "R+2",
      equipment: "Écran tactile, visioconférence",
      secretaryId: secretary.id,
    },
    {
      name: "Salle Atlas",
      siteId: north.id,
      capacity: 30,
      floor: "RDC",
      equipment: "Scène, micros HF, vidéoprojecteur",
      secretaryId: secretary.id,
    },
  ];
  const rooms = await Promise.all(
    roomData.map((r) =>
      prisma.room.upsert({
        where: { siteId_name: { siteId: r.siteId, name: r.name } },
        update: { secretaryId: r.secretaryId, equipment: r.equipment },
        create: r,
      })
    )
  );
  const [horizon, panorama, conseil, atlas] = rooms;
  console.log(`  ✓ ${rooms.length} salles`);

  // --- Bookings ----------------------------------------------------------------
  const existing = await prisma.booking.count();
  if (existing === 0) {
    const b = (
      title: string,
      roomId: string,
      date: string,
      startTime: string,
      endTime: string,
      status: string,
      createdById: string,
      decidedById?: string,
      motif?: string,
      participantIds: string[] = [],
      purpose?: string
    ) => {
      const decidedAt = status === "PENDING" ? null : new Date();
      const cancelledAt = status === "CANCELLED" ? new Date() : null;
      return prisma.booking.create({
        data: {
          title,
          roomId,
          date,
          startTime,
          endTime,
          status,
          createdById,
          decidedById: decidedById ?? null,
          motif: motif ?? null,
          purpose: purpose ?? null,
          decidedAt,
          cancelledAt,
          participants: {
            create: participantIds.map((userId) => ({ userId })),
          },
        },
      });
    };

    // Past meetings (rateable — end > 24h ago)
    await b("Bilan trimestriel RH", horizon.id, iso(-6), "09:00", "10:30", "APPROVED", admin.id, admin.id, undefined, [karim.id, sara.id], "Revue des indicateurs RH du trimestre.");
    await b("Atelier budgétaire", panorama.id, iso(-4), "14:00", "16:00", "APPROVED", secretary.id, secretary.id, undefined, [sara.id]);
    await b("Comité projet SI", conseil.id, iso(-2), "11:00", "12:00", "APPROVED", yassine.id, secretary.id, undefined, [karim.id]);

    // Rejected (with motif)
    await b("Formation interne", atlas.id, iso(-1), "08:30", "12:30", "REJECTED", karim.id, secretary.id, "La salle est en maintenance ce jour-là.");

    // Today
    await b("Point hebdo direction", horizon.id, iso(0), "09:30", "10:30", "APPROVED", admin.id, secretary.id, undefined, [karim.id, sara.id, yassine.id]);
    await b("Interview candidat", conseil.id, iso(0), "14:00", "15:00", "PENDING", karim.id);

    // Upcoming
    await b("Réunion de service", panorama.id, iso(2), "10:00", "12:00", "APPROVED", sara.id, secretary.id, undefined, [karim.id]);
    await b("Préparation séminaire", atlas.id, iso(3), "09:00", "11:00", "PENDING", admin.id, undefined, undefined, [yassine.id, karim.id]);
    await b("Atelier innovation", horizon.id, iso(5), "15:00", "17:00", "PENDING", yassine.id);
    await b("Revue contractuelle", conseil.id, iso(6), "10:30", "11:30", "PENDING", sara.id);
    console.log("  ✓ 10 réservations de démonstration");
  }

  // --- Ratings -------------------------------------------------------------------
  const ratingCount = await prisma.rating.count();
  if (ratingCount === 0) {
    const past1 = await prisma.booking.findFirst({
      where: { title: "Bilan trimestriel RH" },
      include: { room: true },
    });
    const past2 = await prisma.booking.findFirst({
      where: { title: "Atelier budgétaire" },
      include: { room: true },
    });
    if (past1) {
      await prisma.rating.create({
        data: {
          bookingId: past1.id,
          roomId: past1.roomId,
          userId: karim.id,
          stars: 5,
          comment: "Salle lumineuse et calme, la visioconférence était parfaite.",
          status: "APPROVED",
        },
      });
    }
    if (past2) {
      await prisma.rating.create({
        data: {
          bookingId: past2.id,
          roomId: past2.roomId,
          userId: sara.id,
          stars: 3,
          comment: "Bonne salle, mais la sonorisation mériterait une mise à jour.",
          status: "PENDING",
        },
      });
    }
    console.log("  ✓ 2 évaluations (1 publiée, 1 en modération)");
  }

  // --- Notifications ---------------------------------------------------------------
  const notifCount = await prisma.notification.count();
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: secretary.id,
          title: "Nouvelle demande",
          body: "Interview candidat — Salle du Conseil, aujourd'hui 14:00.",
          type: "info",
          link: "/approvals",
        },
        {
          userId: karim.id,
          title: "Demande approuvée",
          body: "Votre réservation « Point hebdo direction » a été approuvée.",
          type: "booking_approved",
          link: "/bookings",
        },
        {
          userId: admin.id,
          title: "Bienvenue sur Roomly",
          body: "La plateforme est prête. Créez vos sites et vos salles depuis l'administration.",
          type: "info",
          link: "/settings",
        },
      ],
    });
    console.log("  ✓ 3 notifications");
  }

  console.log("✓ Seed terminé — comptes par défaut :\n");
  console.log("   admin@roomly.local / Admin@2026 (ADMINISTRATEUR)");
  console.log("   secretary@roomly.local / Secret@2026 (SECRETAIRE)");
  console.log("   karim@roomly.local / Karim@2026 (EMPLOYEE)");
  console.log("   sara@roomly.local / Sara@2026 (EMPLOYEE)");
  console.log("   yassine@roomly.local / Yassine@2026 (EMPLOYEE)");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
