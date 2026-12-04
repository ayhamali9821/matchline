import { useNavigate } from "react-router";
import { AdminTable } from "../../components/admin/AdminKit";
import { useAdmin } from "../../data/admin";
import { useTaxonomy } from "../../data/taxonomy";

// Universities: each approved university with its students on Matchline. University accounts
// (staff sign-in and their dashboard) will live here too; the list itself is edited in Settings.

export function AdminUniversityList() {
  const a = useAdmin();
  const t = useTaxonomy();
  const navigate = useNavigate();
  const rows = t.universities.map((u) => {
    const s = a.students.filter((x) => x.university === u.name);
    return { id: u.id, name: u.name, nameAr: u.nameAr, students: s.length, verified: s.filter((x) => x.verification === "Verified student" || x.verification === "Verified graduate").length, training: s.filter((x) => x.status === "In training").length };
  }).sort((x, y) => y.students - x.students || x.name.localeCompare(y.name));
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">Students per university. To add a university or change its semester dates, go to Settings → Universities &amp; sectors.</p>
      <AdminTable label="Universities" rows={rows} empty="No universities yet." onOpen={(r) => navigate(`/admin/students?uni=${encodeURIComponent(r.name)}`)} columns={[
        { key: "n", label: "University", render: (r) => <span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground" dir="rtl">{r.nameAr}</span></span> },
        { key: "s", label: "Students", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.students}</span> },
        { key: "v", label: "Verified", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.verified}</span> },
        { key: "t", label: "In training", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.training}</span> },
      ]} />
    </div>
  );
}
