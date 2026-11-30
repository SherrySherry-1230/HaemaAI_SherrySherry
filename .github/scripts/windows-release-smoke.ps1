# @editedBy SherrySherry 2026-11-30
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if ($env:SMOKE_PROFILE -notin 'runner','standard') { throw 'Unexpected Windows smoke profile.' }
if ($env:RELEASE_SHA256 -notmatch '\A[0-9a-fA-F]{64}\z') { throw 'A 64-digit release SHA-256 is required.' }

$release = 'https://github.com/SherrySherry-1230/HaemaAI_SherrySherry/releases/download/console-installers/'
$r5Name = 'haema-ai-windows-20261123-r5.zip'
$r5Digest = '4265ca3bbeddfa731886a20e60b2a583343aecc1a8b127a44dfe26460f6d0327'
$koreanName = 'haema-ai-windows-20261130-connect-ko.zip'
$kind = $env:SMOKE_INSTALLER
# Older dispatch clients can supply only a digest. Accept a branch candidate
# only when the checked-out file has that exact user-approved digest.
if (-not $kind -or $kind -eq 'auto') {
    if ($env:RELEASE_SHA256 -ieq $r5Digest) { $kind = 'r5' }
    else {
        $candidate = Join-Path $env:GITHUB_WORKSPACE "downloads/$koreanName"
        if (-not (Test-Path -LiteralPath $candidate -PathType Leaf) -or
            (Get-FileHash -LiteralPath $candidate -Algorithm SHA256).Hash -ine $env:RELEASE_SHA256) {
            throw 'The dispatch digest does not identify a checked-out installer.'
        }
        $kind = 'korean-candidate'
    }
}
if ($kind -notin 'r5','korean-candidate','korean-release') { throw 'Unexpected Windows installer type.' }

