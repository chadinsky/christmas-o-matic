import {test} from 'node:test';import assert from 'node:assert/strict';import {validateDraw,validateWishlist} from '../src/worker.js';
const good=()=>({people:[{id:'a',name:'Alice'},{id:'b',name:'Bob'},{id:'c',name:'Carol'}],assignments:{a:'b',b:'c',c:'a'}});
test('existing assignments remain unchanged',()=>{const d=good(),before=JSON.stringify(d);validateDraw(d);assert.equal(JSON.stringify(d),before);});
test('reject setup-only, self, duplicate, missing and unknown recipients',()=>{for(const a of [null,{a:'a',b:'c',c:'b'},{a:'b',b:'b',c:'a'},{a:'b',b:'c'},{a:'z',b:'c',c:'a'}])assert.throws(()=>validateDraw({...good(),assignments:a}));});
test('reject duplicate participant ids',()=>{const d=good();d.people[1].id='a';assert.throws(()=>validateDraw(d));});
test('wishlist accepts text, limits size and strips extra fields',()=>{assert.deepEqual(validateWishlist({ideas:'  Books  ',recipient_id:'other'}),{ideas:'Books',interests:'',avoid:'',sizes:'',links:''});assert.throws(()=>validateWishlist({ideas:'x'.repeat(2001)}));assert.throws(()=>validateWishlist({ideas:{}}));});
