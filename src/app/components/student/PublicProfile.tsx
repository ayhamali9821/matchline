import React from "react";
import { GraduationCap, Calendar, CheckCircle2 } from "lucide-react";
import { InitialsAvatar } from "../ui/InitialsAvatar";
import { MOCK_STUDENTS } from "../../data/mockData";

type Student = (typeof MOCK_STUDENTS)[number];

export const publicSlug = (s: Student) => s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const findBySlug = (slug: string) => MOCK_STUDENTS.find((s) => publicSlug(s) === slug);

// What companies (and anyone with the share link) see: no email, no profile strength,
// no applications. Skills show their level as filled dots.
export function PublicProfile({ student }: { student: Student }) {
  const available = student.status !== "In Training";
  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <InitialsAvatar name={student.name} className="size-16 text-xl" />
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">{student.name}</h2>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><GraduationCap className="size-4" aria-hidden="true" />{student.major}, {student.university}</span>
            <span className="flex items-center gap-1"><Calendar className="size-4" aria-hidden="true" />Graduates {student.graduationYear}</span>
          </p>
          <p className={`mt-1 flex items-center gap-1 text-sm font-medium ${available ? "text-status-positive" : "text-muted-foreground"}`}>
            <CheckCircle2 className="size-4" aria-hidden="true" />{available ? "Available for an internship" : "In training"}
          </p>
        </div>
      </header>
      {([["Technical skills", student.skills.technical], ["Soft skills", student.skills.soft]] as const).map(([label, list]) => (
        <section key={label}>
          <h3 className="mb-2 text-sm font-semibold">{label}</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {list.map((k) => (
              <li key={k.name} className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-sm">
                <span className="font-medium">{k.name}</span>
                <span className="flex gap-1" aria-label={`Level ${k.level} of 5`}>
                  {[1, 2, 3, 4, 5].map((i) => <span key={i} className={`size-2 rounded-full ${i <= k.level ? "bg-signal" : "bg-divider"}`} />)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h3 className="mb-2 text-sm font-semibold">Interested in</h3>
        <div className="flex flex-wrap gap-2">{student.interests.map((i) => <span key={i} className="rounded-full bg-muted px-3 py-1 text-sm">{i}</span>)}</div>
      </section>
    </div>
  );
}