function Assert-ArchiveHash($Path, $Expected) {
    $digest = (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash
    if ($digest -ine $Expected) { throw 'Windows archive checksum mismatch.' }
    Write-Host "Verified Windows ZIP: $digest"
}

$id = [guid]::NewGuid().ToString('N').Substring(0, 12)
$stage = Join-Path $env:ProgramData "hm-$id"
$account = "hm$id"
$user = $null
$process = $null
try {
    New-Item -ItemType Directory -Path $stage | Out-Null
    $zip = Join-Path $stage 'windows.zip'
    Invoke-WebRequest -UseBasicParsing -Uri ($release + $r5Name) -OutFile $zip
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = Join-Path $stage 'archive'
    if ($kind -eq 'r5') {
        Assert-ArchiveHash $zip $env:RELEASE_SHA256
        $previousZip = Join-Path $stage 'previous.zip'
        Invoke-WebRequest -UseBasicParsing -Uri ($release + 'haema-ai-windows-20261122-r4.zip') -OutFile $previousZip
        Assert-ArchiveHash $previousZip '0235e9de28d6919f94fd67fbed1137f2968c9de15a98421c475b7c55ad68f91c'
        [System.IO.Compression.ZipFile]::ExtractToDirectory($previousZip, (Join-Path $stage 'previous'))
    } else {
        Assert-ArchiveHash $zip $r5Digest
        $koreanZip = Join-Path $stage 'korean.zip'
        if ($kind -eq 'korean-candidate') {
            Copy-Item -LiteralPath (Join-Path $env:GITHUB_WORKSPACE "downloads/$koreanName") -Destination $koreanZip
        } else {
            Invoke-WebRequest -UseBasicParsing -Uri ($release + $koreanName) -OutFile $koreanZip
        }
        Assert-ArchiveHash $koreanZip $env:RELEASE_SHA256
        [System.IO.Compression.ZipFile]::ExtractToDirectory($koreanZip, (Join-Path $stage 'korean'))
    }
    [System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $archive)

    $stores = @(Get-ChildItem -LiteralPath $archive -Directory)
    if ($stores.Count -ne 1) { throw 'Unexpected archive layout.' }
    $node = Join-Path $stores[0].FullName '.haema\node\win-x64\node.exe'
    $script = Join-Path $stage 'smoke.mjs'
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'windows-release-smoke.mjs') -Destination $script
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'windows-console-browser.mjs') -Destination $stage
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'windows-cmd-smoke.mjs') -Destination $stage
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'windows-korean-smoke.mjs') -Destination $stage

    Write-Host 'STEP HOSTED_RUNNER_BUNDLED_CSPRNG'
    & $node -e "require('node:crypto').randomBytes(16)"
    if ($LASTEXITCODE -ne 0) { throw "Bundled Node RNG failed in the hosted runner profile (exit $LASTEXITCODE)." }
    Write-Host 'PASS HOSTED_RUNNER_BUNDLED_CSPRNG'
    $report = Join-Path $stage 'status.txt'
    [IO.File]::WriteAllText($report, 'WAITING')
    if ($env:SMOKE_PROFILE -eq 'runner') {
        $arguments = '"{0}" "{1}" "{2}" runner' -f $script, $stores[0].FullName, $report
        $process = Start-Process -FilePath $node -ArgumentList $arguments -WorkingDirectory $stage -PassThru
    } else {
        $nativeScript = Join-Path $stage 'user-env.ps1'
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'windows-user-environment.ps1') -Destination $nativeScript
        $password = ConvertTo-SecureString ('aA1!' + [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')) -AsPlainText -Force
        $user = New-LocalUser -Name $account -Password $password
        $users = Get-LocalGroup -SID 'S-1-5-32-545'
        if (-not (Get-LocalGroupMember -Group $users.Name | Where-Object SID -eq $user.SID)) {
            Add-LocalGroupMember -Group $users.Name -Member $user
        }
        $sid = '*' + $user.SID.Value
        & icacls.exe $stage /grant ("${sid}:(OI)(CI)RX") | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Could not grant read access to test inputs.' }
        & icacls.exe $report /grant ("${sid}:M") | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Could not grant write access to the test report.' }
        $credential = [pscredential]::new("$env:COMPUTERNAME\$account", $password)
        $arguments = '-NoProfile -NonInteractive -File "{0}" "{1}" "{2}"' -f $nativeScript,$stores[0].FullName,$report
        $powershell = Join-Path ([Environment]::SystemDirectory) 'WindowsPowerShell\v1.0\powershell.exe'
        Write-Host 'STEP LAUNCH_STANDARD_POWERSHELL'
        Start-Service -Name seclogon
        try {
            $process = Start-Process -FilePath $powershell -ArgumentList $arguments -WorkingDirectory $stage -Credential $credential -LoadUserProfile -PassThru
        } catch {
            $cause = $_.Exception
            while ($cause.InnerException) { $cause = $cause.InnerException }
            if ($cause -is [ComponentModel.Win32Exception]) { Write-Host "Standard-user launch Win32 code: $($cause.NativeErrorCode)" }
            throw 'Could not launch the standard Windows profile.'
        }
    }
    Write-Host "Started $($env:SMOKE_PROFILE) test process $($process.Id)."
    $timeoutMinutes = if ($kind -eq 'r5') { 10 } else { 18 }
    $started = [datetime]::UtcNow
    $last = ''
    do {
        $process.Refresh()
        $status = [IO.File]::ReadAllText($report).Trim()
        if ($status -match '\A(?:STEP|FAIL|PASS) [A-Z0-9_]{1,96}\z' -and $status -ne $last) {
            Write-Host $status
            $last = $status
        }
        if ($process.HasExited) {
            $status = [IO.File]::ReadAllText($report).Trim()
            $exitCode = $process.ExitCode
            if ($null -ne $exitCode -and $exitCode -ne 0) { throw "Test process exited with code $exitCode." }
            # The wrapper reads the child exit code under its own Windows identity.
            if ($env:SMOKE_PROFILE -eq 'standard' -and $status -ceq 'PASS STANDARD_PROCESS_EXITED') { return }
            if ($env:SMOKE_PROFILE -eq 'runner' -and $exitCode -eq 0 -and $status -ceq 'PASS STOPPED') { return }
            throw 'Windows smoke process ended without passing.'
        }
        if ($status -match '\AFAIL ') { [void]$process.WaitForExit(10000); throw 'Windows smoke failed during the reported phase.' }
        if (-not $last -and ([datetime]::UtcNow - $started).TotalSeconds -gt 45) { throw 'The launched process did not report its first phase.' }
        Start-Sleep -Seconds 2
    } while (([datetime]::UtcNow - $started).TotalMinutes -lt $timeoutMinutes)
    throw 'Timed out during the last reported Windows smoke phase.'
} finally {
    if ($null -ne $process) {
        if (-not $process.HasExited) { & taskkill.exe /PID $process.Id /T /F | Out-Null }
        $process.Dispose()
    }
    if ($null -ne $user) { Remove-LocalUser -SID $user.SID -ErrorAction SilentlyContinue }
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
}
