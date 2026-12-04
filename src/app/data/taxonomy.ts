import { useSyncExternalStore } from "react";

// Taxonomy (plan/FRONTEND_PLAN_V2.md phase 2; BACKEND_HANDOFF.md section 3).
// Field -> tracks. A track decides which skills and interests a student sees; the field decides
// the level texts (1-10), the proof type and the interview test lines. The admin owns all lists.

// The 5 starting fields are "it" | "marketing" | "media" | "design" | "business"; admins can add more.
export type FieldId = string;
export type Band = "basic" | "working" | "strong";
export const bandOf = (level: number): Band => (level <= 4 ? "basic" : level <= 7 ? "working" : "strong");
export const needsProof = (level: number) => level >= 8;

export interface Field {
  id: FieldId; name: string; nameAr: string;
  /** levels[0] is level 1 ... levels[9] is level 10. Arabic texts are filled in by the admin; English is the fallback. */
  levels: { en: string; ar: string }[];
  proof: string;
  /** What the interview may ask, per band. */
  interview: Record<Band, string>;
  version: number;
}

const lv = (...en: string[]) => en.map((t) => ({ en: t, ar: "" }));

export const FIELDS: Field[] = [
  { id: "it", name: "IT & computing", nameAr: "تكنولوجيا المعلومات", version: 1,
    levels: lv(
      "I know what it is and what it's used for.",
      "I followed a course or tutorial about it.",
      "I can do simple tasks with step-by-step help.",
      "I can do simple tasks alone and explain the basics.",
      "I used it in a course project from start to end.",
      "I solve common problems in it without help.",
      "I used it in more than one real project and can explain my choices.",
      "I built something real with it that I can show.",
      "Others ask me for help in it; I have several projects to show.",
      "I could teach it or lead work in it.",
    ),
    proof: "GitHub repository or a live project link",
    interview: { basic: "General questions about what it is and when to use it.", working: "You may be asked to trace or fix a short piece of code.", strong: "The company will open your links and ask you to walk through your work." } },
  { id: "marketing", name: "Marketing & social media", nameAr: "التسويق والسوشال ميديا", version: 1,
    levels: lv(
      "I know what it is and what it's used for.",
      "I took a course on it.",
      "I can follow a ready plan with guidance.",
      "I wrote posts or content for a class page.",
      "I ran a small task with it for a class or a club.",
      "I planned and ran a month of content for a page.",
      "I ran a small paid campaign and read its results.",
      "I grew an account or ran a campaign with numbers I can show.",
      "I handled several campaigns and others ask me for advice.",
      "I could lead a brand's content or campaign strategy.",
    ),
    proof: "Link to a campaign or account, with a screenshot of the results",
    interview: { basic: "General questions about the channel or tool.", working: "You may be asked to analyse a campaign or suggest a post plan.", strong: "The company will open your links and ask about your numbers." } },
  { id: "media", name: "Media & PR", nameAr: "الإعلام والعلاقات العامة", version: 1,
    levels: lv(
      "I know what it is and what it's used for.",
      "I studied it in a course.",
      "I can do it with an editor's help.",
      "I wrote a short news piece or release for class.",
      "I covered a university or club event.",
      "I wrote press releases that a supervisor approved.",
      "I handled media questions for an event.",
      "I published pieces I can link to.",
      "My work was published several times; others ask me to review theirs.",
      "I could lead communication for an organization.",
    ),
    proof: "Links to published articles, coverage or productions",
    interview: { basic: "General questions about the practice.", working: "You may be asked to write a short release or answer a press question.", strong: "The company will read your published work and ask about it." } },
  { id: "design", name: "Design", nameAr: "التصميم", version: 1,
    levels: lv(
      "I know what it is and what it's used for.",
      "I followed a course or tutorial about it.",
      "I can make simple designs from a template.",
      "I can make simple designs alone.",
      "I finished a full design project for a course.",
      "I design common screens or pieces without help.",
      "I designed for real clients or projects and can explain my choices.",
      "I have a portfolio piece made with it that I can show.",
      "Others ask me to review their work; I have several pieces to show.",
      "I could lead design work or teach it.",
    ),
    proof: "Behance, Dribbble or portfolio link",
    interview: { basic: "General questions about the tool or method.", working: "You may be asked to critique a design or make a quick change.", strong: "The company will open your portfolio and ask you to explain a piece." } },
  { id: "business", name: "Business & accounting", nameAr: "الأعمال والمحاسبة", version: 1,
    levels: lv(
      "I know what it is and what it's used for.",
      "I studied it in a course.",
      "I can do simple tasks with step-by-step help.",
      "I can do simple tasks alone and explain the basics.",
      "I used it in a course project from start to end.",
      "I solve common tasks in it without help.",
      "I used it in real work or more than one project.",
      "I have a report, model or project made with it that I can show.",
      "Others ask me for help in it; I have several pieces to show.",
      "I could teach it or lead work in it.",
    ),
    proof: "Report, model or project file, or a certificate",
    interview: { basic: "General questions about the concept.", working: "You may be asked to solve a short case or read a sheet.", strong: "The company will review your file and ask you to explain it." } },
];

