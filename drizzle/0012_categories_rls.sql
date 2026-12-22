-- Row level security for categories (docs/decisions/005-row-level-security.md).
-- A category is the person's own (user_id) or a group's (group_id), never both (CHECK in 0000).

-- Only the owner changes a group's categories. A duo has no real "owner" between two equals, so
-- either person may. An archived group has no current members, so nobody can change it.
CREATE FUNCTION app_can_manage_categories(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT app_is_owner(p_group_id) OR (
		app_is_member(p_group_id)
		AND EXISTS (SELECT 1 FROM groups WHERE id = p_group_id AND kind = 'duo')
	)
$$;--> statement-breakpoint

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

CREATE POLICY categories_select ON categories FOR SELECT USING (
	user_id = app_current_user_id()
	OR (group_id IS NOT NULL AND (app_is_member(group_id) OR app_can_read_archive(group_id)))
);--> statement-breakpoint
CREATE POLICY categories_insert ON categories FOR INSERT WITH CHECK (
	user_id = app_current_user_id()
	OR (group_id IS NOT NULL AND app_can_manage_categories(group_id))
);--> statement-breakpoint
CREATE POLICY categories_update ON categories FOR UPDATE
	USING (user_id = app_current_user_id()
		OR (group_id IS NOT NULL AND app_can_manage_categories(group_id)))
	WITH CHECK (user_id = app_current_user_id()
		OR (group_id IS NOT NULL AND app_can_manage_categories(group_id)));--> statement-breakpoint
CREATE POLICY categories_delete ON categories FOR DELETE USING (
	user_id = app_current_user_id()
	OR (group_id IS NOT NULL AND app_can_manage_categories(group_id))
);

-- No policy on purpose: the app role cannot touch this table, only the function below can.
ALTER TABLE category_seeds ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- Creates the default categories once per owner. The unique row in category_seeds is the lock, so
-- two first visits at the same moment cannot both create them, and deleting them all later does
-- not bring them back. SECURITY DEFINER because a member who is not the owner may trigger it by
-- opening the list, yet cannot insert into categories. The names and colours come from the app.
CREATE FUNCTION app_seed_categories(p_group_id uuid, p_names text[], p_colors text[])
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_user uuid := app_current_user_id();
	v_seed uuid;
BEGIN
	IF v_user IS NULL THEN
		RETURN;
	END IF;
	-- The caller supplies the list, so it is checked here: same length, no more than the limit
	-- (20, SPEC Limits), every name filled in and short. A bad colour fails the categories_color
	-- CHECK (0013).
	IF p_names IS NULL OR p_colors IS NULL
		OR cardinality(p_names) <> cardinality(p_colors)
		OR cardinality(p_names) > 20
		OR EXISTS (SELECT 1 FROM unnest(p_names) AS n
			WHERE n IS NULL OR btrim(n) = '' OR char_length(n) > 40) THEN
		RAISE EXCEPTION 'invalid default categories' USING ERRCODE = 'invalid_parameter_value';
	END IF;
	IF p_group_id IS NULL THEN
		INSERT INTO category_seeds (user_id) VALUES (v_user)
			ON CONFLICT (user_id) DO NOTHING RETURNING id INTO v_seed;
		IF v_seed IS NOT NULL THEN
			INSERT INTO categories (user_id, name, color, sort)
				SELECT v_user, t.name, t.color, t.ord - 1
				FROM unnest(p_names, p_colors) WITH ORDINALITY AS t(name, color, ord);
		END IF;
	ELSIF app_is_member(p_group_id) THEN
		INSERT INTO category_seeds (group_id) VALUES (p_group_id)
			ON CONFLICT (group_id) DO NOTHING RETURNING id INTO v_seed;
		IF v_seed IS NOT NULL THEN
			INSERT INTO categories (group_id, name, color, sort)
				SELECT p_group_id, t.name, t.color, t.ord - 1
				FROM unnest(p_names, p_colors) WITH ORDINALITY AS t(name, color, ord);
		END IF;
	END IF;
END
$$;--> statement-breakpoint

-- Functions are callable by everyone by default. Only the app role needs this one.
REVOKE EXECUTE ON FUNCTION app_seed_categories(uuid, text[], text[]) FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION app_seed_categories(uuid, text[], text[]) TO wanwan_app;
