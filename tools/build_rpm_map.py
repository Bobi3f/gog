"""Строит карту оборотов записи: каждые 25 мс [время, об/мин, нагрузка 0/1].
Запуск: python3 tools/build_rpm_map.py запись.wav карта.json
Запись только читается, звук не меняется. Коленвал ищется гребёнкой гармоник
(двухцилиндровый двухтактник: вспышки на 2-й гармонике), путь сглаживает Витерби."""
import sys, wave, json, numpy as np
SR = 44100; HOP = .025; N = 6144
# Грубая траектория частоты коленвала (Гц), снятая со спектрограммы: снимает ошибки на октаву
GUIDE = [(0,30),(.45,37),(.8,35.3),(1.4,32.5),(2,30.5),(3,30.5),(3.2,33.5),(3.8,31),(4.5,30.5),(5.05,61),(5.6,34.5),(5.9,40),(6.2,47),(6.85,70),(7.2,47),(7.4,46),(8,52),(8.6,60),(9.05,65),(9.25,48),(9.8,50),(10.4,51),(10.8,53),(11,45),(11.45,34),(11.65,62),(11.95,45),(12.2,46.7),(12.8,55.5),(13.4,69),(13.55,70),(13.75,50),(14,50.6),(14.6,56),(14.75,60),(15.2,43.5),(15.8,37),(16.4,32.3),(17,31),(19.1,30.5)]
def main(src, out):
    w = wave.open(src); assert (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (SR, 1, 2)
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.
    T = np.arange(.05, len(x) / SR - .12, HOP); F = np.arange(26, 78, .25); S = np.zeros((len(T), len(F)))
    gx, gy = zip(*GUIDE); fr = np.fft.rfftfreq(4 * N, 1 / SR); win = np.hanning(N); px = np.pad(x, N)
    for i, t in enumerate(T):
        c = int(t * SR) + N; m = np.log(np.abs(np.fft.rfft(px[c - N // 2:c + N // 2] * win, 4 * N)) + 1e-2)
        m -= np.convolve(m, np.ones(151) / 151, 'same')
        for h in range(2, 13): S[i] += np.interp(F * h, fr, m) * (1.4 if h % 2 == 0 else 1)
        S[i] -= 60 * np.maximum(0, np.abs(np.log(F / np.interp(t, gx, gy))) - .1)
    cost = 700 * (np.log(F)[:, None] - np.log(F)[None]) ** 2
    D = S[0].copy(); B = []
    for i in range(1, len(T)): q = D[None] - cost; k = q.argmax(1); B.append(k); D = q[np.arange(len(F)), k] + S[i]
    p = [int(D.argmax())]
    for k in reversed(B): p.append(int(k[p[-1]]))
    f = F[p[::-1]]; f = np.convolve(np.pad(f, 2, 'edge'), np.ones(5) / 5, 'valid'); rpm = f * 60
    slope = np.gradient(rpm, HOP); slope = np.convolve(np.pad(slope, 4, 'edge'), np.ones(9) / 9, 'valid')
    load = ((rpm > 2250) & (slope > -350)).astype(int)
    frames = [[round(float(t), 3), int(round(r)), int(l)] for t, r, l in zip(T, rpm, load)]
    json.dump({'sampleRate': SR, 'grain': .09, 'frames': frames}, open(out, 'w'), separators=(',', ':'))
    print(len(frames), 'кадров', int(rpm.min()), '-', int(rpm.max()), 'об/мин; под нагрузкой', int(load.sum()))
    print([(a[0], a[1], a[2]) for a in frames[::16]])
main(*sys.argv[1:3])
