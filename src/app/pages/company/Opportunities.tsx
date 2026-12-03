import React, { useState } from "react";
import { toast } from "sonner";
import { COMPANY_ROLES, getHiring } from "../../data/hiring";
import { apiEnabled } from "../../api/client";
import { companyRoles, setRoleStatus } from "../../api/companyData";
import { OPPORTUNITIES } from "../../data/opportunityDetails";
import { downloadCsv } from "../../utils/csv";
import { PAST_ROLES } from "../../data/companyRoles";
import { PageTabs, ToolbarBox } from "../../components/ui/PageToolbar";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import {
  Briefcase, Plus, Users, Eye, Edit, Trash2, BarChart3, Search, Filter, Download, X,
  XCircle, RotateCcw, Archive, MapPin, Calendar, Clock, TrendingUp,
  CheckCircle2, AlertCircle, ExternalLink, Check, Copy
} from "lucide-react";

interface Opportunity {
  id: number;
  apiId?: string;          // API mode: the backend id
  title: string;
  type: string;
  field: string;
  postedDate: string;
  deadline: string;
  status: string;
  applicants: number;
  interviews: number;
  avgMatchScore: number;
  description?: string;
  workMode?: string;
  location?: string;
  seats?: number;
  requiredSkills?: string[];
  preferredSkills?: string[];
  softSkills?: string[];
  experience?: string;
  estimatedPool?: number;
  strongMatches?: number;
  technicalWeight?: number;
  softSkillsWeight?: number;
  interestsWeight?: number;
  behavioralWeight?: number;
}

// API mode: the company's real roles, with counts from the hiring store.
const fmtDay = (d: string) => (d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "Not posted");
function fromApi(): Opportunity[] {
  const entries = getHiring().entries;
  return companyRoles.map((o, i) => {
    const mine = entries.filter((e) => e.opportunityId === o.id);
    return { id: i + 1, apiId: o.id, title: o.title, type: "Internship", field: "Internship", postedDate: o.publishedAt ? fmtDay(o.publishedAt) : "Not posted", deadline: o.deadline,
      status: o.status === "published" ? "Active" : o.status === "closed" ? "Closed" : "Draft", applicants: mine.length, interviews: mine.filter((e) => e.interview).length,
      avgMatchScore: mine.length ? Math.round(mine.reduce((n, e) => n + e.match, 0) / mine.length) : 0, description: o.summary, workMode: o.mode, location: o.city, seats: o.seats,
      technicalWeight: o.technical, softSkillsWeight: 100 - o.technical };
  });
}

// Links from this table to Candidates and Pipeline use the shared role ids.
const roleIdFor = (title: string) => companyRoles.find((o) => o.title === title)?.id ?? COMPANY_ROLES.find((id) => OPPORTUNITIES.find((o) => o.id === id)?.title === title);

