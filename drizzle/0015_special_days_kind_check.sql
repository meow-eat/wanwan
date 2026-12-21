-- An anniversary belongs to a duo group; a birthday or other day belongs to one person
-- (docs/decisions/015-special-days.md). The service says it first; this keeps a bad row out.
ALTER TABLE special_days ADD CONSTRAINT special_days_kind_owner
	CHECK ((kind = 'anniversary') = (group_id IS NOT NULL));
