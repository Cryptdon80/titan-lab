import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../light-contrast.css', import.meta.url), 'utf8');
assert(html.includes('light-contrast.css?v=lightcontrast20261226'), 'light contrast css linked');
assert(html.indexOf('light-contrast.css') > html.indexOf('burger-contrast.css'), 'loads after burger contrast');
assert(!css.includes('\u2014'), 'no em dash');
console.log('light-contrast tests pass');