export interface Track { id: string; field: FieldId; name: string; nameAr: string; aliases: string[]; hidden?: boolean }
const T = (id: string, field: FieldId, name: string, nameAr: string, aliases: string[] = []): Track => ({ id, field, name, nameAr, aliases });
export const TRACKS: Track[] = [
  T("cs", "it", "Computer Science", "علم الحاسوب", ["CS"]), T("se", "it", "Software Engineering", "هندسة البرمجيات", ["SE"]),
  T("cis", "it", "Computer Information Systems", "نظم المعلومات الحاسوبية", ["CIS"]), T("cyber", "it", "Cyber Security", "الأمن السيبراني", ["Security"]),
  T("data", "it", "Data Science & AI", "علم البيانات والذكاء الاصطناعي", ["AI", "Data"]), T("net", "it", "Networks & Information Security", "الشبكات وأمن المعلومات", ["Networks"]),
  T("ce", "it", "Computer Engineering", "هندسة الحاسوب", ["CE"]), T("bit", "it", "Business IT", "تكنولوجيا معلومات الأعمال", ["BIT"]),
  T("mkt", "marketing", "Marketing", "التسويق"), T("dmkt", "marketing", "Digital Marketing", "التسويق الرقمي", ["Social media"]), T("ecom", "marketing", "E-commerce", "التجارة الإلكترونية"),
  T("journ", "media", "Journalism & Media", "الصحافة والإعلام"), T("pr", "media", "PR & Advertising", "العلاقات العامة والإعلان", ["PR"]),
  T("radio", "media", "Radio & TV", "الإذاعة والتلفزيون"), T("content", "media", "Multimedia & Content Creation", "الوسائط المتعددة وصناعة المحتوى", ["Content"]),
  T("graphic", "design", "Graphic Design", "التصميم الجرافيكي"), T("interior", "design", "Interior Design", "التصميم الداخلي"),
  T("anim", "design", "Animation & Visual Arts", "الرسوم المتحركة والفنون البصرية"), T("ux", "design", "UX/UI Design", "تصميم تجربة وواجهة المستخدم", ["UX", "UI"]),
  T("ba", "business", "Business Administration", "إدارة الأعمال"), T("acc", "business", "Accounting", "المحاسبة"),
  T("fin", "business", "Finance & Banking", "التمويل والمصارف"), T("mis", "business", "MIS", "نظم المعلومات الإدارية"),
  T("hr", "business", "HR", "الموارد البشرية"), T("log", "business", "Logistics & Supply Chain", "اللوجستيات وسلاسل التوريد"),
];

export interface Skill { id: string; name: string; aliases: string[]; tracks: string[]; ownLevels?: { en: string; ar: string }[]; demand: number }
const S = (id: string, name: string, tracks: string[], demand: number, aliases: string[] = []): Skill => ({ id, name, tracks, demand, aliases });
export const SKILLS: Skill[] = [
  S("js", "JavaScript", ["cs", "se", "cis", "bit", "ce"], 38, ["JS"]), S("react", "React", ["cs", "se", "cis"], 31, ["React.js"]),
  S("ts", "TypeScript", ["cs", "se"], 22, ["TS"]), S("sql", "SQL", ["cs", "se", "cis", "data", "mis", "bit"], 40, ["MySQL", "PostgreSQL"]),
  S("py", "Python", ["cs", "se", "data", "cyber", "ce"], 27, ["Python3"]), S("docker", "Docker", ["cs", "se", "net", "cyber"], 18),
  S("aws", "AWS", ["cs", "se", "net"], 15), S("linux", "Linux", ["cs", "net", "cyber", "ce"], 16, ["Ubuntu", "Bash"]),
  S("node", "Node.js", ["cs", "se"], 20, ["Node"]), S("java", "Java", ["cs", "se", "ce"], 12), S("netsec", "Network security", ["cyber", "net"], 11),
  S("figma", "Figma", ["ux", "graphic"], 14), S("ps", "Photoshop", ["graphic", "anim", "content", "dmkt"], 12, ["PS"]),
  S("illus", "Illustrator", ["graphic", "anim"], 9, ["AI file"]), S("research", "User research", ["ux"], 8), S("proto", "Prototyping", ["ux"], 9),
  S("seo", "SEO", ["dmkt", "mkt", "ecom", "content"], 13), S("ads", "Meta & Google Ads", ["dmkt", "mkt", "ecom"], 15, ["Facebook Ads", "Google Ads"]),
  S("copy", "Copywriting", ["mkt", "dmkt", "pr", "content", "journ"], 16), S("analytics", "Google Analytics", ["dmkt", "mkt", "ecom"], 10, ["GA4"]),
  S("social", "Social media management", ["dmkt", "mkt", "content", "pr"], 18),
  S("press", "Press release writing", ["pr", "journ"], 7), S("video", "Video editing", ["content", "radio", "anim", "dmkt"], 12, ["Premiere", "CapCut"]),
  S("report", "News reporting", ["journ", "radio"], 6),
  S("excel", "Excel", ["acc", "fin", "ba", "mis", "hr", "log", "mkt"], 34, ["Spreadsheets"]),
  S("fa", "Financial analysis", ["fin", "acc", "ba"], 12), S("ifrs", "IFRS", ["acc", "fin"], 8), S("bookkeeping", "Bookkeeping", ["acc"], 9),
  S("autocad", "AutoCAD", ["interior", "graphic"], 7), S("sketchup", "SketchUp", ["interior"], 5), S("3d", "3D rendering", ["interior", "anim"], 6, ["V-Ray", "Lumion"]),
  S("recruit", "Recruiting", ["hr"], 6), S("scm", "Supply chain planning", ["log", "ba"], 5), S("powerbi", "Power BI", ["mis", "data", "fin", "ba"], 11),
];

