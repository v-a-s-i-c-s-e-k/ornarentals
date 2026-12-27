# Orna Rentals - osszevont backend regresszios ellenorzes
# A script CSAK az orna_rentals_dev fejlesztoi adatbazisban hasznalhato.
# Uj fejlesztoi tesztadatokat hoz letre; nem torol adatbazisrekordokat.
# A teszt novenyt a vegen inaktivva teszi, a feltoltott tesztkepet torli.

$ErrorActionPreference = 'Stop'
$base = 'http://127.0.0.1:8000'
$origin = 'http://127.0.0.1:4200'
$plantId = $null
$imageFile = $null
$admin = $null

function Update-OrnaCsrf($ctx) {
    Invoke-WebRequest "$base/sanctum/csrf-cookie" `
        -WebSession $ctx.Session -Headers $ctx.Headers `
        -UseBasicParsing -ErrorAction Stop | Out-Null

    $cookie = $ctx.Session.Cookies.GetCookies($base) |
        Where-Object { $_.Name -eq 'XSRF-TOKEN' } |
        Select-Object -First 1

    if ($null -eq $cookie) {
        throw 'Nem sikerult CSRF-tokent kerni.'
    }

    $ctx.Headers['X-XSRF-TOKEN'] = [Uri]::UnescapeDataString($cookie.Value)
}

function New-OrnaContext {
    $ctx = @{
        Session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
        Headers = @{
            Accept = 'application/json'
            Origin = $origin
            Referer = "$origin/"
        }
    }
    Update-OrnaCsrf $ctx
    return $ctx
}

function Invoke-Orna($ctx, [string]$method, [string]$path, $data = $null) {
    if ($method -ne 'GET') {
        Update-OrnaCsrf $ctx
    }

    $params = @{
        Uri = "$base$path"
        Method = $method
        WebSession = $ctx.Session
        Headers = $ctx.Headers
        ErrorAction = 'Stop'
    }
    if ($null -ne $data) {
        $json = ConvertTo-Json -InputObject $data -Depth 8 -Compress
        $params.ContentType = 'application/json; charset=utf-8'
        $params.Body = [System.Text.Encoding]::UTF8.GetBytes($json)
    }
    Invoke-RestMethod @params
}

function Assert-Equal($actual, $expected, [string]$description) {
    if ($actual -ne $expected) {
        throw "$description - vart: $expected, kapott: $actual"
    }
    Write-Host "OK - $description"
}

function Assert-HttpError($ctx, [string]$method, [string]$path, $data, [int]$status) {
    try {
        $null = Invoke-Orna $ctx $method $path $data
        throw "A $path vegpont vart HTTP $status helyett sikeres valaszt adott."
    } catch {
        $response = $_.Exception.Response
        if ($null -eq $response -or [int]$response.StatusCode -ne $status) {
            throw
        }
    }
    Write-Host "OK - HTTP $status ($method $path)"
}

function Register-TestCustomer([string]$email, [string]$password) {
    $ctx = New-OrnaContext
    $registered = Invoke-Orna $ctx 'POST' '/api/v1/register' @{
        name = 'Backend regresszios teszt ugyfel'
        email = $email
        password = $password
        password_confirmation = $password
    }
    Assert-Equal $registered.user.role 'customer' 'Az uj felhasznalo ugyfel'
    $loggedIn = Invoke-Orna $ctx 'POST' '/api/v1/login' @{
        email = $email
        password = $password
    }
    Assert-Equal $loggedIn.user.role 'customer' 'Ugyfel bejelentkezes'
    return $ctx
}

function Get-Availability([int]$id, [string]$start, [string]$end) {
    $ctx = New-OrnaContext
    return Invoke-Orna $ctx 'GET' "/api/v1/plants/$id/availability?start_date=$start&end_date=$end"
}

function Upload-OrnaTestImage($ctx, [int]$id, [string]$filePath) {
    if (-not (Get-Command 'curl.exe' -ErrorAction SilentlyContinue)) {
        throw 'A kepefeltoltesi ellenorzeshez curl.exe szukseges.'
    }
    Update-OrnaCsrf $ctx
    $cookies = $ctx.Session.Cookies.GetCookieHeader($base)
    $xsrf = $ctx.Headers['X-XSRF-TOKEN']
    $curlArgs = @(
        '-sS', '--fail', '-X', 'POST', "$base/api/v1/admin/plants/$id/image",
        '-H', 'Accept: application/json',
        '-H', "Origin: $origin", '-H', "Referer: $origin/",
        '-H', "Cookie: $cookies", '-H', "X-XSRF-TOKEN: $xsrf",
        '-F', "image=@$filePath;type=image/png"
    )
    $responseText = & curl.exe @curlArgs
    if ($LASTEXITCODE -ne 0) {
        throw "A kepfeltoltes sikertelen, curl hibakod: $LASTEXITCODE"
    }
    return ($responseText | ConvertFrom-Json)
}

