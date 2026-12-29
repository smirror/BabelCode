import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

// Exercise the CSS selector path affected by the scoped pnpm overrides.
test('Astro SVGO inlines styles matched by a class selector', () => {
  const require = createRequire(import.meta.url);
  const { optimize } = createRequire(require.resolve('astro/package.json'))('svgo');
  const { data } = optimize('<svg xmlns="http://www.w3.org/2000/svg"><style>.a{fill:red}</style><rect class="a" width="10" height="10"/></svg>');
  assert.doesNotMatch(data, /<style/);
  assert.match(data, /fill:red|fill="red"/);
});
