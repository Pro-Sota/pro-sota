
export type EventType =
  | "meeting"
  | "site_visit"
  | "task"
  | "deadline"
  | "submission"
  | "project";

export type CalendarEvent = {
  /** Unique calendar event identifier. */
  id: string;

  /** Original database event identifier, when applicable. */
  event_id?: string;

  title: string;

  /** Primary calendar date, formatted as YYYY-MM-DD. */
  date: string;

  /** Optional date range, formatted as YYYY-MM-DD. */
  startDate?: string;
  endDate?: string;

  /** Calendar event lifecycle status. */
  status?: "scheduled" | "cancelled";

  /** Cancellation metadata, when applicable. */
  cancelled_at?: string | null;
  cancelled_by?: string | null;
  cancellation_reason?: string | null;

  /** Display time, formatted as HH:mm. */
  time?: string;

  type: EventType;

  /** Related entity information. */
  project?: string;
  projectId?: string;

  task?: string;
  taskId?: string;

  submission?: string;
  submissionId?: string;

  client?: string;
  clientId?: string;

  location?: string;
  description?: string;

  /** Origin of the event in the application. */
  source: EventType;
  sourceId?: string;

  /** Indicates a deadline generated from another record. */
  isGeneratedDeadline?: boolean;

  /** Original date-time values from the database. */
  start_at?: string;
  end_at?: string;

  all_day?: boolean;

  created_by?: string | null;

  /** Associated participants. */
  participant_ids?: string[];
  client_ids?: string[];
  supplier_ids?: string[];
};
