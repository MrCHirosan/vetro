'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert').strict;
function element() {
    return {children:[], style:{}, className:'', hidden:true, textContent:'',
        appendChild(el) { this.children.push(el); }};
}
const elements=Object.create(null);
const screen=id => elements[id] || (elements[id]=element());
let exits=0, onKey;
const app={getAppsInfo(ok){ok([{id:'visible.app',name:'Visible'}]);},
    getAppsContext(ok){ok([{appId:'visible.app'}]);},
    getCurrentApplication(){return {exit(){exits++;}};}};
const pkg={getPackagesInfo(ok){ok([{id:'shared', appIds:['visible.app','sibling.app']}]);}};
const context={document:{createElement:element, getElementById:screen, addEventListener(name,fn){if(name==='keydown') onKey=fn;}},
    location:{hash:''}, window:{innerHeight:720,innerWidth:1280,addEventListener(){},
        VetroCatalog:require('../inventory/catalog.js'),tizen:{application:app,package:pkg}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../inventory/view.js'),'utf8'),context);
const press=(keyCode,repeat=false)=>onKey({keyCode,repeat,preventDefault(){}});
assert.equal(screen('grid').children.length,16);
assert(screen('count').textContent.includes('2 Kennungen'));
press(39);
assert.equal(screen('title').textContent,'Laufende App-Kontexte');
press(13);
assert.equal(screen('info').hidden,false);
assert(screen('info').children.some(c=>c.textContent==='sibling.app'));
press(13,true);
assert.equal(screen('info').hidden,false);
press(10009);
assert.equal(screen('info').hidden,true);
press(39);
assert.equal(screen('title').textContent,'Gemeinsame Pakete');
press(40);
assert(screen('detail').textContent.includes('visible.app'));
press(37);
press(10009);
assert.equal(exits,1);
console.log('PASS read-only inventory navigation, shared package and Back');
