import { requireSession } from "@/lib/auth/guard";
import { getDictionary } from "@/lib/i18n";
import { roomsWithSite, listEmployees, getSettings } from "@/lib/settings-service";
import { BookingForm } from "@/components/bookings/booking-form";

export const metadata = { title: "Réserver une salle" };

export default async function NewBookingPage() {
  const session = await requireSession();
  const { dict } = await getDictionary();

  const [rooms, people, settings] = await Promise.all([
    roomsWithSite(),
    listEmployees(),
    getSettings(),
  ]);

  return (
    <div className="page max-w-3xl">
      <h1 className="page-title">{dict.bookings.formTitle}</h1>
      <p className="page-subtitle">{dict.approvals.subtitle}</p>

      <div className="card card-body mt-6">
        <BookingForm
          rooms={rooms.map((r) => ({
            id: r.id,
            name: r.name,
            siteName: r.site.name,
            capacity: r.capacity,
            equipment: r.equipment,
          }))}
          people={people.map((p) => ({
            id: p.id,
            fullName: p.fullName,
            department: p.department,
            role: p.role,
          }))}
          dict={dict}
          currentUserId={session.uid}
          minBookingMinutes={settings.minBookingMinutes}
        />
      </div>
    </div>
  );
}
