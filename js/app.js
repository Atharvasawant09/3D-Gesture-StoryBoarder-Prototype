import { CONFIG, APP_STATE } from './config.js';
import { GestureRecognizer } from './gestureRecognition.js';
import { CharacterManager } from './characterManager.js';
import { SceneManager } from './sceneManager.js';
import { RecordingManager } from './recordingManager.js';
import { UIManager } from './uiManager.js';

class GestureStoryboardApp {
    constructor() {
        this.gestureRecognizer = new GestureRecognizer();
        this.sceneManager = null;
        this.characterManager = null;
        this.recordingManager = null;
        this.uiManager = null;
        
        this.gestureState = {
            current: 'none',
            confidence: 0,
            holdStartTime: 0,
            holdDuration: 0,
            actionCount: 0,
            lastActionTime: 0
        };
    }

    async initialize() {
        try {
            this.showLoadingStatus('🎨 Building 3D world...');
            this.sceneManager = new SceneManager();
            await this.sceneManager.initialize();

            this.showLoadingStatus('🎭 Creating characters...');
            this.characterManager = new CharacterManager(this.sceneManager.scene);
            this.characterManager.createAllCharacters();

            this.showLoadingStatus('🤖 Setting up simplified gesture recognition...');
            await this.gestureRecognizer.initialize();

            this.showLoadingStatus('🎬 Initializing recording system...');
            this.recordingManager = new RecordingManager(this.sceneManager.canvas);
            this.recordingManager.initialize();

            this.showLoadingStatus('🎮 Setting up user interface...');
            this.uiManager = new UIManager();
            this.uiManager.initialize();
            this.setupEventListeners();

            this.showLoadingStatus('✨ Finalizing setup...');
            APP_STATE.isInitialized = true;

            setTimeout(() => {
                this.hideLoading();
                this.showOnboarding();
            }, 1000);

            console.log('🎬 Simplified multi-character storyboard app initialized successfully');
            return true;

        } catch (error) {
            console.error('App initialization failed:', error);
            this.showLoadingStatus('⚠️ Setup incomplete. Some features may be limited.');
            setTimeout(() => {
                this.hideLoading();
                this.showOnboarding();
            }, 2000);
            return false;
        }
    }

    setupEventListeners() {
        // Start button
        document.getElementById('start-btn').addEventListener('click', () => {
            this.startApp();
        });

        // Camera controls
        document.getElementById('start-camera-btn').addEventListener('click', () => {
            this.startCamera();
        });

        // Recording controls
        document.getElementById('toggle-recording-btn').addEventListener('click', () => {
            this.toggleRecording();
        });

        // Manual character controls
        document.getElementById('move-left-btn').addEventListener('click', () => {
            this.moveActiveCharacter('left');
        });

        document.getElementById('move-right-btn').addEventListener('click', () => {
            this.moveActiveCharacter('right');
        });

        document.getElementById('move-forward-btn').addEventListener('click', () => {
            this.moveActiveCharacter('forward');
        });

        document.getElementById('move-backward-btn').addEventListener('click', () => {
            this.moveActiveCharacter('backward');
        });

        document.getElementById('jump-btn').addEventListener('click', () => {
            this.jumpActiveCharacter();
        });

        document.getElementById('spin-btn').addEventListener('click', () => {
            this.spinActiveCharacter();
        });

        // Playback controls
        document.getElementById('play-storyboard-btn').addEventListener('click', () => {
            this.playStoryboard();
        });

        document.getElementById('play-timeline-btn').addEventListener('click', () => {
            this.playStoryboard();
        });

        document.getElementById('pause-timeline-btn').addEventListener('click', () => {
            this.pauseStoryboard();
        });

        document.getElementById('reset-timeline-btn').addEventListener('click', () => {
            this.resetEverything();
        });

        // Export controls
        document.getElementById('export-movie-btn').addEventListener('click', () => {
            this.exportMovie();
        });

        document.getElementById('reset-all-btn').addEventListener('click', () => {
            this.resetEverything();
        });

        // Global character switching function
        window.switchToCharacter = (index) => {
            this.switchToCharacterByIndex(index);
        };

        // Window resize
        window.addEventListener('resize', () => {
            this.sceneManager.handleResize();
        });
    }

    startApp() {
        document.getElementById('onboarding').style.display = 'none';
        document.getElementById('container').classList.remove('hidden');
        this.uiManager.updateStatus('🎭 Simplified gesture system ready! Point index finger up to record!');
        this.uiManager.updateCharacterDisplay(this.characterManager.getActiveCharacter());
        this.sceneManager.startAnimation();
    }

