import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const client = resolve(process.env.WORDBOMB_CLIENT ?? resolve(root, "../wordbomb/client"));
const renderer = resolve(client, "src/bean3d/embed.ts");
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

const shareMove = {
  name: "share-move",
  enforce: "pre",
  resolveId(source, importer) {
    if (source === "./move.js" && importer && resolve(importer) === resolve(root, "src/index.ts")) return { id: "./move.js", external: "absolute" };
    return null;
  },
};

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

await bundle(resolve(root, "src/index.ts"), "index.js", true, { "wordbomb:renderer": renderer }, [shareMove]);
await bundle(resolve(root, "src/move.ts"), "move.js", false);
await esbuild.build({ entryPoints: [resolve(root, "src/files.ts")], outfile: resolve(out, "files.js"), format: "esm", platform: "node", target: "node22", logLevel: "warning" });
execFileSync(process.execPath, [resolve(root, "node_modules/typescript/bin/tsc"), "-p", resolve(root, "tsconfig.build.json")], { stdio: "inherit" });

for (const file of ["client/index.js", "client/move.js", "files.js", "index.d.ts", "move.d.ts", "files.d.ts", "types.d.ts"]) {
  const path = resolve(out, file);
  if (!existsSync(path)) throw new Error(`build left out ${file}`);
  console.log(`${file.padEnd(16)} ${(statSync(path).size / 1024).toFixed(1)} KB`);
}
if (!/from\s*["']\.\/move\.js["']/.test(readFileSync(resolve(out, "client/index.js"), "utf8"))) throw new Error("client/index.js must import ./move.js, not bundle its own copy");
