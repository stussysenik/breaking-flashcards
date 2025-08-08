<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# Achieving Precise, Fluid Motion Retargeting from Pose Landmarks to a Mixamo Rig

**Main Recommendation:**
Compute bone‐level rotations from your pose landmarks (by reconstructing joint vectors and converting them to quaternions), then feed those quaternions into your Mixamo skeleton via Three.js’s `Bone.quaternion` and `AnimationMixer`. Apply smoothing (e.g. SLERP between frames) and, if needed, an IK solver to enforce realistic limb constraints.

***

## 1. Map Landmarks to Skeleton Bones

1. **Identify Correspondences**
Assign each detected landmark (e.g. Mediapipe joints) to a corresponding Mixamo bone name. For example:
    - Left shoulder landmark → `mixamorigLeftArm`
    - Left elbow landmark → `mixamorigLeftForeArm`
    - …and so on for hips, knees, wrists, ankles.
2. **Reconstruct Joint Vectors**
For each bone, compute the vector between its parent and child landmark in 3D:

$$
\mathbf{v} = \mathbf{p}_{\text{child}} - \mathbf{p}_{\text{parent}}
$$

where each $\mathbf{p}$ is the (x, y, z) position from your JSON.
3. **Compute Bone Rotation Quaternions**
Compare each reconstructed vector $\mathbf{v}$ to the bone’s rest‐pose direction $\mathbf{v}_0$. Derive the shortest‐arc quaternion:

$$
\mathbf{q} = \operatorname{Quaternion.fromUnitVectors}(\hat{\mathbf{v}}_0,\;\hat{\mathbf{v}})
$$

In Three.js:

```js
const q = new THREE.Quaternion().setFromUnitVectors(
  boneRestDir.clone().normalize(),
  currentDir.clone().normalize()
);
```


***

## 2. Apply Rotations to the Mixamo Rig

1. **Access Bones by Name**
After loading your Mixamo glTF, traverse its `scene` to build a map:

```js
const boneMap = {};
model.scene.getObjectByProperty('type','SkinnedMesh')
  .skeleton.bones.forEach(bone => boneMap[bone.name] = bone);
```

2. **Frame‐by‐Frame Update**
For each timestamp/frame:

```js
for (const [landmarkId, boneName] of mappingEntries) {
  const bone = boneMap[boneName];
  const targetQuat = computedQuaternions[landmarkId];
  bone.quaternion.slerp(targetQuat, smoothingFactor);
}
mixer.update(deltaTime);
```

    - **`slerp`** interpolation (spherical linear) ensures smooth transitions.
    - A small `smoothingFactor` (e.g. 0.2–0.5) filters out jitter.

***

## 3. Enhance Realism with IK Constraints

For limbs (arms, legs), pure forward‐kinematics can produce unnatural stretching. Introduce an **Inverse Kinematics** step:

1. **Pick an IK Solver**
    - [three-ik](https://github.com/lo-th/three-ik)
    - [CCD IK](https://github.com/f111fei/CCDIKSolver)
2. **Define Chains**

```js
const ik = new IK();
const chain = new IKChain();
chain.add(new IKJoint( boneMap['mixamorigLeftArm'], { constraints: [...] } ));
chain.add(new IKJoint( boneMap['mixamorigLeftForeArm'], { constraints: [...] } ));
ik.addChain(chain);
```

3. **Solve Each Frame**
After setting target positions (e.g. wrist landmark), call:

```js
ik.solve();
```


This enforces realistic joint limits and cohesive limb movement.

***

## 4. Coordinate Space \& Calibration

- **Normalize Pose Scale**
Match the scale of your landmark set to the Mixamo avatar’s size by computing an inter‐joint distance ratio (e.g. hip width) in both spaces.
- **Root Orientation \& Position**
Use the pelvis or hip joint to drive the root bone’s position and yaw rotation:

```js
rootBone.position.copy(hipLandmark);
rootBone.rotation.y = Math.atan2(
  rightHip.x - leftHip.x,
  rightHip.z - leftHip.z
);
```


***

## 5. Smoothing \& Noise Reduction

Even high‐visibility landmarks contain noise. Apply a temporal filter—such as a simple low‐pass Butterworth or exponential moving average—on your raw landmark coordinates before computing quaternions. This reduces jitter and leads to fluid motion.

***

### Summary of Key Steps

1. **Landmark→Bone Mapping**
2. **Compute Bone Quaternions via Unit‐Vector Alignment**
3. **Assign \& SLERP Quaternions into `Bone.quaternion`**
4. **Optionally Solve IK for Limbs**
5. **Normalize Scale \& Root Alignment**
6. **Apply Temporal Filtering**

Following this pipeline will yield **precise**, **fluid**, and **physically coherent** animation of your Mixamo–rigged avatar using real dancer pose data.

<div style="text-align: center">⁂</div>

[^1]: image.jpg