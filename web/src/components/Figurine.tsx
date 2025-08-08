import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { CCDIKSolver, CCDIKHelper } from 'three-stdlib';
import type { Landmark } from '../types';

// --- Bone Axes Helper for Debugging ---
// Source: https://mattrossman.com/2024/07/10/visualizing-threejs-bone-orientations/
class SkeletonAxesHelper extends THREE.Object3D {
	bones: THREE.Bone[];
	axesHelpers: THREE.AxesHelper[];

	constructor(object: THREE.Object3D, size = 0.1) {
		super();
		this.bones = this.getBoneList(object);
		this.axesHelpers = [];
		this.matrixAutoUpdate = false;

		for (let i = 0; i < this.bones.length; i++) {
			const axesHelper = new THREE.AxesHelper(size);
			(axesHelper.material as THREE.Material).depthTest = false;
			(axesHelper.material as THREE.Material).transparent = true;
			axesHelper.matrixAutoUpdate = false;
			this.axesHelpers.push(axesHelper);
			this.add(axesHelper);
		}
	}

	getBoneList(object: THREE.Object3D): THREE.Bone[] {
		const boneList: THREE.Bone[] = [];
		if (object instanceof THREE.Bone) {
			boneList.push(object);
		}
		for (let i = 0; i < object.children.length; i++) {
			boneList.push.apply(boneList, this.getBoneList(object.children[i]));
		}
		return boneList;
	}

	updateMatrixWorld(force: boolean) {
		for (let i = 0; i < this.bones.length; i++) {
			const bone = this.bones[i];
			const axesHelper = this.axesHelpers[i];
			if (bone.matrixWorld) {
				axesHelper.matrix.copy(bone.matrixWorld);
			}
		}
		super.updateMatrixWorld(force);
	}

    dispose() {
		for (let i = 0; i < this.axesHelpers.length; i++) {
			this.axesHelpers[i].dispose();
		}
	}
}


// --- Main Figurine Logic ---

const POSE_LANDMARKS = {
	LEFT_WRIST: 15,
	RIGHT_WRIST: 16,
	LEFT_ANKLE: 27,
	RIGHT_ANKLE: 28,
};

// Helper to find a bone by name, robustly searching the entire hierarchy
const findBone = (root: THREE.Object3D, name: string) => {
	let bone: THREE.Bone | null = null;
	root.traverse((child) => {
		if (child instanceof THREE.Bone && child.name === name) {
			bone = child;
		}
	});
	return bone;
};

// Helper to build an IK chain using explicit bone names (robust for Mixamo rigs)
const buildIKChain = (
	skinnedMesh: THREE.SkinnedMesh,
	boneNames: string[], // ordered root -> ... -> effector
	constraints: Record<string, any> = {}
) => {
	const bones = skinnedMesh.skeleton.bones;

	const indices: number[] = [];
	for (const name of boneNames) {
		const idx = bones.findIndex(b => b.name === name);
		if (idx === -1) {
			console.error(`Bone ${name} not found in skeleton array during chain build.`);
			return null;
		}
		indices.push(idx);
	}

	// The effector is the last bone; links must be from effector's parent up to the root
	const effectorIndex = indices[indices.length - 1];
	const linkIndices = indices.slice(0, -1).reverse();

	const links = linkIndices.map((index) => {
		const link: any = { index };
		const name = bones[index].name;
		if (constraints[name]) Object.assign(link, constraints[name]);
		return link;
	});

	return {
		target: effectorIndex,
		effector: effectorIndex,
		links,
	};
};

const DEBUG_IK = true;
const LOG_EVERY_N_FRAMES = 30;

