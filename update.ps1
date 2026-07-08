Write-Host "--------------------------------------------------" -ForegroundColor Green
Write-Host "      SurveyPhoto - Auto Updater & Launcher" -ForegroundColor Green
Write-Host "--------------------------------------------------" -ForegroundColor Green
Write-Host ""
Write-Host "Checking for updates from cloud server..."
Write-Host ""

try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $baseUrl = "https://cworkfox-source.github.io/surveyphoto"
    
    Write-Host "Downloading index.html..."
    Invoke-WebRequest -Uri "$baseUrl/index.html" -OutFile "$PSScriptRoot/index.html" -TimeoutSec 8
    
    Write-Host "Downloading manifest.json..."
    Invoke-WebRequest -Uri "$baseUrl/manifest.json" -OutFile "$PSScriptRoot/manifest.json" -TimeoutSec 8
    
    Write-Host "Downloading service-worker.js..."
    Invoke-WebRequest -Uri "$baseUrl/service-worker.js" -OutFile "$PSScriptRoot/service-worker.js" -TimeoutSec 8
    
    Write-Host "Downloading icon-192.png..."
    Invoke-WebRequest -Uri "$baseUrl/icon-192.png" -OutFile "$PSScriptRoot/icon-192.png" -TimeoutSec 8
    
    Write-Host "Downloading icon-512.png..."
    Invoke-WebRequest -Uri "$baseUrl/icon-512.png" -OutFile "$PSScriptRoot/icon-512.png" -TimeoutSec 8
    
    Write-Host "--------------------------------------------------"
    Write-Host "🎉 Update completed successfully!" -ForegroundColor Cyan
    Write-Host "--------------------------------------------------"
} catch {
    Write-Host "--------------------------------------------------"
    Write-Host "⚠️ Warning: Could not connect to cloud server." -ForegroundColor Yellow
    Write-Host "Launching local version directly..."
    Write-Host "--------------------------------------------------"
}

Write-Host ""
Write-Host "Launching application..."
Start-Process "$PSScriptRoot/index.html"
Start-Sleep -Seconds 2
