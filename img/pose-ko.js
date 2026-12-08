(() => {
  // For these fighters the KO cel depicts the fall. Their packs also have a
  // separate resting cel, including the matching variant for each form.
  const koDisteso = new Set([
    'albi', 'allibrator', 'andre', 'bdb', 'chooby', 'ciarli', 'ciuppa',
    'drste', 'frenchie', 'gale', 'geme', 'hispanico', 'ilpro', 'livio',
    'marghera', 'marlav', 'maurino', 'monica', 'morex', 'motomoto', 'nicozago',
    'pazza', 'ruben', 'separatrice', 'tonio', 'ugo', 'zeta',
  ]);

  const argento = new Image();
  argento.src = new URL('belgian/silver-ko-terra.png', document.currentScript.src).href;
  argento.ax = 0.5;

  function terra(def, spritePack) {
    // The monster packs already have distinct authored finishing poses.
    if (def.mk) return null;
    const key = def.spriteKey;
    // Max base and Giovin evolved already have a resting KO cel.
    const giovinBase = key === 'giovin' && !def.lvSP;
    const belGianArgento = key === 'belgian' && def.lvSP === 'belgian_argento';
    if (!koDisteso.has(key) && key !== 'maxbiondo' && !giovinBase && key !== 'evilsdb' && !belGianArgento) return null;
    const image = belGianArgento ? argento : spritePack.aterra;
    if (!image || image === spritePack.ko || !image.complete || !image.width) return null;
    return image;
  }

  window.PoseKO = { terra };
})();
