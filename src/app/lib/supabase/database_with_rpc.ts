import type { Database } from "./models";

export type DatabaseWithRpc = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & {
    Functions: Database["public"]["Functions"] & {
      mark_conversation_read: {
        Args: {
          p_conversation_id: string;
        };
        Returns: undefined;
      };
    };
  };
};