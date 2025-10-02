import { CONFIG } from './config.js';

export class VoiceCommandManager {
    constructor() {
        this.recognition = null;
        this.isListening = false;
        this.isSupported = false;
        this.commandCallback = null;
        this.lastCommand = '';
        this.confidence = 0;
        
        // 🔧 Performance optimizations
        this.lastProcessedTime = 0;
        this.processingThrottle = 200; // Min 200ms between commands
        this.commandQueue = [];
        this.isProcessingQueue = false;
        
        // Optimized command mappings (more efficient lookup)
        this.commands = new Map([
            // Movement commands - grouped for faster lookup
            ['forward', 'pinch'],
            ['move forward', 'pinch'],
            ['go forward', 'pinch'],
            ['ahead', 'pinch'],
            
            ['backward', 'open_palm'], 
            ['move backward', 'open_palm'],
            ['go back', 'open_palm'],
            ['back', 'open_palm'],
            ['retreat', 'open_palm'],
            
            ['left', 'point_left'],
            ['move left', 'point_left'],
            ['go left', 'point_left'],
            
            ['right', 'point_right'],
            ['move right', 'point_right'], 
            ['go right', 'point_right'],
            
            // Action commands
            ['jump', 'peace_sign'],
            ['hop', 'peace_sign'],
            ['leap', 'peace_sign'],
            
            ['spin', 'rock_sign'],
            ['rotate', 'rock_sign'],
            ['turn', 'rock_sign'],
            
            ['action', 'shaka_sign'],
            ['pose', 'shaka_sign'],
            ['move', 'shaka_sign'],
            
            // Character switching
            ['switch', 'thumbs_up'],
            ['next', 'thumbs_up'],
            ['change', 'thumbs_up'],
            
            // Recording
            ['record', 'index_up'],
            ['start', 'index_up'],
            ['stop', 'index_up'],
            
            // Voice-only commands
            ['reset', 'voice_reset'],
            ['play', 'voice_play'],
            ['export', 'voice_export'],
            ['help', 'voice_help']
        ]);
    }

    async initialize() {
        try {
            // Check browser support
            if ('webkitSpeechRecognition' in window) {
                this.recognition = new webkitSpeechRecognition();
                this.isSupported = true;
            } else if ('SpeechRecognition' in window) {
                this.recognition = new SpeechRecognition();
                this.isSupported = true;
            } else {
                console.warn('Speech recognition not supported');
                return false;
            }

            // 🔧 Optimized speech recognition settings
            this.recognition.continuous = true;
            this.recognition.interimResults = false;
            this.recognition.lang = 'en-US';
            this.recognition.maxAlternatives = 1; // Reduced from 3 for performance
            
            // 🔧 Performance optimizations
            this.recognition.grammars = this.createOptimizedGrammar();
            
            this.setupEventListeners();
            console.log('✅ Optimized voice manager initialized');
            return true;

        } catch (error) {
            console.error('❌ Voice initialization failed:', error);
            return false;
        }
    }

    // 🆕 Create optimized speech grammar for better performance
    createOptimizedGrammar() {
        if ('webkitSpeechGrammarList' in window) {
            const grammar = new webkitSpeechGrammarList();
            
            // Define common commands for faster recognition
            const commonCommands = Array.from(this.commands.keys())
                .slice(0, 15) // Most common commands only
                .join(' | ');
                
            grammar.addFromString(`#JSGF V1.0; grammar commands; public <command> = ${commonCommands};`, 1);
            return grammar;
        }
        return null;
    }

    setupEventListeners() {
        this.recognition.onstart = () => {
            console.log('🎤 Voice recognition started (optimized)');
            this.isListening = true;
        };

        this.recognition.onend = () => {
            console.log('🎤 Voice recognition ended');
            this.isListening = false;
            
            // Auto-restart with throttling
            if (this.shouldRestart) {
                setTimeout(() => {
                    if (this.shouldRestart && !this.isListening) {
                        this.startListening();
                    }
                }, 100); // Quick restart
            }
        };

        this.recognition.onerror = (event) => {
            if (event.error !== 'no-speech' && event.error !== 'audio-capture') {
                console.warn('Voice error (non-critical):', event.error);
            }
        };

        // 🔧 Optimized result processing
        this.recognition.onresult = (event) => {
            this.processVoiceResultOptimized(event);
        };
    }

