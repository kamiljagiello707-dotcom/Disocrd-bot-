//! Mundur OSP pod R6: kurtka, spodnie z butami i czapka z prawdziwych części (Part).
//!
//! Każdy element to Model z grupami nazwanymi jak części ciała R6 ("Torso",
//! "Left Arm", ...). W każdej grupie jest niewidzialna część "Srodek" w miejscu
//! tej części ciała, a serwer przyspawa (Weld) resztę do prawdziwej kończyny
//! gracza z tym samym przesunięciem. Dzięki temu wszystko rusza się z animacjami R6.
//!
//! Układ: przód postaci to -Z, prawa ręka to +X, góra to +Y.

use rbx_dom_weak::types::{
    Attributes, CFrame, Color3, Color3uint8, Enum, Font, FontStyle, FontWeight, Matrix3, UDim,
    UDim2, Variant, Vector3,
};
use rbx_dom_weak::InstanceBuilder;

type V = [f32; 3];
type M = [[f32; 3]; 3];

const JEDNOSTKOWA: M = [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]];

/// Środek tułowia wzorca (stopy na wysokości 0)
const TULOW: V = [0.0, 3.0, 0.0];

#[derive(Clone, Copy, PartialEq)]
enum Ksztalt {
    Blok,
    Walec,
    Elipsoida,
}

