// node generate.mjs <github-user> [out.svg]   (needs GITHUB_TOKEN)
import { writeFileSync, mkdirSync } from 'node:fs'; import { dirname } from 'node:path';
import { load } from './data.mjs'; import { room } from './room.mjs';
const [login = process.env.GITHUB_REPOSITORY_OWNER, out = 'dist/room.svg'] = process.argv.slice(2);
if (!login || !process.env.GITHUB_TOKEN) { console.error('Usage: GITHUB_TOKEN=... node generate.mjs <github-user> [out.svg]'); process.exit(1); }
const svg = room(await load(login, process.env.GITHUB_TOKEN));
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, svg);
console.log(`${out}: ${(svg.length / 1024).toFixed(0)} KB`);
