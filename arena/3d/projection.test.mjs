import test from 'node:test';
import assert from 'node:assert/strict';
import {project,ground,groundVector,buildScene} from './scene.mjs';
const fixture=()=>{const p={x:180,y:240,z:0,ax:1,ay:0,cd:0},b={x:620,y:240,z:0,ax:-1,ay:0,cd:0};const cells=new Uint8Array(375);for(const [x,y] of [[12,4],[13,4],[12,5],[13,5],[12,9],[13,9],[12,10],[13,10],[8,7],[16,7]])cells[y*25+x]=45;return {p,b,terrain:{cols:25,rows:15,cells}}};
test('inverse projection at nine points',()=>{for(const x of [0,400,800])for(const y of [0,240,480]){const p=project(x,y);const q=ground(p.x,p.y);assert.ok(Math.abs(q.x-x)<1e-8&&Math.abs(q.y-y)<1e-8)}});
test('height and depth ordering',()=>{const a=project(400,200),b=project(400,200,40),c=project(400,240);assert.ok(b.y<a.y&&b.depth<a.depth&&c.depth<a.depth&&c.y>a.y)});
test('72 inverse-mapped screen directions',()=>{for(let i=0;i<360;i+=5){const a=i*Math.PI/180,x=Math.cos(a),y=Math.sin(a),v=groundVector(x,y);assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-9);const p=project(400,240),q=project(400+v.x,240+v.y),dx=q.x-p.x,dy=q.y-p.y;assert.ok(Math.abs(dx*y-dy*x)<1e-8&&dx*x+dy*y>0)}assert.deepEqual(groundVector(0,0),{x:0,y:0})});
test('finite read-only mesh and destroyed cell geometry',()=>{const s=fixture(),before=JSON.stringify(s),a=buildScene(s);assert.equal(JSON.stringify(s),before);assert.equal(a.length/18,422);assert.ok(a.every(Number.isFinite));s.terrain.cells[s.terrain.cells.findIndex(x=>x>0)]=0;assert.equal(a.length-buildScene(s).length,180)});
test('zero aim vector fallback retains geometry',()=>{const s=fixture();s.p.ax=0;s.p.ay=0;assert.ok(buildScene(s).every(Number.isFinite));assert.equal(buildScene(s).length/18,422)});
