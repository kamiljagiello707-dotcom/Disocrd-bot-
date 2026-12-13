--[[
	MUNDUR OSP (R6)  |  USTAWIENIA
	Czyta je serwer i gracz, więc NIE wpisuj tu nic tajnego.

	Mundur to prawdziwe części 3D (kieszenie, klapki, kołnierz, guziki),
	przyspawane do Torso / rąk / nóg / głowy postaci R6, więc ruszają się
	razem z animacjami. Modele leżą w ServerStorage > MundurOSPModele
	i można je poprawiać w Studio (przesuwać kieszenie, zmieniać rozmiary).

	SZAFKA:  dowolna część albo Model z Tagiem  SzafkaMundurOSP
	         (Properties > Tags > +). Skrypt sam doda przycisk E.
	MANEKIN: część (np. podest) z Tagiem  ManekinMundurOSP  - stanie na niej
	         manekin R6 w pełnym mundurze. Atrybut "Elementy" (np. "Kurtka,Czapka")
	         wybiera, co ma na sobie (domyślnie wszystko).
]]

local Ustawienia = {}

-- ============================================================
--  KOLORY (Rola części w modelu -> kolor)
--  Zmień tu, a cały mundur się przemaluje (np. granat dla PSP).
-- ============================================================

Ustawienia.Kolory = {
	Tkanina = Color3.fromRGB(176, 136, 90), -- główny kolor (piaskowy / coyote)
	Kieszen = Color3.fromRGB(166, 128, 84), -- kieszenie (odrobinę ciemniejsze)
	Panel = Color3.fromRGB(161, 123, 80), -- boki kurtki, łokcie, kolana
	Rzep = Color3.fromRGB(164, 126, 83), -- rzepy na naszywki
	Szew = Color3.fromRGB(120, 90, 58), -- szwy
	Guzik = Color3.fromRGB(96, 74, 50),
	Zamek = Color3.fromRGB(58, 50, 42), -- zamki, klamra
	Buty = Color3.fromRGB(30, 30, 32),
	Podeszwa = Color3.fromRGB(46, 46, 48),
	Napis = Color3.fromRGB(24, 24, 24), -- kolor liter
}

-- ============================================================
--  NAPISY (\n = nowa linia)
-- ============================================================

Ustawienia.Napisy = {
	Przod = "OCHOTNICZA\nSTRAŻ POŻARNA", -- na piersi
	Tyl = "OCHOTNICZA\nSTRAŻ POŻARNA", -- na plecach
	Czapka = "OSP", -- emblemat na czapce
}

-- ============================================================
--  KTO MOŻE ZAŁOŻYĆ MUNDUR
--  Puste listy = każdy. Ranga to atrybut "Ranga" gracza (np. z systemu ekwipunku).
-- ============================================================

Ustawienia.Dostep = {
	Rangi = {}, -- np. { "OSP", "PSP", "Kierownik PSP" }
	Druzyny = {}, -- nazwy drużyn (Team), np. { "OSP" }
}
-- Zdejmij mundur, gdy gracz straci rangę / drużynę z listy wyżej
Ustawienia.ZdejmijPoUtracieDostepu = true

-- ============================================================
--  ZACHOWANIE
-- ============================================================

-- Po śmierci / respawnie gracz dostaje z powrotem to, co miał na sobie
Ustawienia.ZachowajPoSmierci = true

-- Kurtka chowa koszulkę (Shirt) gracza, żeby dłonie miały kolor skóry
Ustawienia.ChowajKoszulke = true

-- Czapka chowa inne czapki gracza (akcesoria na HatAttachment)
Ustawienia.ChowajCzapki = true
-- Czapka chowa też włosy (akcesoria na HairAttachment)
Ustawienia.ChowajWlosy = false

-- ============================================================
--  SZAFKA
-- ============================================================

Ustawienia.NazwaSzafki = "Szafka z mundurem"
Ustawienia.TekstPrzycisku = "Otwórz szafkę"
Ustawienia.ZasiegSzafki = 12 -- w studach: jak daleko od szafki działa panel

-- Kolor akcentu w panelu
Ustawienia.KolorAkcentu = Color3.fromRGB(225, 38, 45)

-- Opisy w panelu (nazwy elementów muszą zostać: Kurtka, Spodnie, Czapka)
Ustawienia.Opisy = {
	Kurtka = "Kołnierz, kieszenie, napis OSP",
	Spodnie = "Kieszenie cargo, pas, buty",
	Czapka = "Daszek, emblemat OSP",
}

-- Kolor skóry manekina
Ustawienia.KolorSkoryManekina = Color3.fromRGB(234, 190, 160)

return Ustawienia
