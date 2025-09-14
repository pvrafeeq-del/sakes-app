import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage } from '../types';
import { SendIcon } from './icons/SendIcon';
import { PlayIcon } from './icons/PlayIcon';
import { StopIcon } from './icons/StopIcon';
import { SoundWaveIcon } from './icons/SoundWaveIcon';
import { UploadIcon } from './icons/UploadIcon';
import { BarcodeIcon } from './icons/BarcodeIcon';

// Add type definition for SpeechRecognition API to resolve TypeScript error.
interface SpeechRecognition {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onstart: () => void;
    onspeechstart: () => void;
    onresult: (event: any) => void;
    onerror: (event: any) => void;
    onend: () => void;
    start: () => void;
    stop: () => void;
}

// Augment the window object for SpeechRecognition
declare global {
    interface Window {
      SpeechRecognition: { new(): SpeechRecognition };
      webkitSpeechRecognition: { new(): SpeechRecognition };
    }
}

const ThinkingBubble: React.FC = () => (
    <div className="flex justify-start">
        <div className="max-w-prose px-4 py-2 rounded-2xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-lg">
            <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-slate-500 rounded-full animate-pulse [animation-delay:-0.3s]"></div>
                <div className="w-2 h-2 bg-slate-500 rounded-full animate-pulse [animation-delay:-0.15s]"></div>
                <div className="w-2 h-2 bg-slate-500 rounded-full animate-pulse"></div>
            </div>
        </div>
    </div>
);

interface ChatPanelProps {
    messages: ChatMessage[];
    isProcessing: boolean;
    onSendMessage: (message: string) => void;
    onFileUpload: (file: File) => void;
    onScanClick: () => void;
    isDisabled: boolean;
    isOrderConfirmed: boolean;
}