export interface Interest { id: string; name: string; aliases: string[]; tracks: string[]; skills: string[] }
const I = (id: string, name: string, tracks: string[], skills: string[], aliases: string[] = []): Interest => ({ id, name, tracks, skills, aliases });
export const INTERESTS: Interest[] = [
  I("cloud", "Cloud", ["cs", "se", "net", "cyber", "ce"], ["aws", "docker", "linux"], ["Cloud computing"]),
  I("web", "Web development", ["cs", "se", "cis", "bit"], ["js", "react", "node"]),
  I("frontend", "Frontend", ["cs", "se", "cis", "ux"], ["js", "react", "ts"]),
  I("backend", "Backend", ["cs", "se", "cis"], ["node", "sql", "java"]),
  I("ml", "Machine learning", ["data", "cs"], ["py", "sql"], ["AI"]),
  I("sec", "Cybersecurity", ["cyber", "net", "cs"], ["linux", "netsec"]),
  I("uxr", "Product design", ["ux", "graphic"], ["figma", "research", "proto"], ["UX"]),
  I("brand", "Brand & content", ["mkt", "dmkt", "content", "pr", "graphic"], ["copy", "social", "ps"]),
  I("perf", "Performance marketing", ["dmkt", "mkt", "ecom"], ["ads", "analytics", "seo"]),
  I("news", "Newsrooms", ["journ", "radio"], ["report", "press"]),
  I("audit", "Audit", ["acc", "fin"], ["excel", "ifrs", "bookkeeping"]),
  I("fintech", "Fintech", ["fin", "data", "cs", "bit"], ["excel", "sql", "powerbi"]),
  I("people", "People & HR", ["hr", "ba"], ["recruit", "excel"]),
];

export interface Sector { id: string; name: string; nameAr: string; aliases: string[]; hidden?: boolean }
const SE = (id: string, name: string, nameAr: string, aliases: string[] = []): Sector => ({ id, name, nameAr, aliases });
// No conventional banks sector (owner's decision); Islamic Banking stays.
export const SECTORS: Sector[] = [
  SE("islamic-banking", "Islamic Banking", "المصارف الإسلامية"), SE("insurance", "Insurance", "التأمين"),
  SE("telecom", "Telecommunications", "الاتصالات"), SE("software", "Software & IT Services", "البرمجيات وخدمات التقنية", ["IT"]),
  SE("ecommerce", "E-commerce & Retail", "التجارة الإلكترونية والتجزئة"), SE("agencies", "Marketing & Advertising Agencies", "وكالات التسويق والإعلان"),
  SE("media", "Media & Publishing", "الإعلام والنشر"), SE("health", "Healthcare & Pharma", "الصحة والأدوية"),
  SE("education", "Education & Training", "التعليم والتدريب"), SE("government", "Government & Public Sector", "القطاع الحكومي والعام"),
  SE("ngo", "NGOs & Non-profit", "المنظمات غير الربحية"), SE("consulting", "Consulting", "الاستشارات"),
  SE("manufacturing", "Manufacturing & Industry", "الصناعة"), SE("energy", "Energy & Utilities", "الطاقة والمرافق"),
  SE("logistics", "Logistics & Transport", "اللوجستيات والنقل"), SE("realestate", "Real Estate & Construction", "العقارات والإنشاءات"),
  SE("hospitality", "Hospitality & Tourism", "الضيافة والسياحة"), SE("food", "Food & Beverage", "الأغذية والمشروبات"),
  SE("fintech", "Fintech", "التكنولوجيا المالية"), SE("startups", "Startups", "الشركات الناشئة"), SE("other", "Other", "أخرى"),
];

