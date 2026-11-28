import React, { useEffect } from "react";
import { Link, useParams } from "react-router";
import { LogoMark } from "../layouts/shell/Logo";
import { PublicProfile, findBySlug } from "../components/student/PublicProfile";

// Shareable profile page: /p/:slug. Read-only, no sign-in needed.
export function PublicStudentProfile() {
  const { slug = "" } = useParams();
  const student = findBySlug(slug);
  useEffect(() => { document.title = student ? `${student.name} · Matchline` : "Profile not found · Matchline"; }, [student]);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex items-center justify-between px-4 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2 font-semibold"><LogoMark size={24} />Matchline</Link>
        <Link to="/register/company" className="text-sm underline underline-offset-4">Hiring? Register your company</Link>
      </header>
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-6">
        <div className="rounded-lg border border-card-border bg-card p-6 shadow-soft">
          {student ? <PublicProfile student={student} /> : <p className="text-center text-muted-foreground">This profile link is not valid or was turned off.</p>}
        </div>
      </main>
    </div>
  );
}
