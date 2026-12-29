import { z } from "zod";

export const StatusEnum = z.enum(["Confirmed", "Unclear", "Missing"]);
export const CategoryEnum = z.enum([
  "Deliverables",
  "Features",
  "Timeline",
  "Budget",
  "Content Ownership",
  "Definition of Done",
  "Constraints",
]);

export const RequirementItemSchema = z.object({
  id: z.string(),
  category: CategoryEnum,
  status: StatusEnum,
  summary: z.string(),
  source_quote: z.string().nullable(),
  reason: z.string(),
});

export const BriefFieldSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
  confirmed: z.boolean(),
});

export const ChecklistItemSchema = z.object({
  id: z.string(),
  text: z.string(),
  confirmed: z.boolean(),
  checked: z.boolean(),
});

export const ClientQuestionSchema = z.object({
  id: z.string(),
  priority: z.enum(["Critical Blocker", "Clarifying Detail"]),
  question: z.string(),
  relatedTo: z.string(),
});

export const BriefAnalysisSchema = z.object({
  engine: z.enum(["hybrid-llm", "deterministic"]),
  readinessScore: z.number().min(0).max(100),
  items: z.array(RequirementItemSchema),
  briefFields: z.array(BriefFieldSchema),
  checklist: z.array(ChecklistItemSchema),
  clientQuestions: z.array(ClientQuestionSchema),
});

export type BriefAnalysis = z.infer<typeof BriefAnalysisSchema>;
export type RequirementItem = z.infer<typeof RequirementItemSchema>;
