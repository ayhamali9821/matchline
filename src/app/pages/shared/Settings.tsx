import React, { useState } from "react";
import { currentUser, logout } from "../../api/sync";
import { currentStudent } from "../../api/studentView";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { toast } from "sonner";
import { api, apiEnabled } from "../../api/client";
import { CenterDialog } from "../../components/ui/SidePanel";
import {
  User, Bell, LogOut, AlertCircle, RefreshCw,
  Clock, CheckCircle2, XCircle, Plus, X, ArrowRight,
} from "lucide-react";
import {
  useStudentRequests, addRequest, type StatusRequest,
} from "../../data/statusRequests";

interface SettingsProps {
  userType: "Student" | "Company" | "Admin";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });
}

function ReqStatusBadge({ status }: { status: StatusRequest["requestStatus"] }) {
  if (status === "Pending Review")
    return (
      <Badge variant="warning" className="text-xs gap-1 whitespace-nowrap">
        <Clock className="w-3 h-3" /> Pending
      </Badge>
    );
  if (status === "Approved")
    return (
      <Badge variant="success" className="text-xs gap-1 whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3" /> Approved
      </Badge>
    );
  return (
    <Badge variant="danger" className="text-xs gap-1 whitespace-nowrap">
      <XCircle className="w-3 h-3" /> Rejected
    </Badge>
  );
}

function getPermittedStatuses(displayStatus: string, requestType: string): string[] {
  if (requestType === "Release from Training") return ["Active / Available"];
  if (displayStatus === "Active / Available") return ["In Training"];
  if (displayStatus === "In Training") return ["Active / Available"];
  if (displayStatus === "Suspended") return ["Active / Available", "In Training"];
  return ["Active / Available"];
}

