# Deploys the Kids Bible API worker. Run it yourself in a normal PowerShell window; secrets are typed here
# and never pass through chat. AUTH_PEPPER, SYNC_KEY and PROXY_KEY are generated locally.
#   powershell -ExecutionPolicy Bypass -File "D:\Kids Bible\Kids Bible\app\scripts\deploy-api-worker.ps1"
$ErrorActionPreference = "Stop"
$env:HTTPS_PROXY = "http://proxy.cat.com:80"
$env:HTTP_PROXY = "http://proxy.cat.com:80"
$env:WRANGLER_HIDE_BANNER = "true"
Set-Location -LiteralPath (Join-Path $PSScriptRoot "..\cloudflare\api-worker")

function Read-Secret([string]$prompt) {
  $secure = Read-Host $prompt -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}

function Run([string]$what, [scriptblock]$block) {
  Write-Host "==> $what"
  & $block
  if ($LASTEXITCODE -ne 0) { throw "$what failed (exit $LASTEXITCODE)" }
}

function Put-Secret([string]$name, [string]$value) {
  $value | npx wrangler secret put $name | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not set secret $name" }
  Write-Host "set $name"
}

try {
  Run "Install dependencies" { npm ci }

  Write-Host "==> Checking Cloudflare sign-in (30s limit)"
  $who = Start-Process -FilePath "npx.cmd" -ArgumentList "wrangler", "whoami" -NoNewWindow -PassThru -RedirectStandardOutput "$env:TEMP\kb-whoami.txt"
  $signedIn = $who.WaitForExit(30000) -and $who.ExitCode -eq 0 -and (Select-String -Path "$env:TEMP\kb-whoami.txt" -Pattern "logged in|Account ID" -Quiet)
  if (-not $who.HasExited) { $who.Kill() }
  if (-not $signedIn) {
    Write-Host "Opening the Cloudflare sign-in page in your browser..."
    Run "Cloudflare sign-in" { npx wrangler login }
  }

  $env:TURSO_DATABASE_URL = "libsql://kids-bible-quiz-andrewvijaykumar123outlook.aws-ap-south-1.turso.io"
  $env:TURSO_AUTH_TOKEN = Read-Secret "Turso auth token (write access)"
  Run "Create database tables" { node scripts/migrate.mjs }

  $existing = @()
  try { $existing = (npx wrangler secret list --format json 2>$null | ConvertFrom-Json).name } catch { }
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
      Write-Host "`nAdd this to Vercel as API_PROXY_KEY (shown once):`n$generated`n"
    }
  }

  Run "Deploy worker" { npx wrangler deploy }
  Write-Host "`nDone. Add the worker address printed above to Vercel as API_WORKER_URL."
} catch {
  Write-Host "`nDEPLOY STOPPED: $($_.Exception.Message)" -ForegroundColor Red
} finally {
  Remove-Item Env:TURSO_AUTH_TOKEN -ErrorAction SilentlyContinue
}
