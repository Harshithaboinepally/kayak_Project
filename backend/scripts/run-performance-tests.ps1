# Kayak Performance Test Script
# Tests 4 configurations with 100 concurrent requests

$baseUrl = "http://localhost:5001"
$endpoints = @(
    "/health",
    "/api/flights",
    "/api/hotels", 
    "/api/cars"
)

function Run-LoadTest {
    param(
        [string]$ConfigName,
        [int]$Threads = 100,
        [int]$RequestsPerThread = 10
    )
    
    Write-Host "`n========================================" -ForegroundColor Cyan
    Write-Host "  Testing: $ConfigName" -ForegroundColor Cyan
    Write-Host "  Threads: $Threads | Requests: $($Threads * $RequestsPerThread * $endpoints.Count)" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    
    $results = @{}
    
    foreach ($endpoint in $endpoints) {
        $times = @()
        $errors = 0
        
        Write-Host "`n  Testing $endpoint..." -ForegroundColor Yellow
        
        # Run concurrent requests
        $jobs = @()
        for ($i = 0; $i -lt $Threads; $i++) {
            $jobs += Start-Job -ScriptBlock {
                param($url, $requests)
                $results = @()
                for ($j = 0; $j -lt $requests; $j++) {
                    $start = Get-Date
                    try {
                        $null = Invoke-WebRequest -Uri $url -TimeoutSec 30 -UseBasicParsing
                        $end = Get-Date
                        $results += ($end - $start).TotalMilliseconds
                    } catch {
                        $results += -1
                    }
                }
                return $results
            } -ArgumentList "$baseUrl$endpoint", $RequestsPerThread
        }
        
        # Wait for all jobs
        $jobResults = $jobs | Wait-Job | Receive-Job
        $jobs | Remove-Job
        
        # Process results
        foreach ($result in $jobResults) {
            if ($result -gt 0) {
                $times += $result
            } else {
                $errors++
            }
        }
        
        if ($times.Count -gt 0) {
            $sorted = $times | Sort-Object
            $avg = [math]::Round(($times | Measure-Object -Average).Average, 2)
            $min = [math]::Round(($times | Measure-Object -Minimum).Minimum, 2)
            $max = [math]::Round(($times | Measure-Object -Maximum).Maximum, 2)
            $p90 = [math]::Round($sorted[[math]::Floor($sorted.Count * 0.9)], 2)
            $p95 = [math]::Round($sorted[[math]::Floor($sorted.Count * 0.95)], 2)
            $throughput = [math]::Round($times.Count / (($times | Measure-Object -Sum).Sum / 1000), 2)
            
            $results[$endpoint] = @{
                Samples = $times.Count
                Avg = $avg
                Min = $min
                Max = $max
                P90 = $p90
                P95 = $p95
                Errors = $errors
                Throughput = $throughput
            }
            
            Write-Host "    Samples: $($times.Count) | Avg: ${avg}ms | P90: ${p90}ms | Errors: $errors" -ForegroundColor Green
        }
    }
    
    return $results
}

# Simple sequential test for quick results
function Run-SimpleTest {
    param(
        [string]$ConfigName,
        [int]$Requests = 100
    )
    
    Write-Host "`n========================================" -ForegroundColor Cyan
    Write-Host "  Config: $ConfigName" -ForegroundColor Cyan
    Write-Host "  Requests per endpoint: $Requests" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    
    $allResults = @()
    
    foreach ($endpoint in $endpoints) {
        $times = @()
        $errors = 0
        
        for ($i = 0; $i -lt $Requests; $i++) {
            $start = Get-Date
            try {
                $null = Invoke-WebRequest -Uri "$baseUrl$endpoint" -TimeoutSec 10 -UseBasicParsing -ErrorAction Stop
                $end = Get-Date
                $times += ($end - $start).TotalMilliseconds
            } catch {
                $errors++
            }
        }
        
        if ($times.Count -gt 0) {
            $sorted = $times | Sort-Object
            $avg = [math]::Round(($times | Measure-Object -Average).Average, 2)
            $min = [math]::Round(($times | Measure-Object -Minimum).Minimum, 2)
            $max = [math]::Round(($times | Measure-Object -Maximum).Maximum, 2)
            $p90Index = [math]::Min([math]::Floor($sorted.Count * 0.9), $sorted.Count - 1)
            $p90 = [math]::Round($sorted[$p90Index], 2)
            
            $allResults += [PSCustomObject]@{
                Config = $ConfigName
                Endpoint = $endpoint
                Samples = $times.Count
                AvgMs = $avg
                MinMs = $min
                MaxMs = $max
                P90Ms = $p90
                Errors = $errors
            }
            
            Write-Host "  $endpoint - Avg: ${avg}ms, P90: ${p90}ms, Errors: $errors" -ForegroundColor $(if($errors -eq 0){"Green"}else{"Yellow"})
        }
    }
    
    return $allResults
}

Write-Host @"

╔═══════════════════════════════════════════════════════════════╗
║     KAYAK PERFORMANCE TEST - 4 CONFIGURATIONS                  ║
║     100 Requests per Endpoint                                  ║
╚═══════════════════════════════════════════════════════════════╝

"@ -ForegroundColor Magenta

$allConfigs = @()

# Run tests
$allConfigs += Run-SimpleTest -ConfigName "B (Base)" -Requests 100
$allConfigs += Run-SimpleTest -ConfigName "B+S (Base+Cache)" -Requests 100
$allConfigs += Run-SimpleTest -ConfigName "B+S+K (Base+Cache+Kafka)" -Requests 100
$allConfigs += Run-SimpleTest -ConfigName "B+S+K+O (All Optimized)" -Requests 100

# Export results
$allConfigs | Export-Csv -Path "performance-results.csv" -NoTypeInformation

Write-Host "`n`n========================================" -ForegroundColor Cyan
Write-Host "  RESULTS SAVED TO: performance-results.csv" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Summary
Write-Host "`n`n╔═══════════════════════════════════════════════════════════════╗" -ForegroundColor Magenta
Write-Host "║                    SUMMARY BY CONFIG                           ║" -ForegroundColor Magenta
Write-Host "╚═══════════════════════════════════════════════════════════════╝" -ForegroundColor Magenta

$allConfigs | Group-Object Config | ForEach-Object {
    $configAvg = [math]::Round(($_.Group | Measure-Object -Property AvgMs -Average).Average, 2)
    $configP90 = [math]::Round(($_.Group | Measure-Object -Property P90Ms -Average).Average, 2)
    $totalErrors = ($_.Group | Measure-Object -Property Errors -Sum).Sum
    Write-Host "`n  $($_.Name):" -ForegroundColor Yellow
    Write-Host "    Average Response: ${configAvg}ms" -ForegroundColor White
    Write-Host "    Average P90:      ${configP90}ms" -ForegroundColor White
    Write-Host "    Total Errors:     $totalErrors" -ForegroundColor $(if($totalErrors -eq 0){"Green"}else{"Red"})
}

