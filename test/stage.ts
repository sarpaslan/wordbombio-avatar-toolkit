import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { TestContext } from "node:test";
import type { Avatars, CreateOptions } from "../src/types.js";

interface Kit {
  assetUrl(name: string): string | null;
  createAvatars(gl: object, options: CreateOptions): Promise<Avatars>;
}

const built = new URL("../dist/client/index.js", import.meta.url);
const files = new URL("../../wordbomb/client/public/", import.meta.url);
export const missing = !existsSync(built) ? "run npm run build first" : !existsSync(files) ? "Word Bomb's client isn't next to this folder" : false;

export const EYE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -2, 0, -9, 1];
export const LENS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, -0.2, 0];

const LINKED = 0x91b1;

class Canvas extends EventTarget {
  width = 640;
  height = 360;
  readonly gl = new Gl(this);

  getContext(kind: string): object {
    return kind === "webgl2" ? this.gl : new Proxy({}, { get: () => () => ({ width: 8, data: [] }), set: () => true });
  }
}

class Gl {
  readonly drawingBufferWidth = 640;
  readonly drawingBufferHeight = 360;
  lost = false;
  linked = true;

  constructor(readonly canvas: Canvas) { }

  getParameter(): number { return 4096; }
  getExtension(name: string): object | null { return name === "KHR_parallel_shader_compile" ? { COMPLETION_STATUS_KHR: LINKED } : null; }
  isContextLost(): boolean { return this.lost; }
  getProgramParameter(_: unknown, name: string | number): number | boolean { return name === LINKED ? this.linked : String(name).startsWith("ACTIVE_") ? 0 : true; }
}
Object.setPrototypeOf(Gl.prototype, new Proxy({}, {
  get: (_, name) => typeof name !== "string" || name === "renderer" ? undefined : /^[A-Z]/.test(name) ? name : () => ({}),
}));

export async function stage(t: TestContext, options: CreateOptions): Promise<{ avatars: Avatars; gl: Gl; at(seconds: number): void }> {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  Object.assign(globalThis, {
    HTMLCanvasElement: Canvas,
    WebGL2RenderingContext: Gl,
    document: { hidden: false, createElement: () => new Canvas() },
    createImageBitmap: async () => ({ width: 8, height: 8, close() { } }),
    wb: {
      asset: async (name: string) => {
        const url = kit.assetUrl(name);
        if (!url) throw new Error(`no file ${name}`);
        return new Uint8Array(await readFile(new URL(`.${new URL(url).pathname}`, files))).buffer;
      },
    },
  });
  const kit: Kit = await import(built.href);
  const { gl } = new Canvas();
  return { avatars: await kit.createAvatars(gl, { state: "plain", poses: true, ...options }), gl, at: (seconds) => { now = seconds * 1000; } };
}
