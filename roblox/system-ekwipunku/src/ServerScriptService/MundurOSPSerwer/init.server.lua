--[[
	MUNDUR OSP (R6)  |  SERWER
	- szafki (Tag SzafkaMundurOSP): przycisk E otwiera panel zakładania munduru
	- manekiny (Tag ManekinMundurOSP): manekin R6 w mundurze
	- przywracanie munduru po respawnie
	API dla innych skryptów: require(script.Mundur) (opis w module).
]]

local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local ProximityPromptService = game:GetService("ProximityPromptService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local folderWspolny = ReplicatedStorage:WaitForChild("MundurOSP")
local Ustawienia = require(folderWspolny:WaitForChild("Ustawienia"))
local Mundur = require(script:WaitForChild("Mundur"))

local TAG_SZAFKA = "SzafkaMundurOSP"
local TAG_MANEKIN = "ManekinMundurOSP"

local stare = folderWspolny:FindFirstChild("Zdarzenie")
if stare then
	stare:Destroy()
end
local zdarzenie = Instance.new("RemoteEvent")
zdarzenie.Name = "Zdarzenie"
zdarzenie.Parent = folderWspolny

Mundur.Start()

-- ------------------------------------------------------------
--  Komunikaty (System Powiadomień, jeśli jest w grze)
-- ------------------------------------------------------------

local Powiadomienia
do
	local modul = ReplicatedStorage:FindFirstChild("Powiadomienia")
	if modul and modul:IsA("ModuleScript") then
		local ok, wynik = pcall(require, modul)
		if ok and type(wynik) == "table" and wynik.Wyslij then
			Powiadomienia = wynik
		end
	end
end

local function komunikat(gracz, tekst, typ)
	local gdzieIndziej = false
	if Powiadomienia then
		gdzieIndziej = pcall(Powiadomienia.Wyslij, gracz, {
			Tytul = "Mundur OSP",
			Tekst = tekst,
			Typ = typ or "info",
			Ikona = "osoba",
		})
	end
	zdarzenie:FireClient(gracz, "Komunikat", tekst, typ or "info", gdzieIndziej)
end

-- ------------------------------------------------------------
--  Szafki
-- ------------------------------------------------------------

local function czescSzafki(obiekt)
	if obiekt:IsA("BasePart") then
		return obiekt
	end
	if obiekt:IsA("Model") then
		return obiekt.PrimaryPart or obiekt:FindFirstChildWhichIsA("BasePart", true)
	end
	return nil
end

local function przygotujSzafke(obiekt)
	local czesc = czescSzafki(obiekt)
	if not czesc then
		return
	end
	for _, potomek in obiekt:GetDescendants() do
		if potomek:IsA("ProximityPrompt") and potomek:GetAttribute(TAG_SZAFKA) then
			return
		end
	end
	local zapytanie = Instance.new("ProximityPrompt")
	zapytanie.Name = "SzafkaMundur"
	zapytanie.ActionText = Ustawienia.TekstPrzycisku
	zapytanie.ObjectText = Ustawienia.NazwaSzafki
	zapytanie.HoldDuration = 0.25
	zapytanie.MaxActivationDistance = 8
	zapytanie.RequiresLineOfSight = false
	zapytanie:SetAttribute(TAG_SZAFKA, true)
	zapytanie.Parent = czesc
end

local function przySzafce(gracz)
	local postac = gracz.Character
	local korzen = postac and postac:FindFirstChild("HumanoidRootPart")
	if not korzen then
		return false
	end
	local zasieg = (Ustawienia.ZasiegSzafki or 12) + 4
	for _, obiekt in CollectionService:GetTagged(TAG_SZAFKA) do
		local czesc = czescSzafki(obiekt)
		if czesc and czesc:IsDescendantOf(workspace) and (czesc.Position - korzen.Position).Magnitude <= zasieg then
			return true
		end
	end
	return false
end

for _, obiekt in CollectionService:GetTagged(TAG_SZAFKA) do
	przygotujSzafke(obiekt)
end
CollectionService:GetInstanceAddedSignal(TAG_SZAFKA):Connect(przygotujSzafke)

ProximityPromptService.PromptTriggered:Connect(function(zapytanie, gracz)
	if not zapytanie:GetAttribute(TAG_SZAFKA) then
		return
	end
	if not Mundur.MaDostep(gracz) then
		komunikat(gracz, "Ta szafka jest tylko dla członków OSP.", "blad")
		return
	end
	zdarzenie:FireClient(gracz, "Otworz", zapytanie.Parent)
end)

-- Akcje z panelu
local ostatnio = {}

zdarzenie.OnServerEvent:Connect(function(gracz, akcja, nazwa)
	if typeof(akcja) ~= "string" then
		return
	end
	local teraz = os.clock()
	if ostatnio[gracz] and teraz - ostatnio[gracz] < 0.3 then
		return
	end
	ostatnio[gracz] = teraz
	if not przySzafce(gracz) then
		komunikat(gracz, "Podejdź bliżej szafki.", "ostrzezenie")
		return
	end
	if not Mundur.MaDostep(gracz) then
		komunikat(gracz, "Ta szafka jest tylko dla członków OSP.", "blad")
		return
	end

	if akcja == "Przelacz" then
		if typeof(nazwa) ~= "string" or not table.find(Mundur.Elementy, nazwa) then
			return
		end
		local ok, zalozone, blad = Mundur.Przelacz(gracz, nazwa)
		if not ok then
			komunikat(gracz, blad or "Nie udało się założyć munduru.", "blad")
		elseif zalozone then
			komunikat(gracz, ("Założono: %s."):format(nazwa), "sukces")
		else
			komunikat(gracz, ("Zdjęto: %s."):format(nazwa), "info")
		end
	elseif akcja == "ZalozWszystko" then
		local ok, blad = Mundur.Zaloz(gracz)
		if ok then
			komunikat(gracz, "Założono cały mundur.", "sukces")
		else
			komunikat(gracz, blad or "Nie udało się założyć munduru.", "blad")
		end
	elseif akcja == "ZdejmijWszystko" then
		Mundur.Zdejmij(gracz)
		komunikat(gracz, "Zdjęto mundur.", "info")
	end
end)

Players.PlayerRemoving:Connect(function(gracz)
	ostatnio[gracz] = nil
end)

-- ------------------------------------------------------------
--  Manekiny
-- ------------------------------------------------------------

local function postawManekina(punkt)
	if not punkt:IsA("BasePart") or punkt:GetAttribute("ManekinPostawiony") then
		return
	end
	punkt:SetAttribute("ManekinPostawiony", true)

	local opis = Instance.new("HumanoidDescription")
	local skora = Ustawienia.KolorSkoryManekina or Color3.fromRGB(234, 190, 160)
	opis.HeadColor = skora
	opis.LeftArmColor = skora
	opis.RightArmColor = skora
	opis.TorsoColor = Color3.fromRGB(90, 90, 96)
	opis.LeftLegColor = Color3.fromRGB(60, 60, 66)
	opis.RightLegColor = Color3.fromRGB(60, 60, 66)
	local ok, model = pcall(function()
		return Players:CreateHumanoidModelFromDescription(opis, Enum.HumanoidRigType.R6)
	end)
	if not ok or not model then
		warn("[MundurOSP] Nie udało się stworzyć manekina: " .. tostring(model))
		return
	end
	model.Name = "ManekinOSP"
	local humanoid = model:FindFirstChildOfClass("Humanoid")
	local korzen = model:FindFirstChild("HumanoidRootPart")
	if not humanoid or not korzen then
		model:Destroy()
		return
	end
	humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
	humanoid.HealthDisplayType = Enum.HumanoidHealthDisplayType.AlwaysOff
	korzen.Anchored = true

	-- Stopy na górze podestu, przodem tam, gdzie patrzy podest
	local gora = (punkt.CFrame * CFrame.new(0, punkt.Size.Y / 2, 0)).Position
	local przod = punkt.CFrame.LookVector * Vector3.new(1, 0, 1)
	if przod.Magnitude < 0.01 then
		przod = Vector3.new(0, 0, -1)
	end
	model:PivotTo(CFrame.lookAt(gora, gora + przod.Unit))
	local srodek, rozmiar = model:GetBoundingBox()
	model:PivotTo(model:GetPivot() + Vector3.new(0, gora.Y - (srodek.Position.Y - rozmiar.Y / 2), 0))

	local elementy = punkt:GetAttribute("Elementy")
	for _, element in Mundur.Elementy do
		if typeof(elementy) ~= "string" or string.find(elementy, element, 1, true) then
			Mundur.ZalozNaPostac(model, element)
		end
	end
	model.Parent = punkt.Parent or workspace
end

for _, punkt in CollectionService:GetTagged(TAG_MANEKIN) do
	task.spawn(postawManekina, punkt)
end
CollectionService:GetInstanceAddedSignal(TAG_MANEKIN):Connect(postawManekina)
