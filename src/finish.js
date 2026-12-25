// The finish: a glowing parking bay at the top of the Sacré-Cœur steps, with chevrons showing which way to face
// (south, towards the view over Paris), and a column of light that can be seen from the streets around.
import * as THREE from "three";
import { terrain } from "./data.js";

function bayTexture() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 512;
  const g = c.getContext("2d");
  g.strokeStyle = g.fillStyle = "#fff"; g.shadowColor = "#ffd27a"; g.shadowBlur = 18; g.lineWidth = 12; g.lineJoin = "round";
  g.beginPath(); g.roundRect(18, 18, 220, 476, 26); g.stroke();
  for (let k = 0; k < 3; k++) { // chevrons pointing to the top of the texture = the way to face
    const y = 150 + k * 95; g.globalAlpha = 1 - k * 0.25;
    g.beginPath(); g.moveTo(58, y + 46); g.lineTo(128, y - 12); g.lineTo(198, y + 46); g.lineTo(198, y + 76); g.lineTo(128, y + 18); g.lineTo(58, y + 76); g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function beamTexture() {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.75, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0.9)");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// x, z: centre of the bay; th: the heading the car should face (0 = north, as for the car)
export function buildSpot(scene, x, z, th) {
  const y = terrain(x, z) + 0.035, group = new THREE.Group();
  group.position.set(x, y, z); group.rotation.y = -th;
  const bayMat = new THREE.MeshBasicMaterial({ map: bayTexture(), color: new THREE.Color(2.4, 1.9, 1.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, toneMapped: false });
  const bay = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.4), bayMat); bay.rotation.x = -Math.PI / 2; bay.renderOrder = 5; group.add(bay);
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTexture(), color: new THREE.Color(1.6, 1.3, 0.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 45, 24, 1, true), beamMat); beam.position.y = 22.5; beam.renderOrder = 6; group.add(beam);
  scene.add(group);
  return {
    x, z, th, group,
    // t: clock in seconds; d: the car's distance to the bay
    update(t, d) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 3.2);
      bayMat.opacity = pulse; beamMat.opacity = Math.min(1, Math.max(0, (d - 12) / 40)) * (0.7 + 0.3 * pulse);
      beam.visible = beamMat.opacity > 0.01;
    },
  };
}
