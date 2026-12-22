/* audio-analyzer.js — 本地音频声学分析 + 音乐风格候选推荐
 * 纯计算，不依赖任何网络；输入为解码后的 PCM 采样或 AudioBuffer。
 * 暴露 window.AudioAnalyzer：analyzeSamples / analyzeBuffer / recommend / describe。
 */
(function (global) {
  'use strict';

  var STYLE_PROFILES = {
    slow_burn: { bpm: 100, energy: 0.52, bright: 0.40, bass: 0.52, beat: 0.75,
      reason: '中速、能量平稳、低频铺底，接近慢燃电子' },
    dark_rnb: { bpm: 84, energy: 0.45, bright: 0.30, bass: 0.62, beat: 0.65,
      reason: '速度偏慢、音色偏暗、低频突出，接近暗调 R&B' },
    future_house: { bpm: 124, energy: 0.72, bright: 0.66, bass: 0.56, beat: 0.90,
      reason: '节拍清晰、能量稳定、音色明亮，接近 Future House' },
    kpop_edm: { bpm: 128, energy: 0.82, bright: 0.74, bass: 0.52, beat: 0.92,
      reason: '速度偏快、能量饱满、编曲明亮，接近 K-pop 舞曲' },
    hiphop: { bpm: 92, energy: 0.68, bright: 0.44, bass: 0.82, beat: 0.85,
      reason: '中速、重鼓点、低频很强，接近嘻哈鼓点' },
    cinematic: { bpm: 70, energy: 0.52, bright: 0.50, bass: 0.32, beat: 0.30,
      reason: '节拍感弱、声场较宽、情绪铺陈，接近电影氛围配乐' },
    lofi: { bpm: 78, energy: 0.34, bright: 0.26, bass: 0.42, beat: 0.55,
      reason: '速度慢、能量低、音色温暖偏暗，接近 Lo-fi 慵懒节拍' }
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function monoMix(samples, channels) {
    var count = channels > 1 ? Math.floor(samples.length / channels) : samples.length;
    var out = new Float32Array(count);
    if (channels <= 1) { out.set(samples.subarray(0, count)); return out; }
    for (var i = 0; i < count; i += 1) {
      var sum = 0;
      for (var ch = 0; ch < channels; ch += 1) sum += samples[i * channels + ch];
      out[i] = sum / channels;
    }
    return out;
  }

  function energyEnvelope(samples, sampleRate) {
    var hop = Math.max(64, Math.round(sampleRate / 100)); // 每 10ms 一帧
    var windowSize = hop * 2;
    var values = [];
    for (var i = 0; i + windowSize <= samples.length; i += hop) {
      var sum = 0;
      for (var j = 0; j < windowSize; j += 1) {
        var v = samples[i + j];
        sum += v * v;
      }
      values.push(Math.sqrt(sum / windowSize));
    }
    if (!values.length) values.push(0);
    return { values: values, fps: sampleRate / hop };
  }

  function detectBpm(envelope, samples, sampleRate) {
    var values = envelope.values;
    var fps = envelope.fps;
    var onsets = [];
    for (var i = 1; i < values.length; i += 1) {
      var diff = values[i] - values[i - 1];
      onsets.push(diff > 0 ? diff : 0);
    }
    if (onsets.length < 8) return { bpm: 0, strength: 0 };

    var minLag = Math.max(2, Math.round(fps * 60 / 190));
    var maxLag = Math.min(onsets.length - 1, Math.round(fps * 60 / 60));
    if (maxLag <= minLag) return { bpm: 0, strength: 0 };

    var mean = 0;
    for (var m = 0; m < onsets.length; m += 1) mean += onsets[m];
    mean /= onsets.length;

    var bestLag = -1;
    var bestScore = 0;
    var secondScore = 0;
    for (var lag = minLag; lag <= maxLag; lag += 1) {
      var corr = 0;
      for (var k = lag; k < onsets.length; k += 1) {
        corr += (onsets[k] - mean) * (onsets[k - lag] - mean);
      }
      corr /= (onsets.length - lag);
      if (corr > bestScore) {
        secondScore = bestScore;
        bestScore = corr;
        bestLag = lag;
      } else if (corr > secondScore) {
        secondScore = corr;
      }
    }
    if (bestLag < 0 || bestScore <= 0) return { bpm: 0, strength: 0 };

    var bpm = 60 * fps / bestLag;
    while (bpm < 70) bpm *= 2;
    while (bpm > 165) bpm /= 2;
    var strength = secondScore > 0 ? clamp(bestScore / secondScore, 0, 3) / 3 : 1;
    return { bpm: Math.round(bpm), strength: clamp(strength, 0, 1) };
  }

  function fftMagnitudes(frame) {
    var n = frame.length;
    var re = new Float64Array(n);
    var im = new Float64Array(n);
    for (var i = 0; i < n; i += 1) {
      var win = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
      re[i] = frame[i] * win;
    }
    // bit-reversal permutation
    var j = 0;
    for (var p = 1; p < n; p += 1) {
      var bit = n >> 1;
      while (j & bit) { j ^= bit; bit >>= 1; }
      j ^= bit;
      if (p < j) {
        var tr = re[p]; re[p] = re[j]; re[j] = tr;
        var ti = im[p]; im[p] = im[j]; im[j] = ti;
      }
    }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len;
      var wr = Math.cos(ang);
      var wi = Math.sin(ang);
      for (var start = 0; start < n; start += len) {
        var cr = 1;
        var ci = 0;
        var half = len >> 1;
        for (var q = 0; q < half; q += 1) {
          var a = start + q;
          var b = a + half;
          var ur = re[a];
          var ui = im[a];
          var vr = re[b] * cr - im[b] * ci;
          var vi = re[b] * ci + im[b] * cr;
          re[a] = ur + vr; im[a] = ui + vi;
          re[b] = ur - vr; im[b] = ui - vi;
          var nextR = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = nextR;
        }
      }
    }
    var mags = new Float64Array(n >> 1);
    for (var b2 = 0; b2 < n >> 1; b2 += 1) {
      mags[b2] = Math.sqrt(re[b2] * re[b2] + im[b2] * im[b2]);
    }
    return mags;
  }

  function spectralFeatures(samples, sampleRate) {
    var size = 2048;
    if (samples.length < size) {
      var padded = new Float32Array(size);
      padded.set(samples.subarray(0, Math.min(samples.length, size)));
      samples = padded;
    }
    // 取能量最高的若干帧做平均，比单帧稳定
    var hop = 1024;
    var frames = [];
    for (var i = 0; i + size <= samples.length; i += hop) {
      var sum = 0;
      for (var j = 0; j < size; j += 1) sum += samples[i + j] * samples[i + j];
      frames.push({ index: i, energy: sum });
    }
    frames.sort(function (a, b) { return b.energy - a.energy; });
    frames = frames.slice(0, Math.min(4, frames.length));
    if (!frames.length) frames = [{ index: 0, energy: 0 }];

    var chroma = new Float64Array(12);
    var centroidSum = 0;
    var bassSum = 0;
    var totalSum = 0;
    frames.forEach(function (frame) {
      var slice = samples.subarray(frame.index, frame.index + size);
      var mags = fftMagnitudes(slice);
      var binHz = sampleRate / size;
      for (var k = 1; k < mags.length; k += 1) {
        var mag = mags[k];
        var freq = k * binHz;
        var hz = freq > 0 ? 69 + 12 * Math.log(freq / 440) / Math.LN2 : 0;
        var pc = ((Math.round(hz) % 12) + 12) % 12;
        chroma[pc] += mag;
        centroidSum += freq * mag;
        totalSum += mag;
        if (freq < 250) bassSum += mag;
      }
    });

    var major = [1, 0, 0.55, 0, 1, 1, 0, 1, 0, 0.55, 0, 1];
    var minor = [1, 0, 0.55, 1, 0, 1, 0, 1, 0.55, 0, 0, 1];
    var bestKey = '';
    var bestCorr = -1;
    for (var root = 0; root < 12; root += 1) {
      [['major', major], ['minor', minor]].forEach(function (entry) {
        var corr = 0;
        for (var idx = 0; idx < 12; idx += 1) {
          var rotated = entry[1][(idx - root + 12) % 12];
          corr += chroma[idx] * rotated;
        }
        if (corr > bestCorr) {
          bestCorr = corr;
          bestKey = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][root] + ' ' + entry[0];
        }
      });
    }
    return {
      key: bestKey || '未知',
      brightness: totalSum > 0 ? clamp(centroidSum / totalSum / 4000, 0, 1) : 0,
      bassRatio: totalSum > 0 ? clamp(bassSum / totalSum, 0, 1) : 0
    };
  }

  function analyzeSamples(samples, sampleRate, channels) {
    var ch = channels || 1;
    var mono = monoMix(new Float32Array(samples), ch);
    var lengthSeconds = mono.length / sampleRate;
    if (mono.length < sampleRate * 0.4 || !isFinite(lengthSeconds)) {
      return { ok: false, error: '音频太短（至少需要约 0.4 秒）', duration: lengthSeconds };
    }
    var envelope = energyEnvelope(mono, sampleRate);
    var beat = detectBpm(envelope, mono, sampleRate);
    var spectral = spectralFeatures(mono, sampleRate);

    var sumSquares = 0;
    for (var i = 0; i < mono.length; i += 1) sumSquares += mono[i] * mono[i];
    var rms = Math.sqrt(sumSquares / mono.length);
    var energy = clamp(Math.log(1 + rms * 12) / Math.log(1 + 0.6 * 12), 0, 1);

    return {
      ok: true,
      duration: Math.round(lengthSeconds * 10) / 10,
      bpm: beat.bpm,
      beatStrength: beat.strength,
      key: spectral.key,
      energy: Math.round(energy * 100) / 100,
      brightness: Math.round(spectral.brightness * 100) / 100,
      bassRatio: Math.round(spectral.bassRatio * 100) / 100,
      rms: Math.round(rms * 1000) / 1000
    };
  }

  function analyzeBuffer(buffer) {
    if (!buffer || !buffer.getChannelData) return { ok: false, error: '无效的音频数据' };
    return analyzeSamples(buffer.getChannelData(0), buffer.sampleRate, buffer.numberOfChannels || 1);
  }

  function recommend(features, options) {
    if (!features || !features.ok) return [];
    var genreHint = options && options.genreHint ? String(options.genreHint) : '';
    var limit = options && options.limit ? Number(options.limit) : 3;
    var list = [];
    Object.keys(STYLE_PROFILES).forEach(function (id) {
      var p = STYLE_PROFILES[id];
      var bpm = features.bpm || p.bpm;
      var bpmDistance = Math.abs(bpm - p.bpm) / 45;
      var energyDistance = Math.abs(features.energy - p.energy);
      var brightDistance = Math.abs(features.brightness - p.bright);
      var bassDistance = Math.abs(features.bassRatio - p.bass);
      var beatDistance = Math.abs(features.beatStrength - p.beat);
      // 弱节拍时更偏向电影氛围，强节拍时降低电影氛围权重
      var score = 100 - (
        bpmDistance * 26 + energyDistance * 20 + brightDistance * 15 +
        bassDistance * 18 + beatDistance * 12
      );
      if (genreHint && genreHint.indexOf('hip') !== -1 && id === 'hiphop') score += 5;
      if (genreHint && genreHint.indexOf('kpop') !== -1 && id === 'kpop_edm') score += 5;
      list.push({ id: id, score: Math.round(clamp(score, 0, 100)), reason: p.reason });
    });
    list.sort(function (a, b) { return b.score - a.score; });
    return list.slice(0, clamp(limit, 1, 7));
  }

  function describe(features) {
    if (!features || !features.ok) return '';
    var bpm = features.bpm ? '节拍约 ' + features.bpm + ' BPM' : '节拍不明显';
    var energy = features.energy > 0.65 ? '能量偏高' : (features.energy < 0.4 ? '能量偏低' : '能量中等');
    var bright = features.brightness > 0.55 ? '音色明亮' : (features.brightness < 0.35 ? '音色偏暗' : '音色中性');
    var bass = features.bassRatio > 0.35 ? '低频突出' : '低频适中';
    return bpm + '，' + energy + '，' + bright + '，' + bass + '；调性倾向 ' + features.key + '。';
  }

  global.AudioAnalyzer = {
    analyzeSamples: analyzeSamples,
    analyzeBuffer: analyzeBuffer,
    recommend: recommend,
    describe: describe,
    STYLE_PROFILES: STYLE_PROFILES
  };
})(typeof window !== 'undefined' ? window : globalThis);
