/**
 * Syllable Dojo - 音效與自然語音合成引擎
 * 支援自然拼讀開閉音節與母音位置校正發音 (Phonetic Speech Correction)
 */

const SPEECH_SETTINGS_KEY = 'eng_syllable.speech_settings.v1';
const DEFAULT_SPEECH_SETTINGS = Object.freeze({ voiceURI: '', rate: 1 });
const GEMINI_TTS_VOICES = ['Kore', 'Puck', 'Zephyr', 'Charon', 'Leda', 'Aoede'];

function normalizeSpeechSettings(value) {
  const rate = Number(value?.rate);
  const voiceLabels = Object.create(null);
  if (value?.voiceLabels && typeof value.voiceLabels === 'object' && !Array.isArray(value.voiceLabels)) {
    for (const [uri, label] of Object.entries(value.voiceLabels)) {
      if (uri && uri.length <= 512 && ['male', 'female', 'unknown'].includes(label)) voiceLabels[uri] = label;
    }
  }
  return {
    voiceURI: typeof value?.voiceURI === 'string' ? value.voiceURI : '',
    rate: Number.isFinite(rate) && rate >= 0.7 && rate <= 1.2 ? rate : 1,
    source: value?.source === 'gemini' ? 'gemini' : 'device',
    geminiVoice: GEMINI_TTS_VOICES.includes(value?.geminiVoice) ? value.geminiVoice : 'Kore',
    voiceLabels
  };
}

function readSpeechSettings() {
  try { return normalizeSpeechSettings(JSON.parse(localStorage.getItem(SPEECH_SETTINGS_KEY))); }
  catch { return normalizeSpeechSettings(DEFAULT_SPEECH_SETTINGS); }
}

class SoundEngine {
  constructor() {
    this.audioCtx = null;
    this.speechSynth = window.speechSynthesis || null;
    this.englishVoice = null;
    this.speechSettings = readSpeechSettings();
    this.isMuted = false;
    this.activeUtterances = [];
    this.speechTimer = null;
    this.speechSerial = 0;
    this.geminiCache = new Map();
    window.addEventListener('storage', event => {
      if (event.key === SPEECH_SETTINGS_KEY || event.key === null) this.speechSettings = readSpeechSettings();
    });

    // 初始化語音
    if (this.speechSynth) {
      this.initVoices();
      this.speechSynth.addEventListener('voiceschanged', () => this.initVoices());
    }
  }

  get canSpeak() {
    return Boolean(!this.isMuted && ((this.speechSynth && window.SpeechSynthesisUtterance) || (window.AudioContext || window.webkitAudioContext)));
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (muted) this.cancelSpeech();
  }

  cancelSpeech() {
    this.speechSerial++;
    this.speechAbort?.abort();
    this.speechAbort = null;
    if (this.speechSource) { try { this.speechSource.stop(); } catch {} this.speechSource = null; }
    clearTimeout(this.speechTimer);
    this.speechTimer = null;
    this.activeUtterances = [];
    if (this.speechSynth) this.speechSynth.cancel();
    this.setSpeechStatus('');
  }

  setSpeechStatus(message, persist = false) {
    const status = document.getElementById('speech-playback-status');
    if (!status) return;
    clearTimeout(this.speechStatusTimer);
    status.textContent = message;
    const dialog = document.getElementById('speech-settings');
    const dialogStatus = document.getElementById('speech-settings-status');
    if (dialog?.open && dialogStatus) dialogStatus.textContent = message;
    status.hidden = !message || Boolean(dialog?.open);
    if (message && !persist) this.speechStatusTimer = setTimeout(() => { status.hidden = true; }, 5000);
  }

  ensureContext() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  initVoices() {
    if (!this.speechSynth) return;
    const voices = this.speechSynth.getVoices();
    // 優先挑選自然美式/英式發音
    this.englishVoice = voices.find(v => v.lang === 'en-US' && /Natural|Samantha|Google|Jenny|Zira|David/.test(v.name))
      || voices.find(v => v.lang === 'en-US')
      || voices.find(v => v.lang.startsWith('en'))
      || null;
  }

  getEnglishVoices() {
    return (this.speechSynth?.getVoices() || []).filter(voice => /^en(?:-|$)/i.test(voice.lang));
  }

  saveSpeechSettings(settings) {
    this.speechSettings = normalizeSpeechSettings(settings);
    try {
      localStorage.setItem(SPEECH_SETTINGS_KEY, JSON.stringify(this.speechSettings));
      return true;
    } catch { return false; }
  }

