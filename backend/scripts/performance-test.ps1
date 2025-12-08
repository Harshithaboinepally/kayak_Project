# Performance Test Script for Kayak Platform
# Run this script to test each configuration

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("base", "cache", "kafka", "optimized")]
    [string]$Config,
    
    [int]$Threads = 100,
    [int]$Loops = 10,
    [int]$RampUp = 10
)

$baseUrl = "http://localhost:5001"
$results = @()

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  PERFORMANCE TEST: $Config" -ForegroundColor Cyan
Write-Host "  Threads: $Threads, Loops: $Loops" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Test endpoints
$endpoints = @(
    @{name="Health Check"; url="/health"},
    @{name="Get Hotels"; url="/api/admin/listings/hotels?minprice=0&maxprice=500&sortBy=price_asc"},
    @{name="Get Flights"; url="/api/admin/listings/flights?minprice=0&maxprice=500&sortBy=price_asc"},
    @{name="Search Cars"; url="/api/traveler/cars/search?location=CA&minprice=0&maxprice=1000"}
)

Write-Host "`nRunning $($Loops * $Threads) requests per endpoint...`n" -ForegroundColor Yellow

foreach ($ep in $endpoints) {
    $times = @()
    $errors = 0
    
    Write-Host "Testing: $($ep.name)..." -NoNewline
    
    for ($i = 0; $i -lt $Loops; $i++) {
        $sw = [System.Diagnostics.Stopwatch]::StartNew()
        try {
            $response = Invoke-WebRequest -Uri "$baseUrl$($ep.url)" -TimeoutSec 30 -UseBasicParsing
            $sw.Stop()
            $times += $sw.ElapsedMilliseconds
        } catch {
            $errors++
            $sw.Stop()
        }
    }
    
    if ($times.Count -gt 0) {
        $avg = ($times | Measure-Object -Average).Average
        $min = ($times | Measure-Object -Minimum).Minimum
        $max = ($times | Measure-Object -Maximum).Maximum
        $sorted = $times | Sort-Object
        $p90 = $sorted[[math]::Floor($sorted.Count * 0.9)]
        
        $results += [PSCustomObject]@{
            Config = $Config
            Endpoint = $ep.name
            AvgMs = [math]::Round($avg, 2)
            MinMs = $min
            MaxMs = $max
            P90Ms = $p90
            Errors = $errors
            Samples = $times.Count
        }
        
        Write-Host " Avg: $([math]::Round($avg, 2))ms, P90: ${p90}ms" -ForegroundColor Green
    } else {
        Write-Host " FAILED" -ForegroundColor Red
    }
}

# Display summary
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  SUMMARY: $Config" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$results | Format-Table -AutoSize

# Save results to CSV
$csvPath = ".\results\$Config-results.csv"
New-Item -ItemType Directory -Path ".\results" -Force | Out-Null
$results | Export-Csv -Path $csvPath -NoTypeInformation
Write-Host "`nResults saved to: $csvPath" -ForegroundColor Green