export function CompanyOpportunities() {
  const navigate = useNavigate();
  const [showDetailsDrawer, setShowDetailsDrawer] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);

  const [showEditDrawer, setShowEditDrawer] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showEditConfirm, setShowEditConfirm] = useState(false);
  const [showEditLoading, setShowEditLoading] = useState(false);
  const [showEditSuccess, setShowEditSuccess] = useState(false);
  const [showCloseSuccess, setShowCloseSuccess] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showReactivateModal, setShowReactivateModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);

  const [closeReason, setCloseReason] = useState("");
  const [closeNote, setCloseNote] = useState("");
  const [closeConfirmChecked, setCloseConfirmChecked] = useState(false);
  const [editLoadingStep, setEditLoadingStep] = useState(0);

  const [editFormData, setEditFormData] = useState({
    title: "",
    type: "",
    field: "",
    workMode: "",
    status: "",
    seats: 0,
    deadline: "",
    description: "",
    requiredSkills: [] as string[],
    preferredSkills: [] as string[],
    softSkills: [] as string[],
    technicalWeight: 40,
    softSkillsWeight: 25,
    interestsWeight: 15,
    behavioralWeight: 20
  });

  const SEED: Opportunity[] = [
    {
      id: 1,
      title: "Frontend Engineering Intern",
      type: "Internship",
      field: "Software Development",
      postedDate: "May 10, 2026",
      deadline: "June 01, 2026",
      status: "Active",
      applicants: 42,
      interviews: 8,
      avgMatchScore: 84,
      description: "Students will work with the frontend team to build React components, improve UI performance, and collaborate with designers and backend developers.",
      workMode: "Remote",
      location: "San Francisco, CA",
      seats: 3,
      requiredSkills: ["React", "TypeScript", "JavaScript", "Git", "APIs"],
      preferredSkills: ["Tailwind CSS", "Testing", "UI/UX basics"],
      softSkills: ["Communication", "Teamwork", "Problem Solving", "Self Learning"],
      experience: "0-1 years",
      estimatedPool: 184,
      strongMatches: 42,
      technicalWeight: 40,
      softSkillsWeight: 25,
      interestsWeight: 15,
      behavioralWeight: 20
    },
    {
      id: 2,
      title: "Backend Systems Intern",
      type: "Internship",
      field: "Software Development",
      postedDate: "May 12, 2026",
      deadline: "June 05, 2026",
      status: "Draft",
      applicants: 0,
      interviews: 0,
      avgMatchScore: 0,
      description: "Join our backend team to build scalable systems and APIs.",
      workMode: "Hybrid",
      location: "Seattle, WA",
      seats: 2,
      requiredSkills: ["Python", "SQL", "REST APIs"],
      preferredSkills: ["AWS", "Docker"],
      softSkills: ["Collaboration", "Adaptability"],
      experience: "0-2 years",
      estimatedPool: 0,
      strongMatches: 0,
      technicalWeight: 45,
      softSkillsWeight: 20,
      interestsWeight: 15,
      behavioralWeight: 20
    },
    {
      id: 3,
      title: "Product Design Training",
      type: "Training",
      field: "UI/UX Design",
      postedDate: "Apr 28, 2026",
      deadline: "May 20, 2026",
      status: "Closed",
      applicants: 28,
      interviews: 4,
      avgMatchScore: 78,
      description: "A comprehensive training program for aspiring product designers.",
      workMode: "On-site",
      location: "Austin, TX",
      seats: 1,
      requiredSkills: ["Figma", "UI Design", "UX Research"],
      preferredSkills: ["Prototyping", "User Testing"],
      softSkills: ["Creativity", "Communication"],
      experience: "0-1 years",
      estimatedPool: 89,
      strongMatches: 18,
      technicalWeight: 35,
      softSkillsWeight: 30,
      interestsWeight: 20,
      behavioralWeight: 15
    },
    {
      id: 4,
      title: "Data Science Intern",
      type: "Internship",
      field: "Data Science",
      postedDate: "May 14, 2026",
      deadline: "June 10, 2026",
      status: "Active",
      applicants: 35,
      interviews: 6,
      avgMatchScore: 79,
      description: "Work with our data science team to analyze large datasets and build predictive models.",
      workMode: "Remote",
      location: "New York, NY",
      seats: 2,
      requiredSkills: ["Python", "Machine Learning", "Statistics"],
      preferredSkills: ["TensorFlow", "SQL"],
      softSkills: ["Analytical Thinking", "Communication"],
      experience: "1-2 years",
      estimatedPool: 156,
      strongMatches: 28,
      technicalWeight: 50,
      softSkillsWeight: 20,
      interestsWeight: 15,
      behavioralWeight: 15
    }
  ];
  const [opportunities, setOpportunities] = useState<Opportunity[]>(() => {
    if (apiEnabled) return fromApi();
    // Roles posted from the create form (plan V2 5b) appear first.
    try {
      const added = JSON.parse(localStorage.getItem("matchline-company-new-roles") ?? "[]") as { title: string; status: string; deadline: string; seats: number; technical: number; mode: string; city: string; summary: string }[];
      return [...added.map((r, i) => ({ id: 1000 + i, title: r.title, type: "Internship", field: "Software Development", postedDate: r.status === "Active" ? new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "Not posted",
        deadline: r.deadline, status: r.status, applicants: 0, interviews: 0, avgMatchScore: 0, description: r.summary, workMode: r.mode, location: r.city, seats: r.seats, technicalWeight: r.technical, softSkillsWeight: 100 - r.technical })), ...SEED];
    } catch { return SEED; }
  });
  const [statusTab, setStatusTab] = useState<"All" | "Active" | "Draft" | "Closed">("All");
  const [oppSearch, setOppSearch] = useState("");
  const [oppChips, setOppChips] = useState<string[]>([]);
  const [oppSort, setOppSort] = useState<"posted" | "deadline" | "applicants" | "match">("posted");
  const OPP_SORTS = { posted: "Newest", deadline: "Deadline", applicants: "Most applicants", match: "Highest match" } as const;
  // "Post again" (plan V2 company 4): open the create form with everything copied except dates and stats.
  const pastIdFor = (o: Opportunity) => PAST_ROLES.find((r) => r.draft.title === o.title)?.id;
  const postAgain = (o: Opportunity) => {
    if (o.apiId) { navigate(`/company/opportunities/create?copy=${o.apiId}`); return; }
    try { localStorage.removeItem("matchline-new-role"); localStorage.removeItem("matchline-new-role:step"); } catch { /* storage blocked */ }
    const id = pastIdFor(o);
    navigate(id ? `/company/opportunities/create?from=${id}` : "/company/opportunities/create");
  };
  const duplicate = (o: Opportunity) => {
    if (o.apiId) { postAgain(o); return; }
    const copy = { ...o, id: Math.max(...opportunities.map((x) => x.id)) + 1, title: `${o.title} (copy)`, status: "Draft", applicants: 0, interviews: 0, avgMatchScore: 0, postedDate: "Not posted" };
    setOpportunities((p) => [copy, ...p]);
    toast.success(`Draft created from ${o.title}. Edit it, then publish.`);
  };
  const visibleOpps = opportunities
    .filter((o) => statusTab === "All" || o.status === statusTab)
    .filter((o) => !oppSearch.trim() || `${o.title} ${o.field}`.toLowerCase().includes(oppSearch.trim().toLowerCase()))
    .filter((o) => oppChips.every((c) => o.type === c || o.field === c))
    .sort((a, b) => oppSort === "applicants" ? b.applicants - a.applicants : oppSort === "match" ? b.avgMatchScore - a.avgMatchScore
      : oppSort === "deadline" ? new Date(a.deadline).getTime() - new Date(b.deadline).getTime() : new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());


  const loadingSteps = [
    "Updating opportunity",
    "Re-analyzing requirements",
    "Recalculating matches",
    "Updating candidate ranking"
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Active":
        return <Badge variant="success">Active</Badge>;
      case "Draft":
        return <Badge variant="warning">Draft</Badge>;
      case "Closed":
        return <Badge variant="default">Closed</Badge>;
      case "Archived":
        return <Badge variant="outline">Archived</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const handleViewDetails = (opp: Opportunity) => {
    setSelectedOpportunity(opp);
    setShowDetailsDrawer(true);
  };

  const handleEditOpportunity = () => {
    if (selectedOpportunity?.apiId) { navigate(`/company/opportunities/${selectedOpportunity.apiId}/edit`); return; }
    if (selectedOpportunity) {
      setEditFormData({
        title: selectedOpportunity.title,
        type: selectedOpportunity.type,
        field: selectedOpportunity.field,
        workMode: selectedOpportunity.workMode || "",
        status: selectedOpportunity.status,
        seats: selectedOpportunity.seats || 0,
        deadline: selectedOpportunity.deadline,
        description: selectedOpportunity.description || "",
        requiredSkills: selectedOpportunity.requiredSkills || [],
        preferredSkills: selectedOpportunity.preferredSkills || [],
        softSkills: selectedOpportunity.softSkills || [],
        technicalWeight: selectedOpportunity.technicalWeight || 40,
        softSkillsWeight: selectedOpportunity.softSkillsWeight || 25,
        interestsWeight: selectedOpportunity.interestsWeight || 15,
        behavioralWeight: selectedOpportunity.behavioralWeight || 20
      });
      setShowEditDrawer(true);
    }
  };

  const handleSaveEdit = () => {
    setShowEditConfirm(true);
  };

  const confirmEditSave = () => {
    setShowEditConfirm(false);
    setShowEditDrawer(false);
    setShowEditLoading(true);
    setEditLoadingStep(0);

    let step = 0;
    const interval = setInterval(() => {
      step++;
      setEditLoadingStep(step);
      if (step >= loadingSteps.length) {
        clearInterval(interval);
        setTimeout(() => {
          setShowEditLoading(false);
          setShowEditSuccess(true);
        }, 500);
      }
    }, 600);
  };

  const handleCloseOpportunity = () => {
    setShowCloseModal(true);
  };

  const handleCloseNext = () => {
    if (!closeReason) return;
    setShowCloseModal(false);
    setShowCloseConfirm(true);
  };

  // API mode: status changes go to the backend, then the list reloads.
  const changeStatus = async (status: "published" | "closed") => {
    if (!selectedOpportunity?.apiId) return true;
    try { await setRoleStatus(selectedOpportunity.apiId, status); setOpportunities(fromApi()); return true; }
    catch (e) { toast.error((e as Error).message); return false; }
  };
  const confirmClose = async () => {
    if (!(await changeStatus("closed"))) return;
    setShowCloseConfirm(false);
    setShowCloseSuccess(true);
    setCloseReason("");
    setCloseNote("");
    setCloseConfirmChecked(false);
  };

  const handleSearchCandidates = () => {
    if (selectedOpportunity) {
      navigate(`/company/candidates?tab=applicants${roleIdFor(selectedOpportunity.title) ? `&role=${roleIdFor(selectedOpportunity.title)}` : ""}`);
    }
  };

  const handleViewPipeline = () => {
    if (selectedOpportunity) {
      navigate(`/company/pipeline${roleIdFor(selectedOpportunity.title) ? `?role=${roleIdFor(selectedOpportunity.title)}` : ""}`);
    }
  };

  const handlePublish = () => {
    setShowPublishModal(true);
  };

  const handleDelete = () => {
    setShowDeleteModal(true);
  };

  const handleReactivate = () => {
    setShowReactivateModal(true);
  };

  const handleArchive = () => {
    setShowArchiveModal(true);
  };

  const confirmPublish = async () => {
    if (!(await changeStatus("published"))) return;
    if (selectedOpportunity?.apiId) toast.success(`${selectedOpportunity.title} is live.`);
    setShowPublishModal(false);
  };

  const confirmDelete = () => {
    setShowDeleteModal(false);
  };

  const confirmReactivate = () => {
    setShowReactivateModal(false);
  };

  const confirmArchive = () => {
    setShowArchiveModal(false);
  };

  return (
    <div className="space-y-6">
      <PageTabs label="Opportunity status" value={statusTab} onChange={setStatusTab}
        tabs={(["All", "Active", "Draft", "Closed"] as const).map((t) => ({ id: t, label: t, count: t === "All" ? opportunities.length : opportunities.filter((o) => o.status === t).length }))} />
      <ToolbarBox search={oppSearch} onSearch={setOppSearch} searchLabel="Search opportunities" placeholder="Search by title or field"
        sort={oppSort} sorts={(Object.keys(OPP_SORTS) as (keyof typeof OPP_SORTS)[]).map((k) => ({ key: k, label: OPP_SORTS[k] }))} onSort={setOppSort}
        chips={[...Array.from(new Set(opportunities.map((o) => o.field)))].map((k) => ({ key: k, label: k, count: opportunities.filter((o) => (statusTab === "All" || o.status === statusTab) && (o.type === k || o.field === k)).length }))}
        active={oppChips} onToggle={(k) => setOppChips((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))}>
        <button type="button" onClick={() => downloadCsv("opportunities.csv", ["Title", "Type", "Field", "Posted", "Deadline", "Status", "Applicants", "Interviews", "Average match %"],
          visibleOpps.map((o) => [o.title, o.type, o.field, o.postedDate, o.deadline, o.status, o.applicants, o.interviews, o.avgMatchScore || ""]))}
          className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover"><Download className="size-4" />Export</button>
        <Button size="sm" className="h-10" onClick={() => navigate("/company/opportunities/create")}><Plus className="size-4" />Post a role</Button>
      </ToolbarBox>

      {/* Opportunities Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-[var(--border-main)] bg-background">
                <tr>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">TITLE</th>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">TYPE</th>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">FIELD</th>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">POSTED</th>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">DEADLINE</th>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">STATUS</th>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">APPLICANTS</th>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">INTERVIEWS</th>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">AVG MATCH</th>
                  <th className="text-left p-4 text-xs font-semibold text-[var(--text-muted)]">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {visibleOpps.map((opp) => (
                  <tr key={opp.id} className="border-b border-[var(--border-main)] hover:bg-secondary">
                    <td className="p-4">
                      <p className="font-semibold">{opp.title}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm">{opp.type}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm">{opp.field}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-[var(--text-muted)]">{opp.postedDate}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-[var(--text-muted)]">{opp.deadline}</p>
                    </td>
                    <td className="p-4">{getStatusBadge(opp.status)}</td>
                    <td className="p-4">
                      <p className="text-sm font-semibold">{opp.applicants}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm font-semibold">{opp.interviews}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm font-semibold">
                        {opp.avgMatchScore > 0 ? `${opp.avgMatchScore}%` : "N/A"}
                      </p>
                    </td>
                    <td className="p-4">
                      <span className="flex gap-1">
                        {opp.status === "Closed"
                          ? <Button size="sm" variant="secondary" onClick={() => postAgain(opp)}><RotateCcw className="size-4" />Post again</Button>
                          : <Button size="sm" variant="quiet" title="Duplicate as a draft" aria-label={`Duplicate ${opp.title}`} onClick={() => duplicate(opp)}><Copy className="size-4" /></Button>}
                        <Button size="sm" onClick={() => handleViewDetails(opp)}>View details</Button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Opportunity Details Drawer */}
      {showDetailsDrawer && selectedOpportunity && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-end z-50 sm:p-4">
          <div className="w-full max-w-3xl h-full sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-lg sm:border sm:border-card-border bg-[var(--bg-card)] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-[var(--bg-card)] border-b border-[var(--border-main)] p-6 flex justify-between items-start z-10">
              <div>
                <h2 className="text-2xl font-bold">Opportunity Details</h2>
                <p className="text-[var(--text-muted)] text-sm mt-1">
                  View, manage, and update this internship or training opportunity.
                </p>
              </div>
              <button
                onClick={() => setShowDetailsDrawer(false)}
                className="p-2 hover:bg-muted rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Opportunity Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Opportunity Summary</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Opportunity Title</p>
                    <p className="font-semibold">{selectedOpportunity.title}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Type</p>
                    <Badge variant="blue">{selectedOpportunity.type}</Badge>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Field</p>
                    <p className="font-medium">{selectedOpportunity.field}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Status</p>
                    {getStatusBadge(selectedOpportunity.status)}
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Posted Date</p>
                    <p className="font-medium">{selectedOpportunity.postedDate}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Deadline</p>
                    <p className="font-medium">{selectedOpportunity.deadline}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Work Mode</p>
                    <p className="font-medium">{selectedOpportunity.workMode}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Location</p>
                    <p className="font-medium flex items-center gap-1">
                      <MapPin className="w-4 h-4 text-[var(--text-muted)]" />
                      {selectedOpportunity.location}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Available Seats</p>
                    <p className="font-semibold">{selectedOpportunity.seats}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Applicants</p>
                    <p className="font-semibold text-foreground">{selectedOpportunity.applicants}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Interviews</p>
                    <p className="font-semibold text-status-positive">{selectedOpportunity.interviews}</p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">Avg Match Score</p>
                    <p className="font-semibold text-foreground">
                      {selectedOpportunity.avgMatchScore > 0 ? `${selectedOpportunity.avgMatchScore}%` : "N/A"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Description */}
              <Card>
                <CardHeader>
                  <CardTitle>Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-[var(--text-body)]">{selectedOpportunity.description}</p>
                </CardContent>
              </Card>

              {/* Requirements */}
              <Card>
                <CardHeader>
                  <CardTitle>Requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-semibold mb-2">Required Technical Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedOpportunity.requiredSkills?.map((skill, idx) => (
                        <Badge key={idx} variant="danger"><AlertCircle /> {skill}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold mb-2">Preferred Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedOpportunity.preferredSkills?.map((skill, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">{skill}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold mb-2">Behavioural traits</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedOpportunity.softSkills?.map((skill, idx) => (
                        <Badge key={idx} variant="blue" className="text-xs">{skill}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold mb-2">Experience Level</p>
                    <p className="text-[var(--text-body)]">{selectedOpportunity.experience}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Match overview */}
              {selectedOpportunity.status !== "Draft" && (
                <Card className="bg-[var(--ai-bg)] border-[var(--ai-border)]">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[var(--ai-text)]">
                      <TrendingUp className="w-5 h-5" />
                      Match overview
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-[var(--text-muted)] mb-1">Avg Match Score</p>
                      <p className="text-2xl font-bold">{selectedOpportunity.avgMatchScore}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-[var(--text-muted)] mb-1">Estimated Candidate Pool</p>
                      <p className="text-2xl font-bold">{selectedOpportunity.estimatedPool}</p>
                    </div>
                    <div>
                      <p className="text-sm text-[var(--text-muted)] mb-1">Strong Matches (80%+)</p>
                      <p className="text-2xl font-bold text-status-positive">{selectedOpportunity.strongMatches}</p>
                    </div>
                    <div>
                      <p className="text-sm text-[var(--text-muted)] mb-1">Top Matching Factors</p>
                      <p className="text-sm font-medium">Technical Skills, Location</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recruitment Activity */}
              {selectedOpportunity.status !== "Draft" && (
                <Card>
                  <CardHeader>
                    <CardTitle>Recruitment Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-3 bg-[var(--bg-secondary)] rounded-lg">
                        <p className="text-sm text-[var(--text-muted)] mb-1">Applicants</p>
                        <p className="text-2xl font-bold">{selectedOpportunity.applicants}</p>
                      </div>
                      <div className="text-center p-3 bg-[var(--bg-secondary)] rounded-lg">
                        <p className="text-sm text-[var(--text-muted)] mb-1">Shortlisted</p>
                        <p className="text-2xl font-bold">12</p>
                      </div>
                      <div className="text-center p-3 bg-[var(--bg-secondary)] rounded-lg">
                        <p className="text-sm text-[var(--text-muted)] mb-1">Interviews</p>
                        <p className="text-2xl font-bold">{selectedOpportunity.interviews}</p>
                      </div>
                      <div className="text-center p-3 bg-[var(--bg-secondary)] rounded-lg">
                        <p className="text-sm text-[var(--text-muted)] mb-1">Matched</p>
                        <p className="text-2xl font-bold">2</p>
                      </div>
                      <div className="text-center p-3 bg-[var(--bg-secondary)] rounded-lg">
                        <p className="text-sm text-[var(--text-muted)] mb-1">In Training</p>
                        <p className="text-2xl font-bold">0</p>
                      </div>
                      <div className="text-center p-3 bg-[var(--bg-secondary)] rounded-lg">
                        <p className="text-sm text-[var(--text-muted)] mb-1">Rejected</p>
                        <p className="text-2xl font-bold">8</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Timeline/History */}
              <Card>
                <CardHeader>
                  <CardTitle>Timeline / History</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-status-positive-bg flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4 text-status-positive" />
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-sm">Opportunity Created</p>
                        <p className="text-xs text-[var(--text-muted)]">{selectedOpportunity.postedDate}</p>
                      </div>
                    </div>
                    {selectedOpportunity.status === "Active" && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-4 h-4 text-foreground" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm">Published</p>
                          <p className="text-xs text-[var(--text-muted)]">{selectedOpportunity.postedDate}</p>
                          {selectedOpportunity.seats ? <p className="text-xs text-[var(--text-muted)]">Closes itself when {selectedOpportunity.seats} offer{selectedOpportunity.seats === 1 ? " is" : "s are"} accepted.</p> : null}
                        </div>
                      </div>
                    )}
                    {selectedOpportunity.status === "Closed" && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                          <XCircle className="w-4 h-4 text-[var(--text-body)]" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm">Closed</p>
                          <p className="text-xs text-[var(--text-muted)]">May 20, 2026</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Actions: one bar pinned to the bottom of the panel (owner's pick A).
                  The destructive action sits alone on the left. */}
              <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-wrap items-center gap-2 border-t border-divider bg-panel p-4">
                {selectedOpportunity.status === "Active" && (
                  <>
                    <Button variant="danger" size="sm" onClick={handleCloseOpportunity}><XCircle className="size-4" />Close role</Button>
                    <span className="ml-auto flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" onClick={handleEditOpportunity}><Edit className="size-4" />Edit</Button>
                      <Button variant="secondary" size="sm" onClick={handleViewPipeline}><BarChart3 className="size-4" />Pipeline</Button>
                      <Button size="sm" onClick={handleSearchCandidates}><Users className="size-4" />See applicants</Button>
                    </span>
                  </>
                )}
                {selectedOpportunity.status === "Draft" && (
                  <>
                    <Button variant="danger" size="sm" onClick={handleDelete}><Trash2 className="size-4" />Delete draft</Button>
                    <span className="ml-auto flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" onClick={handleEditOpportunity}><Edit className="size-4" />Edit</Button>
                      <Button size="sm" onClick={handlePublish}><CheckCircle2 className="size-4" />Publish</Button>
                    </span>
                  </>
                )}
                {selectedOpportunity.status === "Closed" && (
                  <>
                    <Button variant="quiet" size="sm" onClick={handleArchive}><Archive className="size-4" />Archive</Button>
                    <span className="ml-auto flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" onClick={handleViewPipeline}><BarChart3 className="size-4" />Pipeline history</Button>
                      <Button variant="secondary" size="sm" onClick={handleReactivate}>Reactivate</Button>
                      <Button size="sm" onClick={() => postAgain(selectedOpportunity)}><RotateCcw className="size-4" />Post again</Button>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Opportunity Drawer */}
      {showEditDrawer && selectedOpportunity && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-end z-[60] sm:p-4">
          <div className="w-full max-w-3xl h-full sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-lg sm:border sm:border-card-border bg-[var(--bg-card)] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-[var(--bg-card)] border-b border-[var(--border-main)] p-6 flex justify-between items-start z-10">
              <div>
                <h2 className="text-2xl font-bold">Edit Opportunity</h2>
                <p className="text-[var(--text-muted)] text-sm mt-1">
                  Update opportunity details and matching requirements.
                </p>
              </div>
              <button
                onClick={() => setShowEditDrawer(false)}
                className="p-2 hover:bg-muted rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Opportunity Title</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-input rounded-md bg-[var(--bg-main)]"
                      value={editFormData.title}
                      onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Type</label>
                      <select
                        className="w-full px-3 py-2 border border-input rounded-md bg-[var(--bg-main)]"
                        value={editFormData.type}
                        onChange={(e) => setEditFormData({ ...editFormData, type: e.target.value })}
                      >
                        <option>Internship</option>
                        <option>Training</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Field</label>
                      <input
                        type="text"
                        className="w-full px-3 py-2 border border-input rounded-md bg-[var(--bg-main)]"
                        value={editFormData.field}
                        onChange={(e) => setEditFormData({ ...editFormData, field: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Work Mode</label>
                      <select
                        className="w-full px-3 py-2 border border-input rounded-md bg-[var(--bg-main)]"
                        value={editFormData.workMode}
                        onChange={(e) => setEditFormData({ ...editFormData, workMode: e.target.value })}
                      >
                        <option>Remote</option>
                        <option>On-site</option>
                        <option>Hybrid</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Available Seats</label>
                      <input
                        type="number"
                        className="w-full px-3 py-2 border border-input rounded-md bg-[var(--bg-main)]"
                        value={editFormData.seats}
                        onChange={(e) => setEditFormData({ ...editFormData, seats: parseInt(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Deadline</label>
                      <input
                        type="text"
                        className="w-full px-3 py-2 border border-input rounded-md bg-[var(--bg-main)]"
                        value={editFormData.deadline}
                        onChange={(e) => setEditFormData({ ...editFormData, deadline: e.target.value })}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Description */}
              <Card>
                <CardHeader>
                  <CardTitle>Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <textarea
                    className="w-full px-3 py-2 border border-input rounded-md bg-[var(--bg-main)] min-h-[120px]"
                    value={editFormData.description}
                    onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  />
                </CardContent>
              </Card>

              {/* Requirements */}
              <Card>
                <CardHeader>
                  <CardTitle>Requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Required Skills</label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {editFormData.requiredSkills.map((skill, idx) => (
                        <Badge key={idx} variant="danger"><AlertCircle /> {skill}</Badge>
                      ))}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">Current: {editFormData.requiredSkills.join(", ")}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Preferred Skills</label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {editFormData.preferredSkills.map((skill, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">{skill}</Badge>
                      ))}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">Current: {editFormData.preferredSkills.join(", ")}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Behavioural traits</label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {editFormData.softSkills.map((skill, idx) => (
                        <Badge key={idx} variant="blue" className="text-xs">{skill}</Badge>
                      ))}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">Current: {editFormData.softSkills.join(", ")}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Matching weights: technical vs soft skills only (plan V2 company 3). Interests carry no weight. */}
              <Card>
                <CardHeader>
                  <CardTitle>Matching weights</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-4">
                    <span className="w-28 text-sm">Technical <b className="tabular-nums">{editFormData.technicalWeight}%</b></span>
                    <input type="range" min={10} max={90} step={5} aria-label="Technical versus soft skills" className="flex-1 accent-[var(--signal)]"
                      value={editFormData.technicalWeight} onChange={(e) => { const v = parseInt(e.target.value); setEditFormData({ ...editFormData, technicalWeight: v, softSkillsWeight: 100 - v }); }} />
                    <span className="w-28 text-right text-sm">Soft <b className="tabular-nums">{100 - editFormData.technicalWeight}%</b></span>
                  </div>
                  <p className="text-xs text-muted-foreground">To change each skill's share or the match threshold, use Post again or the full form.</p>
                </CardContent>
              </Card>
            </div>

            <div className="sticky bottom-0 bg-[var(--bg-card)] border-t border-[var(--border-main)] p-6 flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setShowEditDrawer(false)}>
                Cancel
              </Button>
              <Button className="bg-primary hover:bg-primary-hover text-primary-foreground" onClick={handleSaveEdit}>
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Confirmation Modal */}
      {showEditConfirm && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[70] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                <h3 className="text-lg font-bold">Save Opportunity Changes?</h3>
                <p className="text-sm text-[var(--text-muted)]">
                  Updating this opportunity will re-analyze requirements and recalculate candidate match scores.
                </p>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => setShowEditConfirm(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button className="flex-1 bg-primary hover:bg-primary-hover text-primary-foreground" onClick={confirmEditSave}>
                    Save & Recalculate
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Edit Loading Modal */}
      {showEditLoading && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[70] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <h2 className="text-xl font-bold mb-6 text-center">Processing Changes</h2>
              <div className="space-y-3">
                {loadingSteps.map((step, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    {idx < editLoadingStep ? (
                      <div className="w-6 h-6 rounded-full bg-status-positive flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4 text-primary-foreground" />
                      </div>
                    ) : idx === editLoadingStep ? (
                      <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin shrink-0" />
                    ) : (
                      <div className="w-6 h-6 rounded-full border-2 border-[var(--border-main)] shrink-0" />
                    )}
                    <span className={`text-sm ${idx <= editLoadingStep ? "text-[var(--text-main)]" : "text-[var(--text-muted)]"}`}>
                      {step}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Edit Success Modal */}
      {showEditSuccess && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[70] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-status-positive-bg flex items-center justify-center">
                    <Check className="w-6 h-6 text-status-positive" />
                  </div>
                  <h3 className="text-xl font-bold">Opportunity Updated Successfully</h3>
                </div>
                <p className="text-sm text-[var(--text-muted)]">
                  The opportunity was updated and candidate matches are being recalculated.
                </p>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => { setShowEditSuccess(false); setShowDetailsDrawer(true); }} className="flex-1">
                    Back to Details
                  </Button>
                  <Button className="flex-1 bg-primary hover:bg-primary-hover text-primary-foreground" onClick={() => { setShowEditSuccess(false); handleSearchCandidates(); }}>
                    View Candidates
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Close Opportunity Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[60] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                <h3 className="text-lg font-bold">Close Opportunity?</h3>
                <p className="text-sm text-[var(--text-muted)]">
                  This opportunity will stop accepting new applications and will be hidden from student search results.
                  Existing applications, interviews, and pipeline history will remain available.
                </p>
                <div className="p-3 bg-[var(--bg-secondary)] rounded-lg">
                  <p className="text-sm font-semibold mb-1">Selected Opportunity:</p>
                  <p className="font-bold">{selectedOpportunity?.title}</p>
                </div>
                <div>
                  <label className="text-sm font-semibold mb-2 block">Close Reason</label>
                  <select
                    value={closeReason}
                    onChange={(e) => setCloseReason(e.target.value)}
                    className="w-full p-2 border border-input rounded-md bg-[var(--bg-main)]"
                  >
                    <option value="">Select reason...</option>
                    <option>Position filled</option>
                    <option>Training started</option>
                    <option>No longer available</option>
                    <option>Requirements changed</option>
                    <option>Duplicate opportunity</option>
                    <option>Other</option>
                  </select>
                </div>
                <p className="rounded-md bg-muted p-3 text-sm">Everyone you haven't answered gets a polite automatic reply that the role is closed.</p>
                <div>
                  <label className="text-sm font-semibold mb-2 block">Additional Note (Optional)</label>
                  <textarea
                    value={closeNote}
                    onChange={(e) => setCloseNote(e.target.value)}
                    placeholder="Add any additional details..."
                    className="w-full p-3 border border-input rounded-md bg-[var(--bg-main)] min-h-[80px]"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => setShowCloseModal(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button
                    className="flex-1 bg-danger-tint hover:bg-danger-tint text-danger"
                    onClick={handleCloseNext}
                    disabled={!closeReason}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Close Confirmation Modal */}
      {showCloseConfirm && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[70] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-status-negative-bg flex items-center justify-center">
                    <AlertCircle className="w-6 h-6 text-status-negative" />
                  </div>
                  <h3 className="text-xl font-bold">Confirm Close</h3>
                </div>
                <p className="text-sm text-[var(--text-muted)]">
                  Are you sure you want to close this opportunity? Students will no longer be able to apply.
                </p>
                <label className="flex items-start gap-2 p-3 border border-[var(--border-main)] rounded-lg cursor-pointer hover:bg-[var(--bg-secondary)]">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={closeConfirmChecked}
                    onChange={(e) => setCloseConfirmChecked(e.target.checked)}
                  />
                  <span className="text-sm">
                    I understand this opportunity will no longer accept new applications.
                  </span>
                </label>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => { setShowCloseConfirm(false); setCloseConfirmChecked(false); }} className="flex-1">
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    onClick={confirmClose}
                    disabled={!closeConfirmChecked}
                    className="flex-1"
                  >
                    Close Opportunity
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Close Success Modal */}
      {showCloseSuccess && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[70] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-background0/20 flex items-center justify-center">
                    <XCircle className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-bold">Opportunity Closed</h3>
                </div>
                <p className="text-sm text-[var(--text-muted)]">
                  {selectedOpportunity?.title} is now closed. Students can no longer apply, but existing pipeline history is preserved.
                </p>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => { setShowCloseSuccess(false); setShowDetailsDrawer(false); }} className="flex-1">
                    Back to Opportunities
                  </Button>
                  <Button className="flex-1 bg-primary hover:bg-primary-hover text-primary-foreground" onClick={() => { setShowCloseSuccess(false); handleViewPipeline(); }}>
                    View Pipeline History
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Publish Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[60] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                <h3 className="text-lg font-bold">Publish Opportunity?</h3>
                <p className="text-sm text-[var(--text-muted)]">
                  This opportunity will become visible to students and the system will start recommending matched candidates.
                </p>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => setShowPublishModal(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button className="flex-1 bg-primary hover:bg-primary-hover text-primary-foreground" onClick={confirmPublish}>
                    Publish Opportunity
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[60] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                <h3 className="text-lg font-bold">Delete Draft?</h3>
                <p className="text-sm text-[var(--text-muted)]">
                  This draft will be permanently removed.
                </p>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => setShowDeleteModal(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button variant="danger" onClick={confirmDelete} className="flex-1">
                    Delete Draft
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Reactivate Modal */}
      {showReactivateModal && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[60] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                <h3 className="text-lg font-bold">Reactivate Opportunity?</h3>
                <p className="text-sm text-[var(--text-muted)]">
                  This opportunity will become visible to students again and will accept new applications.
                </p>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => setShowReactivateModal(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button className="flex-1 bg-status-positive-bg hover:bg-status-positive-bg text-status-positive" onClick={confirmReactivate}>
                    Reactivate
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Archive Modal */}
      {showArchiveModal && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-[60] p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                <h3 className="text-lg font-bold">Archive Opportunity?</h3>
                <p className="text-sm text-[var(--text-muted)]">
                  This opportunity will be archived. Its history will remain available, but it will be removed from active management views.
                </p>
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => setShowArchiveModal(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button variant="danger" onClick={confirmArchive} className="flex-1">
                    Archive
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
