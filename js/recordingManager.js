import { gsap } from 'gsap';
import { CONFIG, APP_STATE } from './config.js';

export class RecordingManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.timeline = gsap.timeline({ paused: true });
        this.storyboardScenes = [];
        this.recordingInterval = null;
        this.isInitialized = false;
    }

    initialize() {
        try {
            this.timeline = gsap.timeline({ paused: true });
            this.isInitialized = true;
            console.log('🎬 Recording manager initialized');
            return true;
        } catch (error) {
            console.error('Recording manager initialization failed:', error);
            return false;
        }
    }

    startRecording() {
        if (!this.canvas) {
            console.error('No canvas available for recording');
            return false;
        }

        try {
            // Reset recording state
            APP_STATE.currentTime = 0;
            this.storyboardScenes = [];
            this.recordedChunks = [];

            // Start canvas stream capture
            const stream = this.canvas.captureStream(CONFIG.RECORDING.frameRate);
            
            this.mediaRecorder = new MediaRecorder(stream, {
                mimeType: CONFIG.RECORDING.format
            });

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                console.log('Recording stopped, chunks collected:', this.recordedChunks.length);
            };

            this.mediaRecorder.start();

            // Start recording timer
            this.startRecordingTimer();

            console.log('🔴 Recording started');
            return true;

        } catch (error) {
            console.error('Failed to start recording:', error);
            return false;
        }
    }

    startRecordingTimer() {
        this.recordingInterval = setInterval(() => {
            if (APP_STATE.isRecording) {
                APP_STATE.currentTime += 0.1;
                
                // Auto-stop at max duration
                if (APP_STATE.currentTime >= CONFIG.RECORDING.maxDuration) {
                    this.stopRecording();
                }
                
                // Update progress bar
                this.updateProgressCallback?.(APP_STATE.currentTime / CONFIG.RECORDING.maxDuration);
            } else {
                clearInterval(this.recordingInterval);
                this.recordingInterval = null;
            }
        }, 100);
    }

    stopRecording() {
        try {
            if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
                this.mediaRecorder.stop();
            }

            if (this.recordingInterval) {
                clearInterval(this.recordingInterval);
                this.recordingInterval = null;
            }

            console.log('⏹️ Recording stopped');
            return {
                success: true,
                sceneCount: this.storyboardScenes.length,
                duration: APP_STATE.currentTime
            };

        } catch (error) {
            console.error('Failed to stop recording:', error);
            return { success: false, sceneCount: 0, duration: 0 };
        }
    }

    addScene(actionType, data) {
        const scene = {
            time: APP_STATE.currentTime,
            action: actionType,
            data: data,
            timestamp: Date.now()
        };

        this.storyboardScenes.push(scene);
        console.log(`Scene added: ${actionType} at time ${APP_STATE.currentTime.toFixed(1)}s`);
        
        return scene;
    }

    playStoryboard() {
        if (this.storyboardScenes.length < 2) {
            console.log('Not enough scenes to play storyboard');
            return false;
        }

        try {
            APP_STATE.isPlaying = true;
            this.timeline.clear();

            // Build timeline from scenes
            for (let i = 0; i < this.storyboardScenes.length; i++) {
                const scene = this.storyboardScenes[i];
                
                // Add scene markers to timeline
                this.timeline.addLabel(`scene_${i}`, scene.time);
                
                // Add scene-specific animations (will be handled by character manager)
                this.timeline.call(() => {
                    this.onScenePlayback?.(scene);
                }, [], scene.time);
            }

            this.timeline.play();
            console.log('▶️ Playing storyboard');
            return true;

        } catch (error) {
            console.error('Failed to play storyboard:', error);
            APP_STATE.isPlaying = false;
            return false;
        }
    }

    pauseStoryboard() {
        if (this.timeline) {
            this.timeline.pause();
            APP_STATE.isPlaying = false;
            console.log('⏸️ Storyboard paused');
        }
    }

    resetStoryboard() {
        if (this.timeline) {
            this.timeline.pause();
            this.timeline.progress(0);
        }
        
        APP_STATE.isPlaying = false;
        console.log('🔄 Storyboard reset');
    }

    resetEverything() {
        this.resetStoryboard();
        this.storyboardScenes = [];
        this.recordedChunks = [];
        APP_STATE.currentTime = 0;
        APP_STATE.isRecording = false;
        
        if (this.recordingInterval) {
            clearInterval(this.recordingInterval);
            this.recordingInterval = null;
        }

        console.log('🔄 Recording manager reset');
    }

    exportMovie() {
        if (this.recordedChunks.length === 0) {
            console.log('No recorded chunks to export');
            return false;
        }

        try {
            const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `gesture_movie_${Date.now()}.webm`;
            
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            
            URL.revokeObjectURL(url);
            
            console.log('📱 Movie exported successfully');
            return true;

        } catch (error) {
            console.error('Failed to export movie:', error);
            return false;
        }
    }

    // Export timeline as JSON
    exportTimelineData() {
        const timelineData = {
            scenes: this.storyboardScenes,
            duration: APP_STATE.currentTime,
            exportTime: new Date().toISOString(),
            version: '1.0'
        };

        const dataStr = JSON.stringify(timelineData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `storyboard_timeline_${Date.now()}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        
        console.log('📋 Timeline data exported');
        return true;
    }

    // Import timeline from JSON
    importTimelineData(jsonData) {
        try {
            const timelineData = JSON.parse(jsonData);
            this.storyboardScenes = timelineData.scenes || [];
            console.log(`📥 Timeline imported with ${this.storyboardScenes.length} scenes`);
            return true;
        } catch (error) {
            console.error('Failed to import timeline:', error);
            return false;
        }
    }

    // Get recording statistics
    getRecordingStats() {
        return {
            sceneCount: this.storyboardScenes.length,
            duration: APP_STATE.currentTime,
            isRecording: APP_STATE.isRecording,
            isPlaying: APP_STATE.isPlaying,
            hasRecordedData: this.recordedChunks.length > 0
        };
    }

    // Set callbacks for external updates
    setProgressCallback(callback) {
        this.updateProgressCallback = callback;
    }

    setScenePlaybackCallback(callback) {
        this.onScenePlayback = callback;
    }
}
