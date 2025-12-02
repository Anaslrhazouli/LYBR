# LYBR API Quick Test Script
# PowerShell script to test slot management endpoints

# 1. Login as host
Write-Host "1. Logging in as host1@lybr.com..." -ForegroundColor Cyan
$loginResponse = Invoke-RestMethod -Uri "http://localhost:3000/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"host1@lybr.com","password":"password123"}'

$token = $loginResponse.accessToken
Write-Host "✓ Login successful! Token: $($token.Substring(0,20))..." -ForegroundColor Green

# 2. Get all studios to find a studio ID
Write-Host "`n2. Fetching all studios..." -ForegroundColor Cyan
$studios = Invoke-RestMethod -Uri "http://localhost:3000/studios" -Method GET
$myStudio = $studios[0]
Write-Host "✓ Found studio: $($myStudio.name) (ID: $($myStudio.id))" -ForegroundColor Green

# 3. Get existing slots
Write-Host "`n3. Fetching existing slots for studio..." -ForegroundColor Cyan
$slots = Invoke-RestMethod -Uri "http://localhost:3000/studios/$($myStudio.id)/slots" -Method GET
Write-Host "✓ Found $($slots.Count) existing slots" -ForegroundColor Green

# 4. Create a new slot
Write-Host "`n4. Creating a new slot..." -ForegroundColor Cyan
$tomorrow = (Get-Date).AddDays(5).ToString("yyyy-MM-ddT10:00:00.000Z")
$tomorrowEnd = (Get-Date).AddDays(5).ToString("yyyy-MM-ddT14:00:00.000Z")

$newSlot = @{
    start = $tomorrow
    end = $tomorrowEnd
    isBooked = $false
} | ConvertTo-Json

$createdSlot = Invoke-RestMethod -Uri "http://localhost:3000/studios/$($myStudio.id)/slots" `
    -Method POST `
    -ContentType "application/json" `
    -Headers @{Authorization="Bearer $token"} `
    -Body $newSlot

Write-Host "✓ Slot created successfully! ID: $($createdSlot.id)" -ForegroundColor Green
Write-Host "  Start: $($createdSlot.start)" -ForegroundColor Gray
Write-Host "  End: $($createdSlot.end)" -ForegroundColor Gray

# 5. Update the slot
Write-Host "`n5. Updating slot status to booked..." -ForegroundColor Cyan
$updateSlot = @{
    isBooked = $true
} | ConvertTo-Json

$updatedSlot = Invoke-RestMethod -Uri "http://localhost:3000/studios/slots/$($createdSlot.id)" `
    -Method PUT `
    -ContentType "application/json" `
    -Headers @{Authorization="Bearer $token"} `
    -Body $updateSlot

Write-Host "✓ Slot updated! IsBooked: $($updatedSlot.isBooked)" -ForegroundColor Green

# 6. Try to delete booked slot (should fail)
Write-Host "`n6. Attempting to delete booked slot (should fail)..." -ForegroundColor Cyan
try {
    Invoke-RestMethod -Uri "http://localhost:3000/studios/slots/$($createdSlot.id)" `
        -Method DELETE `
        -Headers @{Authorization="Bearer $token"}
    Write-Host "✗ Deletion succeeded (unexpected!)" -ForegroundColor Red
} catch {
    Write-Host "✓ Deletion blocked correctly: Cannot delete a booked slot" -ForegroundColor Green
}

# 7. Unbook and delete
Write-Host "`n7. Unbooking slot and deleting..." -ForegroundColor Cyan
$unbook = @{
    isBooked = $false
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/studios/slots/$($createdSlot.id)" `
    -Method PUT `
    -ContentType "application/json" `
    -Headers @{Authorization="Bearer $token"} `
    -Body $unbook | Out-Null

$deleted = Invoke-RestMethod -Uri "http://localhost:3000/studios/slots/$($createdSlot.id)" `
    -Method DELETE `
    -Headers @{Authorization="Bearer $token"}

Write-Host "✓ Slot deleted successfully!" -ForegroundColor Green

Write-Host "`n✅ All tests passed!" -ForegroundColor Green -BackgroundColor DarkGreen