    // Camera setup with gesture integration
    async startCamera() {
        try {
            this.uiManager.updateStatus('📹 Starting camera with simplified gesture detection...');
            
            const cameraReady = await this.uiManager.startCamera();
            if (!cameraReady) {
                throw new Error('Camera video stream failed');
            }

            await this.waitForVideoReady();

            this.gestureRecognizer.setResultCallback((results) => {
                this.processGestureResults(results);
            });

            const gestureReady = await this.gestureRecognizer.setupCamera(this.uiManager.webcamVideo);
            if (!gestureReady) {
                console.warn('MediaPipe camera failed, starting manual processing');
                this.startManualGestureProcessing();
            }

            APP_STATE.isGestureMode = true;
            this.uiManager.updateStatus('📹 Camera ready! Point index finger UP to record/stop!');
            console.log('✅ Simplified camera and gestures fully initialized');
            
        } catch (error) {
            console.error('Camera setup failed:', error);
            this.uiManager.updateStatus('⚠️ Camera setup failed. Manual controls available.');
        }
    }

    async waitForVideoReady() {
        return new Promise((resolve) => {
            const video = this.uiManager.webcamVideo;
            if (video.readyState >= 2) {
                resolve();
            } else {
                video.addEventListener('loadeddata', () => resolve(), { once: true });
            }
        });
    }

    startManualGestureProcessing() {
        const processFrame = async () => {
            if (APP_STATE.isGestureMode && 
                this.uiManager.webcamVideo && 
                this.uiManager.webcamVideo.readyState >= 2 && 
                this.gestureRecognizer.hands) {
                
                try {
                    await this.gestureRecognizer.hands.send({ 
                        image: this.uiManager.webcamVideo 
                    });
                } catch (error) {
                    // Silently handle frame processing errors
                }
            }
            
            if (APP_STATE.isGestureMode) {
                requestAnimationFrame(processFrame);
            }
        };
        
        processFrame();
        console.log('🔄 Manual gesture processing started as fallback');
    }

