import test from 'node:test';import assert from 'node:assert/strict';import {newGame,unit,attack,toggle,tick,layer} from './engine.mjs';
test('diagonal normalized',()=>assert.ok(Math.abs(Math.hypot(...unit(1,1))-1)<1e-9));
test('attack direction and destructible object',()=>{const s=newGame();s.p.x=350;s.p.y=160;for(let i=0;i<3;i++){s.p.cd=0;attack(s,s.p,s.b)}assert.equal(s.objects[0].hp,0)});
test('different layers prevent melee damage',()=>{const s=newGame();s.b.x=210;s.b.y=240;s.b.z=60;attack(s,s.p,s.b);assert.equal(s.b.hp,100)});
test('burrow transitions',()=>{const s=newGame();toggle(s.p,-38);for(let i=0;i<30;i++)tick(s,{dx:0,dy:0},1/60);assert.equal(layer(s.p),-1)});