if (-not (Test-Path '.\artisan')) {
    throw 'A scriptet a backend mappabol futtasd, ahol az artisan fajl van.'
}
if (-not (Test-Path '.\.env')) {
    throw 'Hianyzik a backend/.env konfiguracio.'
}
$dbNameLine = Get-Content '.\.env' |
    Where-Object { $_ -match '^\s*DB_DATABASE\s*=' } |
    Select-Object -First 1
if ($dbNameLine -notmatch '^\s*DB_DATABASE\s*=\s*["'']?orna_rentals_dev["'']?\s*$') {
    throw 'Biztonsagi leallitas: a DB_DATABASE nem orna_rentals_dev.'
}

# Ellenorizzuk a vegpont elerhetoseget a tesztadatok letrehozasa elott.
$health = Invoke-RestMethod "$base/api/v1/health" -ErrorAction Stop
Assert-Equal $health.status 'ok' 'Laravel API kapcsolat'

Write-Host ''
Write-Host 'A teszt uj rekordokat letrehoz, de nem torol meglevo adatbazisrekordokat.'
Write-Host 'Adminisztratori bejelentkezes:'
$secret = Read-Host 'admin@orna.test jelszava' -AsSecureString
$adminPassword = ([System.Net.NetworkCredential]::new('', $secret)).Password

