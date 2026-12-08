(function () {
  'use strict';

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const median = values => {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  };

  /**
   * Adaptive, explainable breath-feature analyser.
   * It deliberately combines amplitude, broadband spectral shape and temporal
   * steadiness instead of treating one volume number as a universal threshold.
   * This is a practical heuristic, not a claim of perfect classification.
   */
  class BreathAnalyser {
    constructor(options = {}) {
      this.sampleRate = options.sampleRate || 48000;
      this.fftSize = options.fftSize || 1024;
      this.reset();
    }

    reset(sampleRate) {
      if (sampleRate) this.sampleRate = sampleRate;
      this.baselineStart = 0;
      this.baselineFrames = [];
      this.baselineReady = false;
      this.noiseFloor = 0.006;
      this.noiseStd = 0.002;
      this.candidate = null;
      this.lastRms = 0;
      this.triggered = false;
      this.frameCount = 0;
    }

    measure(timeData, frequencyData) {
      const length = timeData.length;
      let sum = 0;
      let crossings = 0;
      let previous = 0;
      for (let i = 0; i < length; i += 1) {
        const sample = timeData[i];
        sum += sample * sample;
        if (i > 0 && ((sample >= 0 && previous < 0) || (sample < 0 && previous >= 0))) crossings += 1;
        previous = sample;
      }
      const rms = Math.sqrt(sum / length);

      const binWidth = this.sampleRate / this.fftSize;
      let total = 0;
      let low = 0;
      let mid = 0;
      let high = 0;
      let weightedFrequency = 0;
      let logTotal = 0;
      let bins = 0;
      for (let i = 1; i < frequencyData.length; i += 1) {
        const frequency = i * binWidth;
        if (frequency < 50 || frequency > 5000) continue;
        const magnitude = frequencyData[i] / 255;
        const energy = magnitude * magnitude;
        total += energy;
        weightedFrequency += frequency * energy;
        logTotal += Math.log(energy + 0.000001);
        bins += 1;
        if (frequency < 350) low += energy;
        else if (frequency < 1800) mid += energy;
        else high += energy;
      }

      const safeTotal = Math.max(total, 0.000001);
      const arithmeticMean = safeTotal / Math.max(bins, 1);
      const geometricMean = Math.exp(logTotal / Math.max(bins, 1));
      return {
        rms,
        zeroCrossingRate: crossings / length,
        centroid: weightedFrequency / safeTotal,
        flatness: geometricMean / Math.max(arithmeticMean, 0.000001),
        lowRatio: low / safeTotal,
        midRatio: mid / safeTotal,
        highRatio: high / safeTotal
      };
    }

    finishBaseline() {
      const values = this.baselineFrames.map(frame => frame.rms);
      this.noiseFloor = clamp(median(values), 0.0015, 0.08);
      const deviations = values.map(value => Math.abs(value - this.noiseFloor));
      this.noiseStd = clamp(median(deviations) * 1.4826, 0.0015, 0.035);
      this.baselineReady = true;
      this.baselineFrames.length = 0;
    }

    beginCandidate(now, metrics) {
      this.candidate = {
        start: now,
        last: now,
        quietFrames: 0,
        frames: [metrics],
        peak: metrics.rms,
        previousRms: this.lastRms,
        previousZcr: metrics.zeroCrossingRate,
      };
    }

    evaluateCandidate(now) {
      const candidate = this.candidate;
      const frames = candidate.frames;
      const count = frames.length;
      const average = key => frames.reduce((total, frame) => total + frame[key], 0) / count;
      const meanRms = average('rms');
      const variance = frames.reduce((total, frame) => total + (frame.rms - meanRms) ** 2, 0) / count;
      const coefficientOfVariation = Math.sqrt(variance) / Math.max(meanRms, 0.0001);
      const threshold = Math.max(0.024, this.noiseFloor * 3.15, this.noiseFloor + this.noiseStd * 3.4);
      const duration = now - candidate.start;
      const onset = candidate.peak / Math.max(this.noiseFloor, 0.001);
      const centroid = average('centroid');
      const flatness = average('flatness');
      const lowRatio = average('lowRatio');
      const highRatio = average('highRatio');
      const zeroCrossingRate = average('zeroCrossingRate');
      // Sustained broadband air remains comparatively even in shape and zero-crossing
      // rate; syllables and taps are more variable over the same short window.
      const zcrVariance = frames.reduce((total, frame) => total + (frame.zeroCrossingRate - zeroCrossingRate) ** 2, 0) / count;
      const flatnessVariance = frames.reduce((total, frame) => total + (frame.flatness - flatness) ** 2, 0) / count;
      const shapeSteady = Math.sqrt(zcrVariance) < 0.16 && Math.sqrt(flatnessVariance) < 0.18;

      const sustained = duration >= 165 && count >= 5;
      const sudden = onset >= 2.45 && candidate.peak > threshold * 1.18;
      const steady = coefficientOfVariation < 0.92;
      // Breath is naturally broadband. A sustained "Uff" is more even than speech,
      // while still allowing modest microphone variation and noise suppression.
      const broadband = flatness > 0.04 && (lowRatio > 0.08 || highRatio > 0.3) && highRatio < 0.9;
      const tonal = flatness < 0.06 && highRatio < 0.2;
      const speechLike = centroid < 75 || centroid > 4200 || highRatio > 0.9 || zeroCrossingRate > 0.62 || flatness < 0.012 || tonal;
      const confirmed = sustained && sudden && steady && broadband && shapeSteady && !speechLike;

      if (confirmed) {
        this.triggered = true;
        this.candidate = null;
        return {
          state: 'breath',
          strength: clamp((meanRms / threshold) / 4, 0.25, 1),
          duration,
          onset,
          coefficientOfVariation,
          centroid,
          flatness
        };
      }

      if (duration > 12000 || candidate.quietFrames > 5) this.candidate = null;
      return {
        state: this.candidate ? 'listening' : 'quiet',
        level: clamp(meanRms / (threshold * 2.4), 0, 1),
        threshold,
        duration,
        coefficientOfVariation,
        centroid,
        flatness
      };
    }

    analyse(timeData, frequencyData, now = performance.now()) {
      if (this.triggered) return { state: 'complete', level: 0 };
      this.frameCount += 1;
      const metrics = this.measure(timeData, frequencyData);

      if (!this.baselineReady) {
        if (!this.baselineStart) this.baselineStart = now;
        this.baselineFrames.push(metrics);
        if (now - this.baselineStart >= 850 && this.baselineFrames.length >= 3) this.finishBaseline();
        this.lastRms = metrics.rms;
        return { state: 'calibrating', level: clamp(metrics.rms / 0.12, 0, 0.25), metrics };
      }

      const threshold = Math.max(0.024, this.noiseFloor * 3.15, this.noiseFloor + this.noiseStd * 3.4);
      const sudden = metrics.rms > threshold && metrics.rms > Math.max(this.lastRms * 1.55, this.noiseFloor * 2.55);
      const clearlyBroadband = metrics.rms > threshold * 1.2 && metrics.flatness > 0.035 && metrics.centroid > 85 && metrics.centroid < 4200;

      if (!this.candidate && (sudden || clearlyBroadband)) this.beginCandidate(now, metrics);

      if (this.candidate) {
        if (metrics.rms < threshold * 0.62) this.candidate.quietFrames += 1;
        else {
          this.candidate.quietFrames = 0;
          this.candidate.frames.push(metrics);
          this.candidate.peak = Math.max(this.candidate.peak, metrics.rms);
        }
        this.candidate.last = now;
        const result = this.evaluateCandidate(now);
        this.lastRms = metrics.rms;
        return result;
      }

      // Adapt slowly to genuine room noise, never quickly enough to learn a blow as silence.
      this.noiseFloor = clamp(this.noiseFloor * 0.985 + metrics.rms * 0.015, 0.0015, 0.08);
      this.lastRms = metrics.rms;
      return { state: 'quiet', level: clamp(metrics.rms / (threshold * 2.4), 0, 1), threshold, metrics };
    }
  }

  const panel = document.getElementById('breathPanel');
  const title = document.getElementById('breathTitle');
  const help = document.getElementById('breathHelp');
  const meter = document.getElementById('breathMeterFill');
  const retry = document.getElementById('retryBreath');
  const cancel = document.getElementById('cancelBreath');
  const status = document.getElementById('micStatus');
  const micButton = document.getElementById('micBlow');

  let active = false;
  let stream = null;
  let context = null;
  let source = null;
  let analyser = null;
  let detector = null;
  let timeData = null;
  let frequencyData = null;
  let animationFrame = 0;
  let timeoutId = 0;
  let calibrationTimer = 0;
  let lastUiState = '';
  let lastAnalysisAt = 0;

  function setMeter(value) {
    meter.style.transform = `scaleX(${clamp(value, 0, 1)})`;
  }

  function setUiState(state, message) {
    if (state === 'quiet') state = 'listening';
    if (state === lastUiState) return;
    lastUiState = state;
    if (state === 'calibrating') {
      title.textContent = 'Settling the room…';
      help.textContent = 'Stay quiet for a moment while I learn the sounds around you.';
      status.textContent = 'Calibrating your microphone…';
    } else if (state === 'listening') {
      title.textContent = 'Now make a wish…';
      help.textContent = 'Blow a gentle, steady “Uff” toward your phone.';
      status.textContent = 'Listening for your breath…';
    }
  }

  function cleanupAudio() {
    cancelAnimationFrame(animationFrame);
    clearTimeout(timeoutId);
    clearTimeout(calibrationTimer);
    animationFrame = 0;
    timeoutId = 0;
    calibrationTimer = 0;
    if (source) {
      try { source.disconnect(); } catch (_) { /* already disconnected */ }
      source = null;
    }
    if (analyser) {
      try { analyser.disconnect(); } catch (_) { /* already disconnected */ }
      analyser = null;
    }
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      stream = null;
    }
    if (context && context.state !== 'closed') {
      context.close().catch(() => {});
    }
    context = null;
    detector = null;
    timeData = null;
    frequencyData = null;
    setMeter(0);
  }

  function resetButton() {
    micButton.classList.remove('listening');
    micButton.removeAttribute('aria-busy');
    micButton.setAttribute('aria-pressed', 'false');
  }

  function hidePanel() {
    panel.hidden = true;
    panel.classList.remove('success', 'error');
    retry.hidden = true;
    cancel.textContent = 'Cancel';
    lastUiState = '';
  }

  function stop(options = {}) {
    const wasActive = active;
    active = false;
    cleanupAudio();
    resetButton();
    if (!options.silent) {
      hidePanel();
      if (wasActive) status.textContent = 'Microphone stopped. You can try again or use “Tap to blow”.';
    }
    window.dispatchEvent(new CustomEvent('birthday:mic-end', { detail: { completed: Boolean(options.completed) } }));
  }

  function showError(error) {
    active = false;
    cleanupAudio();
    resetButton();
    panel.hidden = false;
    panel.classList.add('error');
    retry.hidden = false;
    cancel.textContent = 'Close';
    setMeter(0);

    const name = error && error.name;
    let message = 'The microphone could not start. You can retry, or use “Tap to blow”.';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      message = 'Microphone permission was not granted. Allow it in your browser settings, try again, or use “Tap to blow”.';
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      message = 'No microphone was found on this device. “Tap to blow” will still make the wish come true.';
    } else if (name === 'NotReadableError' || name === 'TrackStartError') {
      message = 'Your microphone may be busy in another app. Close that app and retry, or use “Tap to blow”.';
    } else if (name === 'unsupported') {
      message = 'This browser cannot access a microphone here. Open the site over HTTPS in a current browser, or use “Tap to blow”.';
    } else if (name === 'timeout') {
      message = 'I did not catch a breath that time. Move a little closer, try a soft “Uff”, or use “Tap to blow”.';
    }
    title.textContent = 'Let’s try that another way';
    help.textContent = message;
    status.textContent = message;
    window.dispatchEvent(new CustomEvent('birthday:mic-end', { detail: { completed: false } }));
  }

  async function requestMicrophone() {
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false }
      });
    } catch (error) {
      if (error && error.name === 'OverconstrainedError') return navigator.mediaDevices.getUserMedia({ audio: true });
      throw error;
    }
  }

  function finishWithBreath(strength) {
    if (!active) return;
    active = false;
    cleanupAudio();
    resetButton();
    panel.classList.add('success');
    title.textContent = 'That was perfect';
    help.textContent = 'Your wish is on its way…';
    retry.hidden = true;
    cancel.textContent = 'Close';
    setMeter(1);
    window.dispatchEvent(new CustomEvent('birthday:blow', { detail: { source: 'microphone', strength } }));
    window.dispatchEvent(new CustomEvent('birthday:mic-end', { detail: { completed: true } }));
    setTimeout(hidePanel, 1250);
  }

  function loop() {
    if (!active || !analyser || !detector) return;
    const now = performance.now();
    if (now - lastAnalysisAt < 20) {
      animationFrame = requestAnimationFrame(loop);
      return;
    }
    lastAnalysisAt = now;
    analyser.getFloatTimeDomainData(timeData);
    analyser.getByteFrequencyData(frequencyData);
    const result = detector.analyse(timeData, frequencyData, now);
    setMeter(result.level || 0);
    setUiState(result.state);
    if (result.state === 'breath') {
      finishWithBreath(result.strength);
      return;
    }
    animationFrame = requestAnimationFrame(loop);
  }

  async function start() {
    if (active) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AudioContextClass) {
      showError({ name: 'unsupported' });
      return;
    }

    active = true;
    lastAnalysisAt = 0;
    lastUiState = '';
    panel.hidden = false;
    panel.classList.remove('error', 'success');
    retry.hidden = true;
    cancel.textContent = 'Cancel';
    micButton.classList.add('listening');
    micButton.setAttribute('aria-busy', 'true');
    micButton.setAttribute('aria-pressed', 'true');
    title.textContent = 'A little breath, a little magic';
    help.textContent = 'Allow microphone access, then blow a gentle “Uff” toward your phone.';
    status.textContent = 'Waiting for microphone permission…';
    setMeter(0);
    window.dispatchEvent(new CustomEvent('birthday:mic-start'));

    try {
      stream = await requestMicrophone();
      if (!active) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
        return;
      }
      context = new AudioContextClass();
      if (context.state === 'suspended') await context.resume();
      if (!active) return;
      source = context.createMediaStreamSource(stream);
      analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.25;
      source.connect(analyser);
      detector = new BreathAnalyser({ sampleRate: context.sampleRate, fftSize: analyser.fftSize });
      detector.baselineStart = performance.now();
      timeData = new Float32Array(analyser.fftSize);
      frequencyData = new Uint8Array(analyser.frequencyBinCount);
      setUiState('calibrating');
      calibrationTimer = setTimeout(() => {
        if (active && detector && !detector.baselineReady) detector.finishBaseline();
      }, 1400);
      animationFrame = requestAnimationFrame(loop);
      timeoutId = setTimeout(() => {
        if (active) showError({ name: 'timeout' });
      }, 30000);
    } catch (error) {
      if (active) showError(error);
    }
  }

  if (micButton) micButton.addEventListener('click', start);
  if (retry) retry.addEventListener('click', start);
  if (cancel) cancel.addEventListener('click', () => stop());
  window.addEventListener('birthday:blow', event => {
    if (event.detail && event.detail.source === 'microphone') return;
    stop({ silent: true, completed: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active) stop();
  });
  window.addEventListener('pagehide', () => stop({ silent: true }));

  window.BirthdayBreath = {
    start,
    stop,
    BreathAnalyser,
    getState: () => ({ active, hasStream: Boolean(stream), contextState: context ? context.state : 'closed' })
  };
})();
