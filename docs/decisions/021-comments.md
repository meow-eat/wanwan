# 021: Comments on events

Status: accepted (M4, #48). Choices 1 to 6 were put to the owner before the work started.

1. **A comment keeps the group it was written in** (`event_comments.group_id`). Only comments of the
   event's current group are shown. A move to another group, to personal, or a Hidden event that
   leaves with its creator shows nobody else the old words. Moving back shows them again.
   RSVPs are cleared on a move instead; comments are other people's words, so one person's move
   does not destroy them.
2. **No thread on personal or Hidden events.** Friends and duo events have one, whatever their
   status, and a repeating series has one for all dates.
3. **A deleted comment just disappears** (soft delete). The app role may update `deleted_at` only.
4. **Each comment shows a short time.** No avatar, as in the design.
5. **20 per page**, oldest at the top, "Show earlier". No polling.
6. **Enter makes a new line**; the arrow button sends. Links are plain text.

The client sends the group of the thread it shows. If the event is in another group by then, or
moves during the request, the answer is `CONFLICT`; hidden from the sender, `NOT_FOUND`. Comments
and RSVPs share this check (`holdInGroup`), which locks the membership, then the event, and reads it
again; someone leaving or losing the group at that moment gets `NOT_FOUND`. After a `CONFLICT` the
card loads the thread the event has now and keeps the typed text; the writer sends again.
