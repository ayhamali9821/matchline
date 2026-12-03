import { setTaxonomy, getTaxonomy, type Skill, type Interest, type Track, type Field } from "./taxonomy";
import { logAdminAction } from "./admin";
import { pushMerge, pushTaxonomy } from "../api/platformData";

// Admin edits to the taxonomy (plan V2 admin 5, 6, 10). Every change is audit-logged.
// Nothing here changes past ratings; level text edits create a new field version.

const page = "Skills & Interests";
export function saveSkill(sk: Omit<Skill, "demand"> & { demand?: number }) {
  const exists = getTaxonomy().skills.some((x) => x.id === sk.id);
  setTaxonomy((s) => ({ ...s, skills: exists ? s.skills.map((x) => (x.id === sk.id ? { ...x, ...sk } : x)) : [...s.skills, { demand: 0, ...sk }] }));
  pushTaxonomy("skills", getTaxonomy().skills.find((x) => x.id === sk.id)!);
  logAdminAction(exists ? "Edited skill" : "Added skill", sk.name, undefined, page, "/admin/skills");
}
export function mergeSkill(fromId: string, intoId: string) {
  const t = getTaxonomy(); const a = t.skills.find((x) => x.id === fromId)!, b = t.skills.find((x) => x.id === intoId)!;
  setTaxonomy((s) => ({ ...s, skills: s.skills.filter((x) => x.id !== fromId).map((x) => x.id === intoId ? { ...x, aliases: [...new Set([...x.aliases, a.name, ...a.aliases])], tracks: [...new Set([...x.tracks, ...a.tracks])], demand: x.demand + a.demand } : x),
    interests: s.interests.map((i) => ({ ...i, skills: [...new Set(i.skills.map((k) => (k === fromId ? intoId : k)))] })) }));
  pushMerge("skills", fromId, intoId);
  logAdminAction(`Merged ${a.name} into ${b.name}`, b.name, "Students and roles move over.", page, "/admin/skills");
}
export function saveInterest(it: Interest) {
  const exists = getTaxonomy().interests.some((x) => x.id === it.id);
  setTaxonomy((s) => ({ ...s, interests: exists ? s.interests.map((x) => (x.id === it.id ? it : x)) : [...s.interests, it] }));
  pushTaxonomy("interests", it);
  logAdminAction(exists ? "Edited interest" : "Added interest", it.name, undefined, page, "/admin/skills?tab=interests");
}
export function addAlias(kind: "skill" | "interest", name: string, alias: string) {
  setTaxonomy((s) => kind === "skill"
    ? { ...s, skills: s.skills.map((x) => (x.name === name ? { ...x, aliases: [...x.aliases, alias] } : x)) }
    : { ...s, interests: s.interests.map((x) => (x.name === name ? { ...x, aliases: [...x.aliases, alias] } : x)) });
  const t = getTaxonomy(), item = kind === "skill" ? t.skills.find((x) => x.name === name) : t.interests.find((x) => x.name === name);
  if (item) pushTaxonomy(kind === "skill" ? "skills" : "interests", item);
}
export function saveTrack(tr: Track) {
  const exists = getTaxonomy().tracks.some((x) => x.id === tr.id);
  setTaxonomy((s) => ({ ...s, tracks: exists ? s.tracks.map((x) => (x.id === tr.id ? tr : x)) : [...s.tracks, tr] }));
  pushTaxonomy("tracks", tr);
  logAdminAction(exists ? (tr.hidden ? "Hid track" : "Edited track") : "Added track", tr.name, undefined, page, "/admin/skills?tab=tracks");
}
export function mergeTrack(fromId: string, intoId: string) {
  const t = getTaxonomy(); const a = t.tracks.find((x) => x.id === fromId)!, b = t.tracks.find((x) => x.id === intoId)!;
  const swap = (ids: string[]) => [...new Set(ids.map((x) => (x === fromId ? intoId : x)))];
  setTaxonomy((s) => ({ ...s, tracks: s.tracks.filter((x) => x.id !== fromId).map((x) => x.id === intoId ? { ...x, aliases: [...x.aliases, a.name, ...a.aliases] } : x),
    skills: s.skills.map((k) => ({ ...k, tracks: swap(k.tracks) })), interests: s.interests.map((i) => ({ ...i, tracks: swap(i.tracks) })) }));
  pushMerge("tracks", fromId, intoId);
  logAdminAction(`Merged track ${a.name} into ${b.name}`, b.name, "Students, skills and interests move over.", page, "/admin/skills?tab=tracks");
}
/** Save level texts, proof type and interview lines as a new version of the field. */
export function saveField(f: Field, reason: string) {
  setTaxonomy((s) => ({ ...s, fields: s.fields.map((x) => (x.id === f.id ? { ...f, version: x.version + 1 } : x)) }));
  pushTaxonomy("fields", f, reason);
  logAdminAction(`Saved level texts (version ${f.version + 1})`, f.name, reason, page, "/admin/skills?tab=tracks");
}
export function addField(f: Field) {
  setTaxonomy((s) => ({ ...s, fields: [...s.fields, f] }));
  pushTaxonomy("fields", f);
  logAdminAction("Added field", f.name, undefined, page, "/admin/skills?tab=tracks");
}
