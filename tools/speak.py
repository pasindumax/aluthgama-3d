"""Records every phrase of web/js/lines.js with two open Piper voices for Sinhala, both under the MIT licence:
m = unicef/piper-si_LK-ashoka-medium, f = chaturadilan/dilu-tts (Hugging Face). Needs piper-tts, numpy and ffmpeg.
Usage: python speak.py phrases.json model_folder web/audio/voice      (model_folder holds ashoka.onnx, dilu.onnx and their .json)
Each voice becomes one mp3 file; voice.json says where every phrase starts, so the game loads only the piece it needs."""
import sys, json, subprocess
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from piper_tts import PiperVoice, SynthesisConfig
SR = 22050
HALF = str.maketrans({'ⁿ': 'n', 'ᵑ': 'ŋ', 'ᵐ': 'm'})   # the voices do not know the half nasals of ඳ ඟ ඹ ඬ and would leave them out
def sounds(v, text): return [list(''.join(s).translate(HALF)) for s in v.phonemize(text.replace('\u200d', ''))]   # with the joiner left in, ශ්‍රී is read as two words
def tidy(w):
    """cut the silence at both ends, soften the edges, bring every phrase to the same loudness"""
    n = 220; e = np.sqrt(np.convolve(w ** 2, np.ones(n) / n, 'same')); on = np.where(e > e.max() * .03)[0]; w = w[max(0, on[0] - 600):on[-1] + 1500].copy()
    k = 160; w[:k] *= np.linspace(0, 1, k); w[-k * 3:] *= np.linspace(1, 0, k * 3); e = np.sqrt(np.convolve(w ** 2, np.ones(n) / n, 'same')); w *= .15 / np.sqrt((w[e > e.max() * .1] ** 2).mean())
    return np.where(np.abs(w) > .8, np.sign(w) * (.8 + .18 * np.tanh((np.abs(w) - .8) / .18)), w)
def speak(v, text):
    gap = np.zeros(int(SR * .22), np.float32); out = []
    for s in sounds(v, text):
        if s: out += [tidy(np.asarray(v.phoneme_ids_to_audio(v.phonemes_to_ids(s), SynthesisConfig(length_scale=1.06, noise_scale=.55, noise_w_scale=.6)), np.float32).ravel()), gap]
    return np.concatenate(out[:-1])
def mp3(w): return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=w.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
def record(a):
    k, name, L, models, out = a; v = PiperVoice.load(f'{models}/{name}.onnx'); buf = b''; J = []
    for t in L: w = speak(v, t); b = mp3(w); J.append([len(buf), len(b), round(len(w) / SR, 2)]); buf += b
    open(f'{out}/{k}.mp3', 'wb').write(buf); print(k, len(L), 'phrases', round(len(buf) / 1e6, 2), 'MB', round(sum(i[2] for i in J)), 's'); return k, J
if __name__ == '__main__':
    L, models, out = json.load(open(sys.argv[1], encoding='utf8')), sys.argv[2], sys.argv[3]; J = {'lines': L}
    with ProcessPoolExecutor(2) as pool: J.update(pool.map(record, [(k, n, L, models, out) for k, n in (('m', 'ashoka'), ('f', 'dilu'))]))
    json.dump(J, open(f'{out}/voice.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
