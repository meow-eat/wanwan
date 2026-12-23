# 020: Events of a member who leaves

Status: accepted (M4, #42)

- **Owner and creator are two columns.** `owner_id` is who may edit; `created_by` is whose name
  shows. They differ only after the creator leaves a friends group.
- **Hidden events leave with the person** as personal events. Handing them over would show the group
  owner something only the creator could see (owner's choice, 2026-12-23).
- **A deferred trigger on `group_members`, not a change to `app_leave_group`.** It runs at commit,
  when a leaving owner has already been replaced, and it also covers a member that
  `app_restore_group` could not bring back (at the group limit).
- **Deleting a whole group moves nothing**, so a restore gives it back as it was.
- **Rejoining does not give the events back.**
