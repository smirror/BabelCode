import { lstatSync, readdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const assets = new Set([
  '.html', '.xml', '.css', '.js', '.json', '.txt', '.pdf',
  '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif', '.ico', '.woff', '.woff2',
]);

// Check before Pages packages the directory, including the root itself.
export function checkPages(root) {
  function visit(path) {
    const stat = lstatSync(path);
    if (stat.isDirectory()) {
      for (const name of readdirSync(path)) {
        if (name.startsWith('.') || name === 'node_modules') {
          throw new Error('Private path in Pages output: ' + JSON.stringify(join(path, name)));
        }
        visit(join(path, name));
      }
    } else if (!stat.isFile() || stat.nlink !== 1 || !assets.has(extname(path).toLowerCase())) {
      throw new Error('Unexpected file or link in Pages output: ' + JSON.stringify(path));
    }
  }
  visit(root);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkPages('dist');
}
