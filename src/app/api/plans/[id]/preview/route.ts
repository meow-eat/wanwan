import { previewPlan } from "@/features/plans/server/apply";
import { planAction } from "@/features/plans/server/route";

export const POST = planAction(previewPlan);
