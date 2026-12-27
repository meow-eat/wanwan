import { config } from "@/config";

export const comments = {
  title: "Comments",
  titleWithCount: (count: number) => `Comments · ${count}`,
  empty: "No comments yet.",
  placeholder: "Write a comment",
  send: "Send",
  earlier: "Show earlier",
  delete: "Delete comment",
  deleteTitle: "Delete this comment?",
  deleteBody: "It is removed for everyone in the group.",
  deleteConfirm: "Delete",
  closed: "This group is read-only.",
  moved: "This event moved to another group. Check it before you send.",
};

export const commentFieldErrors = {
  commentLong: `Use at most ${config.comment.bodyMax.toLocaleString("en-US")} characters.`,
};
