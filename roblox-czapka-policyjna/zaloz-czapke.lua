--[[ CZAPKA POLICYJNA (R6): najpierw zaimportuj czapka-policyjna.fbx, potem wklej CAŁY ten plik w Command Bar i wciśnij Enter. ]]
local OBROC = 0            --[[ czapka siedzi tyłem? wpisz 180 i odpal jeszcze raz ]]
local WYZEJ = 0            --[[ podnieś (np. 0.05) albo opuść (np. -0.05) czapkę ]]
local DLA_KAZDEGO = true   --[[ true = każdy gracz dostaje czapkę po wejściu do gry ]]
local ZDEJMIJ_INNE = true  --[[ true = zdejmuje inne czapki i włosy, żeby nic nie przebijało ]]

local NAZWA = "CzapkaPolicyjna"
local ROZMIAR = Vector3.new(1.3547, 0.8765, 1.3693)
local SRODEK = Vector3.new(-0.0029, 0.1144, -0.0135)

local magazyn = game:GetService("ReplicatedStorage")
local skrypty = game:GetService("ServerScriptService")

--[[ 1. znajdź zaimportowaną czapkę (albo weź tę zrobioną wcześniej) ]]
local siatka, doUsuniecia
for _, o in ipairs(workspace:GetDescendants()) do
	if o:IsA("MeshPart") and string.find(o.Name, NAZWA, 1, true) and not o:FindFirstAncestorOfClass("Accessory") then
		siatka = o:Clone()
		doUsuniecia = o
		if o.Parent:IsA("Model") and string.find(o.Parent.Name, "czapka", 1, true) then doUsuniecia = o.Parent end
		break
	end
end
local stara = magazyn:FindFirstChild(NAZWA)
if not siatka and stara then siatka = stara.Handle:Clone() end

if not siatka then
	warn("Nie widzę czapki! Najpierw zaimportuj czapka-policyjna.fbx (File → Import), a potem odpal to jeszcze raz.")
else
	--[[ 2. zrób z niej czapkę do noszenia ]]
	for _, o in ipairs(siatka:GetChildren()) do
		if not o:IsA("SurfaceAppearance") then o:Destroy() end
	end
	siatka.Name = "Handle"
	siatka.Size = ROZMIAR
	siatka.Anchored = false
	siatka.CanCollide = false
	siatka.CanTouch = false
	siatka.CanQuery = false
	siatka.Massless = true

	local zaczep = Instance.new("Attachment")
	zaczep.Name = "HatAttachment"
	zaczep.CFrame = CFrame.Angles(0, math.rad(OBROC), 0) * CFrame.new(-SRODEK - Vector3.new(0, WYZEJ, 0))
	zaczep.Parent = siatka

	local czapka = Instance.new("Accessory")
	czapka.Name = NAZWA
	czapka.AccessoryType = Enum.AccessoryType.Hat
	siatka.Parent = czapka
	if stara then stara:Destroy() end
	czapka.Parent = magazyn
	if doUsuniecia then doUsuniecia:Destroy() end

	--[[ 3. załóż ją postaciom, które już stoją na mapie ]]
	local ile = 0
	for _, h in ipairs(workspace:GetDescendants()) do
		if h:IsA("Humanoid") and h.Parent:FindFirstChild("Head") then
			local byla = h.Parent:FindFirstChild(NAZWA)
			if byla then byla:Destroy() end
			h:AddAccessory(czapka:Clone())
			ile = ile + 1
		end
	end

	--[[ 4. skrypt, który daje czapkę graczom ]]
	local dawca = skrypty:FindFirstChild("DajCzapke")
	if dawca then dawca:Destroy() end
	if DLA_KAZDEGO then
		dawca = Instance.new("Script")
		dawca.Name = "DajCzapke"
		dawca.Source = [[
local Players = game:GetService("Players")
local czapka = game:GetService("ReplicatedStorage"):WaitForChild("CzapkaPolicyjna")
local ZDEJMIJ_INNE = ]] .. tostring(ZDEJMIJ_INNE) .. [[


local function zaloz(gracz, postac)
	local h = postac:WaitForChild("Humanoid", 10)
	if not h then return end
	if not gracz:HasAppearanceLoaded() then gracz.CharacterAppearanceLoaded:Wait() end
	if ZDEJMIJ_INNE then
		for _, a in ipairs(h:GetAccessories()) do
			if a.AccessoryType == Enum.AccessoryType.Hat or a.AccessoryType == Enum.AccessoryType.Hair then a:Destroy() end
		end
	end
	if postac.Parent and not postac:FindFirstChild(czapka.Name) then h:AddAccessory(czapka:Clone()) end
end

local function nowy(gracz)
	gracz.CharacterAdded:Connect(function(postac) zaloz(gracz, postac) end)
	if gracz.Character then zaloz(gracz, gracz.Character) end
end

Players.PlayerAdded:Connect(nowy)
for _, gracz in ipairs(Players:GetPlayers()) do task.spawn(nowy, gracz) end
]]
		dawca.Parent = skrypty
	end
	print("Gotowe! Czapka jest w ReplicatedStorage, założona na " .. ile .. " postaci na mapie.")
end
