import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, '..', 'data', 'whitelist.json');

type Store = Record<string, string[]>;

function load(): Store {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw) as Store;
  } catch {
    return {};
  }
}

function save(data: Store): void {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

export function isWhitelisted(guildId: string, userId: string): boolean {
  const data = load();
  return data[guildId]?.includes(userId) ?? false;
}

export function getWhitelist(guildId: string): string[] {
  const data = load();
  return data[guildId] ?? [];
}

/** Adds the user if absent, removes them if already present. Returns the resulting state. */
export function toggleWhitelist(guildId: string, userId: string): boolean {
  const data = load();
  if (!data[guildId]) data[guildId] = [];

  const idx = data[guildId].indexOf(userId);
  let nowWhitelisted: boolean;

  if (idx >= 0) {
    data[guildId].splice(idx, 1);
    nowWhitelisted = false;
  } else {
    data[guildId].push(userId);
    nowWhitelisted = true;
  }

  save(data);
  return nowWhitelisted;
}
