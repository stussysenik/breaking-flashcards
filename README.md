# Breaking Flashcards a.k.a isolated motion dummy 3D figure playback

It all started with the idea of developing something like "breaking flashcards". But right now I'm at a stage when I think 3D figure motion playback make more sense.

Core ideas:
1. This tool should just be a video-based editor + FSSR technology + knowledge graph.

codename: BREAKING FSSR FLASHCARD
- insert video -> video sequence -> user generated crops (e.g. move1, move2) -> card created

# Card created
- give it a name (the knowledge graph is created)
note: steal the graph view of obsidian

Summary: a swift UI change between the separation of static 2D individual card view + 3D video playback?

Note: Yeah, this would crazy as a package, GPU intensive type shit

2. Develop the 3D figure playback
3. Isolated breaking move trainer e.g. halo trainer, headspin trainer

## Current MVP Status

**What it does**: Processes breaking videos to isolate individual moves using Center of Mass velocity analysis. Generates skeleton-only visualizations with white background.

**Usage**:
```bash
python main.py "path/to/video.mp4" <dancer_height_in_meters>
```

**Output**: `output/combined_moves.mp4` - single video with all moves as skeleton overlays

**Dependencies**: `pip install -r requirements.txt`