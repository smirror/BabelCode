import test from 'node:test';
import assert from 'node:assert/strict';
import { linkSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkPages } from '../scripts/check-pages.mjs';

test('Pages accepts normal assets and rejects private paths and links', () => {
  const root = mkdtempSync(join(tmpdir(), 'pages-'));
  try {
    const dir = join(root, 'dist', '_astro');
    mkdirSync(dir, { recursive: true });
    const css = join(dir, 'site.css');
    writeFileSync(css, 'body {}');
    const check = () => checkPages(join(root, 'dist'));
    check();
    for (const name of ['.env', '.git', 'node_modules', 'app.js.map', 'key.pem']) {
      const path = join(dir, name);
      writeFileSync(path, '');
      assert.throws(check, /Pages output/);
      rmSync(path);
    }
    const alias = join(dir, 'alias.css');
    linkSync(css, alias);
    assert.throws(check, /Pages output/);
    rmSync(alias);
    symlinkSync(css, alias);
    assert.throws(check, /Pages output/);
    assert.throws(() => checkPages(alias), /Pages output/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
