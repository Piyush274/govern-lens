export type Category = "bias" | "privacy" | "transparency" | "security";
export type Level = "low" | "medium" | "high";
export type OverallLevel = Level | "not_assessed" | "addressed";
export type RiskStatus = "open" | "mitigating" | "addressed";
export type AssessmentStatus = "not_started" | "in_progress" | "completed";
export type ActionKind = "mitigation" | "oversight" | "review";

export const CATEGORIES: Record<Category, string> = {
  bias: "Bias and fairness",
  privacy: "Data privacy",
  transparency: "Transparency",
  security: "Security",
};

export interface Action { id: number; kind: ActionKind; text: string; done: boolean }

export interface Risk {
  id: number;
  category: Category;
  title: string;
  description: string;
  level: Level;
  status: RiskStatus;
  mitigation_note: string;
  actions: Action[];
}

export interface SystemSummary {
  id: number;
  name: string;
  purpose: string;
  industry: string;
  intended_users: string;
  assessment_status: AssessmentStatus;
  overall_level: OverallLevel;
  coverage: Record<Category, OverallLevel>;
  risk_count: number;
  open_risk_count: number;
  actions_done: number;
  actions_total: number;
  next_review_date: string | null;
  review_overdue: boolean;
}

export interface SystemDetail extends SystemSummary {
  risks: Risk[];
  activity: { id: number; user_email: string; event: string; created_at: string }[];
}

export interface DashboardSummary {
  total_systems: number;
  by_status: Record<AssessmentStatus, number>;
  open_risks_by_level: Record<Level, number>;
  risks_by_category: Record<Category, Record<Level, number>>;
  addressed_risks: number;
  attention: { system_id: number; system_name: string; reason: string }[];
}

export interface Catalogue {
  version: string;
  categories: {
    id: Category;
    label: string;
    question: string;
    example: { title: string; description: string };
  }[];
}
