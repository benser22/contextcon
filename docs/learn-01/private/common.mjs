import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const file = path => join(root, path);
export const read = path => readFileSync(file(path));
export const json = path => JSON.parse(read(path));
export const save = (path, value) => writeFileSync(file(path), JSON.stringify(value, null, 2) + '\n', {flag:'wx'});
export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export const now = () => new Date().toISOString();
export function check(ok, message = 'Invalid input') {
  if (!ok) throw new Error(message);
}
export function tree(dir) {
  check(!lstatSync(file(dir)).isSymbolicLink());
  return readdirSync(file(dir), {withFileTypes:true}).flatMap(entry => {
    const name = dir + '/' + entry.name;
    check(entry.isFile() || entry.isDirectory(), 'Unexpected link');
    return entry.isDirectory() ? tree(name) : [name];
  }).sort();
}
