<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# Well right now the pipeline is outputting this: "The system successfully processed a breaking video and generated a single, continuous video file that shows only the dancer's skeleton movements against a clean white background. This output isolates the pure motion patterns from the original video's visual noise, making it easier to analyze the specific joint movements and body mechanics of each breaking move." Thinking about the project going into future + making sure it's all the proof of concept/tech experiments are modular and add to the overall vision make sure that our SWE decisions (I'm speaking about the json file right now) adds on top of each other and really at any point you could go back... in a sense all software is a pipeline! Give me the PRD now that I have again highlighted what's it that we actually have right now. Think step by step and apply axiomatic thinking.

You're articulating a critical aspect of good software architecture: ensuring each piece of the pipeline is a well-defined, reusable module that contributes to the larger vision. The current output—a video of the dancer's skeleton on a clean background—is an excellent starting point because it represents a clear separation of concerns: input processing and core pose extraction.

The next step, driving a 3D figurine, needs to build directly on this data. Your emphasis on the `json` file being the central, interoperable data format is key to modularity and future extensibility. We need to define the `json` structure rigorously to ensure it can be consumed by various downstream components (e.g., a 3D viewer, a segmentation engine, a move dictionary).

Here’s the refined PRD, building on your current output and emphasizing the JSON contract, 3D visualization, and axiomatic design principles.

# PRD: Interactive 3D Breaking Figurine Playback MVP (Version 2)

## 1. Purpose \& Axiomatic Foundation

This MVP aims to **visually validate the integrity of our core pose data pipeline** by re-animating it on an interactive 3D figurine. The fundamental axiom is that **accurate and standardized data representation (the JSON file) is paramount**, allowing for interchangeable visualization and analysis modules. This PRD focuses on building a robust 3D playback module that consumes this standard data, independent of its origin.

## 2. Current State \& Data Contract

We currently have a pipeline that outputs a video of a dancer's skeleton on a clean background. This implies that the **raw 2D pose landmark data (and potentially pseudo-3D data from MediaPipe's `PoseWorld` if enabled)** has already been extracted.

**The critical input for this MVP is a JSON file conforming to the following structure:**

```json
[
  {
    "frame_id": 0,
    "timestamp": 0.0, // seconds
    "landmarks": [
      {
        "id": 0,    // MediaPipe landmark ID (e.g., 0=nose, 11=left_shoulder)
        "x": 0.5,   // Normalized X coordinate (0-1) or in meters
        "y": 0.5,   // Normalized Y coordinate (0-1) or in meters
        "z": 0.0,   // Pseudo-3D Z coordinate or in meters (if available from PoseWorld)
        "visibility": 0.9 // Confidence score (0-1)
      },
      // ... 32 more landmarks
    ]
  },
  // ... more frames
]
```

**Axiom:** This JSON structure is the **single source of truth** for motion data. Any previous processing (video input, MediaPipe inference) funnels into this, and any subsequent module (3D viewer, segmenter, flashcard generator) consumes from it. This ensures modularity.

## 3. Core User Experience

The user experience is designed for simplicity and direct interaction, allowing dancers to truly "handle" their motion data.

```mermaid
graph TD
    A[Start: User opens Web App] --> B{1. Load Data:};
    B --> C{Auto-load Demo JSON OR User Drag-drops Custom JSON};
    C --> D[2. 3D Figurine Animates with Motion];
    D --> E[3. Interact with Controls:];
    E -- Click & Drag Canvas (Background) --> F[Orbit Camera Around Scene];
    E -- Click & Drag Figurine (Direct Manipulation) --> G[Rotate Figurine on its Local Y-axis];
    E -- Mouse Wheel --> H[Zoom In/Out on Scene];
    E -- Timeline Slider --> I[Scrub Playback to Any Frame];
    I --> J[Play/Pause Button to Control Animation];
```


## 4. Functional Requirements

