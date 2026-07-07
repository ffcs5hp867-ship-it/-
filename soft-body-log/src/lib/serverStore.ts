import type { AppSnapshot } from "./types";

export const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

const globalStore = globalThis as typeof globalThis & {
  softBodyLogStore?: AppSnapshot;
};

export function getMemoryStore(): AppSnapshot {
  if (!globalStore.softBodyLogStore) {
    globalStore.softBodyLogStore = {
      dailyLogs: [],
      painEvents: [],
      supplementCycles: [],
      ovarianTracking: []
    };
  }

  return globalStore.softBodyLogStore;
}