const ChatPanel: React.FC<ChatPanelProps> = ({ messages, isProcessing, onSendMessage, onFileUpload, onScanClick, isDisabled, isOrderConfirmed }) => {
    const [userInput, setUserInput] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isLiveMode, setIsLiveMode] = useState(false);

    const speechRecognition = useRef<SpeechRecognition | null>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const utterance = useRef<SpeechSynthesisUtterance | null>(null);
    
    const wasInterrupted = useRef(false);
    const isAiSpeaking = useRef(false);

    // Refs to hold current state for callbacks to avoid stale closures
    const isLiveModeRef = useRef(isLiveMode);
    isLiveModeRef.current = isLiveMode;
    const onSendMessageRef = useRef(onSendMessage);
    onSendMessageRef.current = onSendMessage;

    // --- Effects for scrolling and focus ---
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages, isProcessing]);

    useEffect(() => {
        if (messages.length > 0 && messages[messages.length - 1]?.role === 'model' && !isProcessing && !isDisabled && !isLiveMode) {
            inputRef.current?.focus();
        }
    }, [messages, isProcessing, isDisabled, isLiveMode]);


    // --- Helper Functions for Speech ---
    const startListening = useCallback(() => {
        if (speechRecognition.current) {
            try {
                speechRecognition.current.start();
            } catch (e) {
                // Ignore errors from starting too soon after stopping
                if ((e as DOMException).name !== 'invalid-state') {
                    console.error("Could not start speech recognition:", e);
                }
            }
        }
    }, []);
    
    const stopListening = useCallback(() => {
        if (speechRecognition.current) {
            speechRecognition.current.stop();
        }
    }, []);
    
    const speakText = useCallback((text: string) => {
        if (!utterance.current) return;
        
        // Set state to 'speaking' BEFORE stopping the listener to prevent race conditions.
        isAiSpeaking.current = true;
        wasInterrupted.current = false;

        // Stop the listener before we start speaking.
        stopListening();

        const speak = () => {
            const u = utterance.current!;
            
            const voices = window.speechSynthesis.getVoices();
            let naturalVoice = voices.find(voice => voice.name === 'Google US English' && voice.lang === 'en-US');
            if (!naturalVoice) {
                naturalVoice = voices.find(voice => voice.lang === 'en-US');
            }
            if (naturalVoice) {
                u.voice = naturalVoice;
            }

            u.text = text;
            u.rate = 1;
            u.pitch = 1;

            window.speechSynthesis.speak(u);
        };

        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            setTimeout(speak, 100);
        } else {
            speak();
        }
    }, [stopListening]);
    
    // Setup Speech Recognition and Synthesis (runs only once)
    useEffect(() => {
        const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognitionAPI) {
            console.warn("Speech Recognition not supported in this browser.");
            return;
        }

        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onstart = () => setIsListening(true);
        
        recognition.onerror = (event: any) => {
            if (event.error === 'no-speech') return;
            console.error('Speech recognition error:', event.error);
        };
        
        recognition.onend = () => {
            setIsListening(false);
            // This handler handles restarting after a timeout (e.g., no-speech).
            // It is prevented from running during the handoff from listening to speaking
            // by the `isAiSpeaking` ref.
            if (isLiveModeRef.current && !isAiSpeaking.current) {
                try { recognition.start(); } catch (e) { /* Ignore invalid state */ }
            }
        };

        recognition.onspeechstart = () => {
            // This detects when the user starts speaking. If the AI is also speaking,
            // it's an interruption.
            if (isAiSpeaking.current) {
                wasInterrupted.current = true;
                window.speechSynthesis.cancel();
            }
        };

        recognition.onresult = (event: any) => {
            // Ignore results if the AI is speaking and hasn't been interrupted.
            if (isAiSpeaking.current && !wasInterrupted.current) return;

            const transcript = Array.from(event.results)
                .map((result: any) => result[0])
                .map((result: any) => result.transcript)
                .join('');

            const lastResult = event.results[event.results.length - 1];
            if (lastResult.isFinal && transcript.trim()) {
                if (isLiveModeRef.current) {
                    onSendMessageRef.current(transcript.trim());
                } else {
                    setUserInput(transcript);
                }
            }
        };
        speechRecognition.current = recognition;

        const u = new SpeechSynthesisUtterance();
        u.onstart = () => {
            isAiSpeaking.current = true;
            wasInterrupted.current = false;
            setIsSpeaking(true);
        };
        u.onend = () => {
            const wasItAnInterruption = wasInterrupted.current;
            isAiSpeaking.current = false;
            setIsSpeaking(false);

            // This handler restarts listening only after speech has completely finished,
            // and only if it wasn't an interruption (mic is already on).
            if (!wasItAnInterruption && isLiveModeRef.current) {
                startListening();
            }
        };
        utterance.current = u;

        return () => {
            window.speechSynthesis.cancel();
            if (speechRecognition.current) {
                speechRecognition.current.onend = null; // Prevent onend from firing on cleanup
                speechRecognition.current.stop();
            }
        };
    }, [startListening]);

    useEffect(() => {
        const lastMessage = messages[messages.length - 1];
        if (isLiveMode && lastMessage?.role === 'model' && !isProcessing) {
            // The speakText function now orchestrates stopping listening and starting speech.
            speakText(lastMessage.text);
        }
    }, [messages, isLiveMode, isProcessing, speakText]);
    
    const handleSend = () => {
        if (userInput.trim() && !isProcessing && !isDisabled) {
            onSendMessage(userInput);
            setUserInput('');
        }
    };

    const handleSpeakStopClick = () => {
        if (isListening) {
            stopListening();
        } else {
            startListening();
        }
    };
    
    const handleLiveModeToggle = () => {
        const willBeActive = !isLiveMode;
        setIsLiveMode(willBeActive);
        if (willBeActive) {
            setUserInput('');
            startListening();
        } else {
            stopListening();
            window.speechSynthesis.cancel();
        }
    };
    
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            onFileUpload(file);
        }
        // Reset file input to allow uploading the same file again
        event.target.value = '';
    };

    const getPlaceholder = () => {
        if (isOrderConfirmed) return "Order confirmed. Clear to start new.";
        if (isDisabled) return "Add inventory to start...";
        if (isLiveMode) return isListening ? "Listening for your order..." : "Live Mode is active.";
        if (isListening) return "Listening...";
        return "Type or use Speak button...";
    }

    return (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg flex flex-col h-full">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 p-4 border-b border-slate-200 dark:border-slate-700">
                1. Create Sales Order
            </h2>
            <div ref={chatContainerRef} className="flex-grow p-4 space-y-4 overflow-y-auto min-h-[300px]">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-prose px-4 py-2 rounded-2xl ${msg.role === 'user' ? 'bg-brand-secondary text-white rounded-br-lg' : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-lg'}`}>
                            <p className="text-sm" style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</p>
                        </div>
                    </div>
                ))}
                {isProcessing && <ThinkingBubble />}
            </div>
             <div className="p-4 border-t border-slate-200 dark:border-slate-700 space-y-2">
                <div className="relative">
                    <input
                        ref={inputRef}
                        type="text"
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder={getPlaceholder()}
                        className="w-full pl-4 pr-12 py-3 border border-slate-300 dark:border-slate-600 rounded-full bg-slate-50 dark:bg-slate-700 focus:ring-2 focus:ring-brand-secondary disabled:bg-slate-200 dark:disabled:bg-slate-600 transition-colors"
                        disabled={isProcessing || isDisabled || isListening || isLiveMode}
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2">
                        <button
                            onClick={handleSend}
                            disabled={isProcessing || isDisabled || !userInput.trim() || isLiveMode}
                            className="flex items-center justify-center w-10 h-10 rounded-full text-brand-secondary disabled:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                        >
                            <SendIcon className="w-6 h-6" />
                        </button>
                    </div>
                </div>
                 <div className="flex items-center justify-start gap-2">
                    {!isLiveMode && (
                        <button
                            onClick={handleSpeakStopClick}
                            disabled={isProcessing || isDisabled || isSpeaking}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors disabled:opacity-50 text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600"
                        >
                            {isListening ? (
                                <> <StopIcon className="w-4 h-4 text-red-500" /> Stop </>
                            ) : (
                                <> <PlayIcon className="w-4 h-4 text-green-500" /> Speak </>
                            )}
                        </button>
                    )}
                     <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="image/*,application/pdf,.csv,.txt"
                    />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isProcessing || isDisabled}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors disabled:opacity-50 text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600"
                    >
                        <UploadIcon className="w-4 h-4" />
                        Upload
                    </button>
                    <button
                        onClick={onScanClick}
                        disabled={isProcessing || isDisabled}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors disabled:opacity-50 text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600"
                    >
                        <BarcodeIcon className="w-4 h-4" />
                        Scan
                    </button>
                    <button
                        onClick={handleLiveModeToggle}
                        disabled={isProcessing || isDisabled}
                        className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors disabled:opacity-50 ${
                            isLiveMode 
                            ? 'bg-blue-600 text-white' 
                            : 'text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600'
                        }`}
                    >
                        <SoundWaveIcon className={`w-4 h-4 ${isLiveMode && isListening ? 'animate-pulse text-red-400' : ''}`} />
                        Live
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ChatPanel;