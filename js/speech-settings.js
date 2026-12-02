window.addEventListener('DOMContentLoaded', () => {
  const dialog = document.getElementById('speech-settings');
  const form = document.getElementById('speech-settings-form');
  const voiceSelect = document.getElementById('speech-voice');
  const sourceSelect = document.getElementById('speech-source');
  const geminiVoice = document.getElementById('speech-gemini-voice');
  const deviceSettings = document.getElementById('speech-device-settings');
  const geminiSettings = document.getElementById('speech-gemini-settings');
  const geminiKeyStatus = document.getElementById('speech-gemini-key-status');
  const voiceFilter = document.getElementById('speech-voice-filter');
  const voiceLabel = document.getElementById('speech-voice-label');
  const rateSelect = document.getElementById('speech-rate');
  const voiceNote = document.getElementById('speech-voice-note');
  const status = document.getElementById('speech-settings-status');
  const engine = window.soundEngine;
  let requestedVoice = '';
  let labels = Object.create(null);

  function suggestedLabel(voice) {
    const name = voice.name;
    if (/\b(?:Microsoft (?:Mark|David|Guy)|Daniel|Alex)\b/i.test(name)) return 'male';
    if (/\b(?:Microsoft (?:Zira|Jenny|Aria)|Samantha|Karen|Victoria)\b/i.test(name)) return 'female';
    return 'unknown';
  }

  function classification(voice) {
    return labels[voice.voiceURI] || suggestedLabel(voice);
  }

  function renderVoices() {
    const voices = engine.getEnglishVoices();
    const filtered = voices.filter(voice => voiceFilter.value === 'all' || classification(voice) === voiceFilter.value);
    voiceSelect.replaceChildren(new Option('自動選擇英文聲音', ''));
    for (const voice of filtered) {
      const category = { male: '男聲', female: '女聲', unknown: '未分類' }[classification(voice)];
      const origin = labels[voice.voiceURI] ? '自行標記' : classification(voice) === 'unknown' ? '' : '推測';
      voiceSelect.add(new Option(`${voice.name}（${voice.lang}；${category}${origin ? '，' + origin : ''}）`, voice.voiceURI));
    }
    const available = voices.some(voice => voice.voiceURI === requestedVoice);
    if (requestedVoice && !available && voiceFilter.value === 'all') {
      voiceSelect.add(new Option('先前選擇的聲音目前無法使用', requestedVoice));
    }
    voiceSelect.value = requestedVoice;
    if (voiceSelect.selectedIndex < 0) voiceSelect.value = '';
    voiceLabel.disabled = !requestedVoice || !available;
    voiceLabel.value = labels[requestedVoice] || 'auto';
    voiceNote.textContent = !engine.speechSynth ? '這個瀏覽器目前不支援語音播放。'
      : !voices.length ? '尚未取得英文聲音，會先使用瀏覽器預設聲音。'
      : requestedVoice && !available ? '先前的聲音目前無法使用，播放時會暫用自動選擇。'
      : !filtered.length ? '沒有符合此類型的聲音。可查看所有聲音並自行標記。'
      : '聲音由裝置或瀏覽器提供，部分聲音可能需要網路。';
  }

  function draft() {
    return normalizeSpeechSettings({ voiceURI: voiceSelect.value, rate: rateSelect.value, voiceLabels: labels,
      source: sourceSelect.value, geminiVoice: geminiVoice.value });
  }

  function renderSource() {
    const gemini = sourceSelect.value === 'gemini';
    deviceSettings.hidden = gemini;
    geminiSettings.hidden = !gemini;
    geminiKeyStatus.textContent = StorageManager.read('eng_syllable.gemini_key.v1')
      ? '這個瀏覽器已有 Gemini 金鑰。' : '尚未設定金鑰；請先至「音節出題設定」儲存金鑰。';
  }

  document.querySelectorAll('[data-open-speech-settings]').forEach(button => {
    button.addEventListener('click', () => {
      if (dialog.open || window.landingController?.isTransitioning) return;
      engine.cancelSpeech();
      requestedVoice = engine.speechSettings.voiceURI;
      sourceSelect.value = engine.speechSettings.source;
      geminiVoice.value = engine.speechSettings.geminiVoice;
      labels = Object.assign(Object.create(null), engine.speechSettings.voiceLabels || {});
      voiceFilter.value = 'all';
      rateSelect.value = String(engine.speechSettings.rate);
      if (!rateSelect.value) rateSelect.value = '1';
      status.textContent = '';
      renderVoices();
      renderSource();
      dialog.showModal();
    });
  });
  sourceSelect.addEventListener('change', () => { status.textContent = ''; renderSource(); });
  geminiVoice.addEventListener('change', () => { status.textContent = ''; });
  voiceSelect.addEventListener('change', () => { requestedVoice = voiceSelect.value; status.textContent = ''; renderVoices(); });
  voiceFilter.addEventListener('change', () => {
    const voices = engine.getEnglishVoices();
    const matches = voices.filter(voice => voiceFilter.value === 'all' || classification(voice) === voiceFilter.value);
    if (!matches.some(voice => voice.voiceURI === requestedVoice)) {
      requestedVoice = voiceFilter.value === 'all' ? '' : matches[0]?.voiceURI || '';
    }
    status.textContent = '';
    renderVoices();
  });
  voiceLabel.addEventListener('change', () => {
    if (!requestedVoice) return;
    if (voiceLabel.value === 'auto') delete labels[requestedVoice];
    else labels[requestedVoice] = voiceLabel.value;
    voiceFilter.value = 'all';
    status.textContent = '';
    renderVoices();
  });
  rateSelect.addEventListener('change', () => { status.textContent = ''; });
  engine.speechSynth?.addEventListener('voiceschanged', () => { if (dialog.open) renderVoices(); });
  form.querySelectorAll('[data-speech-sample]').forEach(button => {
    button.addEventListener('click', () => {
      status.textContent = '';
      engine.speakWord(button.dataset.speechSample, {
        settings: draft(), ignoreMute: true,
        onError: () => { status.textContent = '無法播放，請檢查裝置音量或試試其他聲音。'; }
      });
    });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    engine.cancelSpeech();
    status.textContent = engine.saveSpeechSettings(draft())
      ? '已儲存在這個瀏覽器，所有關卡都會使用。'
      : '這個瀏覽器無法儲存設定，本次開啟期間仍可使用。';
  });
  document.getElementById('btn-close-speech-settings').onclick = () => dialog.close();
  dialog.addEventListener('close', () => engine.cancelSpeech());
});
