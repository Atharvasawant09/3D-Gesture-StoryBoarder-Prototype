import { CHARACTER_TYPES } from './characterTypes.js';
import { CONFIG } from './config.js';

export class UIManager {
    constructor() {
        this.webcamVideo = null;
        this.gestureCanvas = null;
        this.gestureCtx = null;
        this.isInitialized = false;
    }

    initialize() {
        try {
            this.setupCharacterButtons();
            this.isInitialized = true;
            console.log('🎮 Simplified UI Manager initialized');
            return true;
        } catch (error) {
            console.error('UI Manager initialization failed:', error);
            return false;
        }
    }

    setupCharacterButtons() {
        const characterGrid = document.getElementById('character-grid');
        if (!characterGrid) return;

        characterGrid.innerHTML = '';

        CHARACTER_TYPES.forEach((type, index) => {
            const button = document.createElement('button');
            button.className = `character-button ${index === 0 ? 'active' : ''}`;
            button.innerHTML = `${type.emoji} ${type.name}`;
            button.onclick = () => {
                if (window.app) {
                    window.app.switchToCharacterByIndex(index);
                }
            };
            characterGrid.appendChild(button);
        });
    }

    async startCamera() {
        try {
            console.log('🎥 Starting simplified camera stream...');
            
            this.webcamVideo = document.getElementById('webcam-video');
            this.gestureCanvas = document.getElementById('gesture-canvas');
            
            if (!this.webcamVideo || !this.gestureCanvas) {
                throw new Error('Camera elements not found in DOM');
            }

            // Setup gesture canvas
            this.gestureCtx = this.gestureCanvas.getContext('2d');
            this.gestureCanvas.width = 400;
            this.gestureCanvas.height = 300;

            // Request camera access
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: CONFIG.CAMERA.width,
                    height: CONFIG.CAMERA.height,
                    facingMode: CONFIG.CAMERA.facingMode
                }
            });

            this.webcamVideo.srcObject = stream;
            
            // Wait for video to be ready
            return new Promise((resolve, reject) => {
                this.webcamVideo.onloadedmetadata = () => {
                    console.log('✅ Simplified camera video stream ready');
                    console.log('Video dimensions:', this.webcamVideo.videoWidth, 'x', this.webcamVideo.videoHeight);
                    resolve(true);
                };
                
                this.webcamVideo.onerror = (error) => {
                    console.error('Video load error:', error);
                    reject(error);
                };
                
                // Timeout fallback
                setTimeout(() => {
                    if (this.webcamVideo.readyState >= 2) {
                        console.log('✅ Camera ready (timeout fallback)');
                        resolve(true);
                    } else {
                        reject(new Error('Video load timeout'));
                    }
                }, 3000);
            });

        } catch (error) {
            console.error('❌ Camera start failed:', error);
            this.updateStatus('⚠️ Camera access denied. Please allow camera access and refresh page.');
            return false;
        }
    }

    // Simple gesture visualization
    drawGestureVisualization(results) {
        if (!this.gestureCtx || !this.gestureCanvas) return;

        // Clear canvas
        this.gestureCtx.clearRect(0, 0, this.gestureCanvas.width, this.gestureCanvas.height);

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];

            // Draw hand connections
            if (typeof drawConnectors !== 'undefined' && typeof HAND_CONNECTIONS !== 'undefined') {
                drawConnectors(this.gestureCtx, landmarks, HAND_CONNECTIONS, 
                    { color: '#00FF88', lineWidth: 3 });
            }

            // Draw landmarks
            if (typeof drawLandmarks !== 'undefined') {
                drawLandmarks(this.gestureCtx, landmarks, 
                    { color: '#FF0044', lineWidth: 2, radius: 4 });
            }

            // Fallback visualization
            if (typeof drawConnectors === 'undefined') {
                this.drawSimpleHandVisualization(landmarks);
            }
        }
    }

    // Simple fallback hand visualization
    drawSimpleHandVisualization(landmarks) {
        this.gestureCtx.strokeStyle = '#00FF88';
        this.gestureCtx.fillStyle = '#FF0044';
        this.gestureCtx.lineWidth = 2;

        // Draw points
        landmarks.forEach((landmark, index) => {
            const x = landmark.x * this.gestureCanvas.width;
            const y = landmark.y * this.gestureCanvas.height;
            
            this.gestureCtx.beginPath();
            this.gestureCtx.arc(x, y, 3, 0, 2 * Math.PI);
            this.gestureCtx.fill();
        });

        // Draw basic connections
        const connections = [
            [0,1], [1,2], [2,3], [3,4], // Thumb
            [0,5], [5,6], [6,7], [7,8], // Index
            [9,10], [10,11], [11,12], // Middle
            [13,14], [14,15], [15,16], // Ring
            [17,18], [18,19], [19,20] // Pinky
        ];

        this.gestureCtx.beginPath();
        connections.forEach(([start, end]) => {
            if (landmarks[start] && landmarks[end]) {
                const startPoint = landmarks[start];
                const endPoint = landmarks[end];
                
                this.gestureCtx.moveTo(
                    startPoint.x * this.gestureCanvas.width, 
                    startPoint.y * this.gestureCanvas.height
                );
                this.gestureCtx.lineTo(
                    endPoint.x * this.gestureCanvas.width, 
                    endPoint.y * this.gestureCanvas.height
                );
            }
        });
        this.gestureCtx.stroke();
    }

    updateStatus(message) {
        const statusElement = document.getElementById('status');
        if (statusElement) {
            statusElement.innerHTML = message;
        }
        console.log('📢 Status:', message.replace(/[🎭🔴⚠️📹🎞️▶️⏸️🔄🎯]/g, '').trim());
    }

    updateCharacterDisplay(activeCharacter) {
        const activeCharNameElement = document.getElementById('active-char-name');
        const charCountElement = document.getElementById('char-count');

        if (activeCharacter && activeCharNameElement) {
            const charType = CHARACTER_TYPES[activeCharacter.characterIndex];
            activeCharNameElement.textContent = `${charType.name} ${charType.emoji}`;
        }

        if (charCountElement) {
            charCountElement.textContent = CHARACTER_TYPES.length.toString();
        }
    }

    updateCharacterSelection(activeIndex) {
        const buttons = document.querySelectorAll('.character-button');
        buttons.forEach((btn, index) => {
            btn.classList.toggle('active', index === activeIndex);
        });
    }

    updateGestureDisplay(gestureState) {
        const currentDiv = document.getElementById('current-gesture');
        const confidenceDiv = document.getElementById('gesture-confidence');
        const liveGestureSpan = document.getElementById('live-gesture');
        const actionCountSpan = document.getElementById('action-count');

        if (!currentDiv) return;

        if (gestureState.current === 'none') {
            currentDiv.textContent = 'No gesture detected';
            if (confidenceDiv) confidenceDiv.textContent = '';
            if (liveGestureSpan) liveGestureSpan.textContent = 'None';
        } else {
            const holdProgress = Math.min(gestureState.holdDuration / CONFIG.MOVEMENT.holdTime, 1);
            const progressBar = '█'.repeat(Math.floor(holdProgress * 10)) + 
                              '░'.repeat(10 - Math.floor(holdProgress * 10));

            let gestureName = this.getGestureFriendlyName(gestureState.current);

            currentDiv.textContent = gestureName;
            if (liveGestureSpan) liveGestureSpan.textContent = gestureName;
            
            if (confidenceDiv) {
                confidenceDiv.textContent = `Hold: ${progressBar} ${Math.floor(holdProgress * 100)}%`;
                
                if (holdProgress >= 1) {
                    confidenceDiv.style.color = '#00ff88';
                    confidenceDiv.textContent += ' ✓ ACTIVATED!';
                } else {
                    confidenceDiv.style.color = '#ffaa00';
                }
            }
            
            // Debug output
            console.log(`🎯 Gesture: ${gestureName}, Progress: ${Math.floor(holdProgress * 100)}%`);
        }

        if (actionCountSpan) {
            actionCountSpan.textContent = gestureState.actionCount.toString();
        }
    }

    getGestureFriendlyName(gestureType) {
        const friendlyNames = {
            'pinch': 'PINCH (FORWARD)',
            'open_palm': 'OPEN PALM (BACK)',
            'peace_sign': 'PEACE SIGN (JUMP)',
            'index_up': 'INDEX UP (RECORD)',         // 🆕 SIMPLIFIED - Only one recording gesture
            'rock_sign': 'ROCK SIGN (SPIN)',
            'thumbs_up': 'THUMBS UP (SWITCH)',
            'shaka_sign': 'SHAKA SIGN (ACTION)',
            'point_left': 'POINT LEFT',
            'point_right': 'POINT RIGHT'
        };

        return friendlyNames[gestureType] || gestureType.replace('_', ' ').toUpperCase();
    }

    updateSceneCount(count) {
        const sceneCountElement = document.getElementById('scene-count');
        if (sceneCountElement) {
            sceneCountElement.textContent = count.toString();
        }
    }

    updateProgressBar(progress) {
        const progressFill = document.getElementById('progress-fill');
        if (progressFill) {
            const percentage = Math.min(progress * 100, 100);
            progressFill.style.width = `${percentage}%`;
        }
    }

    // Button state management
    updateRecordingButton(isRecording) {
        const recordButton = document.getElementById('toggle-recording-btn');
        if (recordButton) {
            recordButton.textContent = isRecording ? '⏹️ Stop Recording' : '🔴 Start Recording';
            recordButton.classList.toggle('active', isRecording);
        }
    }

    updatePlaybackButton(isPlaying) {
        const playButton = document.getElementById('play-storyboard-btn');
        const timelinePlayButton = document.getElementById('play-timeline-btn');
        
        const buttonText = isPlaying ? '⏸️ Pause' : '▶️ Play Movie';
        
        if (playButton) {
            playButton.textContent = buttonText;
            playButton.classList.toggle('active', isPlaying);
        }
        
        if (timelinePlayButton) {
            timelinePlayButton.textContent = isPlaying ? '⏸️' : '▶️';
            timelinePlayButton.classList.toggle('active', isPlaying);
        }
    }

    // Success and error messages
    showSuccess(message, duration = 3000) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(145deg, rgba(0, 255, 136, 0.95), rgba(0, 204, 112, 0.95));
            color: black;
            padding: 15px 20px;
            border-radius: 12px;
            z-index: 9999;
            max-width: 320px;
            font-weight: bold;
            box-shadow: 0 8px 25px rgba(0,255,136,0.4);
            border: 2px solid #00ff88;
        `;
        successDiv.textContent = message;

        document.body.appendChild(successDiv);

        setTimeout(() => {
            if (successDiv.parentNode) {
                successDiv.parentNode.removeChild(successDiv);
            }
        }, duration);
    }

    showError(message, duration = 5000) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(145deg, rgba(255, 70, 70, 0.95), rgba(220, 50, 50, 0.95));
            color: white;
            padding: 15px 20px;
            border-radius: 12px;
            z-index: 9999;
            max-width: 320px;
            font-weight: bold;
            box-shadow: 0 8px 25px rgba(255,70,70,0.4);
            border: 2px solid #ff4646;
        `;
        errorDiv.textContent = message;

        document.body.appendChild(errorDiv);

        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, duration);
    }
}
