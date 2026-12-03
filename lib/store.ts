import { promises as fs } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");

export async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, file), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function appendJson<T>(file: string, item: T): Promise<void> {
  const existing = await readJson<T[]>(file, []);
  existing.push(item);
  await fs.writeFile(
    path.join(DATA_DIR, file),
    JSON.stringify(existing, null, 2) + "\n",
    "utf8"
  );
}