export const createFigurine = async (): Promise<{
	figurine: THREE.Group;
	solver: CCDIKSolver;
	ikHelper: CCDIKHelper;
	axesHelper: SkeletonAxesHelper;
}> => {
	return new Promise((resolve, reject) => {
		const loader = new GLTFLoader();
		loader.load('/models/Y_Bot.glb', (gltf) => {
			try {
				const root = gltf.scene as THREE.Group;
				// Find a SkinnedMesh whose skeleton appears to be Mixamo-style
				const skinnedMeshes: THREE.SkinnedMesh[] = [];
				root.traverse((obj) => {
					// @ts-ignore three types
					if ((obj as any).isSkinnedMesh) skinnedMeshes.push(obj as THREE.SkinnedMesh);
				});
				const skinnedMesh = skinnedMeshes.find(m => m.skeleton && m.skeleton.bones.some(b => b.name.includes('mixamorig'))) || skinnedMeshes[0];
				if (!skinnedMesh) {
					return reject(new Error('SkinnedMesh not found in FBX.'));
				}

				skinnedMesh.castShadow = true;
				skinnedMesh.receiveShadow = true;

				const elbowConstraints = {
					rotationMin: new THREE.Vector3(0, -Math.PI / 8, -Math.PI / 2),
					rotationMax: new THREE.Vector3(Math.PI * 0.7, Math.PI / 8, 0),
				};
				const kneeConstraints = {
					rotationMin: new THREE.Vector3(0, 0, 0),
					rotationMax: new THREE.Vector3(Math.PI * 0.7, 0, 0),
				};

				const iks = [
					buildIKChain(skinnedMesh, ['mixamorigLeftShoulder','mixamorigLeftArm','mixamorigLeftForeArm','mixamorigLeftHand'], { 'mixamorigLeftForeArm': elbowConstraints }),
					buildIKChain(skinnedMesh, ['mixamorigRightShoulder','mixamorigRightArm','mixamorigRightForeArm','mixamorigRightHand'], { 'mixamorigRightForeArm': elbowConstraints }),
					buildIKChain(skinnedMesh, ['mixamorigLeftUpLeg','mixamorigLeftLeg','mixamorigLeftFoot'], { 'mixamorigLeftLeg': kneeConstraints }),
					buildIKChain(skinnedMesh, ['mixamorigRightUpLeg','mixamorigRightLeg','mixamorigRightFoot'], { 'mixamorigRightLeg': kneeConstraints }),
				].filter(ik => ik !== null) as any[];

				if (iks.length < 4) {
					return reject(new Error('Failed to build all IK chains. Check bone names and hierarchy.'));
				}

				// Create explicit IK targets and attach to the skinned mesh
				const targets: THREE.Object3D[] = [];
				for (let i = 0; i < iks.length; i++) {
					const target = new THREE.Object3D();
					target.name = `IKTarget_${i}`;
					skinnedMesh.add(target);
					(iks[i] as any).target = target;
					targets.push(target);
				}

				const solver = new CCDIKSolver(skinnedMesh, iks as any);
				// Attach for debugging access
				(solver as any).__skinnedMesh = skinnedMesh;
				const ikHelper = new CCDIKHelper(skinnedMesh, iks as any, 0.05);
				const axesHelper = new SkeletonAxesHelper(root);

				resolve({ figurine: root, solver, ikHelper, axesHelper });
			} catch (error) {
				reject(error);
			}
		}, undefined, (error) => reject(error));
	});
};

export function landmarksToPositions(landmarks: Landmark[]): Map<number, THREE.Vector3> {
	const map = new Map<number, THREE.Vector3>();
	for (const lm of landmarks) {
		const x = (lm.x - 0.5) * -1.8;
		const y = (lm.y - 0.5) * -1.8;
		const z = (lm.z || 0) * 1.8;
		map.set(lm.id, new THREE.Vector3(x, y, z));
	}
	return map;
}