export function Settings({ userType }: SettingsProps) {
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  // Account dialogs (email, password, delete). Mock only: the backend will do the real change.
  const [dialog, setDialog] = useState<null | "email" | "password" | "delete">(null);
  const [field, setField] = useState({ email: "", current: "", next: "", confirm: "", typed: "", reason: "" });
  const [fieldError, setFieldError] = useState("");
  const closeDialog = () => { setDialog(null); setField({ email: "", current: "", next: "", confirm: "", typed: "", reason: "" }); setFieldError(""); };
  const [busy, setBusy] = useState(false);
  // API mode: real account changes. Demo mode keeps the local messages below.
  const saveDialogApi = async () => {
    setFieldError("");
    if (dialog === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.email)) return setFieldError("Enter a valid email address.");
    if (dialog === "email" && !field.current) return setFieldError("Enter your password.");
    if (dialog === "password" && (field.next.length < 10 || !/[A-Za-z]/.test(field.next) || !/\d/.test(field.next))) return setFieldError("Use at least 10 characters with letters and numbers.");
    if (dialog === "password" && !field.current) return setFieldError("Enter your current password.");
    if (dialog === "password" && field.next !== field.confirm) return setFieldError("The new passwords don't match.");
    if (dialog === "delete" && field.typed !== "DELETE") return setFieldError("Type DELETE to confirm.");
    setBusy(true);
    try {
      if (dialog === "email") { await api("/auth/email", { method: "POST", body: { password: field.current, email: field.email } }); toast.success(`We sent a confirmation link to ${field.email}. Your email changes when you open it.`); }
      if (dialog === "password") { await api("/auth/password", { method: "POST", body: { current: field.current, password: field.next } }); toast.success("Password updated. Other devices were signed out."); }
      if (dialog === "delete") { const r = await api<{ status: string; message?: string; runAt?: string }>("/me/delete", { method: "POST", body: { reason: field.reason.trim() || "No reason given" } });
        toast(r.message ?? `Your account will be deleted on ${r.runAt ? new Date(r.runAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" }) : "the scheduled date"}. Sign in before then to cancel.`); }
      closeDialog();
    } catch (e) { setFieldError((e as Error).message); }
    setBusy(false);
  };
  const saveDialog = () => {
    if (apiEnabled) { void saveDialogApi(); return; }
    if (dialog === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.email)) return setFieldError("Enter a valid email address.");
      toast.success(`We sent a confirmation link to ${field.email}.`);
    } else if (dialog === "password") {
      if (!field.current) return setFieldError("Enter your current password.");
      if (field.next.length < 8 || !/[A-Za-z]/.test(field.next) || !/\d/.test(field.next)) return setFieldError("Use at least 8 characters with a letter and a number.");
      if (field.next !== field.confirm) return setFieldError("The new passwords don't match.");
      toast.success("Password updated.");
    } else if (dialog === "delete") {
      if (field.typed !== "DELETE") return setFieldError('Type DELETE to confirm.');
      toast("Account deletion requested. An admin will confirm it within 2 working days.");
    }
    closeDialog();
  };
  const input = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm";

  // Student-specific
  const student = currentStudent();
  const displayStatus =
    student.status === "Active" ? "Active / Available" : student.status;
  const studentRequests = useStudentRequests("s1");
  const hasPending = studentRequests.some((r) => r.requestStatus === "Pending Review");

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [reqType, setReqType] = useState<"Release from Training" | "Correct My Status">(
    "Correct My Status"
  );
  const [reqStatus, setReqStatus] = useState("");
  const [reqReason, setReqReason] = useState("");
  const [reqExplanation, setReqExplanation] = useState("");
  const [reqErrors, setReqErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRequestDetail, setShowRequestDetail] = useState<string | null>(null);

  function openRequestModal() {
    const defaultType: "Release from Training" | "Correct My Status" =
      displayStatus === "In Training" ? "Release from Training" : "Correct My Status";
    const permitted = getPermittedStatuses(displayStatus, defaultType);
    setReqType(defaultType);
    setReqStatus(permitted[0] || "");
    setReqReason("");
    setReqExplanation("");
    setReqErrors({});
    setShowRequestModal(true);
  }

  function closeRequestModal() {
    setShowRequestModal(false);
  }

  function validateRequest(): boolean {
    const errors: Record<string, string> = {};
    if (!reqType) errors.type = "Request type is required.";
    if (!reqStatus) errors.status = "Requested status is required.";
    if (!reqReason) errors.reason = "Please select a reason.";
    if (reqExplanation.trim().length < 20)
      errors.explanation = "Explanation must be at least 20 characters.";
    if (reqExplanation.trim().length > 2000)
      errors.explanation = "Explanation must be 2000 characters or fewer.";
    setReqErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmitRequest() {
    if (!validateRequest()) return;
    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 900));
    const newRequest: StatusRequest = {
      id: `req-${Date.now()}`,
      studentId: "s1",
      studentName: student.name,
      requestType: reqType,
      currentStatus: displayStatus,
      requestedStatus: reqStatus,
      relatedCompany: "—",
      relatedOpportunity: "—",
      reason: reqReason,
      explanation: reqExplanation.trim(),
      requestStatus: "Pending Review",
      submittedAt: new Date().toISOString(),
    };
    addRequest(newRequest);
    setIsSubmitting(false);
    closeRequestModal();
  }

  const handleLogout = () => {
    setShowLogoutModal(false);
    void logout();
    navigate("/");
  };

  const permittedStatuses = getPermittedStatuses(displayStatus, reqType);
  const detailRequest = showRequestDetail
    ? studentRequests.find((r) => r.id === showRequestDetail)
    : null;

  return (
    <div className="space-y-6">

      <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-2">
      {/* Account Settings */}
      <Card>
        <CardHeader className="px-5 pt-5 sm:px-6 sm:pt-6">
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-foreground" />
            Account Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="flex items-center justify-between py-3 border-b border-[var(--border-main)]">
            <div>
              <h4 className="font-semibold mb-1">Email Address</h4>
              <p className="text-sm text-[var(--text-muted)]">
                {apiEnabled ? currentUser()?.email : <>
                {userType === "Student" && "alex.c@stanford.edu"}
                {userType === "Company" && "hr@stellarcloud.com"}
                {userType === "Admin" && "admin@internmatch.ai"}</>}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setDialog("email")}>
              Change
            </Button>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <h4 className="font-semibold mb-1">Password</h4>
              <p className="text-sm text-[var(--text-muted)]">
                {apiEnabled ? "Use at least 10 characters with letters and numbers." : "Last changed 30 days ago"}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setDialog("password")}>
              Update
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader className="px-5 pt-5 sm:px-6 sm:pt-6">
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-foreground" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="flex items-center justify-between py-3">
            <div>
              <h4 className="font-semibold mb-1">Email Notifications</h4>
              <p className="text-sm text-[var(--text-muted)]">
                Receive important updates via email
              </p>
            </div>
            <input type="checkbox" defaultChecked className="w-4 h-4" />
          </div>
        </CardContent>
      </Card>

      {/* Student Status Change Requests */}
      {userType === "Student" && (
        <Card className="xl:col-span-2">
          <CardHeader className="px-5 pt-5 sm:px-6 sm:pt-6">
            <div className="flex items-start justify-between gap-4">
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-foreground" />
                Status Change Requests
              </CardTitle>
              {!hasPending && (
                <Button size="sm" onClick={openRequestModal}>
                  <Plus className="w-4 h-4 mr-1.5" />
                  Request Change
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4 px-5 pb-5 sm:px-6 sm:pb-6">
            {/* Current status panel */}
            <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-[var(--bg-secondary)]">
              <div>
                <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Current Status
                </p>
                <Badge
                  variant={
                    displayStatus === "Active / Available"
                      ? "success"
                      : displayStatus === "In Training"
                      ? "warning"
                      : "default"
                  }
                >
                  {displayStatus}
                </Badge>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Student
                </p>
                <p className="text-sm font-medium">{student.name}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Related Company
                </p>
                <p className="text-sm text-[var(--text-muted)]">—</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Related Opportunity
                </p>
                <p className="text-sm text-[var(--text-muted)]">—</p>
              </div>
            </div>

            {hasPending && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-status-waiting-bg border border-transparent">
                <Clock className="w-4 h-4 text-status-waiting shrink-0 mt-0.5" />
                <p className="text-sm text-status-waiting">
                  You have a status change request awaiting admin review. New requests
                  cannot be submitted while one is pending.
                </p>
              </div>
            )}

            {/* Request history */}
            {studentRequests.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] italic py-2">
                No status change requests submitted yet.
              </p>
            ) : (
              <div>
                <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                  Request History
                </p>
                <div className="space-y-2">
                  {studentRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-start justify-between gap-3 p-3 border border-[var(--border-main)] rounded-lg"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          <p className="text-sm font-medium">{req.requestType}</p>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                          <p className="text-sm text-[var(--text-main)]">
                            {req.requestedStatus}
                          </p>
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          From: {req.currentStatus} · Submitted{" "}
                          {formatDate(req.submittedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <ReqStatusBadge status={req.requestStatus} />
                        <button
                          onClick={() =>
                            setShowRequestDetail(
                              showRequestDetail === req.id ? null : req.id
                            )
                          }
                          className="text-xs text-foreground hover:underline whitespace-nowrap"
                        >
                          {showRequestDetail === req.id ? "Hide" : "Details"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!hasPending && studentRequests.length > 0 && (
              <div className="pt-1">
                <Button variant="outline" size="sm" onClick={openRequestModal}>
                  <Plus className="w-4 h-4 mr-1.5" />
                  New Request
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Account Actions */}
      <Card>
        <CardHeader className="px-5 pt-5 sm:px-6 sm:pt-6">
          <CardTitle className="flex items-center gap-2">
            <LogOut className="w-5 h-5 text-[var(--text-muted)]" />
            Account Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold mb-1">Logout</h4>
              <p className="text-sm text-[var(--text-muted)]">
                Sign out and return to the Matchline home page.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="text-danger border-transparent hover:bg-danger-tint"
              onClick={() => setShowLogoutModal(true)}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-transparent">
        <CardHeader className="px-5 pt-5 sm:px-6 sm:pt-6">
          <CardTitle className="text-status-negative">Danger Zone</CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold mb-1">Delete Account</h4>
              <p className="text-sm text-[var(--text-muted)]">
                Permanently delete your account and all data
              </p>
            </div>
            <Button size="sm" variant="danger" onClick={() => setDialog("delete")}>
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--bg-card)] rounded-lg max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-status-negative-bg flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-status-negative" />
              </div>
              <h2 className="text-xl font-bold">Log out?</h2>
            </div>
            <p className="text-[var(--text-muted)] mb-6">
              You will be signed out and returned to the Matchline home page.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setShowLogoutModal(false)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Request Status Change Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--bg-card)] rounded-xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-start justify-between px-6 py-5 border-b border-[var(--border-main)] shrink-0">
              <div>
                <h2 className="text-lg font-bold">Request Status Change</h2>
                <p className="text-sm text-[var(--text-muted)]">
                  Submit a request for admin review. You will be notified of the
                  decision.
                </p>
              </div>
              <button
                onClick={closeRequestModal}
                className="p-2 hover:bg-[var(--hover-bg)] rounded-lg text-[var(--text-muted)]"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {/* Context */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-[var(--bg-secondary)] rounded-lg">
                <div>
                  <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    Student
                  </p>
                  <p className="text-sm font-medium">{student.name}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    Current Status
                  </p>
                  <Badge
                    variant={
                      displayStatus === "Active / Available" ? "success" : "warning"
                    }
                    className="text-xs"
                  >
                    {displayStatus}
                  </Badge>
                </div>
              </div>

              {/* Request Type */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Request Type</label>
                <select
                  value={reqType}
                  onChange={(e) => {
                    const t = e.target.value as typeof reqType;
                    setReqType(t);
                    const permitted = getPermittedStatuses(displayStatus, t);
                    setReqStatus(permitted[0] || "");
                    setReqErrors({});
                  }}
                  className="w-full px-3 py-2 border rounded-md border-input bg-[var(--bg-main)] text-sm"
                >
                  {displayStatus === "In Training" && (
                    <option value="Release from Training">
                      Release from Training
                    </option>
                  )}
                  <option value="Correct My Status">Correct My Status</option>
                </select>
                {reqErrors.type && (
                  <p className="text-xs text-status-negative">{reqErrors.type}</p>
                )}
              </div>

              {/* Requested Status */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Requested Status</label>
                <select
                  value={reqStatus}
                  onChange={(e) => setReqStatus(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md border-input bg-[var(--bg-main)] text-sm"
                >
                  {permittedStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {reqErrors.status && (
                  <p className="text-xs text-status-negative">{reqErrors.status}</p>
                )}
              </div>

              {/* Reason */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Reason</label>
                <select
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md border-input bg-[var(--bg-main)] text-sm"
                >
                  <option value="">Select a reason...</option>
                  <option>My current status is incorrect.</option>
                  <option>A company updated my status without my consent.</option>
                  <option>
                    Training or internship has ended but my status was not updated.
                  </option>
                  <option>Technical error or system issue.</option>
                  <option>Other</option>
                </select>
                {reqErrors.reason && (
                  <p className="text-xs text-status-negative">{reqErrors.reason}</p>
                )}
              </div>

              {/* Explanation */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Explanation</label>
                  <span
                    className={`text-xs ${
 reqExplanation.length > 1900
 ? "text-status-waiting "
 : "text-[var(--text-muted)]"
 }`}
                  >
                    {reqExplanation.length}/2000
                  </span>
                </div>
                <textarea
                  value={reqExplanation}
                  onChange={(e) => setReqExplanation(e.target.value)}
                  placeholder="Provide a detailed explanation (at least 20 characters)..."
                  className="w-full px-3 py-2 border rounded-md border-input bg-[var(--bg-main)] text-sm min-h-[100px] resize-y"
                  maxLength={2000}
                />
                {reqErrors.explanation && (
                  <p className="text-xs text-status-negative">{reqErrors.explanation}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border-main)] bg-[var(--bg-secondary)] shrink-0">
              <Button
                variant="outline"
                onClick={closeRequestModal}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button onClick={handleSubmitRequest} disabled={isSubmitting}>
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-card border-t-transparent rounded-full animate-spin" />
                    Submitting...
                  </span>
                ) : (
                  "Submit Request"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Request Detail Modal */}
      {detailRequest && (
        <div
          className="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4"
          onClick={() => setShowRequestDetail(null)}
        >
          <div
            className="bg-[var(--bg-card)] rounded-xl max-w-lg w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-main)]">
              <div>
                <h2 className="text-lg font-bold">Request Details</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Submitted {formatDate(detailRequest.submittedAt)}
                </p>
              </div>
              <button
                onClick={() => setShowRequestDetail(null)}
                className="p-2 hover:bg-[var(--hover-bg)] rounded-lg text-[var(--text-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    Request Type
                  </p>
                  <p className="text-sm">{detailRequest.requestType}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    Status
                  </p>
                  <ReqStatusBadge status={detailRequest.requestStatus} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    From
                  </p>
                  <p className="text-sm">{detailRequest.currentStatus}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    Requested
                  </p>
                  <p className="text-sm">{detailRequest.requestedStatus}</p>
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                  Reason
                </p>
                <p className="text-sm">{detailRequest.reason}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                  Explanation
                </p>
                <p className="text-sm leading-relaxed">{detailRequest.explanation}</p>
              </div>
              {detailRequest.decisionMessage && (
                <div
                  className={`p-3 rounded-lg ${
 detailRequest.requestStatus === "Rejected"
 ? "bg-status-negative-bg border border-transparent "
 : "bg-status-positive-bg border border-transparent "
 }`}
                >
                  <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    Admin Decision
                  </p>
                  <p className="text-sm">{detailRequest.decisionMessage}</p>
                  {detailRequest.reviewedBy && (
                    <p className="text-xs text-[var(--text-muted)] mt-2">
                      Reviewed by {detailRequest.reviewedBy}
                      {detailRequest.reviewedAt
                        ? ` on ${formatDate(detailRequest.reviewedAt)}`
                        : ""}
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end px-6 py-4 border-t border-[var(--border-main)]">
              <Button variant="outline" onClick={() => setShowRequestDetail(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
      <CenterDialog
        open={dialog !== null}
        onOpenChange={(o) => !o && closeDialog()}
        title={dialog === "email" ? "Change email" : dialog === "password" ? "Update password" : "Delete account?"}
        footer={<>
          <Button variant="secondary" onClick={closeDialog}>Cancel</Button>
          <Button variant={dialog === "delete" ? "danger" : "primary"} loading={busy} onClick={saveDialog}>{dialog === "delete" ? "Delete account" : "Save"}</Button>
        </>}
      >
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); saveDialog(); }}>
          {dialog === "email" && (
            <label className="block space-y-1"><span className="font-medium">New email</span>
              <input type="email" autoFocus className={input} value={field.email} onChange={(e) => setField({ ...field, email: e.target.value })} /></label>
          )}
          {dialog === "email" && apiEnabled && (
            <label className="block space-y-1"><span className="font-medium">Your password</span>
              <input type="password" autoComplete="current-password" className={input} value={field.current} onChange={(e) => setField({ ...field, current: e.target.value })} /></label>
          )}
          {dialog === "password" && (["current", "next", "confirm"] as const).map((k) => (
            <label key={k} className="block space-y-1"><span className="font-medium">{k === "current" ? "Current password" : k === "next" ? "New password" : "Confirm new password"}</span>
              <input type="password" autoFocus={k === "current"} className={input} value={field[k]} onChange={(e) => setField({ ...field, [k]: e.target.value })} /></label>
          ))}
          {dialog === "delete" && (
            <>
              <p className="text-muted-foreground">{apiEnabled ? "Your account is deleted after a short waiting period. Sign in before then to cancel. After that, your profile, applications and feedback are removed for good." : "Your profile, applications and feedback will be removed. This can't be undone."}</p>
              {apiEnabled && <label className="block space-y-1"><span className="font-medium">Why are you leaving? <span className="font-normal text-muted-foreground">(optional)</span></span>
                <input className={input} value={field.reason} onChange={(e) => setField({ ...field, reason: e.target.value })} /></label>}
              <label className="block space-y-1"><span className="font-medium">Type DELETE to confirm</span>
                <input autoFocus className={input} value={field.typed} onChange={(e) => setField({ ...field, typed: e.target.value })} /></label>
            </>
          )}
          {fieldError && <p role="alert" className="text-status-negative">{fieldError}</p>}
          <button type="submit" hidden />
        </form>
      </CenterDialog>
    </div>
  );
}
