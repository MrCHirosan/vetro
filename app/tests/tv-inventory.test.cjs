'use strict';
const assert = require('assert').strict;
const fs = require('fs'), path = require('path');
const catalog = require('../inventory/catalog.js');
const build = require('../inventory/build.cjs');
const rows = catalog.merge([
    {id:'a', name:'Shared', get packageId() {throw Error('not supported');}, iconPath:'https://example.invalid/logo.png'},
    {id:'a', name:'Repeated'},
    {id:'b', packageId:'one'}, {id:'bad', packageId:'two'},
    {id:'__proto__', packageId:'constructor'}, {id:'X', name:'Shared'},
    {id:'x', iconPath:'file:///icons/sample.png'}, null
], [
    {id:'one', appIds:['a','b','b','bad','c'], name:'P', iconPath:'/icons/one.png'},
    {id:'two', appIds:['bad']}, {id:'broken', get appIds() {throw Error('missing');}}
], [{appId:'a'}, {appId:'onlycontext'}]);
const item = id => rows.find(r=>r.id===id);
assert.equal(rows.length, 8);
assert.equal(item('a').packageId,'one');
assert.deepEqual(item('a').members,['a','b','bad','c']);
assert.equal(item('a').icon,'file:///icons/one.png');
assert.equal(item('a').active,true);
assert.equal(item('c').name,'P');
assert.equal(item('bad').packageId,'');
assert.equal(item('bad').conflict,true);
assert.equal(item('X').packageId,'');
assert.equal(item('x').icon,'file:///icons/sample.png');
assert.equal(item('__proto__').packageId,'constructor');
assert.equal(item('onlycontext').packageId,'');
for (const path of ['//example.com/icon.png','file://host/logo.jpg','/dir/../x.png','/dir/x.svg','/a/b.png?invalid','/a/%2E.png']) assert.equal(catalog.localIcon(path),'');
const xml = fs.readFileSync(path.join(__dirname,'../inventory/config.xml'),'utf8');
assert.deepEqual([...xml.matchAll(/privilege name="([^"]+)"/g)].map(m=>m[1]),
    ['http://tizen.org/privilege/application.info','http://tizen.org/privilege/package.info']);
assert(!xml.includes('tizen:service'));
assert(build().slice(0,2).equals(Buffer.from('PK')));
let count=0;
catalog.read({application:{
    getAppsInfo: ok => {ok([{id:'ok'}]);ok([]);},
    getAppsContext: ok => setTimeout(()=>ok([{appId:'ok'}]),60)
},package:{getPackagesInfo:()=>{throw Error('unsupported');}}}, (items,failures)=>{
    count++;
    assert.deepEqual(failures.sort(),['contexts','packages']);
    assert.equal(items.length,1);
    assert.equal(items[0].active,false);
},10);
setTimeout(()=>{assert.equal(count,1); console.log('PASS TV inventory: joins, ambiguous IDs, local icons, slow or missing API, read-only package');},90);