  /**
   * 手刀揮砍音效 (Whoosh + Air Slice)
   */
  playChopWhoosh() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.15);
    filter.Q.setValueAtTime(3, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
  }

  /**
   * 木板斷裂清脆打擊聲 (Snap / Crack)
   */
  playWoodCrack() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);

    oscGain.gain.setValueAtTime(0.7, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    const bufferSize = ctx.sampleRate * 0.08;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1200;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.6, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
  }

  /**
   * 成功星星鈴聲 (Sparkle Chime)
   */
  playSuccessChime() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const startTime = ctx.currentTime + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.18, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.4);
    });
  }

  /**
   * 切錯反彈聲 (Cartoon Boing / Thud)
   */
  playFailBoing() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(90, now + 0.1);
    osc.frequency.linearRampToValueAtTime(120, now + 0.2);
    osc.frequency.linearRampToValueAtTime(70, now + 0.35);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.4);
  }

  /**
   * 晉級腰帶道場歡呼樂 (Belt Up Fanfare)
   */
  playFanfare() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const melody = [
      { f: 440.0, d: 0.12 },
      { f: 554.37, d: 0.12 },
      { f: 659.25, d: 0.14 },
      { f: 880.0, d: 0.35 }
    ];

    let t = ctx.currentTime;
    melody.forEach(note => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.f, t);

      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + note.d);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + note.d + 0.05);

      t += note.d * 0.85;
    });
  }

  /**
   * 游標微音
   */
  playHoverTick() {
    if (this.isMuted) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.03);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  speakPhonicsSequence(syllables, fullWord, { onStep, onDone } = {}) {
    if (!this.canSpeak) return;
    this.cancelSpeech();
    const steps = [...(syllables.length > 1 ? syllables : []), fullWord];
    const playStep = index => {
      this.speakWord(steps[index], {
        onStart: () => onStep?.(index),
        onEnd: () => {
          if (index + 1 === steps.length) { onDone?.(); return; }
          this.speechTimer = setTimeout(() => playStep(index + 1), 350);
        },
        onError: () => onDone?.()
      });
    };
    playStep(0);
  }

  /**
   * 點擊個別音節木牌時重播該音節
   */
  speakSingleSyllable(spokenText) {
    this.speakWord(spokenText);
  }

  speakWord(text, { onStart, onEnd, onError, settings, ignoreMute = false } = {}) {
    if (this.isMuted && !ignoreMute) {
      onError?.();
      return;
    }
    this.cancelSpeech();
    const selected = normalizeSpeechSettings(settings || this.speechSettings);
    const serial = this.speechSerial;
    const playDevice = () => {
      if (serial !== this.speechSerial) return;
      if (!this.speechSynth || !window.SpeechSynthesisUtterance) { onError?.(); return; }
      const utterance = this.makeUtterance(text, selected);
      this.activeUtterances = [utterance];
      const complete = callback => {
        if (this.activeUtterances[0] !== utterance) return;
        this.activeUtterances = [];
        callback?.();
      };
      utterance.onstart = () => { if (serial === this.speechSerial) onStart?.(); };
      utterance.onend = () => complete(onEnd);
      utterance.onerror = () => complete(onError);
      try {
        if (this.speechSynth.paused) this.speechSynth.resume();
        this.speechSynth.speak(utterance);
      } catch {
        complete(onError);
      }
    };
    if (selected.source !== 'gemini') { playDevice(); return; }
    // Create/resume audio synchronously from the tap where possible, before the network request.
    try { this.ensureContext(); } catch { this.audioCtx = null; }
    const key = StorageManager.read('eng_syllable.gemini_key.v1');
    if (!key || !this.audioCtx || !navigator.onLine) {
      playDevice();
      this.setSpeechStatus(!key ? '未設定 Gemini 金鑰，改用裝置語音。' : 'Gemini 語音無法連線，改用裝置語音。');
      return;
    }
    this.setSpeechStatus('正在準備 Gemini 發音…', true);
    const controller = new AbortController();
    this.speechAbort = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    const style = selected.rate <= .75 ? 'Speak slowly and clearly in American English.'
      : selected.rate < 1 ? 'Speak a little slowly and clearly in American English.'
      : selected.rate > 1 ? 'Speak a little faster, clearly, in American English.'
      : 'Speak naturally and clearly in American English.';
    const cacheKey = JSON.stringify([text, selected.geminiVoice, style]);
    const generate = async () => {
      if (this.geminiCache.has(cacheKey)) return this.geminiCache.get(cacheKey);
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        signal: controller.signal,
        body: JSON.stringify({ model: 'gemini-3.8-flash-lite-tts', store: false,
          input: [{ type: 'user_input', content: [{ type: 'text', text,
            annotations: [{ type: 'speech_metadata', style }] }] }],
          response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: selected.geminiVoice }] } })
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const parts = (data.steps || []).filter(step => step.type === 'model_output').flatMap(step => step.content || []);
      const audio = parts.filter(part => part.type === 'audio' && typeof part.data === 'string').at(-1);
      if (!audio || (audio.mime_type && !audio.mime_type.startsWith('audio/wav'))) throw new Error('Invalid audio');
      const bytes = Uint8Array.from(atob(audio.data), char => char.charCodeAt(0));
      const buffer = await this.audioCtx.decodeAudioData(bytes.buffer);
      if (serial !== this.speechSerial) throw new DOMException('Cancelled', 'AbortError');
      if (this.geminiCache.size >= 32) this.geminiCache.delete(this.geminiCache.keys().next().value);
      this.geminiCache.set(cacheKey, buffer);
      return buffer;
    };
    generate().then(buffer => {
      if (serial !== this.speechSerial) return;
      const source = this.audioCtx.createBufferSource();
      this.speechSource = source;
      source.buffer = buffer;
      source.connect(this.audioCtx.destination);
      source.onended = () => {
        if (serial !== this.speechSerial || this.speechSource !== source) return;
        this.speechSource = null;
        onEnd?.();
      };
      if (this.audioCtx.state !== 'running') throw new Error('Audio unavailable');
      source.start();
      this.setSpeechStatus('');
      onStart?.();
    }).catch(() => {
      if (serial !== this.speechSerial) return;
      playDevice();
      this.setSpeechStatus('Gemini 發音未完成，改用裝置語音。');
    }).finally(() => { clearTimeout(timeout); if (serial === this.speechSerial) this.speechAbort = null; });
  }

  makeUtterance(text, settings = this.speechSettings) {
    const selected = normalizeSpeechSettings(settings);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = selected.rate;
    utterance.lang = 'en-US';
    const voice = this.getEnglishVoices().find(item => item.voiceURI === selected.voiceURI) || this.englishVoice;
    if (voice) utterance.voice = voice;
    return utterance;
  }
}

window.soundEngine = new SoundEngine();
