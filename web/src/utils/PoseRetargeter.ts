import * as THREE from 'three';
import type { Landmark } from '../types';

export const updateFigurine = (
  figurine: THREE.Group,
  landmarks: Landmark[]
) => {
  figurine.children.forEach((limb, index) => {
    const [startId, endId] = connections[index];
    const startLandmark = landmarks.find(lm => lm.id === startId);
    const endLandmark = landmarks.find(lm => lm.id === endId);

    if (startLandmark && endLandmark && limb instanceof THREE.Mesh) {
      const startVec = new THREE.Vector3(startLandmark.x, -startLandmark.y, startLandmark.z);
      const endVec = new THREE.Vector3(endLandmark.x, -endLandmark.y, endLandmark.z);

      updateLimb(limb, startVec, endVec);
    }
  });
};

const updateLimb = (
  mesh: THREE.Mesh,
  start: THREE.Vector3,
  end: THREE.Vector3
) => {
  const direction = new THREE.Vector3().subVectors(end, start);
  const orientation = new THREE.Matrix4();
  orientation.lookAt(start, end, new THREE.Object3D().up);
  orientation.multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));

  // Reset mesh orientation and position
  mesh.rotation.set(0, 0, 0);
  mesh.position.set(0, 0, 0);
  mesh.scale.set(1, 1, 1);

  mesh.applyMatrix4(orientation);
  mesh.position.copy(start).add(direction.multiplyScalar(0.5));

  // Adjust scale for length. Assumes initial length is 1.
  if (mesh.geometry instanceof THREE.CylinderGeometry) {
    const currentLength = mesh.geometry.parameters.height;
    mesh.scale.y = direction.length() / currentLength;
  }
};


// Define connections based on MediaPipe landmark IDs
const connections = [
  // Torso
  [12, 11], [11, 23], [23, 24], [24, 12],
  // Arms
  [12, 14], [14, 16], [11, 13], [13, 15],
  // Legs
  [24, 26], [26, 28], [23, 25], [25, 27],
];