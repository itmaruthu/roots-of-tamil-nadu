import test from 'node:test';
import assert from 'node:assert/strict';
import {examples,totals,visitMonth} from '../src/assets/js/modules/commerce.js';
test('demo revenue excludes open quotes and reverses fees on refunds',()=>{
 const rows=examples();
 assert.deepEqual(totals(rows),{gross:1145000,refunded:120000,outstanding:420000,commission:63625,earned:381375,upcoming:144000});
 rows[0].booking.state='refunded';
 assert.equal(totals(rows).outstanding,240000);
 assert.equal(totals(rows).refunded,300000);
 assert.equal(totals(rows).commission,63625);
});
test('visit month uses India time at UTC month boundaries',()=>{
 assert.equal(visitMonth('2026-01-31T18:30:00Z'),'2026-02');
});
