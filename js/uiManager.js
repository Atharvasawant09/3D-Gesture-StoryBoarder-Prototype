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
            console.log('🎮 Enhanced UI Manager with voice support initialized');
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
            console.log('🎥 Starting camera stream with voice + gesture support...');
            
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
                    console.log('✅ Camera video stream ready for voice + gesture');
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
            this.updateStatus('⚠️ Camera access denied. Voice commands still available!');
            return false;
        }
    }

    // Enhanced gesture visualization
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
        console.log('📢 Status:', message.replace(/[🎭🔴⚠️📹🎞️▶️⏸️🔄🎯🎤]/g, '').trim());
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
            'index_up': 'INDEX UP (RECORD)',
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

    // 🆕 NEW: Voice button state management
    updateVoiceButton(isListening) {
        const voiceButton = document.getElementById('toggle-voice-btn');
        if (voiceButton) {
            voiceButton.textContent = isListening ? '🔇 Stop Voice' : '🎤 Start Voice';
            voiceButton.classList.toggle('active', isListening);
        }
    }

    // Enhanced button state management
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

    // 🆕 NEW: Voice help modal
    showVoiceHelp(commands) {
        // Remove existing help modal if any
        const existingModal = document.getElementById('voice-help-modal');
        if (existingModal) {
            existingModal.remove();
        }

        // Create help modal
        const modal = document.createElement('div');
        modal.id = 'voice-help-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            backdrop-filter: blur(10px);
        `;

        const content = document.createElement('div');
        content.style.cssText = `
            background: linear-gradient(145deg, #222, #1a1a1a);
            padding: 30px;
            border-radius: 15px;
            border: 2px solid #00ff88;
            max-width: 600px;
            max-height: 80vh;
            overflow-y: auto;
            color: white;
        `;

        let helpHTML = `
            <h2 style="color: #00ff88; margin-bottom: 20px; text-align: center;">🎤 Voice Commands Help</h2>
            <p style="margin-bottom: 20px; text-align: center; color: #ccc;">
                Say any of these commands clearly to control your characters:
            </p>
        `;

        for (const [category, commandList] of Object.entries(commands)) {
            helpHTML += `
                <div style="margin-bottom: 20px;">
                    <h3 style="color: #ffaa00; margin-bottom: 10px;">${category}:</h3>
                    <ul style="margin-left: 20px; color: #ddd;">
            `;
            
            commandList.forEach(cmd => {
                helpHTML += `<li style="margin-bottom: 5px;">"<strong>${cmd}</strong>"</li>`;
            });
            
            helpHTML += `</ul></div>`;
        }

        helpHTML += `
            <div style="text-align: center; margin-top: 30px;">
                <button id="close-voice-help" style="
                    background: linear-gradient(145deg, #00ff88, #00cc70);
                    color: black;
                    border: none;
                    padding: 12px 24px;
                    border-radius: 6px;
                    cursor: pointer;
                    font-weight: bold;
                    font-size: 16px;
                ">Got it!</button>
            </div>
        `;

        content.innerHTML = helpHTML;
        modal.appendChild(content);
        document.body.appendChild(modal);

        // Close button functionality
        document.getElementById('close-voice-help').addEventListener('click', () => {
            modal.remove();
        });

        // Close on outside click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    // Enhanced success and error messages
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
            animation: slideInRight 0.3s ease;
        `;
        successDiv.textContent = message;

        document.body.appendChild(successDiv);

        setTimeout(() => {
            if (successDiv.parentNode) {
                successDiv.style.transform = 'translateX(100%)';
                successDiv.style.opacity = '0';
                setTimeout(() => {
                    if (successDiv.parentNode) {
                        successDiv.parentNode.removeChild(successDiv);
                    }
                }, 300);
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
            animation: slideInRight 0.3s ease;
        `;
        errorDiv.textContent = message;

        document.body.appendChild(errorDiv);

        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.style.transform = 'translateX(100%)';
                errorDiv.style.opacity = '0';
                setTimeout(() => {
                    if (errorDiv.parentNode) {
                        errorDiv.parentNode.removeChild(errorDiv);
                    }
                }, 300);
            }
        }, duration);
    }

    // Debug helper
    debugCameraState() {
        console.log('🔍 Enhanced Camera Debug Info:', {
            videoElement: !!this.webcamVideo,
            videoReady: this.webcamVideo?.readyState,
            videoDimensions: `${this.webcamVideo?.videoWidth}x${this.webcamVideo?.videoHeight}`,
            canvasElement: !!this.gestureCanvas,
            canvasDimensions: `${this.gestureCanvas?.width}x${this.gestureCanvas?.height}`,
            contextAvailable: !!this.gestureCtx,
            voiceSupported: 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
        });
    }
}
