--[[
	MUNDUR OSP (R6)  |  API serwera

	local Mundur = require(game.ServerScriptService.MundurOSPSerwer.Mundur)

	Mundur.Zaloz(gracz, "Kurtka")      -- "Kurtka" / "Spodnie" / "Czapka", nil = cały mundur
	Mundur.Zdejmij(gracz, "Czapka")    -- nil = wszystko
	Mundur.Przelacz(gracz, "Spodnie")  -- załóż albo zdejmij
	Mundur.MaNaSobie(gracz, "Kurtka")  -- true / false
	Mundur.ZalozNaPostac(model, "Kurtka")   -- np. na manekina albo NPC (R6)
	Mundur.ZdejmijZPostaci(model, "Kurtka")

	Każda część modelu jest klonowana i przyspawana (Weld) do części ciała
	o nazwie swojej grupy ("Torso", "Left Arm", ...) z tym samym położeniem
	względem niej, co część "Srodek" we wzorcu.
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")

local Ustawienia = require(ReplicatedStorage:WaitForChild("MundurOSP"):WaitForChild("Ustawienia"))

local Mundur = {}

Mundur.Elementy = { "Kurtka", "Spodnie", "Czapka" }

local PREFIKS = "MundurOSP_"
local ATRYBUT_PRZEZROCZYSTOSCI = "MundurOSP_Przezroczystosc"

local noszone = {} -- [gracz] = { Kurtka = true, ... } (do przywrócenia po śmierci)
local straznicy = {} -- [folder] = połączenie ChildAdded

local function poprawnyElement(nazwa)
	return typeof(nazwa) == "string" and table.find(Mundur.Elementy, nazwa) ~= nil
end

-- Kolory i napisy z Ustawień
local function nadajWyglad(czesc)
	local rola = czesc:GetAttribute("Rola")
	local kolor = typeof(rola) == "string" and Ustawienia.Kolory[rola]
	if typeof(kolor) == "Color3" then
		czesc.Color = kolor
	end
	local klucz = czesc:GetAttribute("Napis")
	if typeof(klucz) == "string" then
		for _, etykieta in czesc:GetDescendants() do
			if etykieta:IsA("TextLabel") then
				local tekst = Ustawienia.Napisy[klucz]
				if typeof(tekst) == "string" then
					etykieta.Text = tekst
				end
				if typeof(Ustawienia.Kolory.Napis) == "Color3" then
					etykieta.TextColor3 = Ustawienia.Kolory.Napis
				end
			end
		end
	end
end

-- ------------------------------------------------------------
--  Koszulka i czapki gracza pod mundurem
-- ------------------------------------------------------------

local function schowek(folder)
	local miejsce = folder:FindFirstChild("Schowek")
	if not miejsce then
		miejsce = Instance.new("Folder")
		miejsce.Name = "Schowek"
		miejsce.Parent = folder
	end
	return miejsce
end

local function rodzajAkcesorium(akcesorium)
	local uchwyt = akcesorium:FindFirstChild("Handle")
	if not uchwyt or not uchwyt:IsA("BasePart") then
		return nil
	end
	local zaczep = uchwyt:FindFirstChildWhichIsA("Attachment")
	return uchwyt, zaczep and zaczep.Name
end

local function ukryjAkcesorium(akcesorium)
	if not akcesorium:IsA("Accoutrement") then
		return
	end
	local uchwyt, zaczep = rodzajAkcesorium(akcesorium)
	if not uchwyt then
		return
	end
	local ukryj = (zaczep == "HatAttachment" and Ustawienia.ChowajCzapki)
		or (zaczep == "HairAttachment" and Ustawienia.ChowajWlosy)
	if ukryj and uchwyt:GetAttribute(ATRYBUT_PRZEZROCZYSTOSCI) == nil then
		uchwyt:SetAttribute(ATRYBUT_PRZEZROCZYSTOSCI, uchwyt.Transparency)
		uchwyt.Transparency = 1
	end
end

local function pokazAkcesoria(postac)
	for _, obiekt in postac:GetDescendants() do
		if obiekt:IsA("BasePart") then
			local poprzednia = obiekt:GetAttribute(ATRYBUT_PRZEZROCZYSTOSCI)
			if typeof(poprzednia) == "number" then
				obiekt.Transparency = poprzednia
				obiekt:SetAttribute(ATRYBUT_PRZEZROCZYSTOSCI, nil)
			end
		end
	end
end

-- Pilnuje, żeby koszulka / czapki dodane później (np. po wczytaniu wyglądu) też się schowały
local function pilnuj(postac, folder, nazwa)
	local function sprawdz(obiekt)
		if folder.Parent ~= postac then
			return
		end
		if nazwa == "Kurtka" and obiekt:IsA("Shirt") then
			obiekt.Parent = schowek(folder)
		elseif nazwa == "Czapka" then
			ukryjAkcesorium(obiekt)
		end
	end
	for _, obiekt in postac:GetChildren() do
		sprawdz(obiekt)
	end
	straznicy[folder] = postac.ChildAdded:Connect(function(obiekt)
		task.defer(sprawdz, obiekt)
	end)
end

-- Sprząta po postaciach, które już zniknęły (śmierć, wyjście z gry)
local function posprzataj()
	for folder, polaczenie in straznicy do
		if not folder:IsDescendantOf(game) then
			polaczenie:Disconnect()
			straznicy[folder] = nil
		end
	end
end

local function przestanPilnowac(folder)
	local polaczenie = straznicy[folder]
	if polaczenie then
		polaczenie:Disconnect()
		straznicy[folder] = nil
	end
end

-- ------------------------------------------------------------
--  Zakładanie na dowolną postać R6
-- ------------------------------------------------------------

function Mundur.ZalozNaPostac(postac, nazwa)
	if not poprawnyElement(nazwa) then
		return false, "Nie ma takiego elementu munduru."
	end
	if typeof(postac) ~= "Instance" or not postac:IsA("Model") then
		return false, "To nie jest postać."
	end
	if postac:FindFirstChild(PREFIKS .. nazwa) then
		return true
	end
	local humanoid = postac:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.RigType ~= Enum.HumanoidRigType.R6 then
		return false, "Mundur pasuje tylko na postać R6."
	end
	local wzory = ServerStorage:FindFirstChild("MundurOSPModele")
	local wzor = wzory and wzory:FindFirstChild(nazwa)
	if not wzor then
		warn(("[MundurOSP] Brak modelu %s w ServerStorage > MundurOSPModele."):format(nazwa))
		return false, "Brak modelu munduru na serwerze."
	end

	local folder = Instance.new("Folder")
	folder.Name = PREFIKS .. nazwa
	for _, grupa in wzor:GetChildren() do
		local konczyna = postac:FindFirstChild(grupa.Name)
		local srodek = grupa:FindFirstChild("Srodek")
		if konczyna and konczyna:IsA("BasePart") and srodek and srodek:IsA("BasePart") then
			local odwrotnosc = srodek.CFrame:Inverse()
			for _, wzorCzesci in grupa:GetDescendants() do
				if wzorCzesci:IsA("BasePart") and wzorCzesci ~= srodek then
					local przesuniecie = odwrotnosc * wzorCzesci.CFrame
					local czesc = wzorCzesci:Clone()
					-- Zagnieżdżone części i stare spoiny obsługujemy osobno
					for _, dziecko in czesc:GetDescendants() do
						if dziecko:IsA("BasePart") or dziecko:IsA("JointInstance") or dziecko:IsA("WeldConstraint") then
							dziecko:Destroy()
						end
					end
					czesc.Anchored = false
					czesc.CanCollide = false
					czesc.CanTouch = false
					czesc.CanQuery = false
					czesc.Massless = true
					czesc.CFrame = konczyna.CFrame * przesuniecie
					nadajWyglad(czesc)
					local spaw = Instance.new("Weld")
					spaw.Name = "Spaw"
					spaw.Part0 = konczyna
					spaw.Part1 = czesc
					spaw.C0 = przesuniecie
					spaw.Parent = czesc
					czesc.Parent = folder
				end
			end
		end
	end
	folder.Parent = postac

	if (nazwa == "Kurtka" and Ustawienia.ChowajKoszulke) or nazwa == "Czapka" then
		pilnuj(postac, folder, nazwa)
	end
	return true
end

function Mundur.ZdejmijZPostaci(postac, nazwa)
	if not poprawnyElement(nazwa) or typeof(postac) ~= "Instance" then
		return false
	end
	local folder = postac:FindFirstChild(PREFIKS .. nazwa)
	if not folder then
		return false
	end
	przestanPilnowac(folder)
	local miejsce = folder:FindFirstChild("Schowek")
	if miejsce then
		for _, ubranie in miejsce:GetChildren() do
			ubranie.Parent = postac
		end
	end
	if nazwa == "Czapka" then
		pokazAkcesoria(postac)
	end
	folder:Destroy()
	return true
end

function Mundur.MaNaPostaci(postac, nazwa)
	return typeof(postac) == "Instance" and postac:FindFirstChild(PREFIKS .. tostring(nazwa)) ~= nil
end

-- ------------------------------------------------------------
--  Gracze
-- ------------------------------------------------------------

local function zapamietaj(gracz, nazwa, stan)
	noszone[gracz] = noszone[gracz] or {}
	noszone[gracz][nazwa] = stan or nil
	gracz:SetAttribute(PREFIKS .. nazwa, stan)
end

function Mundur.MaDostep(gracz)
	local dostep = Ustawienia.Dostep or {}
	local rangi, druzyny = dostep.Rangi or {}, dostep.Druzyny or {}
	if #rangi == 0 and #druzyny == 0 then
		return true
	end
	local ranga = gracz:GetAttribute("Ranga")
	if ranga and table.find(rangi, ranga) then
		return true
	end
	return gracz.Team ~= nil and table.find(druzyny, gracz.Team.Name) ~= nil
end

function Mundur.MaNaSobie(gracz, nazwa)
	return Mundur.MaNaPostaci(gracz.Character, nazwa)
end

function Mundur.Zaloz(gracz, nazwa)
	if nazwa == nil then
		local wynik, blad = true, nil
		for _, element in Mundur.Elementy do
			local ok, opis = Mundur.Zaloz(gracz, element)
			if not ok then
				wynik, blad = false, opis
			end
		end
		return wynik, blad
	end
	local postac = gracz.Character
	if not postac then
		return false, "Nie masz jeszcze postaci."
	end
	local ok, blad = Mundur.ZalozNaPostac(postac, nazwa)
	if ok then
		zapamietaj(gracz, nazwa, true)
	end
	return ok, blad
end

function Mundur.Zdejmij(gracz, nazwa)
	if nazwa == nil then
		for _, element in Mundur.Elementy do
			Mundur.Zdejmij(gracz, element)
		end
		return true
	end
	if not poprawnyElement(nazwa) then
		return false
	end
	if gracz.Character then
		Mundur.ZdejmijZPostaci(gracz.Character, nazwa)
	end
	zapamietaj(gracz, nazwa, false)
	return true
end

function Mundur.Przelacz(gracz, nazwa)
	if Mundur.MaNaSobie(gracz, nazwa) then
		Mundur.Zdejmij(gracz, nazwa)
		return true, false
	end
	local ok, blad = Mundur.Zaloz(gracz, nazwa)
	return ok, ok, blad
end

-- Po respawnie: przywróć to, co gracz miał na sobie (po wczytaniu wyglądu)
local function poRespawnie(gracz, postac)
	for _, element in Mundur.Elementy do
		gracz:SetAttribute(PREFIKS .. element, false)
	end
	local lista = noszone[gracz]
	if not Ustawienia.ZachowajPoSmierci or not lista or next(lista) == nil then
		noszone[gracz] = nil
		return
	end
	local poczatek = os.clock()
	while not gracz:HasAppearanceLoaded() and os.clock() - poczatek < 10 do
		task.wait(0.25)
	end
	if gracz.Character ~= postac or not postac.Parent then
		return
	end
	if not Mundur.MaDostep(gracz) then
		noszone[gracz] = nil
		return
	end
	for _, element in Mundur.Elementy do
		if lista[element] and Mundur.ZalozNaPostac(postac, element) then
			gracz:SetAttribute(PREFIKS .. element, true)
		end
	end
end

local function sprawdzDostep(gracz)
	if Ustawienia.ZdejmijPoUtracieDostepu and not Mundur.MaDostep(gracz) then
		for _, element in Mundur.Elementy do
			if Mundur.MaNaSobie(gracz, element) then
				Mundur.Zdejmij(gracz, element)
			end
		end
	end
end

function Mundur.Start()
	local function nowyGracz(gracz)
		gracz.CharacterAdded:Connect(function(postac)
			posprzataj()
			task.spawn(poRespawnie, gracz, postac)
		end)
		gracz:GetAttributeChangedSignal("Ranga"):Connect(function()
			sprawdzDostep(gracz)
		end)
		gracz:GetPropertyChangedSignal("Team"):Connect(function()
			sprawdzDostep(gracz)
		end)
		for _, element in Mundur.Elementy do
			gracz:SetAttribute(PREFIKS .. element, false)
		end
	end
	Players.PlayerAdded:Connect(nowyGracz)
	for _, gracz in Players:GetPlayers() do
		nowyGracz(gracz)
	end
	Players.PlayerRemoving:Connect(function(gracz)
		noszone[gracz] = nil
		task.defer(posprzataj)
	end)
end

return Mundur
