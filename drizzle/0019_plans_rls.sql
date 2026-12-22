-- Row level security for plans (docs/decisions/018-plans.md, 005-row-level-security.md).
-- A plan is private to one person (SPEC, Plans). Its tasks, days and skips follow the plan.

ALTER TABLE plans ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE plan_tasks ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE plan_days ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE plan_skips ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- WITH CHECK also stops a plan from being handed to someone else by changing user_id.
CREATE POLICY plans_all ON plans
	USING (user_id = app_current_user_id())
	WITH CHECK (user_id = app_current_user_id());--> statement-breakpoint

-- The inner SELECT runs under the plans policy, so only the viewer's own plan ids match.
CREATE POLICY plan_tasks_all ON plan_tasks
	USING (EXISTS (SELECT 1 FROM plans p WHERE p.id = plan_id))
	WITH CHECK (EXISTS (SELECT 1 FROM plans p WHERE p.id = plan_id));--> statement-breakpoint
CREATE POLICY plan_days_all ON plan_days
	USING (EXISTS (SELECT 1 FROM plans p WHERE p.id = plan_id))
	WITH CHECK (EXISTS (SELECT 1 FROM plans p WHERE p.id = plan_id));--> statement-breakpoint
CREATE POLICY plan_skips_all ON plan_skips
	USING (EXISTS (SELECT 1 FROM plans p WHERE p.id = plan_id))
	WITH CHECK (EXISTS (SELECT 1 FROM plans p WHERE p.id = plan_id));
