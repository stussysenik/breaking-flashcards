import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { CCDIKSolver, CCDIKHelper } from 'three-stdlib';
import { createFigurine, updateFigurinePose, landmarksToPositions } from './Figurine';
import type { Frame } from '../types';

const ThreeScene: React.FC = () => {
	const mountRef = useRef<HTMLDivElement>(null);
	const [poseData, setPoseData] = useState<Frame[]>([]);
	const [figurine, setFigurine] = useState<THREE.Group | null>(null);
	const [solver, setSolver] = useState<CCDIKSolver | null>(null);
	const [ikHelper, setIKHelper] = useState<CCDIKHelper | null>(null);
	const [axesHelper, setAxesHelper] = useState<THREE.Object3D | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [loadingMessage, setLoadingMessage] = useState('Loading pose data...');

	// Animation state
	const [isPlaying, setIsPlaying] = useState(false);
	const [currentFrame, setCurrentFrame] = useState(0);
	const [playbackSpeed, setPlaybackSpeed] = useState(30); // FPS

	// Robust RAF-based scheduler
	const rafIdRef = useRef<number | null>(null);
	const lastTimeRef = useRef<number | null>(null);
	const accumulatorRef = useRef(0);

	useEffect(() => {
		fetch('/output/pose.json')
			.then((response) => response.json())
			.then(async (data: Frame[]) => {
				console.log('Successfully loaded pose data:', data);
				setPoseData(data);

				if (data.length > 0) {
					setLoadingMessage('Loading 3D character model...');
					try {
						const { figurine, solver, ikHelper, axesHelper } = await createFigurine();
						setFigurine(figurine);
						setSolver(solver);
						setIKHelper(ikHelper);
						setAxesHelper(axesHelper);
						setIsLoading(false);
					} catch (error) {
						console.error('Failed to load character model:', error);
						setLoadingMessage('Failed to load character model');
					}
				}
			})
			.catch((error) => {
				console.error('Could not load pose data:', error);
				setLoadingMessage('Failed to load pose data');
			});
	}, []);

	// Apply initial pose once figurine and data are ready
	useEffect(() => {
		if (solver && figurine && poseData.length) {
			requestAnimationFrame(() => {
				updateFigurinePose(solver, poseData[0].landmarks, figurine, 0);
				setIsPlaying(true);
			});
		}
	}, [solver, figurine, poseData]);

	// Animation loop effect
	useEffect(() => {
		if (!isPlaying || !poseData.length || !solver || !figurine) {
			if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
			rafIdRef.current = null;
			lastTimeRef.current = null;
			accumulatorRef.current = 0;
			return;
		}

		const frameDurationMs = 1000 / playbackSpeed;

		const tick = (time: number) => {
			if (lastTimeRef.current === null) lastTimeRef.current = time;
			const delta = time - lastTimeRef.current;
			lastTimeRef.current = time;

			accumulatorRef.current += delta;

			while (accumulatorRef.current >= frameDurationMs) {
				accumulatorRef.current -= frameDurationMs;
				setCurrentFrame((prev) => {
					const next = (prev + 1) % poseData.length;
					if (poseData[next] && solver && figurine) {
						updateFigurinePose(solver, poseData[next].landmarks, figurine, next);
					}
					return next;
				});
			}

			rafIdRef.current = requestAnimationFrame(tick);
		};

		rafIdRef.current = requestAnimationFrame(tick);

		return () => {
			if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
		};
	}, [isPlaying, poseData, solver, figurine, playbackSpeed]);

	// Handle manual frame scrubbing
	const handleFrameChange = (newFrame: number) => {
		setCurrentFrame(newFrame);
		if (poseData[newFrame] && solver && figurine) {
			updateFigurinePose(solver, poseData[newFrame].landmarks, figurine, newFrame);
		}
	};

	const togglePlayback = () => setIsPlaying((p) => !p);

	useEffect(() => {
		if (!mountRef.current || !figurine) {
			return;
		}

		const currentMount = mountRef.current;
		const scene = new THREE.Scene();
		scene.background = new THREE.Color(0xf0f0f0);

		const camera = new THREE.PerspectiveCamera(
			75,
			currentMount.clientWidth / currentMount.clientHeight,
			0.1,
			1000
		);
		camera.position.set(2, 2, 3);

		const renderer = new THREE.WebGLRenderer({ antialias: true });
		renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
		renderer.shadowMap.enabled = true;
		currentMount.appendChild(renderer.domElement);

		const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
		scene.add(ambientLight);

		const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
		directionalLight.position.set(5, 10, 5);
		directionalLight.castShadow = true;
		scene.add(directionalLight);

		const gridHelper = new THREE.GridHelper(10, 10, 0x888888, 0x444444);
		scene.add(gridHelper);

		scene.add(figurine);
		// Temporarily disable IK helper to avoid helper-related errors during setup
		// if (ikHelper) scene.add(ikHelper);
		if (axesHelper) scene.add(axesHelper);

		// Ensure matrixWorld is computed before first solver update
		scene.updateMatrixWorld(true);
		console.log('Figurine initial position:', figurine.position.toArray());

		const controls = new OrbitControls(camera, renderer.domElement);
		controls.target.set(0, 1, 0);
		controls.enableDamping = true;

		if (poseData.length) {
			const allPoints: THREE.Vector3[] = [];
			for (const frame of poseData) {
				const map = landmarksToPositions(frame.landmarks);
				for (const v of map.values()) {
					allPoints.push(v.clone());
				}
			}
			const sphere = new THREE.Sphere().setFromPoints(allPoints);
			if (isFinite(sphere.radius) && sphere.radius > 0) {
				controls.target.copy(sphere.center);
				const distance =
					sphere.radius / Math.tan((camera.fov * Math.PI) / 180 / 2);
				camera.position.copy(
					sphere.center
				).add(new THREE.Vector3(0.5, 0.4, 1).normalize().multiplyScalar(distance * 1.5));
				camera.updateProjectionMatrix();
			}
		}

		const animate = () => {
			requestAnimationFrame(animate);
			controls.update();
			renderer.render(scene, camera);
		};
		animate();

		const handleResize = () => {
			camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
			camera.updateProjectionMatrix();
			renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
		};
		window.addEventListener('resize', handleResize);

		return () => {
			window.removeEventListener('resize', handleResize);
			currentMount.removeChild(renderer.domElement);
			renderer.dispose();
            (axesHelper as any)?.dispose();
            (ikHelper as any)?.dispose();
		};
	}, [figurine, poseData, solver, ikHelper, axesHelper]);

	if (isLoading) {
		return <div>{loadingMessage}</div>;
	}

	return (
		<div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
			<div ref={mountRef} style={{ width: '100%', height: '100%' }} />
			<div
				style={{
					position: 'absolute',
					bottom: '20px',
					left: '50%',
					transform: 'translateX(-50%)',
					// ... styles
				}}
			>
				<button onClick={togglePlayback}>{isPlaying ? 'Pause' : 'Play'}</button>
				<input
					type="range"
					min="0"
					max={poseData.length - 1}
					value={currentFrame}
					onChange={(e) => handleFrameChange(parseInt(e.target.value))}
				/>
				<span>
					Frame: {currentFrame + 1} / {poseData.length}
				</span>
				<select
					value={playbackSpeed}
					onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
				>
					<option value={15}>0.5x</option>
					<option value={30}>1x</option>
					<option value={60}>2x</option>
				</select>
			</div>
		</div>
	);
};

export default ThreeScene;