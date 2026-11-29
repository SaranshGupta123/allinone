# Deploy BattamizDill to Cloudflare Pages (battamizdill.pages.dev)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "Building production bundle..." -ForegroundColor Cyan
npm run build

Write-Host "Deploying dist/ + functions/ to Cloudflare Pages (project: battamizdill)..." -ForegroundColor Green
npx wrangler pages deploy dist --project-name=battamizdill --branch=main
