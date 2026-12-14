# Deploys the Kids Bible API worker. Run it yourself in a normal PowerShell window; secrets are typed here
# and never pass through chat. AUTH_PEPPER and SYNC_KEY are generated locally and never printed.
#   powershell -ExecutionPolicy Bypass -File "D:\Kids Bible\Kids Bible\app\scripts\deploy-api-worker.ps1"
$ErrorActionPreference = "Stop"
$env:HTTPS_PROXY = "http://proxy.cat.com:80"
$env:HTTP_PROXY = "http://proxy.cat.com:80"
Set-Location -LiteralPath (Join-Path $PSScriptRoot "..\cloudflare\api-worker")

function Read-Secret([string]$prompt) {
  $secure = Read-Host $prompt -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}

function Put-Secret([string]$name, [string]$value) {
  $value | npx wrangler secret put $name | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not set $name" }
  Write-Host "set $name"
}

npm ci
if ($LASTEXITCODE -ne 0) { throw "npm ci failed" }

npx wrangler whoami *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Not signed in to Cloudflare. A browser window will open."
  npx wrangler login
}

$env:TURSO_DATABASE_URL = "libsql://kids-bible-quiz-andrewvijaykumar123outlook.aws-ap-south-1.turso.io"
$env:TURSO_AUTH_TOKEN = Read-Secret "Turso auth token (a token with write access)"
node scripts/migrate.mjs
if ($LASTEXITCODE -ne 0) { throw "migration failed" }

$existing = (npx wrangler secret list --format json | ConvertFrom-Json).name
Put-Secret "TURSO_AUTH_TOKEN" $env:TURSO_AUTH_TOKEN
Put-Secret "ZEPTOMAIL_API_KEY" (Read-Secret "ZeptoMail send-mail token")

# Never rotate these on a re-run: that would sign everyone out and make synced profiles unreadable.
foreach ($name in "AUTH_PEPPER", "SYNC_KEY", "PROXY_KEY") {
  if ($existing -contains $name) { Write-Host "$name already set, leaving it unchanged"; continue }
  $bytes = New-Object byte[] 32
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $generated = [Convert]::ToBase64String($bytes)
  Put-Secret $name $generated
  if ($name -eq "PROXY_KEY") {
    Write-Host "`nAdd this to Vercel (Project > Settings > Environment Variables) as API_PROXY_KEY, together with API_WORKER_URL = the worker address printed below:`n$generated`n"
  }
}

npx wrangler deploy
Remove-Item Env:TURSO_AUTH_TOKEN
