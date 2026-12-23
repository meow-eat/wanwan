-- Holds an event while it is being answered, so a move to another group waits for the answer, or
-- the answer waits for the move and sees the new group (#47). Returns the group after any wait.
-- SECURITY DEFINER: locking a row needs update rights, and most members who answer have none.
CREATE FUNCTION app_hold_event(p_event_id uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_group uuid;
BEGIN
	-- Outsiders learn nothing and lock nothing.
	SELECT group_id INTO v_group FROM events WHERE id = p_event_id;
	IF v_group IS NULL OR NOT app_is_member(v_group) THEN
		RETURN NULL;
	END IF;
	SELECT group_id INTO v_group FROM events
		WHERE id = p_event_id AND deleted_at IS NULL FOR SHARE;
	RETURN v_group;
END
$$;
