$ErrorActionPreference = 'Stop'
$base = $PSScriptRoot
$node = (Get-Command node -ErrorAction Stop).Source
$config = Join-Path $base 'local-config.json'
if (!(Test-Path $config)) { throw 'Crea local-config.json y autoriza las fotos primero.' }
$c = Get-Content $config -Raw | ConvertFrom-Json
if ($c.authorizedPhotos.Count -lt 9) { throw 'Autoriza al menos nueve fotos.' }
$action = New-ScheduledTaskAction -Execute $node -Argument ('"' + (Join-Path $base 'hybrid.mjs') + '"') -WorkingDirectory $base
$trigger = New-ScheduledTaskTrigger -Daily -At 8am
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
Register-ScheduledTask -TaskName 'BURDO Creative Drafts' -Action $action -Trigger $trigger -Settings $settings -Description 'Genera borradores locales sin publicar ni consumir API de pago' -Force
Write-Host 'Tarea registrada. No publica en redes.'