export function updateFigurinePose(
	solver: CCDIKSolver,
	landmarks: Landmark[],
	figurine: THREE.Group,
	frameIndex?: number
): void {
	if (!solver) return;
	const positions = landmarksToPositions(landmarks);
	const worldLandmarks = {
		leftWrist: positions.get(POSE_LANDMARKS.LEFT_WRIST),
		rightWrist: positions.get(POSE_LANDMARKS.RIGHT_WRIST),
		leftAnkle: positions.get(POSE_LANDMARKS.LEFT_ANKLE),
		rightAnkle: positions.get(POSE_LANDMARKS.RIGHT_ANKLE),
	};

	const iks = (solver as any).iks as any[];
	if (!iks || iks.length < 4) return;

	const rootMesh = (solver as any).__skinnedMesh as THREE.Object3D | undefined;
	const solverTargets: THREE.Object3D[] | undefined = (solver as any)._targetMeshes;

	const resolveTarget = (ik: any, index: number): THREE.Object3D | null => {
		let targetObj: THREE.Object3D | undefined = ik?.target as THREE.Object3D | undefined;
		if (!targetObj && Array.isArray(solverTargets)) {
			targetObj = solverTargets[index];
		}
		if (!targetObj && rootMesh) {
			const newTarget = new THREE.Object3D();
			newTarget.name = `IKTarget_auto_${index}`;
			rootMesh.add(newTarget);
			ik.target = newTarget;
			return newTarget;
		}
		return targetObj ?? null;
	};

	const updateTarget = (ik: any, index: number, targetPos?: THREE.Vector3) => {
		if (!targetPos || !ik || !ik.target) return;
		const targetObj = resolveTarget(ik, index);
		if (!targetObj) return;
		const world = targetPos.clone();
		let local = world.clone();
		if (rootMesh) {
			rootMesh.updateMatrixWorld(true);
			local = rootMesh.worldToLocal(world);
		} else if (targetObj.parent) {
			targetObj.parent.updateMatrixWorld(true);
			local = targetObj.parent.worldToLocal(world);
		}
		targetObj.position.copy(local);
		// ensure matrix world is updated for solver consumption
		targetObj.updateMatrixWorld(true);
	};

	updateTarget(iks[0], 0, worldLandmarks.leftWrist);
	updateTarget(iks[1], 1, worldLandmarks.rightWrist);
	updateTarget(iks[2], 2, worldLandmarks.leftAnkle);
	updateTarget(iks[3], 3, worldLandmarks.rightAnkle);

	if (DEBUG_IK && (frameIndex ?? 0) % LOG_EVERY_N_FRAMES === 0) {
		const mesh = (solver as any).__skinnedMesh as THREE.SkinnedMesh | undefined;
		const bones = mesh?.skeleton.bones;
		const leftEffIdx = iks[0]?.effector;
		const rightEffIdx = iks[1]?.effector;
		const lEffName = bones?.[leftEffIdx]?.name;
		const rEffName = bones?.[rightEffIdx]?.name;
		const targPresence = iks.map((ik:any,i:number)=>({i, has: !!resolveTarget(ik,i), mw: !!(resolveTarget(ik,i) as any)?.matrixWorld}));
		console.log('[IK DEBUG] frame', frameIndex, {
			leftWrist: worldLandmarks.leftWrist && worldLandmarks.leftWrist.toArray(),
			rightWrist: worldLandmarks.rightWrist && worldLandmarks.rightWrist.toArray(),
			leftAnkle: worldLandmarks.leftAnkle && worldLandmarks.leftAnkle.toArray(),
			rightAnkle: worldLandmarks.rightAnkle && worldLandmarks.rightAnkle.toArray(),
			targetL: (resolveTarget(iks[0],0) as THREE.Object3D)?.getWorldPosition(new THREE.Vector3()).toArray(),
			targetR: (resolveTarget(iks[1],1) as THREE.Object3D)?.getWorldPosition(new THREE.Vector3()).toArray(),
			targetLA: (resolveTarget(iks[2],2) as THREE.Object3D)?.getWorldPosition(new THREE.Vector3()).toArray(),
			targetRA: (resolveTarget(iks[3],3) as THREE.Object3D)?.getWorldPosition(new THREE.Vector3()).toArray(),
			effectorL: lEffName,
			effectorR: rEffName,
			targets: targPresence,
		});
	}

	// Temporarily disable root motion until limb retargeting is validated
	// const leftHip = positions.get(23);
	// const rightHip = positions.get(24);
	// if (leftHip && rightHip) {
	// 	const hipsCenter = new THREE.Vector3().addVectors(leftHip, rightHip).multiplyScalar(0.5);
	// 	figurine.position.copy(hipsCenter);
	//
	// 	const leftShoulder = positions.get(11);
	// 	const rightShoulder = positions.get(12);
	// 	if (leftShoulder && rightShoulder) {
	// 		const shouldersCenter = new THREE.Vector3().addVectors(leftShoulder, rightShoulder).multiplyScalar(0.5);
	// 		const forward = new THREE.Vector3().subVectors(shouldersCenter, hipsCenter).normalize();
	// 		const yaw = Math.atan2(forward.x, forward.z);
	// 		figurine.rotation.y = yaw + Math.PI;
	// 	}
	// }

	try {
		solver.update();
	} catch (e) {
		console.warn('IK solver update skipped due to invalid targets', e);
	}
}