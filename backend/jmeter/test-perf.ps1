param([string]$Mode = "base")

$urls = @{
    hotels = "http://localhost:5001/api/admin/listings/hotels?minprice=0&maxprice=500"
    flights = "http://localhost:5001/api/admin/listings/flights?minprice=0&maxprice=500"  
    cars = "http://localhost:5001/api/traveler/cars/search?location=CA&minprice=0&maxprice=1000"
}

# Set config based on mode
switch ($Mode) {
    "base" { 
        $cfg = '{"cacheEnabled":false,"kafkaEnabled":false}'
        Write-Output "=== B (BASE) - No Cache ==="
    }
    "cache" { 
        $cfg = '{"cacheEnabled":true,"kafkaEnabled":false}'
        Write-Output "=== B+S (BASE + CACHE) ==="
    }
    "kafka" { 
        $cfg = '{"cacheEnabled":true,"kafkaEnabled":true}'
        Write-Output "=== B+S+K (CACHE + KAFKA) ==="
    }
    "optimized" { 
        $cfg = '{"cacheEnabled":true,"kafkaEnabled":true}'
        Write-Output "=== B+S+K+O (OPTIMIZED) ==="
    }
}

try {
    Invoke-RestMethod -Uri "http://localhost:5001/api/perf-config" -Method POST -Body $cfg -ContentType "application/json" | Out-Null
} catch {}

Start-Sleep 1

foreach ($key in $urls.Keys) {
    $times = @()
    for ($i = 0; $i -lt 30; $i++) {
        $sw = [System.Diagnostics.Stopwatch]::StartNew()
        try {
            $null = Invoke-WebRequest -Uri $urls[$key] -UseBasicParsing -TimeoutSec 30
        } catch {}
        $sw.Stop()
        $times += $sw.ElapsedMilliseconds
    }
    $avg = [math]::Round(($times | Measure-Object -Average).Average, 1)
    $min = ($times | Measure-Object -Minimum).Minimum
    $max = ($times | Measure-Object -Maximum).Maximum
    Write-Output "$key : Avg=${avg}ms Min=${min}ms Max=${max}ms"
}

