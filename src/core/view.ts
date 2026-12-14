import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(61, 1, 0.09, 500),
  renderer = new T.WebGLRenderer({ antialias: false });
document.body.prepend(renderer.domElement);
function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
onresize = resize;
resize();
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const gen = new T.PMREMGenerator(renderer),
  room = new RoomEnvironment();
scene.environment = gen.fromScene(room, 0.04, 0.1, 100, { size: 128 }).texture;
room.dispose();
gen.dispose();
scene.environmentIntensity = 0.48;
scene.fog = new T.FogExp2(0xffb793, 0.007);
export const sun = new T.DirectionalLight(0xffc18a, 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
  left: -30,
  right: 30,
  top: 30,
  bottom: -30,
  near: 1,
  far: 150,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.035;
scene.add(sun, sun.target, new T.HemisphereLight(0xffebef, 0x916785, 1.2));
export const sky = new T.Mesh(
  new T.SphereGeometry(390, 32, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;void main(){vec3 d=normalize(v);float s=distance(d,normalize(vec3(.42,.19,-1.)));vec3 c=mix(vec3(1.,.43,.23),vec3(.09,.22,.5),smoothstep(.0,.58,d.y));gl_FragColor=vec4(c+vec3(1.,.58,.18)*(.055/(s+.02)+5.*(1.-smoothstep(.035,.038,s))),1.);
#include <colorspace_fragment>
}`,
  }),
);
scene.add(sky);
