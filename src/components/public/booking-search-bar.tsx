"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Search, Users } from "lucide-react";

function getLocalDates(): { checkIn: string; checkOut: string } {
  const now = new Date();
  const fmt = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return { checkIn: fmt(now), checkOut: fmt(tomorrow) };
}

export function BookingSearchBar() {
  const router = useRouter();
  const checkInRef = useRef<HTMLInputElement>(null);
  const checkOutRef = useRef<HTMLInputElement>(null);
  const guestsRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    const defaults = getLocalDates();
    if (checkInRef.current && !checkInRef.current.value) {
      checkInRef.current.value = defaults.checkIn;
    }
    if (checkOutRef.current && !checkOutRef.current.value) {
      checkOutRef.current.value = defaults.checkOut;
    }
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const checkIn = checkInRef.current?.value ?? "";
    const checkOut = checkOutRef.current?.value ?? "";
    const guests = guestsRef.current?.value ?? "2";
    const qs = new URLSearchParams({ checkIn, checkOut, guests });
    router.push(`/reservar?${qs.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-3 rounded-2xl border border-[#E6D9C7] bg-white p-4 shadow-md sm:grid-cols-2 lg:grid-cols-4"
    >
      <div>
        <label
          htmlFor="home-checkIn"
          className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#5A4448]"
        >
          <CalendarDays className="h-3.5 w-3.5 text-[#6B1E2E]" />
          Llegada
        </label>
        <input
          ref={checkInRef}
          id="home-checkIn"
          name="checkIn"
          type="date"
          required
          className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm text-[#2A1B1E] outline-none focus:border-[#6B1E2E]"
        />
      </div>

      <div>
        <label
          htmlFor="home-checkOut"
          className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#5A4448]"
        >
          <CalendarDays className="h-3.5 w-3.5 text-[#6B1E2E]" />
          Salida
        </label>
        <input
          ref={checkOutRef}
          id="home-checkOut"
          name="checkOut"
          type="date"
          required
          className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] px-3 text-sm text-[#2A1B1E] outline-none focus:border-[#6B1E2E]"
        />
      </div>

      <div>
        <label
          htmlFor="home-guests"
          className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#5A4448]"
        >
          <Users className="h-3.5 w-3.5 text-[#6B1E2E]" />
          Personas
        </label>
        <select
          ref={guestsRef}
          id="home-guests"
          name="guests"
          defaultValue="2"
          className="min-h-[44px] w-full rounded-lg border border-[#E6D9C7] bg-white px-3 text-sm text-[#2A1B1E] outline-none focus:border-[#6B1E2E]"
        >
          <option value="1">1 persona</option>
          <option value="2">2 personas</option>
          <option value="3">3 personas</option>
          <option value="4">4 personas</option>
        </select>
      </div>

      <div className="flex items-end">
        <button
          type="submit"
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#6B1E2E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#571724]"
        >
          <Search className="h-4 w-4" />
          Ver disponibilidad
        </button>
      </div>
    </form>
  );
}