struct Kawalek {
    nazwa: String,
    rola: &'static str,
    rozmiar: V,
    poz: V,
    obrot: M,
    ksztalt: Ksztalt,
    cien: bool,
    /// (ściana SurfaceGui, klucz napisu z Ustawień: "Przod" / "Tyl" / "Czapka")
    napis: Option<(u32, &'static str)>,
}

impl Kawalek {
    fn obr(mut self, rx: f32, ry: f32, rz: f32) -> Self {
        self.obrot = euler(rx, ry, rz);
        self
    }
    fn ks(mut self, ksztalt: Ksztalt) -> Self {
        self.ksztalt = ksztalt;
        self
    }
    fn bez_cienia(mut self) -> Self {
        self.cien = false;
        self
    }
    fn napis(mut self, sciana: u32, klucz: &'static str) -> Self {
        self.napis = Some((sciana, klucz));
        self
    }
}

fn k(nazwa: &str, rola: &'static str, rozmiar: V, poz: V) -> Kawalek {
    Kawalek {
        nazwa: nazwa.to_string(),
        rola,
        rozmiar,
        poz,
        obrot: JEDNOSTKOWA,
        ksztalt: Ksztalt::Blok,
        cien: true,
        napis: None,
    }
}

// ------------------------------------------------------------------
//  Matematyka
// ------------------------------------------------------------------

fn mnoz(a: M, b: M) -> M {
    let mut w = [[0.0; 3]; 3];
    for (i, wiersz) in w.iter_mut().enumerate() {
        for (j, pole) in wiersz.iter_mut().enumerate() {
            *pole = (0..3).map(|n| a[i][n] * b[n][j]).sum();
        }
    }
    w
}

/// Jak CFrame.Angles(rx, ry, rz) w stopniach: Rx * Ry * Rz
fn euler(rx: f32, ry: f32, rz: f32) -> M {
    let (sx, cx) = rx.to_radians().sin_cos();
    let (sy, cy) = ry.to_radians().sin_cos();
    let (sz, cz) = rz.to_radians().sin_cos();
    let x = [[1.0, 0.0, 0.0], [0.0, cx, -sx], [0.0, sx, cx]];
    let y = [[cy, 0.0, sy], [0.0, 1.0, 0.0], [-sy, 0.0, cy]];
    let z = [[cz, -sz, 0.0], [sz, cz, 0.0], [0.0, 0.0, 1.0]];
    mnoz(mnoz(x, y), z)
}

fn odejmij(a: V, b: V) -> V {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}
fn dodaj(a: V, b: V) -> V {
    [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}
fn razy(a: V, s: f32) -> V {
    [a[0] * s, a[1] * s, a[2] * s]
}
fn kropka(a: V, b: V) -> f32 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
fn krzyz(a: V, b: V) -> V {
    [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
fn dlugosc(a: V) -> f32 {
    kropka(a, a).sqrt()
}
fn jednostkowy(a: V) -> V {
    razy(a, 1.0 / dlugosc(a).max(1e-6))
}

/// Obrót z osią X wzdłuż `x` i osią Z możliwie blisko `z` (kolumny = osie)
fn z_osi(x: V, z: V) -> M {
    let x = jednostkowy(x);
    let z = jednostkowy(odejmij(z, razy(x, kropka(z, x))));
    let y = krzyz(z, x);
    [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]]
}

/// Płaski pasek (szew, zamek) od p1 do p2, leżący na ścianie o normalnej `normalna`
fn pasek(nazwa: &str, rola: &'static str, p1: V, p2: V, szer: f32, grub: f32, normalna: V) -> Kawalek {
    let kierunek = odejmij(p2, p1);
    Kawalek {
        obrot: z_osi(kierunek, normalna),
        ..k(nazwa, rola, [dlugosc(kierunek), szer, grub], razy(dodaj(p1, p2), 0.5))
    }
    .bez_cienia()
}

/// Okrągły szew (walec) od p1 do p2
fn nitka(nazwa: &str, p1: V, p2: V, srednica: f32, normalna: V) -> Kawalek {
    let kierunek = odejmij(p2, p1);
    Kawalek {
        obrot: z_osi(kierunek, normalna),
        ..k(nazwa, "Szew", [dlugosc(kierunek), srednica, srednica], razy(dodaj(p1, p2), 0.5))
    }
    .ks(Ksztalt::Walec)
    .bez_cienia()
}

/// Guzik: płaski walec, którego oś (X) patrzy w stronę `normalna`
fn guzik(nazwa: &str, poz: V, normalna: V, srednica: f32) -> Kawalek {
    let pomocnicza = if normalna[1].abs() > 0.9 { [1.0, 0.0, 0.0] } else { [0.0, 1.0, 0.0] };
    Kawalek {
        obrot: z_osi(normalna, krzyz(normalna, pomocnicza)),
        ..k(nazwa, "Guzik", [0.035, srednica, srednica], poz)
    }
    .ks(Ksztalt::Walec)
    .bez_cienia()
}

// ------------------------------------------------------------------
//  Wygląd ról (te same wartości domyślne co w Ustawieniach)
// ------------------------------------------------------------------

fn wyglad(rola: &str) -> (Color3uint8, u32) {
    // Enum.Material: Fabric 1312, SmoothPlastic 272, Metal 1088, Leather 2309, Rubber 2311
    match rola {
        "Panel" => (Color3uint8::new(161, 123, 80), 1312),
        "Kieszen" => (Color3uint8::new(166, 128, 84), 1312),
        "Rzep" => (Color3uint8::new(164, 126, 83), 1312),
        "Szew" => (Color3uint8::new(120, 90, 58), 1312),
        "Guzik" => (Color3uint8::new(96, 74, 50), 272),
        "Zamek" => (Color3uint8::new(58, 50, 42), 1088),
        "Buty" => (Color3uint8::new(30, 30, 32), 2309),
        "Podeszwa" => (Color3uint8::new(46, 46, 48), 2311),
        _ => (Color3uint8::new(176, 136, 90), 1312),
    }
}

const CZCIONKA_NAPISU: &str = "rbxasset://fonts/families/RobotoCondensed.json";

fn napis_gui(sciana: u32, tekst: &str) -> InstanceBuilder {
    InstanceBuilder::new("SurfaceGui")
        .with_name("Napis")
        .with_property("Face", Enum::from_u32(sciana))
        .with_property("SizingMode", Enum::from_u32(1))
        .with_property("PixelsPerStud", 400.0f32)
        .with_property("LightInfluence", 1.0f32)
        .with_child(
            InstanceBuilder::new("TextLabel")
                .with_name("Tekst")
                .with_property("Size", UDim2::new(UDim::new(1.0, 0), UDim::new(1.0, 0)))
                .with_property("BackgroundTransparency", 1.0f32)
                .with_property("Text", tekst)
                .with_property("TextScaled", true)
                .with_property("TextWrapped", true)
                .with_property("LineHeight", 0.92f32)
                .with_property("TextColor3", Color3::new(0.094, 0.094, 0.094))
                .with_property(
                    "FontFace",
                    Font::new(CZCIONKA_NAPISU, FontWeight::Bold, FontStyle::Normal),
                ),
        )
}

fn tekst_napisu(klucz: &str) -> &'static str {
    match klucz {
        "Czapka" => "OSP",
        _ => "OCHOTNICZA\nSTRAŻ POŻARNA",
    }
}

fn macierz3(m: M) -> Matrix3 {
    Matrix3::new(
        Vector3::new(m[0][0], m[0][1], m[0][2]),
        Vector3::new(m[1][0], m[1][1], m[1][2]),
        Vector3::new(m[2][0], m[2][1], m[2][2]),
    )
}

fn zbuduj_kawalek(kaw: &Kawalek, srodek: V) -> InstanceBuilder {
    let (kolor, material) = wyglad(kaw.rola);
    let p = dodaj(srodek, kaw.poz);
    let mut atrybuty = Attributes::new().with("Rola", kaw.rola);
    if let Some((_, klucz)) = kaw.napis {
        atrybuty = atrybuty.with("Napis", klucz);
    }
    let mut czesc = InstanceBuilder::new("Part")
        .with_name(kaw.nazwa.as_str())
        .with_property("Size", Vector3::new(kaw.rozmiar[0], kaw.rozmiar[1], kaw.rozmiar[2]))
        .with_property("CFrame", CFrame::new(Vector3::new(p[0], p[1], p[2]), macierz3(kaw.obrot)))
        .with_property("Color", kolor)
        .with_property("Material", Enum::from_u32(material))
        .with_property("Anchored", true)
        .with_property("CanCollide", false)
        .with_property("CanTouch", false)
        .with_property("CanQuery", false)
        .with_property("Massless", true)
        .with_property("CastShadow", kaw.cien)
        .with_property("TopSurface", Enum::from_u32(0))
        .with_property("BottomSurface", Enum::from_u32(0))
        .with_property("Attributes", atrybuty);
    match kaw.ksztalt {
        Ksztalt::Walec => czesc = czesc.with_property("Shape", Enum::from_u32(2)),
        Ksztalt::Elipsoida => {
            czesc = czesc.with_child(
                InstanceBuilder::new("SpecialMesh")
                    .with_name("Ksztalt")
                    .with_property("MeshType", Enum::from_u32(3)),
            )
        }
        Ksztalt::Blok => {}
    }
    if let Some((sciana, klucz)) = kaw.napis {
        if kaw.rola == "Napis" {
            czesc = czesc.with_property("Transparency", 1.0f32);
        }
        czesc = czesc.with_child(napis_gui(sciana, tekst_napisu(klucz)));
    }
    czesc
}

/// Grupa części przypiętych do jednej części ciała R6
fn grupa(nazwa: &str, srodek: V, rozmiar: V, kawalki: &[Kawalek]) -> InstanceBuilder {
    let mut model = InstanceBuilder::new("Model").with_name(nazwa).with_child(
        InstanceBuilder::new("Part")
            .with_name("Srodek")
            .with_property("Size", Vector3::new(rozmiar[0], rozmiar[1], rozmiar[2]))
            .with_property("CFrame", CFrame::new(Vector3::new(srodek[0], srodek[1], srodek[2]), Matrix3::identity()))
            .with_property("Transparency", 1.0f32)
            .with_property("Anchored", true)
            .with_property("CanCollide", false)
            .with_property("CanTouch", false)
            .with_property("CanQuery", false),
    );
    for kaw in kawalki {
        model = model.with_child(zbuduj_kawalek(kaw, srodek));
    }
    model
}

// ------------------------------------------------------------------
//  KURTKA
// ------------------------------------------------------------------

const PRZOD: V = [0.0, 0.0, -1.0];
const TYL: V = [0.0, 0.0, 1.0];

fn kurtka_tulow() -> Vec<Kawalek> {
    let zp = -0.57; // przednia ściana korpusu kurtki
    let zt = 0.57; // tylna ściana
    let mut w = vec![
        k("Korpus", "Tkanina", [2.14, 2.08, 1.14], [0.0, -0.03, 0.0]),
        k("Dol", "Tkanina", [2.18, 0.12, 1.18], [0.0, -1.03, 0.0]),
        guzik("GuzikKolnierza", [0.17, 1.08, -0.725], PRZOD, 0.09),
        // Listwa zapięcia przez całą długość
        k("Listwa", "Tkanina", [0.22, 2.0, 0.03], [0.0, -0.04, zp - 0.015]),
        k("SzewListwyL", "Szew", [0.02, 2.0, 0.01], [-0.11, -0.04, zp - 0.032]).bez_cienia(),
        k("SzewListwyP", "Szew", [0.02, 2.0, 0.01], [0.11, -0.04, zp - 0.032]).bez_cienia(),
        guzik("GuzikListwy", [0.0, 0.86, zp - 0.045], PRZOD, 0.09),
        guzik("GuzikListwy2", [0.0, 0.2, zp - 0.045], PRZOD, 0.08),
        guzik("GuzikListwy3", [0.0, -0.46, zp - 0.045], PRZOD, 0.08),
        // Karczek (szwy w kształcie V od ramion)
        pasek("KarczekL", "Szew", [-1.06, 0.74, zp - 0.006], [-0.11, 0.52, zp - 0.006], 0.03, 0.012, PRZOD),
        pasek("KarczekP", "Szew", [1.06, 0.74, zp - 0.006], [0.11, 0.52, zp - 0.006], 0.03, 0.012, PRZOD),
        // Rzepy na naszywki pod karczkiem
        k("RzepL", "Rzep", [0.5, 0.16, 0.03], [-0.64, 0.52, zp - 0.015]).obr(0.0, 0.0, -13.0),
        k("RzepP", "Rzep", [0.5, 0.16, 0.03], [0.64, 0.52, zp - 0.015]).obr(0.0, 0.0, 13.0),
        // Napis na piersi (lewa pierś postaci)
        k("NapisPrzod", "Napis", [0.68, 0.22, 0.01], [-0.6, 0.29, zp - 0.006]).napis(5, "Przod"),
        // Mała kieszeń przy listwie z klapką
        k("KieszenSrodek", "Kieszen", [0.24, 0.26, 0.04], [0.25, 0.33, zp - 0.02]),
        k("KlapkaSrodek", "Tkanina", [0.27, 0.1, 0.06], [0.25, 0.43, zp - 0.03]),
        // Panele boczne (ciemniejszy materiał), z przodu i z tyłu
        k("PanelBokL", "Panel", [0.13, 1.2, 0.012], [-1.0, -0.45, zp - 0.006]).bez_cienia(),
        k("PanelBokP", "Panel", [0.13, 1.2, 0.012], [1.0, -0.45, zp - 0.006]).bez_cienia(),
        k("PanelBokTylL", "Panel", [0.13, 1.2, 0.012], [-1.0, -0.45, zt + 0.006]).bez_cienia(),
        k("PanelBokTylP", "Panel", [0.13, 1.2, 0.012], [1.0, -0.45, zt + 0.006]).bez_cienia(),
        // Plecy: karczek, duży napis, szwy
        k("KarczekTyl", "Szew", [2.12, 0.03, 0.012], [0.0, 0.62, zt + 0.006]).bez_cienia(),
        k("NapisTyl", "Napis", [1.72, 0.52, 0.01], [0.0, 0.2, zt + 0.006]).napis(2, "Tyl"),
        k("SzewTylL", "Szew", [0.03, 0.9, 0.012], [-0.6, -0.55, zt + 0.006]).bez_cienia(),
        k("SzewTylP", "Szew", [0.03, 0.9, 0.012], [0.6, -0.55, zt + 0.006]).bez_cienia(),
    ];
    // Wysoki kołnierz-stójka: ośmiokąt wokół szyi, z przodu rozcięty
    let promien = 0.675f32;
    let bok_osmiokata = 2.0 * promien * 22.5f32.to_radians().tan() + 0.02;
    for n in 1..8 {
        let kat = n as f32 * 45.0;
        let (sk, ck) = kat.to_radians().sin_cos();
        let (wys, y) = if n == 1 || n == 7 { (0.36, 1.05) } else { (0.4, 1.07) };
        w.push(
            k(&format!("Kolnierz{n}"), "Tkanina", [bok_osmiokata, wys, 0.07], [promien * sk, y, -promien * ck])
                .obr(0.0, -kat, 0.0),
        );
    }
    for (strona, x) in [("L", -0.165f32), ("P", 0.165)] {
        w.push(k(&format!("KolnierzPrzod{strona}"), "Tkanina", [0.23, 0.34, 0.07], [x, 1.04, -promien]));
    }
    // Kieszenie piersiowe z klapkami, guzikami i zakładką
    for (strona, x) in [("L", -0.6f32), ("P", 0.6)] {
        w.push(k(&format!("Kieszen{strona}"), "Kieszen", [0.5, 0.48, 0.045], [x, -0.18, zp - 0.0225]));
        w.push(k(&format!("Klapka{strona}"), "Tkanina", [0.54, 0.16, 0.07], [x, 0.08, zp - 0.035]));
        w.push(guzik(&format!("GuzikKieszeni{strona}"), [x, 0.04, zp - 0.085], PRZOD, 0.08));
        w.push(k(&format!("Zakladka{strona}"), "Szew", [0.025, 0.36, 0.01], [x, -0.22, zp - 0.05]).bez_cienia());
        // Dolne kieszenie techniczne na zamek
        let xz = x * 1.03;
        w.push(k(&format!("ZamekDol{strona}"), "Zamek", [0.025, 0.36, 0.012], [xz, -0.72, zp - 0.006]).bez_cienia());
        w.push(k(&format!("SuwakDol{strona}"), "Zamek", [0.05, 0.08, 0.025], [xz, -0.53, zp - 0.014]).bez_cienia());
    }
    w
}

fn kurtka_rekaw(s: f32) -> Vec<Kawalek> {
    // s = -1 lewa ręka (zewnętrzna strona to -X), +1 prawa
    let zew = s * 0.55; // zewnętrzna ściana rękawa
    let bok = [s, 0.0, 0.0];
    vec![
        k("Rekaw", "Tkanina", [1.1, 1.78, 1.1], [0.0, 0.12, 0.0]),
        k("Mankiet", "Tkanina", [1.14, 0.16, 1.14], [0.0, -0.7, 0.0]),
        k("PatkaMankietu", "Rzep", [0.03, 0.12, 0.34], [s * 0.585, -0.7, 0.14]).bez_cienia(),
        k("SzewRamienia", "Szew", [0.012, 0.03, 1.1], [zew + s * 0.006, 0.9, 0.0]).bez_cienia(),
        // Kieszeń na rękawie: zamek z przodu, rzep na naszywkę
        k("KieszenRekawa", "Kieszen", [0.03, 0.62, 0.8], [zew + s * 0.015, 0.47, 0.0]),
        k("RzepRekawa", "Rzep", [0.02, 0.36, 0.48], [zew + s * 0.04, 0.6, 0.12]).bez_cienia(),
        pasek("ZamekRekawa", "Zamek", [zew + s * 0.034, 0.74, -0.3], [zew + s * 0.034, 0.2, -0.3], 0.025, 0.012, bok),
        k("SuwakRekawa", "Zamek", [0.025, 0.08, 0.05], [zew + s * 0.045, 0.73, -0.3]).bez_cienia(),
        // Wzmocnienie na łokciu
        k("Lokiec", "Panel", [0.86, 0.56, 0.03], [0.0, -0.08, 0.565]),
    ]
}

// ------------------------------------------------------------------
//  SPODNIE (z butami)
// ------------------------------------------------------------------

fn spodnie_pas() -> Vec<Kawalek> {
    let mut w = vec![
        k("Pas", "Tkanina", [2.06, 0.2, 1.06], [0.0, -0.9, 0.0]),
        guzik("GuzikPasa", [0.0, -0.9, -0.55], PRZOD, 0.08),
    ];
    for (i, x) in [-0.88f32, -0.46, 0.46, 0.88].into_iter().enumerate() {
        w.push(k(&format!("Szlufka{}", i + 1), "Tkanina", [0.07, 0.2, 0.02], [x, -0.9, -0.54]));
    }
    for (i, x) in [-0.45f32, 0.0, 0.45].into_iter().enumerate() {
        w.push(k(&format!("SzlufkaTyl{}", i + 1), "Tkanina", [0.07, 0.2, 0.02], [x, -0.9, 0.54]));
    }
    w
}

fn spodnie_nogawka(s: f32) -> Vec<Kawalek> {
    // s = -1 lewa noga, +1 prawa. Nogawki stykają się w środku (x = 0 tułowia).
    let zew = s * 0.54; // zewnętrzna ściana nogawki
    let bok = [s, 0.0, 0.0];
    let zp = -0.54;
    let zt = 0.54;
    vec![
        k("Nogawka", "Tkanina", [1.04, 1.76, 1.08], [s * 0.02, 0.12, 0.0]),
        k("Mankiet", "Tkanina", [1.06, 0.1, 1.12], [s * 0.03, -0.71, 0.0]),
        k("Patka", "Panel", [0.03, 0.08, 0.3], [s * 0.575, -0.7, 0.12]).bez_cienia(),
        k("But", "Buty", [1.02, 0.3, 1.12], [s * 0.01, -0.85, -0.04]),
        k("Podeszwa", "Podeszwa", [1.04, 0.07, 1.16], [s * 0.01, -0.965, -0.04]),
        // Duża kieszeń cargo na udzie
        k("KieszenUda", "Kieszen", [0.05, 0.56, 0.64], [zew + s * 0.025, 0.22, 0.02]),
        k("KlapkaUda", "Tkanina", [0.07, 0.18, 0.68], [zew + s * 0.035, 0.5, 0.02]),
        k("ZakladkaUda", "Szew", [0.012, 0.4, 0.03], [zew + s * 0.056, 0.18, 0.02]).bez_cienia(),
        guzik("GuzikUda", [zew + s * 0.075, 0.46, 0.02], bok, 0.09),
        // Kieszeń na wysokości kolana / łydki
        k("KieszenLydki", "Kieszen", [0.04, 0.34, 0.46], [zew + s * 0.02, -0.3, 0.08]),
        k("KlapkaLydki", "Tkanina", [0.06, 0.12, 0.5], [zew + s * 0.03, -0.14, 0.08]),
        // Wzmocnienie kolana ze szwami
        k("Kolano", "Panel", [0.9, 0.46, 0.025], [s * 0.02, -0.02, zp - 0.0125]),
        k("SzewKolanaGora", "Szew", [0.9, 0.022, 0.01], [s * 0.02, 0.21, zp - 0.027]).bez_cienia(),
        k("SzewKolanaDol", "Szew", [0.9, 0.022, 0.01], [s * 0.02, -0.25, zp - 0.027]).bez_cienia(),
        // Ukośna kieszeń z przodu
        pasek("KieszenPrzod", "Szew", [s * 0.5, 0.9, zp - 0.006], [s * 0.28, 0.6, zp - 0.006], 0.025, 0.012, PRZOD),
        // Tylna kieszeń z klapką
        k("KieszenTylna", "Kieszen", [0.6, 0.42, 0.04], [s * 0.02, 0.5, zt + 0.02]),
        k("KlapkaTylna", "Tkanina", [0.64, 0.15, 0.06], [s * 0.02, 0.74, zt + 0.03]),
        guzik("GuzikTylny", [s * 0.02, 0.71, zt + 0.075], TYL, 0.08),
    ]
}

// ------------------------------------------------------------------
//  CZAPKA
// ------------------------------------------------------------------

fn czapka() -> Vec<Kawalek> {
    // Korona to elipsoida; dolna połowa chowa się w głowie
    let c: V = [0.0, 0.24, 0.0];
    let (a, b, g) = (0.74f32, 0.54f32, 0.75f32);
    let mut w = vec![
        k("Korona", "Tkanina", [2.0 * a, 2.0 * b, 2.0 * g], c).ks(Ksztalt::Elipsoida),
        k("Daszek", "Tkanina", [1.28, 0.07, 1.5], [0.0, 0.25, -0.5])
            .obr(-6.0, 0.0, 0.0)
            .ks(Ksztalt::Elipsoida),
        k("Guzik", "Guzik", [0.17, 0.08, 0.17], [0.0, c[1] + b - 0.005, c[2]]).ks(Ksztalt::Elipsoida).bez_cienia(),
        // Emblemat OSP na rzepie z przodu
        k("Emblemat", "Rzep", [0.44, 0.26, 0.035], [0.0, 0.5, -0.645])
            .obr(37.0, 0.0, 0.0)
            .bez_cienia()
            .napis(5, "Czapka"),
        // Regulacja z tyłu
        k("Regulacja", "Panel", [0.36, 0.07, 0.03], [0.0, 0.3, 0.755]).bez_cienia(),
        k("Klamra", "Zamek", [0.08, 0.09, 0.04], [0.1, 0.3, 0.765]).bez_cienia(),
    ];
    // Szwy paneli: od guzika w dół po powierzchni korony
    let punkt = |teta: f32, fi: f32| -> V {
        let (st, ct) = teta.to_radians().sin_cos();
        let (sf, cf) = fi.to_radians().sin_cos();
        let skala = 1.006;
        [c[0] + a * st * sf * skala, c[1] + b * ct * skala, c[2] - g * st * cf * skala]
    };
    for fi in [60.0f32, 120.0, 180.0, 240.0, 300.0] {
        let katy = [6.0f32, 32.0, 57.0, 82.0];
        for (n, para) in katy.windows(2).enumerate() {
            let (p1, p2) = (punkt(para[0], fi), punkt(para[1], fi));
            let srodek = razy(dodaj(p1, p2), 0.5);
            let normalna = jednostkowy(odejmij(srodek, c));
            w.push(nitka(&format!("Szew{}_{}", fi as i32, n + 1), p1, p2, 0.024, normalna));
        }
    }
    w
}

// ------------------------------------------------------------------
//  Wzorce i przykłady
// ------------------------------------------------------------------

fn konczyna(nazwa: &str) -> (V, V) {
    let t = TULOW;
    match nazwa {
        "Head" => ([t[0], t[1] + 1.5, t[2]], [2.0, 1.0, 1.0]),
        "Left Arm" => ([t[0] - 1.5, t[1], t[2]], [1.0, 2.0, 1.0]),
        "Right Arm" => ([t[0] + 1.5, t[1], t[2]], [1.0, 2.0, 1.0]),
        "Left Leg" => ([t[0] - 0.5, t[1] - 2.0, t[2]], [1.0, 2.0, 1.0]),
        "Right Leg" => ([t[0] + 0.5, t[1] - 2.0, t[2]], [1.0, 2.0, 1.0]),
        _ => (t, [2.0, 2.0, 1.0]),
    }
}

fn element(nazwa: &str, grupy: Vec<(&str, Vec<Kawalek>)>) -> InstanceBuilder {
    let mut model = InstanceBuilder::new("Model").with_name(nazwa);
    for (konczyna_nazwa, kawalki) in grupy {
        let (srodek, rozmiar) = konczyna(konczyna_nazwa);
        model = model.with_child(grupa(konczyna_nazwa, srodek, rozmiar, &kawalki));
    }
    model
}

/// Folder "MundurOSPModele" do ServerStorage
pub fn modele() -> InstanceBuilder {
    InstanceBuilder::new("Folder")
        .with_name("MundurOSPModele")
        .with_child(element(
            "Kurtka",
            vec![
                ("Torso", kurtka_tulow()),
                ("Left Arm", kurtka_rekaw(-1.0)),
                ("Right Arm", kurtka_rekaw(1.0)),
            ],
        ))
        .with_child(element(
            "Spodnie",
            vec![
                ("Torso", spodnie_pas()),
                ("Left Leg", spodnie_nogawka(-1.0)),
                ("Right Leg", spodnie_nogawka(1.0)),
            ],
        ))
        .with_child(element("Czapka", vec![("Head", czapka())]))
}

fn blok(nazwa: &str, rozmiar: V, poz: V, kolor: (u8, u8, u8), material: u32) -> InstanceBuilder {
    InstanceBuilder::new("Part")
        .with_name(nazwa)
        .with_property("Size", Vector3::new(rozmiar[0], rozmiar[1], rozmiar[2]))
        .with_property("CFrame", Variant::CFrame(CFrame::new(Vector3::new(poz[0], poz[1], poz[2]), Matrix3::identity())))
        .with_property("Color", Color3uint8::new(kolor.0, kolor.1, kolor.2))
        .with_property("Material", Enum::from_u32(material))
        .with_property("Anchored", true)
        .with_property("TopSurface", Enum::from_u32(0))
        .with_property("BottomSurface", Enum::from_u32(0))
}

/// Przykład do Workspace: szafka z mundurem (Tag SzafkaMundurOSP) i manekin (Tag ManekinMundurOSP).
/// Szafka stoi przodem do -Z.
pub fn przyklad(ox: f32, oz: f32) -> InstanceBuilder {
    let metal = (120, 126, 136);
    let ciemny = (70, 74, 82);
    let szafka = InstanceBuilder::new("Model")
        .with_name("SzafkaMundurOSP")
        .with_property("Tags", rbx_dom_weak::types::Tags::from(vec!["SzafkaMundurOSP".to_string()]))
        .with_child(blok("Korpus", [3.2, 6.4, 1.8], [ox, 3.2, oz], metal, 1088))
        .with_child(blok("Drzwi", [1.5, 6.0, 0.08], [ox - 0.78, 3.2, oz - 0.92], (132, 138, 148), 1088))
        .with_child(blok("Drzwi2", [1.5, 6.0, 0.08], [ox + 0.78, 3.2, oz - 0.92], (132, 138, 148), 1088))
        .with_child(blok("Uchwyt", [0.1, 0.7, 0.12], [ox - 0.12, 3.3, oz - 1.0], ciemny, 1088))
        .with_child(blok("Uchwyt2", [0.1, 0.7, 0.12], [ox + 0.12, 3.3, oz - 1.0], ciemny, 1088))
        .with_child(
            blok("Tabliczka", [1.2, 0.36, 0.04], [ox + 0.78, 5.6, oz - 0.97], (200, 40, 45), 272).with_child(
                InstanceBuilder::new("SurfaceGui")
                    .with_name("Napis")
                    .with_property("Face", Enum::from_u32(5))
                    .with_property("SizingMode", Enum::from_u32(1))
                    .with_property("PixelsPerStud", 100.0f32)
                    .with_child(
                        InstanceBuilder::new("TextLabel")
                            .with_name("Tekst")
                            .with_property("Size", UDim2::new(UDim::new(1.0, 0), UDim::new(1.0, 0)))
                            .with_property("BackgroundTransparency", 1.0f32)
                            .with_property("Text", "MUNDUR OSP")
                            .with_property("TextScaled", true)
                            .with_property("TextColor3", Color3::new(1.0, 1.0, 1.0))
                            .with_property(
                                "FontFace",
                                Font::new(CZCIONKA_NAPISU, FontWeight::Bold, FontStyle::Normal),
                            ),
                    ),
            ),
        );
    let manekin = blok("ManekinMundurOSP", [2.6, 0.4, 2.6], [ox + 5.0, 0.2, oz], ciemny, 1088)
        .with_property("Tags", rbx_dom_weak::types::Tags::from(vec!["ManekinMundurOSP".to_string()]));
    InstanceBuilder::new("Model")
        .with_name("PrzykladMunduruOSP")
        .with_child(szafka)
        .with_child(manekin)
}
