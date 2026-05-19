// VoxFlow - Injected Content Script

(() => {
  // Prevent duplicate injections
  if (window.hasOwnProperty('__voxflow_loaded')) return;
  window.__voxflow_loaded = true;

  // Configuration State
  let config = {
    enabled: true,
    theme: 'red',
    speed: 1.0,
    pitch: 1.0,
    voiceName: ''
  };

  // Playback State
  let selectedText = '';
  let textChunks = [];
  let currentChunkIndex = 0;
  let isSpeaking = false;
  let isPaused = false;
  let activeUtterance = null;
  
  // DOM references (inside Shadow DOM)
  let shadowHost = null;
  let shadowRoot = null;
  let container = null;
  let triggerBtn = null;
  let playerWidget = null;
  let playPauseBtn = null;
  let visualizer = null;
  let speedBadge = null;

  // Load initial configurations from Storage
  chrome.storage.local.get(['enabled', 'theme', 'speed', 'pitch', 'voiceName'], (settings) => {
    config = { ...config, ...settings };
    if (config.enabled) {
      initWidget();
    }
  });

  // Sync modifications in real-time from extension storage (e.g. popup change)
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;

    for (const [key, { newValue }] of Object.entries(changes)) {
      config[key] = newValue;
    }

    // Toggle enabled/disabled state instantly
    if (changes.hasOwnProperty('enabled')) {
      if (config.enabled) {
        initWidget();
      } else {
        removeWidget();
      }
    }

    // Dynamic style update for theme (always red, but kept for styling integration)
    if (changes.hasOwnProperty('theme') && container) {
      container.setAttribute('data-theme', config.theme);
    }

    // Update settings live if speed is updated
    if (changes.hasOwnProperty('speed') && speedBadge) {
      updateSpeedUI();
    }
  });

  // Listen to right-click background worker actions (Context Menu)
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'read-selection') {
      const selection = window.getSelection();
      const text = selection.toString().trim();
      if (text.length >= 2) {
        selectedText = text;
        
        // Find selection rect to position player
        if (selection.rangeCount > 0 && config.enabled) {
          initWidget();
          const rect = selection.getRangeAt(0).getBoundingClientRect();
          positionWidget(rect);
          
          // Switch directly to player and start speech!
          showPlayerUI();
          startSpeech();
        }
      }
    }
  });

  // --- Shadow DOM Setup ---
  function initWidget() {
    if (shadowHost) return;

    shadowHost = document.createElement('div');
    shadowHost.id = 'voxflow-tts-host';
    // Style the host itself to make sure it doesn't take space in page flow
    shadowHost.style.position = 'absolute';
    shadowHost.style.top = '0';
    shadowHost.style.left = '0';
    shadowHost.style.width = '100%';
    shadowHost.style.height = '0';
    shadowHost.style.overflow = 'visible';
    shadowHost.style.pointerEvents = 'none';

    // Closed Shadow DOM for perfect scoping
    shadowRoot = shadowHost.attachShadow({ mode: 'open' });

    // Inject web accessible css
    const styleLink = document.createElement('link');
    styleLink.rel = 'stylesheet';
    styleLink.href = chrome.runtime.getURL('content/content.css');
    shadowRoot.appendChild(styleLink);

    // Create central wrapper container
    container = document.createElement('div');
    container.id = 'voxflow-container';
    container.className = 'voxflow-element';
    container.setAttribute('data-theme', config.theme);
    shadowRoot.appendChild(container);

    // Create Trigger Button
    triggerBtn = document.createElement('div');
    triggerBtn.className = 'voxflow-element voxflow-trigger';
    triggerBtn.title = 'Ascolta testo selezionato';
    triggerBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"></path>
      </svg>
    `;
    container.appendChild(triggerBtn);

    // Create Floating Player Widget
    playerWidget = document.createElement('div');
    playerWidget.className = 'voxflow-element voxflow-player';
    
    playerWidget.innerHTML = `
      <button class="voxflow-element voxflow-play-pause-btn" title="Riproduci/Pausa">
        <svg id="voxflow-play-icon" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
      </button>
      
      <div class="voxflow-element voxflow-visualizer" title="Pulsazioni audio">
        <div class="voxflow-element wave-bar"></div>
        <div class="voxflow-element wave-bar"></div>
        <div class="voxflow-element wave-bar"></div>
        <div class="voxflow-element wave-bar"></div>
        <div class="voxflow-element wave-bar"></div>
      </div>
      
      <div class="voxflow-element voxflow-divider"></div>
      
      <button class="voxflow-element voxflow-control-btn voxflow-speed-btn" title="Regola velocità">
        Velocità: <span class="voxflow-element voxflow-speed-badge">1.0x</span>
      </button>
      
      <div class="voxflow-element voxflow-divider"></div>
      
      <button class="voxflow-element voxflow-control-btn voxflow-close-btn" title="Ferma e chiudi">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    `;
    container.appendChild(playerWidget);

    // Grab inner DOM references
    playPauseBtn = playerWidget.querySelector('.voxflow-play-pause-btn');
    visualizer = playerWidget.querySelector('.voxflow-visualizer');
    speedBadge = playerWidget.querySelector('.voxflow-speed-badge');
    const closeBtn = playerWidget.querySelector('.voxflow-close-btn');
    const speedBtn = playerWidget.querySelector('.voxflow-speed-btn');

    // Attach Shadow DOM events
    triggerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showPlayerUI();
      startSpeech();
    });

    playPauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePlayPause();
    });

    speedBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      cycleSpeedSetting();
    });

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stopSpeech();
      hideWidgetUI();
    });

    // Append host directly to body
    document.body.appendChild(shadowHost);
  }

  function removeWidget() {
    stopSpeech();
    if (shadowHost) {
      shadowHost.remove();
      shadowHost = null;
      shadowRoot = null;
      container = null;
      triggerBtn = null;
      playerWidget = null;
      playPauseBtn = null;
      visualizer = null;
      speedBadge = null;
    }
  }

  // --- Page Selection Tracking ---
  document.addEventListener('mouseup', handleTextSelection);
  document.addEventListener('keyup', handleTextSelection);

  function handleTextSelection(e) {
    if (!config.enabled) return;

    // Ignore clicks/selections originating inside our own widget to prevent self-hiding
    if (shadowHost && (e.target === shadowHost || shadowHost.contains(e.target))) {
      return;
    }

    // If we are currently speaking and click outside, stop reading and close player immediately
    if (isSpeaking) {
      stopSpeech();
      hideWidgetUI();
    }

    // Small delay to allow browser to register full selection coordinates
    setTimeout(() => {
      const selection = window.getSelection();
      const text = selection.toString().trim();

      // Ensure we have a valid selection (length >= 2 words/chars)
      if (text.length >= 2) {
        selectedText = text;
        initWidget();

        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        // Position trigger
        positionWidget(rect);
        triggerBtn.classList.add('visible');
      } else {
        // If selection is cleared, hide the floating widget
        hideWidgetUI();
      }
    }, 10);
  }

  // Position Widget safely below text, centered horizontally, staying inside viewport limits
  function positionWidget(rect) {
    if (!triggerBtn || !playerWidget) return;

    const scrollTop = window.scrollY;
    const scrollLeft = window.scrollX;
    
    // Position below text
    let top = rect.bottom + scrollTop + 8;
    // Center horizontally
    let left = rect.left + scrollLeft + (rect.width / 2);

    // Adjustments: Ensure it does not float outside of standard layout boundaries
    const viewportWidth = window.innerWidth;
    const widgetWidthEst = 220; // approximate width of the expanded player
    
    // Edge protection: left boundary
    if (left - (widgetWidthEst / 2) < 15) {
      left = (widgetWidthEst / 2) + 15;
    }
    // Edge protection: right boundary
    if (left + (widgetWidthEst / 2) > viewportWidth - 15) {
      left = viewportWidth - (widgetWidthEst / 2) - 15;
    }

    // CSS styling
    triggerBtn.style.top = `${top}px`;
    triggerBtn.style.left = `${left}px`;
    triggerBtn.style.transform = 'translate(-50%, 0) scale(1)'; // Centered offset

    playerWidget.style.top = `${top}px`;
    playerWidget.style.left = `${left}px`;
    playerWidget.style.transform = 'translate(-50%, 0)'; // Centered offset
  }

  function showPlayerUI() {
    triggerBtn.classList.remove('visible');
    playerWidget.classList.add('visible');
    updateSpeedUI();
  }

  // Standard cleanup
  function hideWidgetUI() {
    if (triggerBtn) triggerBtn.classList.remove('visible');
    if (playerWidget) playerWidget.classList.remove('visible');
  }

  function updateSpeedUI() {
    if (speedBadge) {
      speedBadge.textContent = `${parseFloat(config.speed).toFixed(1)}x`;
    }
  }

  // --- TTS Synthesis Controls (Robust Chunking System) ---

  function startSpeech() {
    if (isSpeaking) return;

    isSpeaking = true;
    isPaused = false;
    
    // Chunking text to avoid standard 15-second Chromium cutoffs
    textChunks = chunkText(selectedText);
    currentChunkIndex = 0;

    playPauseBtn.innerHTML = `
      <svg id="voxflow-pause-icon" viewBox="0 0 24 24">
        <rect x="6" y="4" width="4" height="16"/>
        <rect x="14" y="4" width="4" height="16"/>
      </svg>
    `;
    visualizer.classList.add('animating');

    speakNextChunk();
  }

  function speakNextChunk() {
    const synth = window.speechSynthesis;
    synth.cancel(); // Flush active queue

    if (currentChunkIndex >= textChunks.length) {
      // Completed reading all chunks!
      stopSpeech();
      hideWidgetUI();
      return;
    }

    const chunk = textChunks[currentChunkIndex];
    activeUtterance = new SpeechSynthesisUtterance(chunk);
    
    // Load Voice configurations
    const voices = synth.getVoices();
    const voice = voices.find(v => v.name === config.voiceName);
    if (voice) {
      activeUtterance.voice = voice;
    }

    activeUtterance.rate = parseFloat(config.speed);
    activeUtterance.pitch = parseFloat(config.pitch);

    // Event Handlers
    activeUtterance.onend = () => {
      if (isSpeaking && !isPaused) {
        currentChunkIndex++;
        speakNextChunk();
      }
    };

    activeUtterance.onerror = (e) => {
      if (e.error !== 'interrupted' && e.error !== 'canceled') {
        console.error('TTS Chunk speak error:', e);
        stopSpeech();
        hideWidgetUI();
      }
    };

    synth.speak(activeUtterance);
  }

  function togglePlayPause() {
    const synth = window.speechSynthesis;
    
    if (!isSpeaking) {
      startSpeech();
      return;
    }

    if (isPaused) {
      // Resume Playback
      isPaused = false;
      playPauseBtn.innerHTML = `
        <svg id="voxflow-pause-icon" viewBox="0 0 24 24">
          <rect x="6" y="4" width="4" height="16"/>
          <rect x="14" y="4" width="4" height="16"/>
        </svg>
      `;
      visualizer.classList.add('animating');

      // Modern Chromium fix for resume failures
      synth.resume();
      // Safeguard: if speaking queue is stuck in browser, re-speak current chunk
      setTimeout(() => {
        if (!synth.speaking && !isPaused) {
          speakNextChunk();
        }
      }, 100);
    } else {
      // Pause Playback
      isPaused = true;
      playPauseBtn.innerHTML = `
        <svg id="voxflow-play-icon" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
      `;
      visualizer.classList.remove('animating');
      synth.pause();
    }
  }

  // Dynamically cycles rates: 1.0x -> 1.2x -> 1.5x -> 2.0x -> 0.7x -> 1.0x
  function cycleSpeedSetting() {
    let speed = parseFloat(config.speed);
    
    if (speed < 1.0) speed = 1.0;
    else if (speed === 1.0) speed = 1.2;
    else if (speed === 1.2) speed = 1.5;
    else if (speed === 1.5) speed = 2.0;
    else if (speed === 2.0) speed = 0.7;
    else speed = 1.0;

    config.speed = speed;
    chrome.storage.local.set({ speed: speed.toString() });
    updateSpeedUI();

    // If actively speaking, restart the current chunk at the new rate immediately!
    if (isSpeaking && !isPaused) {
      speakNextChunk();
    }
  }

  function stopSpeech() {
    isSpeaking = false;
    isPaused = false;
    window.speechSynthesis.cancel();

    if (playPauseBtn) {
      playPauseBtn.innerHTML = `
        <svg id="voxflow-play-icon" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
      `;
    }
    if (visualizer) {
      visualizer.classList.remove('animating');
    }
  }

  // --- Utility: Sentence Chunking Algorithm ---
  function chunkText(text) {
    // Split on typical sentence separators while keeping the separator
    const sentences = text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+(?:\s|$)/g) || [text];
    const chunks = [];
    let currentChunk = '';

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      // Keep chunks around 180 characters to optimize Chromium TTS buffer
      if ((currentChunk + sentence).length > 180) {
        if (currentChunk.trim()) {
          chunks.push(currentChunk.trim());
        }
        currentChunk = sentence;
      } else {
        currentChunk += sentence;
      }
    }

    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }

  // Auto-clean audio if the user navigates away or closes tab
  window.addEventListener('beforeunload', () => {
    window.speechSynthesis.cancel();
  });
})();
