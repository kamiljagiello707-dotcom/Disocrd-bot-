--[[
	MUNDUR OSP (R6)  |  KLIENT
	Panel szafki: kurtka, spodnie i czapka osobno albo cały mundur naraz.
	Otwiera się po kliknięciu E przy szafce (serwer wysyła "Otworz").
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local StarterGui = game:GetService("StarterGui")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local gracz = Players.LocalPlayer
local folderWspolny = ReplicatedStorage:WaitForChild("MundurOSP")
local Ustawienia = require(folderWspolny:WaitForChild("Ustawienia"))
local zdarzenie = folderWspolny:WaitForChild("Zdarzenie")

local CZCIONKA = "rbxasset://fonts/families/GothamSSm.json"
local AKCENT = Ustawienia.KolorAkcentu or Color3.fromRGB(225, 38, 45)
local TLO = Color3.fromRGB(17, 17, 20)
local TEKST = Color3.fromRGB(240, 240, 244)
local SZARY = Color3.fromRGB(150, 150, 160)
local ELEMENTY = { "Kurtka", "Spodnie", "Czapka" }
local PREFIKS = "MundurOSP_"

local function nowy(klasa, wlasciwosci, rodzic)
	local obiekt = Instance.new(klasa)
	for nazwa, wartosc in wlasciwosci do
		obiekt[nazwa] = wartosc
	end
	obiekt.Parent = rodzic
	return obiekt
end

local function zaokraglij(obiekt, promien)
	nowy("UICorner", { CornerRadius = UDim.new(0, promien) }, obiekt)
end

local function tekst(rodzic, wlasciwosci)
	local etykieta = nowy("TextLabel", {
		BackgroundTransparency = 1,
		TextColor3 = TEKST,
		TextXAlignment = Enum.TextXAlignment.Left,
		FontFace = Font.new(CZCIONKA, Enum.FontWeight.Medium),
		TextSize = 14,
	}, rodzic)
	for nazwa, wartosc in wlasciwosci do
		etykieta[nazwa] = wartosc
	end
	return etykieta
end

-- Ikony liniowe z ramek (28x28)
local function obrys(rodzic, kolor, x, y, w, h, promien)
	local ramka = nowy("Frame", {
		BackgroundTransparency = 1,
		Position = UDim2.fromOffset(x, y),
		Size = UDim2.fromOffset(w, h),
	}, rodzic)
	nowy("UIStroke", { Color = kolor, Thickness = 2 }, ramka)
	if promien then
		zaokraglij(ramka, promien)
	end
	return ramka
end

local function pelna(rodzic, kolor, x, y, w, h, promien, obrot)
	local ramka = nowy("Frame", {
		BackgroundColor3 = kolor,
		BorderSizePixel = 0,
		Position = UDim2.fromOffset(x, y),
		Size = UDim2.fromOffset(w, h),
		Rotation = obrot or 0,
	}, rodzic)
	if promien then
		zaokraglij(ramka, promien)
	end
	return ramka
end

local IKONY = {
	Kurtka = function(k, c)
		obrys(k, c, 8, 6, 12, 19, 2)
		obrys(k, c, 2, 8, 5, 13, 2)
		obrys(k, c, 21, 8, 5, 13, 2)
		pelna(k, c, 13, 6, 2, 19)
	end,
	Spodnie = function(k, c)
		pelna(k, c, 6, 3, 16, 4, 1)
		obrys(k, c, 6, 8, 7, 18, 2)
		obrys(k, c, 15, 8, 7, 18, 2)
	end,
	Czapka = function(k, c)
		obrys(k, c, 4, 8, 18, 13, 7)
		pelna(k, c, 16, 19, 11, 3, 1)
		pelna(k, c, 12, 5, 3, 3, 2)
	end,
}

-- ------------------------------------------------------------
--  Panel
-- ------------------------------------------------------------

local ekran = nowy("ScreenGui", {
	Name = "MundurOSP",
	ResetOnSpawn = false,
	IgnoreGuiInset = true,
	DisplayOrder = 30,
	Enabled = false,
	ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
}, gracz:WaitForChild("PlayerGui"))

local SZEROKOSC, WYSOKOSC = 380, 390

local karta = nowy("CanvasGroup", {
	AnchorPoint = Vector2.new(0.5, 0.5),
	Position = UDim2.fromScale(0.5, 0.5),
	Size = UDim2.fromOffset(SZEROKOSC, WYSOKOSC),
	BackgroundColor3 = TLO,
	BackgroundTransparency = 0.04,
	GroupTransparency = 1,
}, ekran)
zaokraglij(karta, 18)
nowy("UIStroke", { Color = Color3.new(1, 1, 1), Transparency = 0.88, Thickness = 1 }, karta)
local skala = nowy("UIScale", { Scale = 1 }, karta)

-- Nagłówek
local znak = pelna(karta, AKCENT, 20, 20, 44, 44, 12)
tekst(znak, {
	Size = UDim2.fromScale(1, 1),
	Text = "OSP",
	TextXAlignment = Enum.TextXAlignment.Center,
	TextColor3 = Color3.new(1, 1, 1),
	TextSize = 14,
	FontFace = Font.new(CZCIONKA, Enum.FontWeight.Heavy),
})
tekst(karta, {
	Position = UDim2.fromOffset(76, 22),
	Size = UDim2.new(1, -130, 0, 22),
	Text = Ustawienia.NazwaSzafki or "Szafka z mundurem",
	TextSize = 18,
	FontFace = Font.new(CZCIONKA, Enum.FontWeight.Bold),
	TextTruncate = Enum.TextTruncate.AtEnd,
})
tekst(karta, {
	Position = UDim2.fromOffset(76, 44),
	Size = UDim2.new(1, -130, 0, 18),
	Text = "Wybierz, co chcesz założyć",
	TextColor3 = SZARY,
	TextSize = 13,
})
local zamknij = nowy("TextButton", {
	AnchorPoint = Vector2.new(1, 0),
	Position = UDim2.new(1, -16, 0, 18),
	Size = UDim2.fromOffset(34, 34),
	BackgroundColor3 = Color3.new(1, 1, 1),
	BackgroundTransparency = 0.94,
	AutoButtonColor = false,
	Text = "×",
	TextColor3 = TEKST,
	TextSize = 22,
	FontFace = Font.new(CZCIONKA, Enum.FontWeight.Medium),
}, karta)
zaokraglij(zamknij, 10)

-- Wiersze elementów
local wiersze = {}

local function wiersz(nazwa, numer)
	local przycisk = nowy("TextButton", {
		Name = nazwa,
		Position = UDim2.fromOffset(16, 82 + (numer - 1) * 70),
		Size = UDim2.new(1, -32, 0, 62),
		BackgroundColor3 = Color3.new(1, 1, 1),
		BackgroundTransparency = 0.96,
		AutoButtonColor = false,
		Text = "",
	}, karta)
	zaokraglij(przycisk, 14)
	local obramowanie = nowy("UIStroke", {
		Color = AKCENT,
		Transparency = 1,
		Thickness = 1,
		ApplyStrokeMode = Enum.ApplyStrokeMode.Border,
	}, przycisk)
	local kafelek = pelna(przycisk, Color3.new(1, 1, 1), 12, 12, 38, 38, 11)
	kafelek.BackgroundTransparency = 0.93
	local ikona = nowy("Frame", {
		BackgroundTransparency = 1,
		Position = UDim2.fromOffset(5, 5),
		Size = UDim2.fromOffset(28, 28),
	}, kafelek)
	tekst(przycisk, {
		Position = UDim2.fromOffset(62, 12),
		Size = UDim2.new(1, -140, 0, 20),
		Text = nazwa,
		TextSize = 15,
		FontFace = Font.new(CZCIONKA, Enum.FontWeight.Bold),
	})
	tekst(przycisk, {
		Position = UDim2.fromOffset(62, 32),
		Size = UDim2.new(1, -140, 0, 16),
		Text = (Ustawienia.Opisy and Ustawienia.Opisy[nazwa]) or "",
		TextColor3 = SZARY,
		TextSize = 12,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	local tor = pelna(przycisk, Color3.new(1, 1, 1), 0, 0, 46, 26, 13)
	tor.AnchorPoint = Vector2.new(1, 0.5)
	tor.Position = UDim2.new(1, -14, 0.5, 0)
	local galka = pelna(tor, Color3.new(1, 1, 1), 3, 3, 20, 20, 10)
	wiersze[nazwa] = {
		Przycisk = przycisk,
		Obramowanie = obramowanie,
		Ikona = ikona,
		Tor = tor,
		Galka = galka,
		Stan = nil,
	}
	przycisk.MouseEnter:Connect(function()
		TweenService:Create(przycisk, TweenInfo.new(0.15), { BackgroundTransparency = 0.93 }):Play()
	end)
	przycisk.MouseLeave:Connect(function()
		TweenService:Create(przycisk, TweenInfo.new(0.15), { BackgroundTransparency = 0.96 }):Play()
	end)
	return przycisk
end

for numer, nazwa in ELEMENTY do
	wiersz(nazwa, numer)
end

local function przyciskDolny(napis, x, akcent)
	local przycisk = nowy("TextButton", {
		Position = UDim2.new(x, x == 0 and 16 or 6, 0, 300),
		Size = UDim2.new(0.5, -22, 0, 44),
		BackgroundColor3 = akcent and AKCENT or Color3.new(1, 1, 1),
		BackgroundTransparency = akcent and 0 or 0.92,
		AutoButtonColor = false,
		Text = napis,
		TextColor3 = Color3.new(1, 1, 1),
		TextSize = 14,
		FontFace = Font.new(CZCIONKA, Enum.FontWeight.Bold),
	}, karta)
	zaokraglij(przycisk, 12)
	local bazowa = przycisk.BackgroundTransparency
	przycisk.MouseEnter:Connect(function()
		TweenService:Create(przycisk, TweenInfo.new(0.15), { BackgroundTransparency = akcent and 0.12 or 0.86 }):Play()
	end)
	przycisk.MouseLeave:Connect(function()
		TweenService:Create(przycisk, TweenInfo.new(0.15), { BackgroundTransparency = bazowa }):Play()
	end)
	return przycisk
end

local wszystko = przyciskDolny("Załóż cały mundur", 0, true)
local nic = przyciskDolny("Zdejmij wszystko", 0.5, false)

local status = tekst(karta, {
	Position = UDim2.fromOffset(20, 352),
	Size = UDim2.new(1, -40, 0, 18),
	Text = "",
	TextColor3 = SZARY,
	TextSize = 12,
	TextXAlignment = Enum.TextXAlignment.Center,
})

-- ------------------------------------------------------------
--  Stan
-- ------------------------------------------------------------

local KOLORY_STATUSU = {
	sukces = Color3.fromRGB(95, 215, 135),
	blad = Color3.fromRGB(240, 80, 65),
	ostrzezenie = Color3.fromRGB(245, 165, 70),
	info = SZARY,
}

local function odswiez(natychmiast)
	for nazwa, w in wiersze do
		local zalozone = gracz:GetAttribute(PREFIKS .. nazwa) == true
		if w.Stan == zalozone then
			continue
		end
		w.Stan = zalozone
		local czas = natychmiast and 0 or 0.18
		TweenService:Create(w.Tor, TweenInfo.new(czas), {
			BackgroundColor3 = zalozone and AKCENT or Color3.new(1, 1, 1),
			BackgroundTransparency = zalozone and 0 or 0.84,
		}):Play()
		TweenService:Create(w.Galka, TweenInfo.new(czas, Enum.EasingStyle.Quad), {
			Position = UDim2.fromOffset(zalozone and 23 or 3, 3),
		}):Play()
		TweenService:Create(w.Obramowanie, TweenInfo.new(czas), { Transparency = zalozone and 0.55 or 1 }):Play()
		w.Ikona:ClearAllChildren()
		IKONY[nazwa](w.Ikona, zalozone and AKCENT or SZARY)
	end
end

for _, nazwa in ELEMENTY do
	gracz:GetAttributeChangedSignal(PREFIKS .. nazwa):Connect(function()
		odswiez(false)
	end)
end

local otwarty = false
local szafka = nil
local ostatniKlik = 0

local function zamknijPanel()
	if not otwarty then
		return
	end
	otwarty = false
	zamknij.Modal = false
	TweenService:Create(karta, TweenInfo.new(0.16), { GroupTransparency = 1 }):Play()
	TweenService:Create(skala, TweenInfo.new(0.16), { Scale = skala.Scale * 0.96 }):Play()
	task.delay(0.17, function()
		if not otwarty then
			ekran.Enabled = false
		end
	end)
end

local function dopasujSkale()
	local kamera = workspace.CurrentCamera
	local rozmiar = kamera and kamera.ViewportSize or Vector2.new(1280, 720)
	return math.clamp(math.min(rozmiar.X / (SZEROKOSC + 32), rozmiar.Y / (WYSOKOSC + 32)), 0.6, 1)
end

local function otworzPanel(czesc)
	szafka = czesc
	status.Text = ""
	odswiez(true)
	if otwarty then
		return
	end
	otwarty = true
	ekran.Enabled = true
	zamknij.Modal = true
	local docelowa = dopasujSkale()
	skala.Scale = docelowa * 0.94
	TweenService:Create(karta, TweenInfo.new(0.2), { GroupTransparency = 0 }):Play()
	TweenService:Create(skala, TweenInfo.new(0.25, Enum.EasingStyle.Back), { Scale = docelowa }):Play()
end

local function wyslij(akcja, nazwa)
	if os.clock() - ostatniKlik < 0.35 then
		return
	end
	ostatniKlik = os.clock()
	zdarzenie:FireServer(akcja, nazwa)
end

for nazwa, w in wiersze do
	w.Przycisk.Activated:Connect(function()
		wyslij("Przelacz", nazwa)
	end)
end
wszystko.Activated:Connect(function()
	wyslij("ZalozWszystko")
end)
nic.Activated:Connect(function()
	wyslij("ZdejmijWszystko")
end)
zamknij.Activated:Connect(zamknijPanel)

UserInputService.InputBegan:Connect(function(wejscie)
	if otwarty and wejscie.KeyCode == Enum.KeyCode.ButtonB then
		zamknijPanel()
	end
end)

zdarzenie.OnClientEvent:Connect(function(rodzaj, a, b, c)
	if rodzaj == "Otworz" then
		otworzPanel(a)
	elseif rodzaj == "Komunikat" then
		if otwarty then
			status.Text = tostring(a)
			status.TextColor3 = KOLORY_STATUSU[b] or SZARY
		elseif not c then
			pcall(function()
				StarterGui:SetCore("SendNotification", { Title = "Mundur OSP", Text = tostring(a), Duration = 4 })
			end)
		end
	end
end)

-- Zamknięcie po odejściu od szafki albo śmierci
task.spawn(function()
	while true do
		task.wait(0.3)
		if otwarty then
			local postac = gracz.Character
			local korzen = postac and postac:FindFirstChild("HumanoidRootPart")
			local humanoid = postac and postac:FindFirstChildOfClass("Humanoid")
			local daleko = not korzen
				or not szafka
				or not szafka:IsDescendantOf(workspace)
				or (szafka.Position - korzen.Position).Magnitude > (Ustawienia.ZasiegSzafki or 12)
			if daleko or not humanoid or humanoid.Health <= 0 then
				zamknijPanel()
			end
		end
	end
end)
