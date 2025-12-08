# Simple Performance Test
Write-Host "`n=== KAYAK PERFORMANCE TEST ===" -ForegroundColor Cyan
Write-Host "Testing 50 requests per endpoint`n"

$baseUrl = "http://localhost:5001"

function Test-Endpoint {
    param([string]$Path, [int]$Count = 50)
    $times = @()
    for ($i = 1; $i -le $Count; $i++) {
        $start = Get-Date
        try {
            Invoke-WebRequest -Uri "$baseUrl$Path" -UseBasicParsing -TimeoutSec 10 | Out-Null
            $times += ((Get-Date) - $start).TotalMilliseconds
        } catch {
            Write-Host "Error on request $i" -ForegroundColor Red
        }
    }
    if ($times.Count -gt 0) {
        $sorted = $times | Sort-Object
        $avg = [math]::Round(($times | Measure-Object -Average).Average, 1)
        $min = [math]::Round($sorted[0], 1)
        $max = [math]::Round($sorted[-1], 1)
        $p90 = [math]::Round($sorted[[math]::Floor($times.Count * 0.9)], 1)
        return @{Avg=$avg; Min=$min; Max=$max; P90=$p90; Count=$times.Count}
    }
    return $null
}

Write-Host "Testing /health..." -ForegroundColor Yellow
$health = Test-Endpoint -Path "/health"
Write-Host "  Avg: $($health.Avg)ms | P90: $($health.P90)ms | Min: $($health.Min)ms | Max: $($health.Max)ms" -ForegroundColor Green

Write-Host "`nTesting /api/flights..." -ForegroundColor Yellow
$flights = Test-Endpoint -Path "/api/flights"
if ($flights) {
    Write-Host "  Avg: $($flights.Avg)ms | P90: $($flights.P90)ms | Min: $($flights.Min)ms | Max: $($flights.Max)ms" -ForegroundColor Green
} else {
    Write-Host "  Endpoint not available" -ForegroundColor Red
}

Write-Host "`nTesting /api/hotels..." -ForegroundColor Yellow
$hotels = Test-Endpoint -Path "/api/hotels"
if ($hotels) {
    Write-Host "  Avg: $($hotels.Avg)ms | P90: $($hotels.P90)ms | Min: $($hotels.Min)ms | Max: $($hotels.Max)ms" -ForegroundColor Green
} else {
    Write-Host "  Endpoint not available" -ForegroundColor Red
}

Write-Host "`nTesting /api/cars..." -ForegroundColor Yellow
$cars = Test-Endpoint -Path "/api/cars"
if ($cars) {
    Write-Host "  Avg: $($cars.Avg)ms | P90: $($cars.P90)ms | Min: $($cars.Min)ms | Max: $($cars.Max)ms" -ForegroundColor Green
} else {
    Write-Host "  Endpoint not available" -ForegroundColor Red
}

Write-Host "`n=== SUMMARY ===" -ForegroundColor Cyan
Write-Host "Endpoint`t`tAvg(ms)`tP90(ms)`tMin(ms)`tMax(ms)"
Write-Host "--------`t`t------`t------`t------`t------"
if ($health) { Write-Host "/health`t`t`t$($health.Avg)`t$($health.P90)`t$($health.Min)`t$($health.Max)" }
if ($flights) { Write-Host "/api/flights`t`t$($flights.Avg)`t$($flights.P90)`t$($flights.Min)`t$($flights.Max)" }
if ($hotels) { Write-Host "/api/hotels`t`t$($hotels.Avg)`t$($hotels.P90)`t$($hotels.Min)`t$($hotels.Max)" }
if ($cars) { Write-Host "/api/cars`t`t$($cars.Avg)`t$($cars.P90)`t$($cars.Min)`t$($cars.Max)" }

# Save results to CSV
$csvData = @"
Endpoint,Samples,Avg_ms,P90_ms,Min_ms,Max_ms
/health,$($health.Count),$($health.Avg),$($health.P90),$($health.Min),$($health.Max)
"@
if ($flights) { $csvData += "`n/api/flights,$($flights.Count),$($flights.Avg),$($flights.P90),$($flights.Min),$($flights.Max)" }
if ($hotels) { $csvData += "`n/api/hotels,$($hotels.Count),$($hotels.Avg),$($hotels.P90),$($hotels.Min),$($hotels.Max)" }
if ($cars) { $csvData += "`n/api/cars,$($cars.Count),$($cars.Avg),$($cars.P90),$($cars.Min),$($cars.Max)" }
$csvData | Out-File -FilePath "performance-results.csv" -Encoding UTF8

Write-Host "`nResults saved to: performance-results.csv" -ForegroundColor Cyan

