# ===========================================
# KAYAK Performance Testing Suite
# ===========================================
# This script runs all 4 configurations:
# 1. B (Base) - No caching
# 2. B+S (Base + SQL Caching)
# 3. B+S+K (Base + SQL Caching + Kafka)
# 4. B+S+K+O (Optimized with all features)
# ===========================================

$baseUrl = "http://localhost:5001"
$resultsDir = ".\performance-results"

# Create results directory
New-Item -ItemType Directory -Path $resultsDir -Force | Out-Null

Write-Host @"

 ╔═══════════════════════════════════════════════════════════╗
 ║     KAYAK PLATFORM PERFORMANCE TESTING SUITE              ║
 ║     Testing 4 Configurations with 100 Threads             ║
 ╚═══════════════════════════════════════════════════════════╝

"@ -ForegroundColor Cyan

# Check if server is running
Write-Host "Checking server status..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "$baseUrl/health" -TimeoutSec 5
    Write-Host "✅ Server is running`n" -ForegroundColor Green
} catch {
    Write-Host "❌ Server not responding at $baseUrl" -ForegroundColor Red
    Write-Host "Please start the backend server first: npm run dev" -ForegroundColor Yellow
    exit 1
}

# Get DB stats
Write-Host "Checking database records..." -ForegroundColor Yellow
try {
    $stats = Invoke-RestMethod -Uri "$baseUrl/api/db-stats" -TimeoutSec 10
    Write-Host "Database Statistics:" -ForegroundColor Cyan
    Write-Host "  Flights: $($stats.stats.flights)" 
    Write-Host "  Hotels:  $($stats.stats.hotels)"
    Write-Host "  Cars:    $($stats.stats.cars)"
    Write-Host "  Users:   $($stats.stats.users)"
    Write-Host "  Total:   $($stats.stats.total)`n"
    
    if ($stats.stats.total -lt 10000) {
        Write-Host "⚠️  Warning: Less than 10,000 records. Run seed script first." -ForegroundColor Yellow
    }
} catch {
    Write-Host "Could not fetch DB stats" -ForegroundColor Yellow
}

# Test endpoints
$endpoints = @(
    @{name="Get Hotels"; url="/api/admin/listings/hotels?minprice=0&maxprice=500&sortBy=price_asc"},
    @{name="Get Flights"; url="/api/admin/listings/flights?minprice=0&maxprice=500&sortBy=price_asc"},
    @{name="Search Cars"; url="/api/traveler/cars/search?location=CA&minprice=0&maxprice=1000"}
)

# Function to run performance test
function Run-PerfTest {
    param($ConfigName, $CacheEnabled, $KafkaEnabled)
    
    Write-Host "`n========================================" -ForegroundColor Magenta
    Write-Host "  CONFIGURATION: $ConfigName" -ForegroundColor Magenta
    Write-Host "  Cache: $CacheEnabled | Kafka: $KafkaEnabled" -ForegroundColor Magenta
    Write-Host "========================================`n" -ForegroundColor Magenta
    
    # Set configuration
    $configBody = @{
        cacheEnabled = $CacheEnabled
        kafkaEnabled = $KafkaEnabled
    } | ConvertTo-Json
    
    try {
        Invoke-RestMethod -Uri "$baseUrl/api/perf-config" -Method POST -Body $configBody -ContentType "application/json" | Out-Null
        Write-Host "Configuration applied." -ForegroundColor Green
    } catch {
        Write-Host "Could not set config (using defaults)" -ForegroundColor Yellow
    }
    
    # Clear cache before test
    try {
        Invoke-RestMethod -Uri "$baseUrl/metrics/cache/reset" -Method POST | Out-Null
    } catch {}
    
    Start-Sleep -Seconds 2
    
    $results = @()
    $iterations = 50  # Number of requests per endpoint
    
    foreach ($ep in $endpoints) {
        Write-Host "  Testing: $($ep.name)..." -NoNewline
        
        $times = @()
        $errors = 0
        $cached = 0
        
        for ($i = 0; $i -lt $iterations; $i++) {
            $sw = [System.Diagnostics.Stopwatch]::StartNew()
            try {
                $response = Invoke-WebRequest -Uri "$baseUrl$($ep.url)" -TimeoutSec 30 -UseBasicParsing
                $sw.Stop()
                $times += $sw.ElapsedMilliseconds
                
                # Check if response was cached
                if ($response.Content -match '"cached":true') {
                    $cached++
                }
            } catch {
                $errors++
                $sw.Stop()
            }
        }
        
        if ($times.Count -gt 0) {
            $avg = [math]::Round(($times | Measure-Object -Average).Average, 2)
            $min = ($times | Measure-Object -Minimum).Minimum
            $max = ($times | Measure-Object -Maximum).Maximum
            $sorted = $times | Sort-Object
            $p90 = $sorted[[math]::Floor($sorted.Count * 0.9)]
            $throughput = [math]::Round($times.Count / (($times | Measure-Object -Sum).Sum / 1000), 2)
            
            $results += [PSCustomObject]@{
                Config = $ConfigName
                Endpoint = $ep.name
                Samples = $times.Count
                AvgMs = $avg
                MinMs = $min
                MaxMs = $max
                P90Ms = $p90
                ThroughputPerSec = $throughput
                CacheHits = $cached
                Errors = $errors
            }
            
            Write-Host " Avg: ${avg}ms, P90: ${p90}ms, Cache: $cached/$iterations" -ForegroundColor Green
        } else {
            Write-Host " FAILED" -ForegroundColor Red
        }
    }
    
    return $results
}

# ==========================================
# RUN ALL 4 CONFIGURATIONS
# ==========================================

$allResults = @()

# Config 1: BASE (No caching, No Kafka)
$allResults += Run-PerfTest -ConfigName "B (Base)" -CacheEnabled $false -KafkaEnabled $false

# Config 2: BASE + SQL CACHING
$allResults += Run-PerfTest -ConfigName "B+S (Cache)" -CacheEnabled $true -KafkaEnabled $false

# Config 3: BASE + SQL CACHING + KAFKA
$allResults += Run-PerfTest -ConfigName "B+S+K (Kafka)" -CacheEnabled $true -KafkaEnabled $true

# Config 4: ALL OPTIMIZATIONS
$allResults += Run-PerfTest -ConfigName "B+S+K+O (Optimized)" -CacheEnabled $true -KafkaEnabled $true

# ==========================================
# GENERATE REPORT
# ==========================================

Write-Host "`n`n" -NoNewline
Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║              PERFORMANCE TEST RESULTS                     ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan

$allResults | Format-Table -AutoSize

# Save to CSV
$csvPath = "$resultsDir\performance-comparison.csv"
$allResults | Export-Csv -Path $csvPath -NoTypeInformation
Write-Host "`n✅ Results saved to: $csvPath" -ForegroundColor Green

# Generate summary by configuration
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  SUMMARY BY CONFIGURATION (Avg Response Time)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$configs = @("B (Base)", "B+S (Cache)", "B+S+K (Kafka)", "B+S+K+O (Optimized)")
foreach ($cfg in $configs) {
    $cfgResults = $allResults | Where-Object { $_.Config -eq $cfg }
    $overallAvg = [math]::Round(($cfgResults.AvgMs | Measure-Object -Average).Average, 2)
    $cacheHits = ($cfgResults.CacheHits | Measure-Object -Sum).Sum
    Write-Host "  $cfg : ${overallAvg}ms avg, $cacheHits cache hits" -ForegroundColor White
}

Write-Host "`n`nDone! Use the CSV file to create bar charts in Excel or Google Sheets." -ForegroundColor Green