export interface University { id: string; name: string; nameAr: string; documents: string[]; semester: { name: string; start: string; end: string }; studentNumber: string; emailDomains?: string[]; aliases?: string[]; city?: string; website?: string; hidden?: boolean }
const DEMO_DOMAINS: Record<string, string[]> = { ju: ["ju.edu.jo"], psut: ["psut.edu.jo"], yu: ["yu.edu.jo"], just: ["just.edu.jo"], hu: ["hu.edu.jo"], gju: ["gju.edu.jo"], aau: ["ammanu.edu.jo"] };
const U = (id: string, name: string, nameAr: string, pattern: string): University =>
  ({ id, name, nameAr, emailDomains: DEMO_DOMAINS[id] ?? [], documents: ["Enrollment certificate", "Semester schedule", "Student ID card"], semester: { name: "Spring 2026", start: "2026-02-15", end: "2026-06-15" }, studentNumber: pattern });
/** True when the email's domain is one of the university's email domains (subdomains count). */
export const emailMatchesUniversity = (email: string, u?: University) => {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return !!u?.emailDomains?.some((d) => domain === d || domain.endsWith(`.${d}`));
};
export const UNIVERSITIES: University[] = [
  U("ju", "University of Jordan", "الجامعة الأردنية", "^\\d{7}$"), U("psut", "Princess Sumaya University for Technology", "جامعة الأميرة سمية للتكنولوجيا", "^\\d{8}$"),
  U("yu", "Yarmouk University", "جامعة اليرموك", "^\\d{10}$"), U("just", "Jordan University of Science and Technology", "جامعة العلوم والتكنولوجيا", "^\\d{9}$"),
  U("hu", "Hashemite University", "الجامعة الهاشمية", "^\\d{7}$"), U("gju", "German Jordanian University", "الجامعة الألمانية الأردنية", "^\\d{8}$"),
  U("aau", "Al-Ahliyya Amman University", "جامعة عمان الأهلية", "^\\d{9}$"),
];

// ---------- store (admin edits in phase 3) ----------
interface State { fields: Field[]; tracks: Track[]; skills: Skill[]; interests: Interest[]; sectors: Sector[]; universities: University[] }
const KEY = "matchline-taxonomy-v2";
const seed = (): State => ({ fields: FIELDS, tracks: TRACKS, skills: SKILLS, interests: INTERESTS, sectors: SECTORS, universities: UNIVERSITIES });
let state: State = (() => {
  try { const raw = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (raw?.fields && raw?.tracks) return raw as State; } catch { /* storage blocked */ }
  return seed();
})();
const subs = new Set<() => void>();
export function setTaxonomy(fn: (s: State) => State) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  subs.forEach((s) => s());
}
export const getTaxonomy = () => state;
export function useTaxonomy() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => state, () => state);
}
export function resetTaxonomy() { setTaxonomy(() => seed()); }

// ---------- helpers ----------
export const trackById = (id: string) => state.tracks.find((t) => t.id === id);
export const fieldById = (id: FieldId) => state.fields.find((f) => f.id === id)!;
export const fieldOfTrack = (trackId: string) => fieldById(trackById(trackId)?.field ?? "it");
export const skillById = (id: string) => state.skills.find((s) => s.id === id);

/** Level text for a skill: the skill's own text if the admin wrote one, else the student's field text. */
export function levelText(skillId: string, level: number, studentTrack: string, lang: "en" | "ar" = "en"): string {
  const own = skillById(skillId)?.ownLevels?.[level - 1];
  const row = own ?? fieldOfTrack(studentTrack).levels[level - 1];
  return (lang === "ar" && row.ar) || row.en;
}
/** The track's skills first (most wanted first), then everything else. */
export function skillsForTrack(trackIds: string[]): { mine: Skill[]; others: Skill[] } {
  const mine = state.skills.filter((s) => s.tracks.some((t) => trackIds.includes(t))).sort((a, b) => b.demand - a.demand);
  return { mine, others: state.skills.filter((s) => !mine.includes(s)).sort((a, b) => a.name.localeCompare(b.name)) };
}
export function interestsForTrack(trackIds: string[]): { mine: Interest[]; others: Interest[] } {
  const mine = state.interests.filter((i) => i.tracks.some((t) => trackIds.includes(t)));
  return { mine, others: state.interests.filter((i) => !mine.includes(i)) };
}
/** Search by name or alias (case-insensitive). */
export const matches = (q: string, item: { name: string; aliases: string[] }) => {
  const s = q.trim().toLowerCase();
  return !s || item.name.toLowerCase().includes(s) || item.aliases.some((a) => a.toLowerCase().includes(s));
};
