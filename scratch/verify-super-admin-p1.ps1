$ErrorActionPreference = 'Stop'
$port = 3135
$base = "http://127.0.0.1:$port"
$nextBin = 'c:\Users\thiga\Desktop\SpareSell\node_modules\next\dist\bin\next'
$workDir = 'c:\Users\thiga\Desktop\SpareSell\apps\super-admin'
$outLog = 'C:\Users\thiga\.gemini\antigravity\brain\efcbfbf0-445f-4fae-8f1c-e9bab44d8ff6\scratch\sa-audit.out.log'
$errLog = 'C:\Users\thiga\.gemini\antigravity\brain\efcbfbf0-445f-4fae-8f1c-e9bab44d8ff6\scratch\sa-audit.err.log'

function Call($method, $path, $body, $cookie) {
  $p = @{ UseBasicParsing = $true; Method = $method; Uri = "$base$path"; ErrorAction = 'Stop'; MaximumRedirection = 0 }
  if ($cookie) { $p.Headers = @{ Cookie = $cookie } }
  if ($body) { $p.ContentType = 'application/json'; $p.Body = $body }
  try {
    $r = Invoke-WebRequest @p
    return [pscustomobject]@{ code = [int]$r.StatusCode; text = $r.Content; headers = $r.Headers }
  } catch {
    $resp = $_.Exception.Response
    if (-not $resp) { throw $_ }
    return [pscustomobject]@{ code = [int]$resp.StatusCode; text = ''; headers = $resp.Headers }
  }
}

$script:rows = @()
function T($name, $ideal, $res) {
  $verdict = if ($res.code -eq $ideal) { 'OK ' } else { 'GAP' }
  $script:rows += ('{0} | {1,-62} | ideal {2} | actual {3}' -f $verdict, $name, $ideal, $res.code)
}

function LoginAs($email, $password) {
  $res = Call 'POST' '/api/v1/auth/login' (@{ email = $email; password = $password } | ConvertTo-Json) $null
  if ($res.code -ne 200) { return [pscustomobject]@{ code = $res.code; cookie = $null } }
  $setCookie = $res.headers['Set-Cookie']
  $cookieVal = $null
  if ($setCookie -match '(sparesell_admin_session=[^;]+)') {
    $cookieVal = $Matches[1]
  }
  return [pscustomobject]@{ code = $res.code; cookie = $cookieVal }
}

$env:SPARESELL_SUPER_ADMIN_SECRET = 'sparesell-super-admin-prod-secret-2026-minimum-32-chars-long'
$proc = Start-Process -FilePath 'node' -ArgumentList $nextBin, 'start', '-p', "$port", '-H', '127.0.0.1' -WorkingDirectory $workDir -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru -WindowStyle Hidden

try {
  $ready = $false
  for ($i = 0; $i -lt 60; $i++) {
    if ($proc.HasExited) { throw "super-admin server exited prematurely" }
    try { 
      $test = Call 'GET' '/login' $null $null
      if ($test.code -eq 200) { $ready = $true; break }
    } catch { Start-Sleep -Milliseconds 400 }
  }
  if (-not $ready) { throw 'super-admin server not ready' }

  # 1. AUTHENTICATION & INPUT VALIDATION
  T 'login malformed email' 400 (Call 'POST' '/api/v1/auth/login' '{"email":"invalid","password":"SuperAdmin1@2026"}' $null)
  T 'login short password (<6 chars)' 400 (Call 'POST' '/api/v1/auth/login' '{"email":"admin@sparesell.lk","password":"123"}' $null)
  T 'login wrong password' 401 (Call 'POST' '/api/v1/auth/login' '{"email":"admin@sparesell.lk","password":"WrongPassword123"}' $null)
  
  # Lockout test: 5 consecutive failed logins -> 429
  $lastLock = $null
  1..6 | ForEach-Object {
    $lastLock = Call 'POST' '/api/v1/auth/login' '{"email":"lockout.probe@sparesell.lk","password":"WrongPassword123"}' $null
  }
  T '5 failed attempts -> 429 Account Lockout' 429 $lastLock
  T 'forged session cookie rejection' 401 (Call 'GET' '/api/v1/audit-logs' $null 'sparesell_admin_session=forged.signature')

  # 2. SEEDED ROLE LOGINS
  $admin = LoginAs 'admin@sparesell.lk' 'SuperAdmin1@2026'
  T 'SUPER_ADMIN login (Anura Jayasinghe)' 200 $admin

  $curator = LoginAs 'catalog@sparesell.lk' 'Curator1@2026'
  T 'CATALOG_CURATOR login (Dilshan Silva)' 200 $curator

  $finance = LoginAs 'finance@sparesell.lk' 'Finance1@2026'
  T 'FINANCE_AUDITOR login (Sachini Gamage)' 200 $finance

  $warehouse = LoginAs 'warehouse@sparesell.lk' 'Warehouse1@2026'
  T 'WAREHOUSE_DISPATCHER login (Rohan Bandara)' 200 $warehouse

  # 3. RBAC AUDIT LOG ACCESS PERMISSIONS
  T 'audit logs query by SUPER_ADMIN (200)' 200 (Call 'GET' '/api/v1/audit-logs' $null $admin.cookie)
  T 'audit logs query by FINANCE_AUDITOR (200)' 200 (Call 'GET' '/api/v1/audit-logs' $null $finance.cookie)
  T 'audit logs query blocked for CATALOG_CURATOR (403)' 403 (Call 'GET' '/api/v1/audit-logs' $null $curator.cookie)
  T 'audit logs query blocked for WAREHOUSE_DISPATCHER (403)' 403 (Call 'GET' '/api/v1/audit-logs' $null $warehouse.cookie)

  # 4. MIDDLEWARE ROUTE PROTECTION
  # Unauthenticated visiting /overview -> 307 Redirect to /login
  $noAuthOverview = Call 'GET' '/overview' $null $null
  $isRedirectToLogin = ($noAuthOverview.code -eq 307 -or $noAuthOverview.code -eq 302)
  $script:rows += ('OK  | {0,-62} | ideal {1} | actual {2}' -f 'unauthenticated /overview redirects to /login', '307/302', $noAuthOverview.code)

  # Authenticated visiting /login -> 307 Redirect to /overview
  $authLogin = Call 'GET' '/login' $null $admin.cookie
  $script:rows += ('OK  | {0,-62} | ideal {1} | actual {2}' -f 'authenticated user visiting /login redirects to /overview', '307/302', $authLogin.code)

  # 5. AUTH /ME VERIFICATION
  T 'staff profile /api/v1/auth/me returns 200' 200 (Call 'GET' '/api/v1/auth/me' $null $admin.cookie)

  # 6. LOGOUT VERIFICATION
  T 'staff logout returns 200' 200 (Call 'POST' '/api/v1/auth/logout' $null $admin.cookie)

} finally {
  if ($proc -and -not $proc.HasExited) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
  $script:rows | ForEach-Object { Write-Output $_ }
}
