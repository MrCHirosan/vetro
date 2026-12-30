// Separate foreground-only package for testing the same view without the Vetro service.
'use strict';
const fs = require('fs');
const path = require('path');
const { zip } = require('../build.cjs');
function bundle() {
    const files = ['config.xml', 'index.html', 'catalog.js', 'view.js', '../icon.png',
        '../../LICENSE', '../../THIRD_PARTY_NOTICES.md'].map(name => ({
        uri: path.basename(name), data: fs.readFileSync(path.join(__dirname, name))
    }));
    return zip(files);
}
if (require.main === module) {
    const out = process.env.OUT || path.resolve(__dirname, '../dist/vetro-check.wgt');
    fs.mkdirSync(path.dirname(out), {recursive:true});
    fs.writeFileSync(out, bundle());
    console.log(out);
}
module.exports = bundle;
