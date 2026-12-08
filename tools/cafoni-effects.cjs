// Crop the six drawn effects; the generated atlas uses unequal visual columns.
const sharp = require('sharp');
const fs = require('node:fs/promises');
const path = require('node:path');
async function main() {
  const [source, out = 'img/cafoni'] = process.argv.slice(2);
  if (!source) throw Error('Usage: node tools/cafoni-effects.cjs atlas.png [output-dir]');
  await fs.mkdir(out, {recursive:true});
  const regions = {
    wolf:[338,190,562,350], smoke:[900,100,354,470],
    curve:[0,680,416,440], impact:[416,680,424,440], poles:[840,680,414,440],
  };
  for (const [name,[left,top,width,height]] of Object.entries(regions)) {
    const cell=await sharp(source).extract({left,top,width,height}).png().toBuffer();
    await sharp(cell).trim({background:'#00000000',threshold:16})
      .resize({width:name==='curve'?480:name==='wolf'?240:160,kernel:'nearest'})
      .png().toFile(path.join(out,name+'.png'));
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