try {
    $admin = New-OrnaContext
    $auth = Invoke-Orna $admin 'POST' '/api/v1/login' @{
        email = 'admin@orna.test'
        password = $adminPassword
    }
    Assert-Equal $auth.user.role 'admin' 'Adminisztratori bejelentkezes'

    $categories = @(Invoke-Orna $admin 'GET' '/api/v1/plant-categories')
    if ($categories.Count -lt 1) {
        throw 'Nincs novenykategoria. Elobb hozz letre egyet az admin API-val.'
    }

    $unique = [guid]::NewGuid().ToString('N').Substring(0, 10)
    $newPlant = Invoke-Orna $admin 'POST' '/api/v1/plants' @{
        plant_category_id = [int]$categories[0].id
        name = "Backend teszt noveny $unique"
        description = 'Automatikus fejlesztoi ellenorzes - torles helyett inaktivalva.'
        daily_price = 1800
        stock_quantity = 2
        is_active = $true
    }
    $plantId = [int]$newPlant.id
    Write-Host "OK - Uj izolalt tesztnoveny: $plantId"

    $passwordA = [guid]::NewGuid().ToString('N') + 'A1!'
    $passwordB = [guid]::NewGuid().ToString('N') + 'A1!'
    $customerA = Register-TestCustomer "teszt-a-$unique@orna.test" $passwordA
    $customerB = Register-TestCustomer "teszt-b-$unique@orna.test" $passwordB

    Assert-HttpError $customerA 'GET' '/api/v1/admin/users' $null 403
    Assert-HttpError $customerA 'GET' '/api/v1/staff/rentals' $null 403

    $start1 = (Get-Date).Date.AddDays(40)
    $end1 = $start1.AddDays(2)
    $start2 = $end1
    $end2 = $start2.AddDays(2)
    $middleStart = $start1.AddDays(1)
    $middleEnd = $start1.AddDays(3)

    $s1 = $start1.ToString('yyyy-MM-dd')
    $e1 = $end1.ToString('yyyy-MM-dd')
    $s2 = $start2.ToString('yyyy-MM-dd')
    $e2 = $end2.ToString('yyyy-MM-dd')
    $sm = $middleStart.ToString('yyyy-MM-dd')
    $em = $middleEnd.ToString('yyyy-MM-dd')

    $rentA = Invoke-Orna $customerA 'POST' '/api/v1/rentals' @{
        plant_id = $plantId; quantity = 1; start_date = $s1; end_date = $e1
    }
    Assert-Equal $rentA.status 'requested' 'Elso berles igenyelve'
    Assert-Equal ([decimal]$rentA.total_price) ([decimal]3600) 'Foglalaskori berleti dij'

    $availability = Get-Availability $plantId $s1 $e1
    Assert-Equal ([int]$availability.available_quantity) 2 'A fuggoben levo igeny nem foglal keszletet'

    $rentA = Invoke-Orna $admin 'PATCH' "/api/v1/staff/rentals/$($rentA.id)/approve"
    Assert-Equal $rentA.status 'approved' 'Elso berles jovahagyva'

    $availability = Get-Availability $plantId $s1 $e1
    Assert-Equal ([int]$availability.available_quantity) 1 'Jovahagyas utan csokken a szabad keszlet'

    Assert-HttpError $customerB 'POST' '/api/v1/rentals' @{
        plant_id = $plantId; quantity = 2; start_date = $sm; end_date = $em
    } 422

    $rentB = Invoke-Orna $customerB 'POST' '/api/v1/rentals' @{
        plant_id = $plantId; quantity = 1; start_date = $s2; end_date = $e2
    }
    $rentB = Invoke-Orna $admin 'PATCH' "/api/v1/staff/rentals/$($rentB.id)/approve"
    Assert-Equal $rentB.status 'approved' 'Szomszedos idoszaku berles jovahagyva'

    # Ket nem atfedo, egyenkent 1 db-os berles nem 2 db foglalas a teljes idoszak minden napjara.
    $availability = Get-Availability $plantId $s1 $e2
    Assert-Equal ([int]$availability.available_quantity) 1 'Ket kulon idoszaku foglalas eseten csucs-keszlet'

    $rentC = Invoke-Orna $customerA 'POST' '/api/v1/rentals' @{
        plant_id = $plantId; quantity = 1; start_date = $sm; end_date = $em
    }
    $rentC = Invoke-Orna $admin 'PATCH' "/api/v1/staff/rentals/$($rentC.id)/approve"
    Assert-Equal $rentC.status 'approved' 'Keresztezo, de meg szabad keszletet hasznalo foglalas'

    $availability = Get-Availability $plantId $s1 $e2
    Assert-Equal ([int]$availability.available_quantity) 0 'Egyideju foglalasok elerik a keszletet'

    Assert-HttpError $admin 'PATCH' "/api/v1/plants/$plantId" @{
        stock_quantity = 1
    } 422
    Assert-HttpError $customerA 'PATCH' "/api/v1/rentals/$($rentB.id)/cancel" $null 404

    $cancelled = Invoke-Orna $customerB 'PATCH' "/api/v1/rentals/$($rentB.id)/cancel"
    Assert-Equal $cancelled.status 'cancelled' 'Csak a sajat berles mondhato le'

    $availability = Get-Availability $plantId $s2 $e2
    Assert-Equal ([int]$availability.available_quantity) 1 'Lemondas utan felszabadul a foglalt keszlet'

    $active = Invoke-Orna $admin 'PATCH' "/api/v1/staff/rentals/$($rentC.id)/status" @{
        status = 'active'
    }
    Assert-Equal $active.status 'active' 'Berles aktivalasa'
    $completed = Invoke-Orna $admin 'PATCH' "/api/v1/staff/rentals/$($rentC.id)/status" @{
        status = 'completed'
    }
    Assert-Equal $completed.status 'completed' 'Berles befejezese'
    Assert-HttpError $admin 'PATCH' "/api/v1/staff/rentals/$($rentC.id)/status" @{
        status = 'active'
    } 422

    # Kepfeltoltes es torles: kizarolag a script sajat novenyen.
    $imageFile = Join-Path ([System.IO.Path]::GetTempPath()) "orna-$unique.png"
    $png = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNMmmPGwMDAxMDAwMDAAAAOxgE4A4cUUQAAAABJRU5ErkJggg=='
    [System.IO.File]::WriteAllBytes($imageFile, [Convert]::FromBase64String($png))

    $uploaded = Upload-OrnaTestImage $admin $plantId $imageFile
    if (-not $uploaded.image_path -or -not $uploaded.image_url) {
        throw 'A feltoltott noveny nem ad vissza kepeleresi utat.'
    }
    Write-Host 'OK - Novenykep feltoltese'

    $deleted = Invoke-Orna $admin 'DELETE' "/api/v1/admin/plants/$plantId/image"
    if ($deleted.image_path -ne $null) {
        throw 'A novenykep torles utan meg mindig van image_path.'
    }
    Write-Host 'OK - Novenykep torlese'

    Write-Host ''
    Write-Host 'MINDEN OSSZEVONT BACKENDTESZT SIKERES' -ForegroundColor Green
    Write-Host "Teszt-noveny azonositoja: $plantId (a script inaktivva teszi)"
} finally {
    if ($null -ne $admin -and $null -ne $plantId) {
        try {
            $null = Invoke-Orna $admin 'DELETE' "/api/v1/admin/plants/$plantId/image"
            $null = Invoke-Orna $admin 'PATCH' "/api/v1/plants/$plantId" @{ is_active = $false }
            Write-Host 'A tesztnoveny inaktivalva, a tesztkep eltavolitva.'
        } catch {
            Write-Warning "Automatikus tisztitas nem sikerult a $plantId azonositoju tesztnovenyen. Ellenorizd az admin feluleten!"
        }
    }
    if ($null -ne $imageFile -and (Test-Path $imageFile)) {
        Remove-Item $imageFile -Force
    }
    Remove-Variable adminPassword, secret, passwordA, passwordB -ErrorAction SilentlyContinue
}
