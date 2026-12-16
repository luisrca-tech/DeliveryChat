import type { Logger } from "drizzle-orm";
import { recordQuery } from "../lib/middleware/queryCounterStore.js";

export class QueryCountingLogger implements Logger {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- required by the Logger interface
  logQuery(query: string, _params: unknown[]): void {
    recordQuery(query);
  }
}