    // 🔧 High-performance voice result processing
    processVoiceResultOptimized(event) {
        const now = Date.now();
        
        // Throttle processing to prevent spam
        if (now - this.lastProcessedTime < this.processingThrottle) {
            return;
        }

        const results = event.results;
        const lastResult = results[results.length - 1];
        
        if (lastResult.isFinal && lastResult[0].confidence > CONFIG.VOICE.minConfidence) {
            const transcript = lastResult[0].transcript.toLowerCase().trim();
            this.confidence = lastResult[0].confidence;
            this.lastCommand = transcript;
            this.lastProcessedTime = now;
            
            // Quick command lookup with Map
            const gestureCommand = this.findMatchingCommandFast(transcript);
            if (gestureCommand) {
                // Add to queue for smooth processing
                this.queueCommand({
                    type: gestureCommand,
                    originalCommand: transcript,
                    confidence: this.confidence,
                    timestamp: now
                });
            }
        }
    }

    // 🚀 Ultra-fast command matching
    findMatchingCommandFast(transcript) {
        // Direct lookup (fastest)
        if (this.commands.has(transcript)) {
            return this.commands.get(transcript);
        }

        // Single word lookup (very fast)
        const words = transcript.split(' ');
        for (const word of words) {
            if (this.commands.has(word)) {
                return this.commands.get(word);
            }
        }

        // Partial match (slower, but still optimized)
        for (const [command, gesture] of this.commands) {
            if (transcript.includes(command)) {
                return gesture;
            }
        }

        return null;
    }

    // 🆕 Command queue system for smooth processing
    queueCommand(command) {
        this.commandQueue.push(command);
        
        if (!this.isProcessingQueue) {
            this.processCommandQueue();
        }
    }

    async processCommandQueue() {
        if (this.commandQueue.length === 0) {
            this.isProcessingQueue = false;
            return;
        }

        this.isProcessingQueue = true;
        const command = this.commandQueue.shift();

        // Execute command immediately
        if (this.commandCallback) {
            this.commandCallback(command);
        }

        this.showOptimizedFeedback(`✓ ${command.originalCommand}`, 'success');

        // Process next command after small delay to prevent overwhelming
        setTimeout(() => {
            this.processCommandQueue();
        }, 50); // Very small delay
    }

    // 🔧 Optimized feedback (lighter DOM operations)
    showOptimizedFeedback(message, type = 'info') {
        // Reuse existing element if possible
        let feedbackElement = document.getElementById('voice-feedback');
        
        if (!feedbackElement) {
            feedbackElement = document.createElement('div');
            feedbackElement.id = 'voice-feedback';
            feedbackElement.style.cssText = `
                position: fixed;
                top: 80px;
                right: 20px;
                background: rgba(0,0,0,0.9);
                color: white;
                padding: 8px 12px;
                border-radius: 6px;
                font-size: 12px;
                max-width: 200px;
                z-index: 9998;
                transition: opacity 0.2s ease;
                backdrop-filter: blur(5px);
                pointer-events: none;
            `;
            document.body.appendChild(feedbackElement);
        }

        // Quick color update
        const colors = {
            success: '#00ff88',
            warning: '#ffaa00', 
            error: '#ff4444',
            info: '#4488ff'
        };

        feedbackElement.style.borderLeft = `3px solid ${colors[type] || colors.info}`;
        feedbackElement.textContent = message;
        feedbackElement.style.opacity = '1';

        // Clear previous timeout
        if (feedbackElement.hideTimeout) {
            clearTimeout(feedbackElement.hideTimeout);
        }

        // Auto-hide with reused timeout
        feedbackElement.hideTimeout = setTimeout(() => {
            feedbackElement.style.opacity = '0';
        }, 1500); // Faster hide
    }

    startListening() {
        if (!this.isSupported || this.isListening) {
            return false;
        }

        try {
            this.shouldRestart = true;
            this.recognition.start();
            return true;
        } catch (error) {
            console.error('Voice start error:', error);
            return false;
        }
    }

    stopListening() {
        if (this.recognition && this.isListening) {
            this.shouldRestart = false;
            this.recognition.stop();
            
            // Clear queue
            this.commandQueue = [];
            this.isProcessingQueue = false;
        }
    }

    setCommandCallback(callback) {
        this.commandCallback = callback;
    }

    // 🔧 Optimized stats
    getStats() {
        return {
            isSupported: this.isSupported,
            isListening: this.isListening,
            lastCommand: this.lastCommand,
            confidence: this.confidence,
            commandCount: this.commands.size,
            queueLength: this.commandQueue.length,
            throttleMs: this.processingThrottle
        };
    }

    // Pre-built command categories for help (no dynamic generation)
    getAvailableCommands() {
        return {
            'Movement': ['forward', 'backward', 'left', 'right'],
            'Actions': ['jump', 'spin', 'action', 'pose'],
            'Character': ['switch', 'next', 'change'],
            'Recording': ['record', 'start', 'stop'],
            'Control': ['reset', 'play', 'export', 'help']
        };
    }
}
