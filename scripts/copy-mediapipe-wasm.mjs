// Copies the MediaPipe WebAssembly runtime into public/ so the app does not
// depend on a third-party CDN. Runs automatically before `dev` and `build`.
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const to = join(root, 'public', 'mediapipe');

mkdirSync(to, { recursive: true });
for (const file of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  cpSync(join(from, file), join(to, file));
}
console.log('MediaPipe wasm copied to public/mediapipe');
