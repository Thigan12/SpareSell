$env:SPARESELL_SUPER_ADMIN_SECRET = 'sparesell-super-admin-prod-secret-2026-minimum-32-chars-long'
$port = 3139
$nextBin = 'c:\Users\thiga\Desktop\SpareSell\node_modules\next\dist\bin\next'
$workDir = 'c:\Users\thiga\Desktop\SpareSell\apps\super-admin'
$proc = Start-Process -FilePath 'node' -ArgumentList $nextBin, 'start', '-p', "$port", '-H', '127.0.0.1' -WorkingDirectory $workDir -PassThru -WindowStyle Hidden
Start-Sleep 2
try {
  $r = Invoke-WebRequest -UseBasicParsing -Method POST -Uri "http://127.0.0.1:$port/api/v1/auth/login" -ContentType 'application/json' -Body '{"email":"admin@sparesell.lk","password":"SuperAdmin1@2026"}'
  Write-Host "StatusCode: $($r.StatusCode)"
  Write-Host "Headers:"
  $r.Headers.GetEnumerator() | ForEach-Object { Write-Host "$($_.Key) = $($_.Value)" }
  Write-Host "RawContent:"
  Write-Host ($r.RawContent.Substring(0, [Math]::Min(500, $r.RawContent.Length)))
} finally {
  Stop-Process -Id $proc.Id -Force
}
