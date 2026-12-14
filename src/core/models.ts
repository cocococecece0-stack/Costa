import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { renderer } from "./view";
import type { Group } from "three";
const draco = new DRACOLoader().setDecoderPath("./draco/").setWorkerLimit(1);
const basis = new KTX2Loader()
  .setTranscoderPath("./basis/")
  .setWorkerLimit(1)
  .detectSupport(renderer);
const loader = new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(basis);
const cache = new Map<string, Promise<Group>>();
// Static, non-skinned assets share materials, geometry and texture storage.
export async function model(url: string) {
  let original = cache.get(url);
  if (!original) {
    original = loader
      .loadAsync(url)
      .then((g) => g.scene)
      .catch((e) => {
        cache.delete(url);
        throw e;
      });
    cache.set(url, original);
  }
  return (await original).clone(true);
}
export function stopWorkers() {
  draco.dispose();
  basis.dispose();
}
