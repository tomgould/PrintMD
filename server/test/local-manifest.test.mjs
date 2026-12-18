/**
 * The test helpers read templates/manifest.local.json (templates of your own)
 * to know which templates are not the repository's. A local manifest that does
 * not parse, or has no templates list, is skipped with one message, as the
 * registry itself skips it: it must not fail every server test file on import.
 *
 * Every manifest here is written to a temporary folder; the real one is not touched.
 */
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {localTemplateIds} from './helpers.mjs';

let dir;
before(() => { dir = mkdtempSync(join(tmpdir(), 'printmd-local-manifest-')); });
after(() => rmSync(dir, {recursive: true, force: true}));

/** Write a manifest with this text and read it as the helpers do; returns {ids, messages}. */
function read(name, text) {
    const file = join(dir, name);
    if (text !== undefined) writeFileSync(file, text);
    const messages = [];
    const ids = localTemplateIds(file, (line) => messages.push(line));
    return {ids, messages};
}

test('a valid local manifest gives its template ids, with no message', () => {
    const {ids, messages} = read('valid.json', JSON.stringify({templates: [{id: 'one', path: 'local-one/template.js'}, {id: 'two', path: 'local-two/template.js'}]}));
    assert.deepEqual(ids, ['one', 'two']);
    assert.deepEqual(messages, []);
});

test('no local manifest gives no ids, with no message', () => {
    const {ids, messages} = read('missing.json');
    assert.deepEqual(ids, []);
    assert.deepEqual(messages, []);
});

test('a local manifest that is not JSON is skipped with one message', () => {
    const {ids, messages} = read('broken.json', '{"templates": [{"id": "one"},');
    assert.deepEqual(ids, []);
    assert.equal(messages.length, 1);
    assert.match(messages[0], /broken\.json.*skipped/);
});

for (const [what, text] of [
    ['no templates list', '{}'],
    ['a templates value that is not a list', '{"templates": "one"}'],
    ['a value that is not an object', 'null'],
]) {
    test(`a local manifest with ${what} is skipped with one message`, () => {
        const {ids, messages} = read('shape.json', text);
        assert.deepEqual(ids, []);
        assert.equal(messages.length, 1);
        assert.match(messages[0], /shape\.json.*skipped/);
    });
}

test('entries without a text id are left out; the others are kept', () => {
    const {ids} = read('mixed.json', JSON.stringify({templates: [{id: 'one'}, null, {path: 'x'}, {id: 7}, {id: 'two'}]}));
    assert.deepEqual(ids, ['one', 'two']);
});

test('the message never repeats the file\'s content', () => {
    const {messages} = read('secret.json', '{"templates": PRIVATE-NAME');
    assert.equal(messages.length, 1);
    assert.ok(!messages[0].includes('PRIVATE-NAME'), messages[0]);
});
