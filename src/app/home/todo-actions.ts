"use server";

import { and, count, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { feedback, sessions, suggestions } from "@/db/schema";
import {
  dueInDaysFromNow,
  formatDueLabel,
  isReminderChoice,
} from "@/lib/reminder-when";
import { ensureSessionId } from "@/lib/session";
import { recordAiRun } from "@/lib/ai-runs";
import {
  PERSONAL_DATA_MESSAGE,
  hasPersonalData,
} from "@/lib/personal-data";
import { firstPreviewHref } from "@/lib/preview";
import {
  CUSTOM_REMINDER_LIMIT_MESSAGE,
  GUIDANCE_NOTE,
  MAX_CUSTOM_REMINDERS,
} from "@/lib/suggestion-validation";
import {
  MAX_TODO_TEXT_LENGTH,
  TodoAnalysisFailure,
  analyzeTodo,
} from "@/lib/todo-analysis";
import { SAFETY_NOTE } from "@/lib/problem-analysis";

const MAX_TODO_ITEMS = 10;

const TODO_LIMIT_MESSAGE =
  "You already have 10 things on your to-do list. Mark one done or remove one, then add another.";

const ADD_ERROR = "We couldn't add that just now. Please try again.";

const UPDATE_ERROR = "We couldn't update that just now. Please try again.";

const REMINDER_ERROR = "We couldn't save that reminder just now. Please try again.";

// Logs the real reason a to-do action failed, for the terminal and Vercel logs.
// Only the stage and the error text are printed: never the API key, request
// headers or the customer's own text.
function logTodoFailure(stage: string, error: unknown): void {
  const name = error instanceof Error ? error.name : "UnknownError";
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[todo] add failed at ${stage}: ${name}: ${message}`);
}

// My plan works without a rating, so a to-do item can be the first thing a
// customer does. A fresh anonymous session is created in that case.
async function requireSession(): Promise<string> {
  return ensureSessionId();
}

export type TodoAddState = {
  error: string | null;
  addedId: string | null;
};

export async function addTodoItem(
  _previousState: TodoAddState,
  formData: FormData,
): Promise<TodoAddState> {
  void _previousState;

  const sessionId = await requireSession();
  const raw = formData.get("todoText");

  if (typeof raw !== "string") {
    return { error: ADD_ERROR, addedId: null };
  }

  const text = raw.trim();

  if (text.length === 0) {
    return { error: "Please type what you want to sort out.", addedId: null };
  }

  if (text.length > MAX_TODO_TEXT_LENGTH) {
    return {
      error: `Please keep it under ${MAX_TODO_TEXT_LENGTH} characters.`,
      addedId: null,
    };
  }

  if (hasPersonalData(text)) {
    return { error: PERSONAL_DATA_MESSAGE, addedId: null };
  }

  try {
    await db
      .insert(sessions)
      .values({ id: sessionId })
      .onConflictDoNothing({ target: sessions.id });

    const [used] = await db
      .select({ total: count() })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.sessionId, sessionId),
          eq(suggestions.source, "todo"),
          inArray(suggestions.status, ["shown", "saved", "snoozed"]),
        ),
      );

    if ((used?.total ?? 0) >= MAX_TODO_ITEMS) {
      return { error: TODO_LIMIT_MESSAGE, addedId: null };
    }
  } catch (error) {
    logTodoFailure("database write", error);
    return { error: ADD_ERROR, addedId: null };
  }

  let analysis;

  try {
    analysis = await analyzeTodo(text);
  } catch (error) {
    const stage =
      error instanceof TodoAnalysisFailure ? error.stage : "AI call";
    logTodoFailure(stage, error);
    await recordAiRun(sessionId, "todo", false);
    return {
      error: "We couldn't look at that just now. Please try again.",
      addedId: null,
    };
  }

  await recordAiRun(sessionId, "todo", true);

  const shared = {
    sessionId,
    source: "todo",
    reasonQuote: text,
    guidanceNote: GUIDANCE_NOTE,
    status: "shown" as const,
  };

  const values: typeof suggestions.$inferInsert =
    analysis.kind === "service"
      ? {
          ...shared,
          todoKind: "service",
          category: analysis.category,
          title: analysis.category,
          dueText: analysis.dueText,
          dueInDays: analysis.dueInDays,
          confidence: analysis.confidence,
          readyBrief: analysis.readyBrief,
        }
      : analysis.kind === "unsupported"
        ? {
            ...shared,
            todoKind: "unsupported",
            category: "Other",
            title: "No service suggestion yet",
            dueText: "Ask your pro",
            dueInDays: 90,
            confidence: "Low",
            readyBrief: "We can't suggest a service for this one yet.",
          }
        : {
            ...shared,
            todoKind: "unsafe",
            category: "Other",
            title: "Safety first",
            dueText: "Right away",
            dueInDays: 0,
            confidence: "High",
            readyBrief: SAFETY_NOTE,
          };

  try {
    const [inserted] = await db
      .insert(suggestions)
      .values(values)
      .returning({ id: suggestions.id });

    revalidatePath("/home");
    return { error: null, addedId: inserted.id };
  } catch (error) {
    logTodoFailure("database write", error);
    return { error: ADD_ERROR, addedId: null };
  }
}

export type TodoItemState = {
  error: string | null;
};

async function updateTodoItem(
  formData: FormData,
  status: "done" | "not_needed",
): Promise<TodoItemState> {
  const sessionId = await requireSession();
  const todoId = formData.get("todoId");

  if (typeof todoId !== "string") {
    return { error: UPDATE_ERROR };
  }

  try {
    await db
      .update(suggestions)
      .set({ status, snoozedUntil: null })
      .where(
        and(
          eq(suggestions.id, todoId),
          eq(suggestions.sessionId, sessionId),
          eq(suggestions.source, "todo"),
        ),
      );
  } catch {
    return { error: UPDATE_ERROR };
  }

  revalidatePath("/home");
  revalidatePath("/reminders");

  return { error: null };
}

export async function completeTodoItem(
  _previousState: TodoItemState,
  formData: FormData,
): Promise<TodoItemState> {
  void _previousState;
  return updateTodoItem(formData, "done");
}

export async function removeTodoItem(
  _previousState: TodoItemState,
  formData: FormData,
): Promise<TodoItemState> {
  void _previousState;
  return updateTodoItem(formData, "not_needed");
}

export type TodoReminderState = {
  status: "idle" | "done" | "error";
  error: string | null;
  saved: {
    suggestionId: string;
    dueLabel: string;
    startIso: string;
  } | null;
};

export async function saveTodoReminder(
  _previousState: TodoReminderState,
  formData: FormData,
): Promise<TodoReminderState> {
  void _previousState;

  const sessionId = await requireSession();
  const todoId = formData.get("todoId");
  const choice = formData.get("choice");
  const whenIso = formData.get("whenIso");
  const offsetRaw = formData.get("offsetMinutes");

  if (
    typeof todoId !== "string" ||
    typeof choice !== "string" ||
    !isReminderChoice(choice) ||
    typeof whenIso !== "string" ||
    whenIso.length === 0
  ) {
    return { status: "error", error: REMINDER_ERROR, saved: null };
  }

  const when = new Date(whenIso);

  if (Number.isNaN(when.getTime())) {
    return { status: "error", error: REMINDER_ERROR, saved: null };
  }

  const offsetMinutes = Number(offsetRaw);
  const safeOffset = Number.isFinite(offsetMinutes)
    ? Math.max(-840, Math.min(840, offsetMinutes))
    : 0;

  const now = new Date();
  const dueInDays = dueInDaysFromNow(when, now);

  if (when.getTime() < now.getTime() - 60_000) {
    return {
      status: "error",
      error: "Please pick a time in the future.",
      saved: null,
    };
  }

  if (dueInDays > 90) {
    return {
      status: "error",
      error: "Please pick a time within the next 90 days.",
      saved: null,
    };
  }

  let todo:
    | {
        id: string;
        source: string;
        todoKind: string | null;
        status: "shown" | "saved" | "snoozed" | "not_needed" | "done";
      }
    | undefined;

  try {
    [todo] = await db
      .select({
        id: suggestions.id,
        source: suggestions.source,
        todoKind: suggestions.todoKind,
        status: suggestions.status,
      })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.id, todoId),
          eq(suggestions.sessionId, sessionId),
        ),
      )
      .limit(1);
  } catch {
    return { status: "error", error: REMINDER_ERROR, saved: null };
  }

  if (!todo || todo.source !== "todo") {
    return {
      status: "error",
      error: "We couldn't find that item. Please add it again.",
      saved: null,
    };
  }

  if (todo.status === "done" || todo.status === "not_needed") {
    return { status: "error", error: REMINDER_ERROR, saved: null };
  }

  // An unsafe note never offers a reminder, and the server refuses one too in
  // case the form is posted directly.
  if (todo.todoKind === "unsafe") {
    return { status: "error", error: SAFETY_NOTE, saved: null };
  }

  if (todo.todoKind !== "service") {
    return {
      status: "error",
      error: "We can't suggest a service for this one yet.",
      saved: null,
    };
  }

  let saved: NonNullable<TodoReminderState["saved"]> | null = null;

  try {
    const [used] = await db
      .select({ total: count() })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.sessionId, sessionId),
          ne(suggestions.source, "plan"),
          inArray(suggestions.status, ["saved", "snoozed"]),
          ne(suggestions.id, todo.id),
        ),
      );

    if ((used?.total ?? 0) >= MAX_CUSTOM_REMINDERS) {
      return {
        status: "error",
        error: CUSTOM_REMINDER_LIMIT_MESSAGE,
        saved: null,
      };
    }

    const dueLabel = formatDueLabel(when, safeOffset);

    await db.batch([
      db
        .update(suggestions)
        .set({
          status: "saved",
          reminderChoice: choice,
          dueAt: when,
          snoozedUntil: null,
        })
        .where(
          and(
            eq(suggestions.id, todo.id),
            eq(suggestions.sessionId, sessionId),
          ),
        ),
      db.insert(feedback).values({
        sessionId,
        suggestionId: todo.id,
        kind: "saved",
        value: "saved",
      }),
    ]);

    revalidatePath("/home");
    revalidatePath("/reminders");

    saved = { suggestionId: todo.id, dueLabel, startIso: when.toISOString() };
  } catch {
    return { status: "error", error: REMINDER_ERROR, saved: null };
  }

  if (saved) {
    const href = await firstPreviewHref(sessionId, saved.suggestionId, "/home");

    if (href) {
      redirect(href);
    }
  }

  return { status: "done", error: null, saved };
}