| ID | Feature | Detail | Key Technologies / Axiomatic Connection | Acceptance Criteria |
| :-- | :-- | :-- | :-- | :-- |
| **F-1** | **Standardized Data Ingestion** | The application **must** load and interpret the specified JSON file format. It should handle both normalized (0-1) and meter-based `x,y,z` coordinates gracefully, requiring a scaling factor if normalized. | **Axiom: Data Interoperability.** Three.js `JSONLoader` (if applicable) or custom parsing. | Demo JSON loads correctly; user-uploaded JSON is parsed without errors. |
| **F-2** | **Robust 3D Scene Initialization** | Set up a minimal Three.js scene with a `PerspectiveCamera`, `WebGLRenderer`, `AmbientLight`, and `DirectionalLight`. Include a `GridHelper` for spatial context. The scene should be optimized for clear visualization. | **Axiom: Visual Clarity.** Three.js basics. | Scene renders with correct lighting and ground grid. |
| **F-3** | **Dynamic 3D Figurine Creation** | Instantiate a simple, low-poly `SkinnedMesh` (e.g., using `CylinderGeometry` for limbs or a basic mannequin GLB model). This figurine will have a `Skeleton` hierarchy explicitly mapped to MediaPipe's 33 landmarks. | **Axiom: Representation Fidelity.** Three.js `SkinnedMesh`, `Skeleton`, `Bone`. Custom bone geometry/pre-made simple GLB model. | Figurine appears in a clear T-pose (or initial pose) at startup. |
| **F-4** | **Precise Pose Retargeting** | Develop the core logic to map the loaded JSON's 2D/pseudo-3D landmarks onto the 3D figurine's bone rotations for each frame. This involves calculating local quaternions for each joint (e.g., shoulder-elbow-wrist defines elbow rotation). If 2D input, apply a **simple, configurable pseudo-3D depth heuristic** (e.g., `z = (shoulder.y + hip.y)/2 - landmark.y` relative to a central Y-axis, or inferring depth from limb length changes). | **Axiom: Accurate Transformation.** Three.js `Quaternion`, `Vector3` math. Custom `Bone` classes or a `PoseRetargeter` service. | Figurine's motion accurately reflects the input pose data with minimal visual distortion. |
| **F-5** | **Intuitive Interactive Controls** | Implement **two distinct interaction modes**: <br> 1. **Camera Orbit**: Clicking and dragging the background or `GridHelper` will orbit the camera around the scene (figurine remains central). <br> 2. **Figurine Direct Rotation**: Clicking and dragging the figurine itself will rotate the figurine around its vertical (Y) axis. This provides a tactile "hands-on" feel. <br> Implement mouse wheel for zoom. | **Axiom: User Empowerment.** Three.js `OrbitControls` (for camera), `Raycaster` + custom `DragControls` (for figurine). Logic to discriminate click targets. | Both camera and figurine rotations are smooth and distinct. Zoom functions as expected. |
| **F-6** | **Optimal Camera Framing \& Scaling** | Upon loading the JSON data, the camera should **automatically calculate the bounding box of the entire animated motion path** and adjust its position and zoom to perfectly frame the figurine throughout its movement, avoiding cutoff or excessive empty space. The figurine's initial scale should be calculated from the provided height in the JSON data, or a configurable default. | **Axiom: Dynamic Viewport.** Three.js `Box3.setFromObject()`, `Sphere.setFromPoints()`, `camera.position.setFromSphericalCoords()`, `camera.zoom`. | Figurine is always fully visible and optimally sized within the viewport. |
| **F-7** | **Animation Playback Control** | Provide a basic UI (`<input type="range">` slider, Play/Pause button) to control the animation. The slider should allow scrubbing through the entire motion sequence frame by frame. | **Axiom: Temporal Control.** Standard HTML5 elements, JavaScript event listeners, `requestAnimationFrame`. | Slider accurately reflects current frame; Play/Pause functions correctly. |

## 5. Technical Stack \& Implementation Notes

* **Frontend Framework**: Vite + React + TypeScript.
* **3D Library**: **Three.js (latest stable version)**. Essential for `SkinnedMesh`, `Skeleton`, `Quaternion`, `Vector3`, `OrbitControls`, `Raycaster`, `GLTFLoader` (if using a pre-made model), `BufferGeometry`, `LineSegments` (for skeleton visual).
* **Data Handling**: Client-side JSON parsing.
* **Pseudo-3D Heuristic**: Start with a simple, fixed camera angle assumption (e.g., front-facing). The Z-depth inference can be a configurable parameter, allowing for iteration (e.g., different weighting for limbs, or simple "closer to camera" rules).
* **Performance**: Optimize Three.js rendering for 60 FPS on typical client machines. Avoid heavy computations in the render loop.


## 6. One-Day Sprint Plan (Axiomatic Approach)

This plan ensures each step builds logically on the previous, producing a functional deliverable by day's end.

**Morning: Foundation \& Data Ingestion**

1. **Axiom: Project Structure.** Set up a new Vite/React/Three.js project. Implement `ESLint`, `Prettier`, `Husky` hooks.
2. **Axiom: Data Contract.** Implement the JSON file loader (`F-1`). Create a dummy `pose.json` (e.g., for a T-pose and a simple wave) conforming to our specified structure.
3. **Axiom: Basic Scene.** Initialize the Three.js scene (`F-2`) with a camera, renderer, lights, and a `GridHelper`.
4. **Axiom: Representation.** Create the `SkinnedMesh` figurine (`F-3`) and place it in the scene, in a default T-pose.

**Afternoon: Animation \& Interaction Core**
5.  **Axiom: Transformation.** Develop the core pose retargeting logic (`F-4`). Focus on mapping `frame_id=0` from the JSON to the figurine's initial pose.
6.  **Axiom: Temporal Control.** Implement the playback UI (`F-7`) – slider and play/pause. Connect it to advance the figurine through the JSON frames.
7.  **Axiom: User Empowerment.** Implement `OrbitControls` for camera movement and a basic `Raycaster` + `DragControls` for figurine direct rotation (`F-5`).
8.  **Axiom: Dynamic Viewport.** Implement the automatic camera framing and scaling logic (`F-6`) based on the loaded animation data.
9.  **Smoke Test:** Load the dummy JSON, verify figurine animates, and all controls work.

## 7. Future Work (Building on this Axiomatic Base)

* **Enhanced 3D Reconstruction**: Integrate MediaPipe's `PoseWorld` for true 3D joint data, or explore multi-camera triangulation. This would replace the pseudo-3D heuristic without changing the JSON format.
* **Segmentation Overlay**: Add the ability to highlight segmented moves on the timeline and have the figurine automatically play specific "flashcard" segments.
* **Figurine Customization**: Allow users to select different figurine models (e.g., different aesthetics, more detailed anatomy).
* **Biomechanics Visualization**: Overlay COM path, velocity vectors, or joint angles directly onto the 3D model.

This PRD provides a clear, actionable plan that leverages your existing skeleton data and reinforces the modularity needed for your long-term vision.

<div style="text-align: center">⁂</div>

[^1]: image.jpg

[^2]: image.jpg
