import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const client = resolve(process.env.WORDBOMB_CLIENT ?? resolve(root, "../wordbomb/client"));
const renderer = resolve(client, "src/bean3d/embed.ts");
const poses = resolve(client, "src/bean3d/poses/kit.ts");
const out = resolve(root, "dist");
const target = ["es2020", "edge91", "firefox78", "chrome91", "safari14"];

if (!existsSync(renderer)) {
  console.error(`The renderer is built from Word Bomb's client: ${renderer} is missing. Set WORDBOMB_CLIENT to the client folder.`);
  process.exit(1);
}

const need = createRequire(resolve(client, "package.json"));
const viteDir = dirname(need.resolve("vite/package.json"));
const { build } = await import(pathToFileURL(resolve(viteDir, "dist/node/index.js")).href);
const esbuild = createRequire(resolve(viteDir, "package.json"))("esbuild");

rmSync(out, { recursive: true, force: true });
mkdirSync(resolve(out, "client"), { recursive: true });

const shareFiles = {
  name: "share-files",
  enforce: "pre",
  resolveId(source, importer) {
    if (source === "./move.js" && importer && resolve(importer) === resolve(root, "src/index.ts")) return { id: "./move.js", external: "absolute" };
    if (source === "./poses/kit.js" && importer && resolve(importer) === renderer) return { id: "./poses.js", external: "absolute" };
    return null;
  },
};

async function writeNames() {
  const { outputFiles } = await esbuild.build({ entryPoints: [poses], bundle: true, format: "esm", write: false, logLevel: "warning" });
  const { ACT_KEYS, HOLD_LIKES, HOLD_NAMES, actTiming } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`);
  const short = (n) => String(Number(n.toFixed(3))).replace(/^0\./, ".");
  const rows = (parts) => parts.reduce((out, part) => {
    if (out.length && out[out.length - 1].length + part.length < 150) out[out.length - 1] += part;
    else out.push(part);
    return out;
  }, []);
  const union = (names) => rows(names.map((name) => ` | "${name}"`)).map((row) => ` ${row}`).join("\n");
  const text = (parts) => rows(parts.map((part, i) => i ? `|${part}` : part)).map((row) => `  "${row}"`).join(" +\n");
  const holds = HOLD_NAMES.filter((name) => !HOLD_LIKES[name]).map((name) => [name, ...HOLD_NAMES.filter((other) => HOLD_LIKES[other] === name)].join(" "));
  const acts = ACT_KEYS.map((key) => {
    const { seconds, hit, every, stay, marks = {} } = actTiming(key);
    return [key, short(seconds), ...(hit === undefined ? [] : [`@${short(hit)}`]), ...(every ? [`*${short(every)}`] : []), ...(stay ? ["!"] : []), ...Object.entries(marks).map(([name, at]) => `${name}=${short(at)}`)].join(" ");
  });
  const file = resolve(root, "src/names.ts"), names = [...new Set(ACT_KEYS.map((key) => key.split(":")[0]))];
  const made = `export type Hold =\n${union(HOLD_NAMES)};\n\nexport type Act =\n${union(names)};\n\nexport const HOLD_LIST =\n${text(holds)};\n\nexport const ACT_LIST =\n${text(acts)};\n`;
  if (!existsSync(file) || readFileSync(file, "utf8").replace(/\r\n/g, "\n") !== made) writeFileSync(file, made);
}

async function bundle(input, file, minify, alias = {}, plugins = []) {
  await build({
    configFile: false,
    root: client,
    envDir: resolve(client, "src/bean3d"),
    publicDir: false,
    logLevel: "warn",
    mode: "production",
    plugins,
    resolve: { alias },
    build: {
      write: true,
      outDir: resolve(out, "client"),
      emptyOutDir: false,
      target,
      minify: minify ? "esbuild" : false,
      copyPublicDir: false,
      reportCompressedSize: false,
      modulePreload: false,
      rollupOptions: {
        input,
        preserveEntrySignatures: "strict",
        output: { format: "es", inlineDynamicImports: true, entryFileNames: file },
      },
    },
  });
}

await writeNames();
await bundle(resolve(root, "src/index.ts"), "index.js", true, { "wordbomb:renderer": renderer }, [shareFiles]);
await bundle(poses, "poses.js", true);
await bundle(resolve(root, "src/move.ts"), "move.js", false);
await esbuild.build({ entryPoints: [resolve(root, "src/files.ts")], outfile: resolve(out, "files.js"), format: "esm", platform: "node", target: "node22", logLevel: "warning" });
execFileSync(process.execPath, [resolve(root, "node_modules/typescript/bin/tsc"), "-p", resolve(root, "tsconfig.build.json")], { stdio: "inherit" });

for (const file of ["client/index.js", "client/poses.js", "client/move.js", "files.js", "index.d.ts", "move.d.ts", "timing.d.ts", "names.d.ts", "files.d.ts", "types.d.ts"]) {
  const path = resolve(out, file);
  if (!existsSync(path)) throw new Error(`build left out ${file}`);
  console.log(`${file.padEnd(16)} ${(statSync(path).size / 1024).toFixed(1)} KB`);
}
const main = readFileSync(resolve(out, "client/index.js"), "utf8");
if (!/from\s*["']\.\/move\.js["']/.test(main)) throw new Error("client/index.js must import ./move.js, not bundle its own copy");
if (!/import\(\s*["']\.\/poses\.js["']\s*\)/.test(main)) throw new Error("client/index.js must load ./poses.js when a game needs it, not bundle it");
