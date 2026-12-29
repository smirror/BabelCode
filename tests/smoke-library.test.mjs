import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

test('a fixture collision does not overwrite or clean up existing files', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'library-collision-'));
  try {
    const script = fileURLToPath(new URL('../scripts/smoke-library.mjs', import.meta.url));
    const fixture = join(cwd, 'public/library/memex/__ci_fixture.html');
    const manifest = join(cwd, 'content/library.json');
    const output = join(cwd, 'dist/index.html');
    for (const dir of ['public/library/memex', 'content', 'dist']) {
      mkdirSync(join(cwd, dir), { recursive: true });
    }
    writeFileSync(fixture, 'existing');
    writeFileSync(manifest, '[]');
    writeFileSync(output, 'previous build');
    const result = spawnSync(process.execPath, ['run', '-A', script], { cwd, encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /EEXIST|AlreadyExists/);
    assert.equal(readFileSync(fixture, 'utf8'), 'existing');
    assert.equal(readFileSync(manifest, 'utf8'), '[]');
    assert.equal(readFileSync(output, 'utf8'), 'previous build');
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
