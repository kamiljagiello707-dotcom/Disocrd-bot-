"""Wspólne wymiary czapki: gdzie na teksturze leży która część i jaki kształt ma bryła.
Jednostka = 1 stud. Środek układu = środek głowy R6 (promień 0.6, wysokość 1.2). Przód czapki = -Y."""
import math

T = 2048  # bok tekstury w px
# x, y (od góry), szerokość, wysokość
POLA = {
    'sciagacz_p': (0, 0, 2048, 440),
    'sciagacz_t': (0, 448, 2048, 440),
    'kopula': (0, 896, 1148, 1148),
    'naszywka': (1160, 896, 740, 818),
    'podszewka': (1160, 1724, 436, 320),
    'sciagacz_w': (1608, 1724, 436, 320),
}
PRAZKI = 124           # ile prążków dookoła (wielokrotność 4)
SEG = 72               # podział dookoła (wielokrotność 8)
CWIARTKA = math.pi / 2
DOL, WYS = 0.300, 0.345   # dół podwiniętego brzegu i jego wysokość
POCHYL = 0.034            # czapka z tyłu siedzi trochę niżej
NASZ_W, NASZ_H = 0.292, 0.323
CZUB = 1.150

# przekrój podwiniętego brzegu: (promień, wysokość 0–1) od środka, przez dół, zewnątrz, zawinięcie u góry
PRZEKROJ = [(0.620, 0.08), (0.632, 0.010), (0.648, -0.006), (0.664, 0.022), (0.675, 0.12), (0.677, 0.36),
            (0.671, 0.62), (0.661, 0.84), (0.650, 0.955), (0.634, 0.985), (0.614, 0.90)]
# profil góry: (wysokość, promień)
PROFIL = [(0.530, 0.630), (0.650, 0.618), (0.740, 0.583), (0.825, 0.541), (0.908, 0.488), (0.984, 0.424),
          (1.046, 0.346), (1.094, 0.255), (1.127, 0.156), (1.145, 0.068)]


def fala(t):
    """drobne fałdki materiału – żeby nie wyglądało jak plastik"""
    return 0.0040 * math.sin(5 * t + 0.7) + 0.0035 * math.sin(9 * t + 2.1) + 0.0022 * math.sin(16 * t + 4)


def szew(t):
    """0 na szwie (45°, 135°…), 1 pośrodku kawałka"""
    d = abs(((t + math.pi / 4) % CWIARTKA) - math.pi / 4)
    return 1 - d / (math.pi / 4)


def luk_profilu():
    """odległość po powierzchni od czubka dla każdego pierścienia PROFIL"""
    p = PROFIL + [(CZUB, 0.0)]
    s = [0.0]
    for (z0, r0), (z1, r1) in zip(p[::-1], p[::-1][1:]):
        s.append(s[-1] + math.hypot(r1 - r0, z1 - z0))
    return s[::-1]           # ostatni = 0 (czubek)


def obrys_naszywki(n=720):
    """tarcza: szeroka u góry, węższa u dołu, zaokrąglone rogi. Zwraca listę (x, y) w -1..1"""
    p = []
    k = 60
    for i in range(k): x = -.97 + 1.94 * i / k; p.append((x, 1 - .20 * (x / .97) ** 2))
    for i in range(k): a = i / k; p.append((.97 - .19 * a, .80 - 1.44 * a))
    for i in range(k): x = .78 - 1.56 * i / k; p.append((x, -1 + .36 * (abs(x) / .78) ** 1.9))
    for i in range(k): a = i / k; p.append((-.78 - .19 * a, -.64 + 1.44 * a))
    m = len(p); sig = 9; w = [math.exp(-(j / sig) ** 2 / 2) for j in range(-27, 28)]; sw = sum(w)
    q = [(sum(w[j + 27] * p[(i + j) % m][0] for j in range(-27, 28)) / sw, sum(w[j + 27] * p[(i + j) % m][1] for j in range(-27, 28)) / sw) for i in range(m)]
    mx, my, ny = max(a for a, _ in q), max(b for _, b in q), min(b for _, b in q)
    return [(a / mx, (b - (my + ny) / 2) / ((my - ny) / 2)) for a, b in q]