    processGestureResults(results) {
        // Draw gesture visualization
        this.uiManager.drawGestureVisualization(results);

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];
            const gesture = this.gestureRecognizer.recognizeGesture(landmarks);
            this.handleGesture(gesture);
        } else {
            this.resetGestureState();
        }
    }

    handleGesture(gesture) {
        const now = Date.now();

        if (gesture.type !== 'none' && gesture.confidence > CONFIG.MOVEMENT.minConfidence) {
            if (this.gestureState.current === gesture.type) {
                this.gestureState.holdDuration = now - this.gestureState.holdStartTime;
            } else {
                this.gestureState.current = gesture.type;
                this.gestureState.holdStartTime = now;
                this.gestureState.holdDuration = 0;
            }
            this.gestureState.confidence = gesture.confidence;
        } else {
            this.resetGestureState();
        }

        // Execute action if held long enough
        let cooldownTime = CONFIG.MOVEMENT.cooldownTime;
        if (gesture.type === 'thumbs_up') {
            cooldownTime = CONFIG.MOVEMENT.switchCooldown;
        }

        if (this.gestureState.holdDuration >= CONFIG.MOVEMENT.holdTime &&
            now - this.gestureState.lastActionTime >= cooldownTime &&
            !this.characterManager.isAnyCharacterBusy()) {
            
            this.executeGestureAction(this.gestureState.current);
            this.gestureState.lastActionTime = now;
            this.gestureState.actionCount++;
        }

        this.uiManager.updateGestureDisplay(this.gestureState);
    }

    executeGestureAction(gestureType) {
        let result;

        switch (gestureType) {
            case 'point_left':
                result = this.characterManager.moveCharacter('left');
                break;
            case 'point_right':
                result = this.characterManager.moveCharacter('right');
                break;
            case 'pinch':
                result = this.characterManager.moveCharacter('forward');
                break;
            case 'open_palm':
                result = this.characterManager.moveCharacter('backward');
                break;
            case 'peace_sign':
                result = this.characterManager.jumpCharacter();
                break;
            case 'rock_sign':
                result = this.characterManager.spinCharacter();
                break;
            case 'thumbs_up':
                result = this.switchToNextCharacter();
                break;
            case 'index_up':        // 🆕 SIMPLIFIED: Only index finger up for recording
                result = this.toggleRecording();
                break;
            case 'shaka_sign':      // Thumb + pinky for action pose
                result = this.characterManager.actionPose();
                break;
            default:
                return;
        }

        if (result && result.message) {
            this.uiManager.updateStatus(result.message);
        }

        if (APP_STATE.isRecording && result && result.success) {
            this.recordingManager.addScene(gestureType, result);
            this.uiManager.updateSceneCount(this.recordingManager.storyboardScenes.length);
        }
    }

    resetGestureState() {
        this.gestureState.current = 'none';
        this.gestureState.confidence = 0;
        this.gestureState.holdDuration = 0;
    }

    // Character control methods
    moveActiveCharacter(direction) {
        const result = this.characterManager.moveCharacter(direction);
        if (result.message) {
            this.uiManager.updateStatus(result.message);
        }
        if (APP_STATE.isRecording && result.success) {
            this.recordingManager.addScene(`move_${direction}`, result);
            this.uiManager.updateSceneCount(this.recordingManager.storyboardScenes.length);
        }
    }

    jumpActiveCharacter() {
        const result = this.characterManager.jumpCharacter();
        if (result.message) {
            this.uiManager.updateStatus(result.message);
        }
        if (APP_STATE.isRecording && result.success) {
            this.recordingManager.addScene('jump', result);
            this.uiManager.updateSceneCount(this.recordingManager.storyboardScenes.length);
        }
    }

    spinActiveCharacter() {
        const result = this.characterManager.spinCharacter();
        if (result.message) {
            this.uiManager.updateStatus(result.message);
        }
        if (APP_STATE.isRecording && result.success) {
            this.recordingManager.addScene('spin', result);
            this.uiManager.updateSceneCount(this.recordingManager.storyboardScenes.length);
        }
    }

    switchToCharacterByIndex(index) {
        const newCharacterType = this.characterManager.setActiveCharacter(index);
        if (newCharacterType) {
            this.uiManager.updateCharacterSelection(index);
            this.uiManager.updateCharacterDisplay(this.characterManager.getActiveCharacter());
            this.uiManager.updateStatus(`🎭 Switched to ${newCharacterType.name}! ${newCharacterType.emoji}`);
        }
    }

    switchToNextCharacter() {
        const newCharacterType = this.characterManager.switchToNextCharacter();
        if (newCharacterType) {
            this.uiManager.updateCharacterSelection(this.characterManager.activeCharacterIndex);
            this.uiManager.updateCharacterDisplay(this.characterManager.getActiveCharacter());
            return {
                success: true,
                message: `🎭 Switched to ${newCharacterType.name}! ${newCharacterType.emoji}`
            };
        }
        return { success: false, message: 'Character switch failed' };
    }

    // Recording methods
    toggleRecording() {
        if (APP_STATE.isRecording) {
            return this.stopRecording();
        } else {
            return this.startRecording();
        }
    }

    startRecording() {
        const success = this.recordingManager.startRecording();
        if (success) {
            APP_STATE.isRecording = true;
            this.uiManager.updateRecordingButton(true);
            
            this.recordingManager.setProgressCallback((progress) => {
                this.uiManager.updateProgressBar(progress);
            });
            
            return {
                success: true,
                message: '🔴 Recording started! Point index finger up to stop!'
            };
        }
        return { success: false, message: 'Recording failed to start' };
    }

    stopRecording() {
        const result = this.recordingManager.stopRecording();
        APP_STATE.isRecording = false;
        this.uiManager.updateRecordingButton(false);
        
        return {
            success: true,
            message: `🎬 Recording stopped! ${result.sceneCount} scenes captured.`
        };
    }

    // Playback methods
    playStoryboard() {
        const success = this.recordingManager.playStoryboard();
        if (success) {
            APP_STATE.isPlaying = true;
            this.uiManager.updatePlaybackButton(true);
            this.uiManager.updateStatus('▶️ Playing your movie!');
        } else {
            this.uiManager.updateStatus('⚠️ Need at least 2 scenes to play. Record some action!');
        }
    }

    pauseStoryboard() {
        this.recordingManager.pauseStoryboard();
        APP_STATE.isPlaying = false;
        this.uiManager.updatePlaybackButton(false);
        this.uiManager.updateStatus('⏸️ Playback paused.');
    }

    resetEverything() {
        this.recordingManager.resetEverything();
        this.characterManager.resetAllCharacters();
        this.sceneManager.resetCamera();
        
        APP_STATE.isRecording = false;
        APP_STATE.isPlaying = false;
        this.gestureState.actionCount = 0;

        this.uiManager.updateRecordingButton(false);
        this.uiManager.updatePlaybackButton(false);
        this.uiManager.updateStatus('🔄 Everything reset! Point index finger up to record!');
        this.uiManager.updateCharacterSelection(0);
        this.uiManager.updateCharacterDisplay(this.characterManager.getActiveCharacter());
        this.uiManager.updateSceneCount(0);
        this.uiManager.updateProgressBar(0);
    }

    exportMovie() {
        const success = this.recordingManager.exportMovie();
        if (success) {
            this.uiManager.updateStatus('📱 Movie exported successfully!');
            this.uiManager.showSuccess('Movie saved to downloads!');
        } else {
            this.uiManager.updateStatus('⚠️ No movie to export. Record some scenes first!');
        }
    }

    // UI helper methods
    showLoadingStatus(message) {
        document.getElementById('loading').textContent = message;
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
    }

    showOnboarding() {
        document.getElementById('onboarding').classList.remove('hidden');
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', async () => {
    window.app = new GestureStoryboardApp();
    await window.app.initialize();
});
