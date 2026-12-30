'use strict';
var assert = require('assert');
var px2rem = require('./index.js');

function run(input, opt) {
  return new Promise(function (resolve, reject) {
    var stream = px2rem(opt);
    var chunks = [];
    stream.on('data', function (file) { chunks.push(file.contents.toString()); });
    stream.on('error', reject);
    stream.on('end', function () { resolve(chunks[0] === undefined ? '' : chunks[0]); });
    stream.end({ isNull: function () { return false; }, isStream: function () { return false; }, contents: Buffer.from(input) });
  });
}

(async function () {
  // #7: nested rules in less must keep every closing brace
  var nested = 'div {\n  height: 10px;\n  p {\n    height: 6px;\n  }\n}\n';
  assert.strictEqual(await run(nested), 'div {\n  height: 0.1563rem;\n  p {\n    height: 0.0938rem;\n  }\n}\n');

  // #8: px inside @media conditions must stay in px
  var media = '@media (max-width: 640px) {\n  div { width: 10px; }\n}\n';
  assert.strictEqual(await run(media), '@media (max-width: 640px) {\n  div { width: 0.1563rem; }\n}\n');

  // #6: empty file passes through instead of throwing
  assert.strictEqual(await run(''), '');

  // existing behaviour: flat rules, multiple values, negatives, comments outside blocks
  assert.strictEqual(await run('.a { margin: 10px 20px; left: -5px; }'), '.a { margin: 0.1563rem 0.3125rem; left: -0.0781rem; }');
  assert.strictEqual(await run('/* c */\n.a { width: 64px; }\n'), '/* c */\n.a { width: 1.0000rem; }\n');
  assert.strictEqual(await run('.a { width: 100px; }', { ignore_px: [100] }), '.a { width: 100px; }');
  assert.strictEqual(await run('.skip { width: 100px; }', { ignore_selector: ['.skip'] }), '.skip { width: 100px; }');

  console.log('all tests passed');
})().catch(function (err) { console.error(err); process.exit(1); });
