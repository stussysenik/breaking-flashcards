<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# Review the physics concepts and consider what would be goal for segmentation. To be honest I think 80% of success is in segmentation, thus having the best methodology is really important, not to mention that Gemini 2.5 Think is IMO math gold standard. The problem I've also thought about is that the breaking has a cultural dictionary problem, sure there are basic moves like 6 step that we all know someone invented but in the end once combinations/patterns become complicated everyone can have their own dictionary. My ultimate goal is to create a personalized breaking move dictionary creation tool, breaking analysis for more objective judge calls and this flashcard is really the very first step in this long over-haul game!

Give me two PRDs: one for this project \& one another vision PRD.

Note: If I do it well I'm sure this technology could be used for 2026 Youth Breaking Olympics for instance

Of course. It's crucial to recognize that precise segmentation is the bedrock of this entire endeavor. Get that right, and everything else—flashcards, analysis, dictionaries—becomes possible. You've correctly identified that this isn't just a software problem; it's a biomechanics and cultural challenge.

Here are two PRDs. The first is a laser-focused plan for our immediate MVP, centered on solving the segmentation problem. The second is a high-level vision document for the long-term goal of creating a personalized dictionary and objective judging tool, potentially for an event like the 2026 Youth Breaking Olympics.

## PRD 1: The "Physics-Informed Flashcard" MVP

This document outlines a one-to-two-day sprint to create a functional prototype that validates our core hypothesis: that **Center of Mass (COM) velocity is the key to clean, meaningful segmentation of breaking movements.**

### 1. Philosophy \& Goal

* **Philosophy**: To build a tool that transforms a raw breaking video into a set of practice-ready "dynamic flashcards." The success of this MVP is defined by its ability to segment moves in a way that feels intuitive and accurate to a dancer.
* **Goal for this Sprint**: Prove that we can reliably isolate individual moves from a continuous video clip using physics-based principles, specifically COM velocity.


### 2. User Journey

```mermaid
graph TD
    A[1. Upload Video] --> B[2. Input Dancer's Height for Scale];
    B --> C[3. Draw Bounding Box to Focus Tracking];
    C --> D[4. Click "Generate Flashcards"];
    D --> E[5. Review Auto-Segmented Flashcards];
    E --> F[6. Download Assets (GIFs, Trajectories, Data)];
```


### 3. Core Technical Breakdown

This outlines the essential components, emphasizing the segmentation methodology.


| Component | Technology / Logic | Key Function |
| :-- | :-- | :-- |
| **Input \& Calibration** | React Frontend, HTML5 Canvas | Accepts MP4 video and a height value (e.g., 175 cm) to convert pixel measurements to real-world meters. The bounding box reduces computational load. |
| **Pose Engine** | MediaPipe (run by a backend Celery worker) | Extracts 33 2D joint landmarks from each frame of the cropped video. |
| **Physics Engine** | Python (NumPy) | **This is the core of the MVP.** It calculates the **Center of Mass (COM)** for each frame using a weighted average of joint positions. It then computes the **COM Velocity** (change in COM position over time). |
| **Segmentation Engine** | Python Logic | Defines move boundaries based on COM velocity. A new move segment is created when: **COM velocity rises above a 'start' threshold** (signaling an explosive start) and **ends when it falls below a 'stop' threshold** (signaling a freeze or transition). |
| **Flashcard Renderer** | Python (FFmpeg, Pillow) | For each segment, it generates: 1. A looping GIF with a skeleton overlay. 2. A "dot-trajectory" PNG showing the path of each joint, with the COM path drawn as a bold, central line. |

### 4. Success Metrics for the MVP

* **Technical**: The system correctly segments a test video containing a "6-step -> baby freeze" sequence into two distinct flashcards.
* **User-Facing**: The generated COM path on the trajectory timeline visually corresponds to the core movement shown in the GIF.
* **Performance**: A 30-second, 1080p video is processed in under 90 seconds.


## PRD 2: The Vision - "Personalized Breaking Dictionary \& Judging Platform"

This document outlines the long-term vision for the technology, addressing the "cultural dictionary problem" and the need for objective analysis in competitions. This is the roadmap that builds upon the success of the initial MVP.

### 1. Vision Statement

To create the definitive platform for breaking analysis that empowers dancers to **build, catalog, and refine their unique movement vocabulary** while providing competitions with a **transparent, data-driven tool for objective judging.**

### 2. Core Pillars

The platform will be built on three interconnected pillars:

```mermaid
graph TD
    subgraph The Platform
        A[Pillar 1: Personalized Move Dictionary]
        B[Pillar 2: Objective Scoring Engine]
        C[Pillar 3: Battle Analysis Interface]
    end

    A --> B
    B --> C
    C --> A
```


#### Pillar 1: The Personalized Move Dictionary

* **The Problem**: Every breaker develops unique variations and combinations. There is no universal "dictionary."
* **The Solution**: After the system segments moves (using the MVP's core tech), the user can **name, tag, and annotate** each "flashcard." The system will use pose similarity algorithms (like Dynamic Time Warping or vector embeddings) to automatically group similar moves, allowing a dancer to track the evolution of their personal style.


#### Pillar 2: The Objective Scoring Engine

* **The Problem**: Judging is subjective and can be controversial.
* **The Solution**: The platform will map quantitative data to official judging criteria (like the WDSF Trivium Value System) to provide objective insights.
    * **Technique \& Execution**: Measured by analyzing stability during freezes (low COM variance) and detecting slips (sudden acceleration spikes).
    * **Vocabulary \& Variety**: Measured by counting the number of unique, named moves from the dancer's dictionary that are used in a round.
    * **Creativity \& Originality**: A "creativity score" is generated by measuring how different a new move's pose sequence is from all other moves in the user's (or a global) dictionary.
    * **Musicality**: Correlates peaks in **Kinetic Energy (v²)** with the beat and rhythm of the music, extracted with an audio library like Librosa.


#### Pillar 3: The Battle Analysis Interface

* **The Problem**: It's difficult to compare two performances side-by-side with objective data.
* **The Solution**: A real-time or post-battle interface that places two dancers' analyses next to each other. It would feature comparative timelines showing who held a freeze longer, who had higher power (kinetic energy), and who demonstrated more vocabulary. This provides a data-rich foundation for judges' decisions.


### 3. Phased Roadmap for Olympic Viability

* **Phase 1 (Now - Mid 2025)**: **Build and Perfect the MVP.** Focus entirely on nailing the segmentation and flashcard generation. Onboard a small group of local breakers in Prague to test and provide feedback.
* **Phase 2 (Late 2025)**: **Develop the Dictionary Engine.** Allow users to save, name, and tag their moves. Implement the pose-similarity search to begin cataloging movements.
* **Phase 3 (Early 2026)**: **Introduce the Scoring Engine.** Begin mapping data to judging criteria and test it against recorded battles. Partner with local jams or competitions to trial the system in a non-binding capacity.
* **Phase 4 (Mid 2026)**: **Pitch to Organizers.** With a proven, battle-tested platform, approach organizations like the WDSF or national Olympic committees to demonstrate the tool for the 2026 Youth Olympics and beyond.
