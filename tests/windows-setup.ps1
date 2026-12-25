# Installs setup.exe without a window, starts the program, draws every scene (Direct3D in the processor, so no graphics card is needed), installs again while it runs, and removes it. For a computer that may be used for this
# (GitHub's, .github/workflows/release.yml): it refuses if the program is installed already. The pictures and the logs go to the folder "seen".
param([Parameter(Mandatory)][string]$setup)
$ErrorActionPreference = 'Stop'
$app = "$env:LOCALAPPDATA\Programs\Living wallpaper"; $state = "$env:LOCALAPPDATA\living-wallpaper"; $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; $link = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Living wallpaper.lnk"
if ((Test-Path $app) -or (Test-Path $state)) { throw 'the program is on this computer already: this test would remove it, with its choices' }
$script:wrong = 0; $seen = (New-Item -ItemType Directory -Force seen).FullName; $setup = (Resolve-Path $setup).Path
function See($what, $yes) { if ($yes) { "ok     $what" } else { "WRONG  $what"; $script:wrong++; if ($env:GITHUB_ACTIONS) { "::error::WRONG $what" } } }
function Install($n) { $p = Start-Process $setup -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', "/LOG=`"$seen\setup-$n.log`"" -PassThru; if (-not $p.WaitForExit(240000)) { $p.Kill(); return 'never ended' }; $null = $p.WaitForExit(); $p.ExitCode }
function Auto { (Get-ItemProperty $key -ErrorAction SilentlyContinue).'Living wallpaper' }
$run = "`"$app\app\windows\bakgrund.py`""

See 'installs' ((Install 1) -eq 0)
See 'program, start menu, start with Windows' ((Test-Path "$app\pythonw.exe") -and (Test-Path $link) -and (Auto))
$views = 'hamnen', 'rymden', 'fonster', 'egna'
$env:QSG_RHI_PREFER_SOFTWARE_RENDERER = '1'
foreach ($v in $views) {
  $p = Start-Process "$app\pythonw.exe" -ArgumentList "$run --window --size 960x540 --view $v --pictures `"$app\app\panel\contents\bild`" --state `"$env:RUNNER_TEMP\lw-$v`" --shot `"$seen\$v.png`" --after 2" -PassThru -WindowStyle Hidden
  $done = $p.WaitForExit(200000); if (-not $done) { $p.Kill() }
  Copy-Item "$env:RUNNER_TEMP\lw-$v\log.txt" "$seen\$v.log" -ErrorAction SilentlyContinue; $log = Get-Content "$seen\$v.log" -Raw -ErrorAction SilentlyContinue
  See "draws $v" ($done -and $p.ExitCode -eq 0 -and (Test-Path "$seen\$v.png") -and (Get-Item "$seen\$v.png").Length -gt 20000 -and $log -notmatch 'Traceback|TypeError|ReferenceError|unavailable|Cannot load')
}
Remove-Item Env:QSG_RHI_PREFER_SOFTWARE_RENDERER
$p = Start-Process "$app\pythonw.exe" -ArgumentList $run -PassThru; Start-Sleep 10
See 'runs' (-not $p.HasExited); Copy-Item "$state\log.txt" "$seen\run.log" -ErrorAction SilentlyContinue; if (Test-Path "$seen\run.log") { Get-Content "$seen\run.log" -Tail 5 }
Remove-ItemProperty $key 'Living wallpaper'; if (-not (Test-Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run')) { $null = New-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run' -Force }
Set-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run' 'Living wallpaper' ([byte[]](3,0,0,0,0,0,0,0,0,0,0,0)) -Type Binary      # as Windows does when it is switched off in Settings
"noted by the clock: $(@(Get-ChildItem 'HKCU:\Control Panel\NotifyIconSettings' -ErrorAction SilentlyContinue | Where-Object { (Get-ItemProperty $_.PSPath).ExecutablePath -match 'Living wallpaper' }).Count)"
See 'installs again while it runs' ((Install 2) -eq 0); See 'the one that ran has quit' ($p.WaitForExit(5000)); See 'start with Windows was switched off, and stays off' (-not (Auto))
$q = Start-Process "$app\pythonw.exe" -ArgumentList $run -PassThru; Start-Sleep 5; See 'the new one runs' (-not $q.HasExited)
$r = Start-Process "$app\unins000.exe" -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', "/LOG=`"$seen\remove.log`"" -PassThru; $null = $r.WaitForExit(120000)
$end = (Get-Date).AddSeconds(40); while ((Test-Path $app) -and (Get-Date) -lt $end) { Start-Sleep 1 }
See 'removed while it runs: it has quit' ($q.HasExited); See 'the program and its choices are gone' (-not (Test-Path $app) -and -not (Test-Path $state) -and -not (Test-Path $link) -and -not (Test-Path "$env:LOCALAPPDATA\Living wallpaper") -and -not (Auto))
$left = @(@($app, $state, $link, "$env:LOCALAPPDATA\Living wallpaper") | Where-Object { Test-Path $_ } | ForEach-Object { $_; Get-ChildItem $_ -Recurse -Force -ErrorAction SilentlyContinue | Select-Object -First 12 -ExpandProperty FullName })
# and everywhere else a program can leave something: the whole of the user's folder, and the places in the registry that a program of this kind is noted in
$left += Get-ChildItem $env:LOCALAPPDATA, $env:APPDATA, "$env:USERPROFILE\Desktop", "$env:USERPROFILE\Documents", $env:TEMP -Recurse -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'living.?wallpaper' -and $_.FullName -notlike "$env:RUNNER_TEMP*" -and $_.FullName -notlike "$seen*" -and $_.FullName -notmatch 'Recent' } | Select-Object -First 12 -ExpandProperty FullName
foreach ($k in $key, 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run') { if ((Get-Item $k -ErrorAction SilentlyContinue).Property -contains 'Living wallpaper') { $left += $k } }
foreach ($k in 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall', 'HKCU:\Control Panel\NotifyIconSettings') { Get-ChildItem $k -ErrorAction SilentlyContinue | ForEach-Object { $v = Get-ItemProperty $_.PSPath; if ("$($v.DisplayName) $($v.ExecutablePath)" -match 'Living wallpaper') { $left += "$k $($_.PSChildName)" } } }
$left = @($left | Select-Object -Unique)
if (Auto) { $left += "start with Windows: $(Auto)" }; if ($left) { "$(if ($env:GITHUB_ACTIONS) { '::error::' })left: $($left -join ' | ')" }; See 'nothing left, on the disk or in the registry' (-not $left)
if ($wrong) { throw "$wrong wrong" }; 'PASS windows-setup'
