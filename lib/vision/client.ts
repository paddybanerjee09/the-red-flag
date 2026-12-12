import type { Reply } from "./protocol";
import type { Analysis, Connections } from "./types";

export type Outcome = { result: Analysis } | { error: string };
type Job = { id: number; file: File };
const workerFailure = "Couldn’t start the vision worker. Use a browser with Web Workers, OffscreenCanvas and WebGL.";

/** One lab session, one worker and one inference at a time. IDs must never be reused. */
export class VisionClient {
  private worker?: Worker;
  private connections?: Connections;
  private queue: Job[] = [];
  private running?: number;
  private timer?: ReturnType<typeof setTimeout>;
  private deliver: (id: number, outcome: Outcome) => void;

  constructor(deliver: (id: number, outcome: Outcome) => void) {
    this.deliver = deliver;
  }

  analyze(id: number, file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      this.deliver(id, { error: "Unsupported format. Choose a JPEG, PNG or WebP." });
      return;
    }
    this.queue.push({ id, file });
    this.dispatch();
  }

  remove(id: number) {
    this.queue = this.queue.filter(job => job.id !== id);
    // An in-progress synchronous detect cannot be interrupted. Discard its reply.
    if (this.running === id) this.running = -1;
  }

  dispose() {
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = this.connections = this.running = undefined;
    this.queue = [];
  }

  private fail(message: string) {
    const ids = [this.running, ...this.queue.map(job => job.id)];
    this.dispose();
    ids.forEach(id => {
      if (id !== undefined && id !== -1) this.deliver(id, { error: message });
    });
  }

  private dispatch() {
    if (this.running !== undefined) return;
    const job = this.queue.shift();
    if (!job) return;
    this.running = job.id;
    try {
      if (!this.worker) {
        const worker = new Worker(new URL("./vision.worker.ts", import.meta.url));
        this.worker = worker;
        worker.onmessage = ({ data }: MessageEvent<Reply>) => {
          if (this.worker !== worker) return;
          if (data.type === "ready") {
            this.connections = data.connections;
            return;
          }
          if (data.type === "error" && data.fatal) return this.fail(data.message);
          clearTimeout(this.timer);
          const id = this.running;
          this.running = undefined;
          if (id !== undefined && id !== -1) {
            if (data.type === "error") this.deliver(id, { error: data.message });
            else if (this.connections) this.deliver(id, { result: { ...data.result, connections: this.connections } });
            else this.deliver(id, { error: workerFailure });
          }
          this.dispatch();
        };
        worker.onmessageerror = worker.onerror = () => {
          if (this.worker === worker) this.fail(workerFailure);
        };
      }
      this.timer = setTimeout(() => this.fail("Vision timed out. Retry or use a smaller photograph."), 90000);
      this.worker.postMessage(job.file);
    } catch {
      this.fail(workerFailure);
    }
  }
}
