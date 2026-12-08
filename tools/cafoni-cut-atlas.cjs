/* Crop an existing, transparent 4 x 4 CAFONI pose atlas. No art is generated. */
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const { PNG } = require('pngjs');

const names = ['guard', 'punch', 'kick', 'crouch', 'sweep', 'air', 'rise', 'down'];
const threshold = 16;

function bounds(png, cell) {
  let left = cell.width, top = cell.height, right = -1, bottom = -1;
  for (let y = 0; y < cell.height; y++) {
    for (let x = 0; x < cell.width; x++) {
      const i = ((y + cell.top) * png.width + x + cell.left) * 4;
      if (png.data[i + 3] <= threshold) continue;
      left = Math.min(left, x); top = Math.min(top, y);
      right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
  }
  if (right < left) throw new Error('Empty pose cell at ' + cell.left + ',' + cell.top);
  return {left: cell.left + left, top: cell.top + top,
    width: right - left + 1, height: bottom - top + 1};
}

// Estimate the ground contact midpoint from the bottom 6% of the silhouette.
// It is only an estimate: crossed legs and airborne poses need an arena review.
function footAnchor(png, box) {
  const band = Math.max(2, Math.round(box.height * 0.06));
  let left = box.width, right = -1;
  for (let y = box.height - band; y < box.height; y++) {
    for (let x = 0; x < box.width; x++) {
      const i = ((y + box.top) * png.width + x + box.left) * 4;
      if (png.data[i + 3] <= threshold) continue;
      left = Math.min(left, x); right = Math.max(right, x);
    }
  }
  return right < left ? 0.5 : (left + right + 1) / (2 * box.width);
}

async function cutAtlas(source, destination, extra = false) {
  const input = PNG.sync.read(await fs.readFile(source));
  if (!input.data.some((value, i) => i % 4 === 3 && value <= threshold)) {
    throw new Error('Atlas has no transparent pixels; remove the background before cropping.');
  }
  const rows = extra ? 2 : 4;
  const poseNames = extra ? ['block', 'hit', 'grab', 'win'] : names;
  const poses = [];
  for (let i = 0; i < rows * 4; i++) {
    const form = i < rows * 2 ? 'base' : 'ultra';
    const name = poseNames[i % poseNames.length];
    const col = i % 4, row = Math.floor(i / 4);
    const left = Math.round(col * input.width / 4), top = Math.round(row * input.height / rows);
    const cell = {left, top, width: Math.round((col + 1) * input.width / 4) - left,
      height: Math.round((row + 1) * input.height / rows) - top};
    const box = bounds(input, cell);
    const anchor = name === 'down' ? 0.5 : footAnchor(input, box);
    poses.push({form, name, cell, box, anchor});
  }
  // One scale for all 16 cells: the taller standing guard is exactly 140 px.
  // A crouch or KO keeps its own low silhouette instead of becoming 140 px tall.
  const existing = extra ? JSON.parse(await fs.readFile(path.join(destination, 'anchors.json'), 'utf8')) : null;
  // Extra sheet has its own source resolution. The defensive pose bends the
  // knees a little, so use 132 px (94% of the 140 px standing guard), then keep
  // that same scale for hit, grab and victory; raised arms can exceed 140 px.
  const scale = existing ? 132 / Math.max(...poses.filter(p => p.name === 'block').map(p => p.box.height)) :
    140 / Math.max(...poses.filter(p => p.name === 'guard').map(p => p.box.height));
  const output = existing || {source: path.resolve(source), grid: [4, 4], alphaThreshold: threshold,
    scale, guardHeight: 140, anchorMethod: 'bottom-six-percent midpoint; down uses bbox midpoint; review in arena',
    base: {__ax: {}}, ultra: {__ax: {}}, frames: {}};
  if (extra) {
    output.extraSource = path.resolve(source);
    output.extraScale = scale;
    output.extraBlockHeight = 132;
  }
  await fs.mkdir(destination, {recursive: true});
  for (const pose of poses) {
    const filename = pose.form + '-' + pose.name + '.png';
    const width = Math.max(1, Math.round(pose.box.width * scale));
    const height = Math.max(1, Math.round(pose.box.height * scale));
    await sharp(source).extract(pose.box).resize(width, height, {kernel: 'nearest'})
      .png().toFile(path.join(destination, filename));
    output[pose.form][pose.name] = filename;
    output[pose.form].__ax[pose.name] = Number(pose.anchor.toFixed(5));
    output.frames[filename] = {width, height, sourceBox: pose.box, cell: pose.cell,
      __ax: Number(pose.anchor.toFixed(5))};
  }
  await fs.writeFile(path.join(destination, 'anchors.json'), JSON.stringify(output, null, 2) + '\n');
  return output;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const extra = args.includes('--extra');
  const [source, destination = 'img/cafoni'] = args.filter(arg => arg !== '--extra');
  if (!source) {
    console.error('Usage: node tools/cafoni-cut-atlas.cjs <transparent-atlas.png> [img/cafoni] [--extra]');
    process.exitCode = 1;
  } else {
    cutAtlas(source, destination, extra).then(result => {
      console.log('Saved ' + (extra ? 8 : 16) + ' cropped poses and anchors.json in ' + path.resolve(destination));
      console.log('Common scale: ' + (extra ? result.extraScale : result.scale).toFixed(5) +
        (extra ? '; tallest block: 132 px.' : '; tallest guard: 140 px.'));
    }).catch(error => { console.error(error.message); process.exitCode = 1; });
  }
}

module.exports = {cutAtlas};
