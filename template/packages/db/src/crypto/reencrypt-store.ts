export type ReencryptCheckpoint = {
  targetIndex: number;
  afterId: string | null;
};

export type ReencryptStateStore = {
  load(): Promise<ReencryptCheckpoint>;
  save(checkpoint: ReencryptCheckpoint): Promise<void>;
};

export function memoryReencryptStore(
  initial: ReencryptCheckpoint = { targetIndex: 0, afterId: null },
): ReencryptStateStore {
  let state = { ...initial };
  return {
    async load() {
      return { ...state };
    },
    async save(checkpoint) {
      state = { ...checkpoint };
    },
  };
}
