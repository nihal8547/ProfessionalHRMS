# deploy.ps1

$ServerIp = "62.171.174.111"       # <-- Webbea Production Server
$Username = "root"                   # <-- SSH USERNAME
$DeployPath = "/opt/hrms"            # <-- Directory on production server

Write-Host "======================================" -ForegroundColor Cyan
Write-Host "Starting deployment to DigitalOcean..." -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan

# Step 1: Build the project locally
Write-Host "`n[1/4] Building the project locally..." -ForegroundColor Yellow
if (Test-Path dist) { Remove-Item -Recurse -Force dist }
if (Test-Path deploy.tar.gz) { Remove-Item -Force deploy.tar.gz }
$env:NODE_OPTIONS = "--max-old-space-size=4096"
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Build failed. Aborting deployment." -ForegroundColor Red
    exit 1
}

# Step 2: Package necessary files into deploy.tar.gz
Write-Host "`n[2/4] Packaging files into deploy.tar.gz..." -ForegroundColor Yellow
# We only package the files needed for production deployment
tar.exe -czvf deploy.tar.gz dist package.json package-lock.json docker-compose.yml Dockerfile src/prisma backup-db.sh
if ($LASTEXITCODE -ne 0) {
    Write-Host "Packaging failed. Aborting deployment." -ForegroundColor Red
    exit 1
}

# Step 3: Securely copy the archive to the server
Write-Host "`n[3/4] Ensuring target directory exists and uploading to server via SCP..." -ForegroundColor Yellow
ssh -o BatchMode=yes ${Username}@${ServerIp} "mkdir -p $DeployPath"
scp -o BatchMode=yes deploy.tar.gz ${Username}@${ServerIp}:${DeployPath}/
if ($LASTEXITCODE -ne 0) {
    Write-Host "Upload failed. Please check your SSH connection/keys and ensure the target directory exists. Aborting." -ForegroundColor Red
    exit 1
}

# Step 4: Execute remote commands via SSH to extract and redeploy Docker containers
Write-Host "`n[4/4] Extracting and restarting containers on server..." -ForegroundColor Yellow
# These commands run on the DigitalOcean server
$SshCommand = "cd $DeployPath && tar -xzvf deploy.tar.gz && docker compose down && docker compose up -d --build && docker exec hrms-qatar-app npx prisma db push --accept-data-loss"
ssh -o BatchMode=yes ${Username}@${ServerIp} $SshCommand
if ($LASTEXITCODE -ne 0) {
    Write-Host "Server deployment commands failed." -ForegroundColor Red
    exit 1
}

Write-Host "`n======================================" -ForegroundColor Green
Write-Host "Deployment completed successfully! \o/" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Green
