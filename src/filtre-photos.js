// Reconnaît la nudité dans une photo, sur l'appareil : rien n'est envoyé. Regroupé dans filtre-photos.js, chargé seulement quand on ajoute une photo.
// Modèle « MobileNetV2 » de NSFWJS (licence MIT, Infinite Red). Il se trompe environ une fois sur dix, dans les deux sens.
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import '@tensorflow/tfjs-backend-cpu';
import { loadLayersModel } from '@tensorflow/tfjs-layers';
import { MobileNetV2Model as M } from 'nsfwjs/models/mobilenet_v2';
const CLASSES = ['dessin', 'dessinX', 'neutre', 'porno', 'sexy'];
let pret;
const modele = () => pret ||= (async () => {
  try { await tf.setBackend('webgl'); await tf.ready(); } catch { await tf.setBackend('cpu'); }
  const de = m => m.default || m, json = de(await M.modelJson()), poids = de(await M.weightBundles[0]());
  const o = Uint8Array.from(atob(poids), c => c.charCodeAt(0));
  return loadLayersModel(tf.io.fromMemory({ modelTopology: json.modelTopology, weightSpecs: json.weightsManifest.flatMap(g => g.weights), weightData: o.buffer }));
})().catch(e => { pret = null; throw e; });
// Parts entre 0 et 1 pour chaque genre d'image
export const juger = async image => {
  const m = await modele();
  const s = tf.tidy(() => m.predict(tf.expandDims(tf.image.resizeBilinear(tf.div(tf.cast(tf.browser.fromPixels(image), 'float32'), 255), [224, 224], true))));
  const v = await s.data(); s.dispose();
  return Object.fromEntries(CLASSES.map((c, i) => [c, v[i]]));
};
