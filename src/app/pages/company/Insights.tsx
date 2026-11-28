import { KpiCard, KpiRow } from "../../components/ui/KpiCard";
import { getReviewsForCompany } from "../../data/companyData";
import { toast } from "sonner";
import { useNavigate } from "react-router";
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { Progress } from "../../components/ui/progress";
import {
  BarChart3,
  TrendingUp,
  Users,
  Target,
  Clock,
  Star,
  Briefcase,
  Eye,
  UserCheck,
  X,
  CheckCircle2,
  Loader2
} from "lucide-react";

export function CompanyInsights() {
  const navigate = useNavigate();
  const [showUpdateRequirementsModal, setShowUpdateRequirementsModal] = useState(false);
  const [showPreviewCandidates, setShowPreviewCandidates] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [recommendationApplied, setRecommendationApplied] = useState(false);

  const recalculationSteps = [
    "Updating opportunity requirements",
    "Re-analyzing skill criteria",
    "Recalculating candidate match scores",
    "Refreshing candidate recommendations",
    "Updating pipeline insights"
  ];

  const newPotentialCandidates = [
    {
      name: "Alex Chen",
      currentMatch: 84,
      afterMatch: 94,
      reason: "Strong React and TypeScript, missing SQL"
    },
    {
      name: "Sarah Johnson",
      currentMatch: 79,
      afterMatch: 91,
      reason: "Strong frontend skills, good communication"
    },
    {
      name: "Michael Zhang",
      currentMatch: 74,
      afterMatch: 87,
      reason: "Strong UI development background"
    }
  ];

  const handleApplyRecommendation = () => {
    setShowConfirmModal(true);
  };

  const handleConfirmApply = () => {
    if (!confirmChecked) {
      alert("Please confirm that you understand the changes");
      return;
    }
    setShowConfirmModal(false);
    setShowLoadingModal(true);
    setCurrentStep(0);

    const interval = setInterval(() => {
      setCurrentStep(prev => {
        if (prev >= recalculationSteps.length - 1) {
          clearInterval(interval);
          setTimeout(() => {
            setShowLoadingModal(false);
            setShowSuccessModal(true);
            setRecommendationApplied(true);
          }, 500);
          return prev;
        }
        return prev + 1;
      });
    }, 800);
  };

  const reviews = getReviewsForCompany("c1");
  const praised = Array.from(new Set(reviews.flatMap((r) => r.skills))).slice(0, 4);
  const toImprove = ["Share the interview format in advance", "Send a weekly plan during training", "Reply faster after the first interview"];

  return (
    <div className="space-y-6">
      <KpiRow>
        <KpiCard label="Applicants" value={recommendationApplied ? 165 : 109} hint={`Up ${recommendationApplied ? 51 : 23}% this month`} />
        <KpiCard label="Average match" value={`${recommendationApplied ? 89 : 76}%`} hint={`Up ${recommendationApplied ? 17 : 8} points`} />
        <KpiCard label="Interview rate" value="42%" hint="Of shortlisted students" />
        <KpiCard label="Time to hire" value="18 days" hint="3 days faster than last term" />
      </KpiRow>

      {/* What students say about you: from students' public reviews of this company */}
      <section aria-labelledby="say" className="rounded-lg border border-card-border bg-card p-5 shadow-soft sm:p-6">
        <h2 id="say" className="text-lg font-semibold">What students say about you</h2>
        <p className="text-sm text-muted-foreground">From {reviews.length} student reviews after interviews and training.</p>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          {([["Students like", praised, "text-status-positive"], ["Students would change", toImprove, "text-status-waiting"]] as const).map(([label, items, tone]) => (
            <div key={label}>
              <h3 className={`mb-2 text-sm font-semibold ${tone}`}>{label}</h3>
              <ul className="space-y-1.5 text-sm">{items.map((t) => <li key={t} className="rounded-md bg-muted px-3 py-2">{t}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {/* Requirement bottleneck */}
      {recommendationApplied ? (
        <Card className="bg-muted border-transparent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-status-positive" />
              Recommendation Applied
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[var(--text-muted)]">
              SQL is now marked as nice-to-have for Frontend Engineering Intern. Match quality improved.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-muted border-card-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-foreground" />
              Requirement bottleneck
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-card rounded-lg border border-card-border">
              <h4 className="font-semibold mb-2">Adjust Required Skills for Better Matches</h4>
              <p className="text-sm text-[var(--text-muted)] mb-3">
                Your Frontend Engineering role requires <strong>SQL</strong> as a must-have skill, but 78% of high-quality
                React developers in the platform don't list SQL. Making SQL "nice-to-have" instead could increase your
                candidate pool by <strong>56 qualified applicants (avg match 89%)</strong>.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" className="bg-primary hover:bg-primary-hover text-primary-foreground" onClick={() => setShowUpdateRequirementsModal(true)}>
                  Update Requirements
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate("/company/candidates?role=o1")}>See affected candidates</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Opportunity Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-foreground" />
              Opportunity Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <p className="font-semibold text-sm">Frontend Engineering Intern</p>
                    <p className="text-xs text-[var(--text-muted)]">{recommendationApplied ? 98 : 42} applicants</p>
                  </div>
                  <Badge variant="success">Active</Badge>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--text-muted)]">Profile Views</span>
                    <span className="font-semibold">{recommendationApplied ? 492 : 328}</span>
                  </div>
                  <Progress value={82} className="h-2" />
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--text-muted)]">Avg Match Score</span>
                    <span className="font-semibold text-status-positive">{recommendationApplied ? 89 : 76}%</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--border-main)]">
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <p className="font-semibold text-sm">Backend Developer Trainee</p>
                    <p className="text-xs text-[var(--text-muted)]">0 applicants</p>
                  </div>
                  <Badge variant="warning">Draft</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Publish to start receiving applications
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Candidate Quality Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-foreground" />
              Candidate Quality Trends
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold">Match Score 90%+</span>
                <span className="text-lg font-bold text-status-positive">{recommendationApplied ? 32 : 8}</span>
              </div>
              <Progress value={recommendationApplied ? 33 : 19} className="h-2" />
              <p className="text-xs text-[var(--text-muted)] mt-1">{recommendationApplied ? 33 : 19}% of total applicants</p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold">Match Score 80-89%</span>
                <span className="text-lg font-bold text-foreground">{recommendationApplied ? 45 : 21}</span>
              </div>
              <Progress value={50} className="h-2" />
              <p className="text-xs text-[var(--text-muted)] mt-1">50% of total applicants</p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold">Match Score 70-79%</span>
                <span className="text-lg font-bold text-status-waiting">13</span>
              </div>
              <Progress value={31} className="h-2" />
              <p className="text-xs text-[var(--text-muted)] mt-1">31% of total applicants</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Skills Gap Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-foreground" />
            Most In-Demand Skills (Missing from Candidates)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg border-[var(--border-main)]">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-semibold">SQL</h4>
                <Badge variant={recommendationApplied ? "success" : "danger"}>{recommendationApplied ? "Nice-to-have" : "Missing: 78%"}</Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] mb-3">
                {recommendationApplied ? "Now marked as nice-to-have" : "Required by you, but missing from most applicants"}
              </p>
              {!recommendationApplied && (
                <Button size="sm" variant="outline" className="w-full" onClick={() => setShowUpdateRequirementsModal(true)}>
                  Make Optional
                </Button>
              )}
            </div>

            <div className="p-4 border rounded-lg border-[var(--border-main)]">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-semibold">AWS</h4>
                <Badge variant="warning">Missing: 45%</Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] mb-3">
                Nice-to-have, but could widen your pool
              </p>
              <Button size="sm" variant="outline" className="w-full" onClick={() => toast("Similar skills students list instead: Azure, Google Cloud, Docker.")}>
                View Alternatives
              </Button>
            </div>

            <div className="p-4 border rounded-lg border-[var(--border-main)]">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-semibold">TypeScript</h4>
                <Badge variant="success">Strong: 89%</Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] mb-3">
                Most candidates have this skill
              </p>
              <Button size="sm" variant="outline" className="w-full" onClick={() => toast.success("TypeScript stays required.")}>
                Keep as Required
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Competitive Intelligence */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-foreground" />
            Competitive Intelligence
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-muted rounded-lg border border-card-border">
            <div className="flex items-start gap-3">
              <BarChart3 className="w-5 h-5 text-foreground mt-0.5" />
              <div className="flex-1">
                <h4 className="font-semibold mb-1">Market Demand Rising</h4>
                <p className="text-sm text-[var(--text-muted)]">
                  Frontend developer opportunities increased by 35% this month. Your current compensation
                  offering is <strong>12% below market average</strong> for similar roles. Consider adjusting
                  to attract top talent.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 border rounded-lg border-[var(--border-main)]">
              <p className="text-xs font-semibold text-[var(--text-muted)] mb-1">YOUR AVG RESPONSE TIME</p>
              <p className="text-2xl font-bold">2.4 days</p>
              <p className="text-xs text-status-positive mt-1">
                ↓ 18% faster than industry
              </p>
            </div>

            <div className="p-3 border rounded-lg border-[var(--border-main)]">
              <p className="text-xs font-semibold text-[var(--text-muted)] mb-1">CANDIDATE RATING</p>
              <div className="flex items-center gap-2">
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
 star <= 4 ? "text-status-waiting fill-status-waiting" : "text-muted-foreground"
 }`}
                    />
                  ))}
                </div>
                <span className="text-xl font-bold">4.2</span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1">Based on 8 reviews</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Update Requirements Modal */}
      {showUpdateRequirementsModal && (
        <div className="fixed inset-0 bg-overlay z-50 flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-4xl my-8">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold">Update Opportunity Requirements</h2>
                  <p className="text-[var(--text-muted)]">Adjust a requirement and see how many qualified applicants you gain.</p>
                </div>
                <button onClick={() => setShowUpdateRequirementsModal(false)} className="p-2 hover:bg-muted rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-[var(--text-muted)] mb-1">Selected Opportunity</div>
                  <div className="font-semibold">Frontend Engineering Intern</div>
                </div>
                <div>
                  <div className="text-sm text-[var(--text-muted)] mb-1">Status</div>
                  <Badge variant="success">Active</Badge>
                </div>
                <div>
                  <div className="text-sm text-[var(--text-muted)] mb-1">Current Avg Match Score</div>
                  <div className="font-semibold">76%</div>
                </div>
                <div>
                  <div className="text-sm text-[var(--text-muted)] mb-1">Predicted After Update</div>
                  <div className="font-semibold text-status-positive">89%</div>
                </div>
              </div>

              <Card className="bg-muted border-card-border">
                <CardContent className="p-4">
                  <h3 className="font-bold mb-2 flex items-center gap-2">
                    <Badge variant="blue">Suggested</Badge>
                    Suggested change
                  </h3>
                  <h4 className="font-semibold mb-2">Change SQL from "Required Skill" to "Nice-to-Have Skill"</h4>
                  <p className="text-sm text-[var(--text-muted)] mb-4">
                    78% of high-quality React candidates on the platform do not list SQL, but they strongly match the frontend requirements. Making SQL nice-to-have can increase the candidate pool without reducing frontend fit.
                  </p>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="p-3 bg-card rounded-lg">
                      <div className="text-[var(--text-muted)] mb-1">Qualified Applicants</div>
                      <div className="text-2xl font-bold text-status-positive">+56</div>
                    </div>
                    <div className="p-3 bg-card rounded-lg">
                      <div className="text-[var(--text-muted)] mb-1">Avg Match Score</div>
                      <div className="text-xl font-bold">76% → 89%</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-3">Current Requirements</h3>
                    <div className="space-y-2 text-sm">
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-muted)] mb-1">REQUIRED TECHNICAL SKILLS</div>
                        <div className="flex flex-wrap gap-1">
                          {["React", "TypeScript", "Git", "APIs"].map(skill => (
                            <Badge key={skill} variant="blue" className="text-xs">{skill}</Badge>
                          ))}
                          <Badge variant="danger" className="text-xs gap-1">SQL <span className="text-[10px]">Too restrictive</span></Badge>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-3">Proposed Changes</h3>
                    <div className="space-y-2 text-sm">
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-muted)] mb-1">REQUIRED TECHNICAL SKILLS</div>
                        <div className="flex flex-wrap gap-1">
                          {["React", "TypeScript", "Git", "APIs"].map(skill => (
                            <Badge key={skill} variant="blue" className="text-xs">{skill}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-muted)] mb-1">NICE-TO-HAVE SKILLS</div>
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="success" className="text-xs gap-1">SQL <span className="text-[10px]">Suggested</span></Badge>
                          {["Tailwind CSS", "Testing", "UI/UX basics"].map(skill => (
                            <Badge key={skill} variant="outline" className="text-xs">{skill}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-4">Impact Preview</h3>
                  <div className="grid grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-sm text-[var(--text-muted)] mb-1">Candidate Pool</div>
                      <div className="text-xs text-[var(--text-muted)]">Before: 128</div>
                      <div className="text-2xl font-bold text-foreground">184</div>
                      <div className="text-xs text-status-positive">+56</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm text-[var(--text-muted)] mb-1">Avg Match Score</div>
                      <div className="text-xs text-[var(--text-muted)]">Before: 76%</div>
                      <div className="text-2xl font-bold text-foreground">89%</div>
                      <div className="text-xs text-status-positive">+13%</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm text-[var(--text-muted)] mb-1">High-Match Candidates</div>
                      <div className="text-xs text-[var(--text-muted)]">Before: 18</div>
                      <div className="text-2xl font-bold text-foreground">42</div>
                      <div className="text-xs text-status-positive">+24</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm text-[var(--text-muted)] mb-1">Requirement Strictness</div>
                      <div className="text-xs text-[var(--text-muted)]">Before: High</div>
                      <div className="text-lg font-bold text-status-positive">Balanced</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowUpdateRequirementsModal(false)} className="flex-1">Cancel</Button>
                <Button variant="outline" onClick={() => setShowPreviewCandidates(true)} className="flex-1">Preview Candidates</Button>
                <Button onClick={handleApplyRecommendation} className="flex-1">Apply Recommendation</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Preview Candidates Modal */}
      {showPreviewCandidates && (
        <div className="fixed inset-0 bg-overlay z-[60] flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-xl font-bold">New Potential Matches</h3>
                <button onClick={() => setShowPreviewCandidates(false)} className="p-2 hover:bg-muted rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 mb-6">
                {newPotentialCandidates.map((candidate, i) => (
                  <Card key={i} className="bg-[var(--bg-secondary)]">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold">{candidate.name}</h4>
                        <div className="flex gap-2 text-sm">
                          <span className="text-[var(--text-muted)]">Current: {candidate.currentMatch}%</span>
                          <span className="text-status-positive font-semibold">→ After: {candidate.afterMatch}%</span>
                        </div>
                      </div>
                      <p className="text-sm text-[var(--text-muted)]">{candidate.reason}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowPreviewCandidates(false)} className="flex-1">Back</Button>
                <Button onClick={() => {
                  setShowPreviewCandidates(false);
                  handleApplyRecommendation();
                }} className="flex-1">Apply Recommendation</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Confirm Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-overlay z-[60] flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-4">Apply Suggested change?</h3>
              <p className="text-sm text-[var(--text-muted)] mb-4">
                This will update the requirements for Frontend Engineering Intern and recalculate match scores for related students.
              </p>

              <Card className="bg-[var(--bg-secondary)] mb-4">
                <CardContent className="p-4 text-sm space-y-2">
                  <div>• SQL will move from Required to Nice-to-have</div>
                  <div>• Candidate pool expected to increase by 56</div>
                  <div>• Average match score expected to improve from 76% to 89%</div>
                </CardContent>
              </Card>

              <label className="flex items-start gap-2 mb-6 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmChecked}
                  onChange={(e) => setConfirmChecked(e.target.checked)}
                  className="w-4 h-4 mt-1"
                />
                <span className="text-sm">I understand that this change will update opportunity requirements and recalculate matches.</span>
              </label>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowConfirmModal(false)} className="flex-1">Cancel</Button>
                <Button onClick={handleConfirmApply} className="flex-1">Apply & Recalculate</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Loading Modal */}
      {showLoadingModal && (
        <div className="fixed inset-0 bg-overlay z-[60] flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <h3 className="text-xl font-bold mb-6 text-center">Updating Requirements</h3>
              <div className="space-y-3">
                {recalculationSteps.map((step, index) => (
                  <div key={index} className="flex items-center gap-3">
                    {index < currentStep ? (
                      <CheckCircle2 className="w-5 h-5 text-status-positive shrink-0" />
                    ) : index === currentStep ? (
                      <Loader2 className="w-5 h-5 text-foreground animate-spin shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-border shrink-0"></div>
                    )}
                    <span className={index <= currentStep ? "font-medium" : "text-[var(--text-muted)]"}>{step}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-overlay z-[60] flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 rounded-full bg-status-positive-bg flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-status-positive" />
              </div>
              <h3 className="text-xl font-bold mb-2">Requirements Updated Successfully</h3>
              <p className="text-[var(--text-muted)] mb-6">
                SQL is now marked as a nice-to-have skill for Frontend Engineering Intern. Candidate matches are being recalculated.
              </p>

              <Card className="bg-[var(--bg-secondary)] mb-6">
                <CardContent className="p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Avg Match Score:</span>
                    <span className="font-semibold">76% → 89%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Qualified Applicants:</span>
                    <span className="font-semibold text-status-positive">+56</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">High-Match Candidates:</span>
                    <span className="font-semibold text-status-positive">+24</span>
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowSuccessModal(false)} className="flex-1">Back to Insights</Button>
                <Button onClick={() => {
                  setShowSuccessModal(false);
                  window.location.href = "/company/candidates";
                }} className="flex-1">View Updated Candidates</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
