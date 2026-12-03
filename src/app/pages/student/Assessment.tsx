import React from "react";
import { useNavigate } from "react-router";
import { Card, CardContent } from "../../components/ui/Card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/Badge";
import { CheckCircle2 } from "lucide-react";
import { apiEnabled } from "../../api/client";
import { studentStrength } from "../../api/studentView";

// Sign-up moved to Register.tsx and the scenarios to Scenarios.tsx (plan V2 phase 4a).

export function ProfileGenerated() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <main className="w-full flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center">
      <Card className="w-full max-w-2xl text-center shadow-lg border-transparent relative overflow-hidden">
        <div className="absolute inset-0 bg-muted z-0"></div>
        <CardContent className="relative z-10 p-8 flex flex-col items-center">
          <div className="w-20 h-20 bg-status-positive-bg text-status-positive rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold mb-4">Profile Generated Successfully!</h1>
          <p className="text-[var(--text-muted)] mb-8">
            Your assessment is complete. Your profile strength is <strong className="text-status-positive">{studentStrength().score}%</strong>. 
            You are ready to be matched with top companies.
          </p>
          
          {!apiEnabled && <div className="w-full bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--border-main)] shadow-sm mb-8 text-left space-y-4">
            <div className="flex justify-between items-center pb-4 border-b border-[var(--border-main)]">
              <span className="font-semibold text-lg flex items-center gap-2">Profile summary</span>
            </div>
            <p className="text-sm">
              "Strong technical foundation in modern web technologies. Excellent team collaborator based on behavioral scenario responses. Best suited for fast-paced agile environments."
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Badge variant="blue">Frontend Focused</Badge>
              <Badge variant="blue">Collaborative</Badge>
              <Badge variant="blue">Problem Solver</Badge>
            </div>
          </div>}
          
          <Button size="lg" onClick={() => navigate("/student/dashboard")}>
            Go to Dashboard
          </Button>
        </CardContent>
      </Card>
      </div>
      </main>
    </div>
  );
}
