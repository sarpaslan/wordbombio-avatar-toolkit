import { fileURLToPath } from "node:url";

export const BUNDLE_FOLDER = "avatar-toolkit";

export const clientFolder: string = fileURLToPath(new URL("./client/", import.meta.url));

export function clientFiles(folder: string = BUNDLE_FOLDER): Record<string, string> {
  return { [folder]: clientFolder };
}

export function importMap(folder: string = BUNDLE_FOLDER): { imports: Record<string, string> } {
  return {
    imports: {
      "@wordbombio/avatar-toolkit": `./${folder}/index.js`,
      "@wordbombio/avatar-toolkit/move": `./${folder}/move.js`,
    },
  };
}
