#Requires -Version 7
# RFC 2119 keywords in these comments; the capitals are load-bearing.
#
# Reports swimcoach's own release and turn milestones to swimcoach, following
# docs/agents/swimcoach-reporting.md, "Releases and turns in an agentspace project" (card #0064).
# Each milestone in milestones.json is a set of board cards; its lanes are counted from the
# swimcoach localswim board. Modeled on agentspace's scripts/report-milestones.ps1 (card #0068).
# The keeper runs it on the laptop (docs/handoff-keeper.md, "What you own"):
#
#   pwsh -NoProfile -File scripts\report-milestones.ps1          # report once, then exit
#   pwsh -NoProfile -File scripts\report-milestones.ps1 -Watch   # keep reporting
#   pwsh -NoProfile -File scripts\report-milestones.ps1 -DryRun  # print what would be sent
#
# With -Watch it polls the board every minute and reports a milestone when its lanes changed and 5
# minutes have passed since its last report, or when 10 minutes have passed regardless. It exits on
# a swimcoach authentication or config failure (exit 5 or 6), which is Terry's to fix.
param([switch]$Watch, [switch]$DryRun)

$ErrorActionPreference = 'Stop'
$Project = 'swimcoach'
$Board = '62728944-eac7-482c-bd46-4d8f206e5381'
$LocalswimScript = Join-Path $PSScriptRoot 'localswim.ps1'
$Swimcoach = Join-Path (Split-Path $PSScriptRoot) 'bin\swimcoach.cmd'
$Config = Join-Path $PSScriptRoot 'milestones.json'

function Get-Cards {
  # The board is read through scripts/localswim.ps1, the only path for a localswim call on Windows
  # (AGENTS.md), rather than agentspace's route through the board watcher's env.ps1. It runs in
  # this process, as agentspace's does: it sets the Bot token at Process scope for the one call
  # and clears it in its own finally, its exit ends only that script, and a throw from it (a
  # missing service, receipt or credential) arrives here as one plain message. A child pwsh would
  # keep the token out of this process, but returns such a failure as several lines of formatted
  # error text instead.
  $b = $null
  $why = 'no board in its output'
  try {
    $text = (& $LocalswimScript board get --view lanes $Board 2>$null) -join "`n"
    if ($LASTEXITCODE -ne 0) { $why = "localswim exit $LASTEXITCODE" }
    elseif ($text) { $b = $text | ConvertFrom-Json -Depth 20 }
  }
  catch { $b = $null; $why = $_.Exception.Message }
  # The board can be unreachable for a moment, such as just after the laptop starts. A pass with no
  # board MUST NOT end a watching reporter: it reports nothing and tries again at the next poll.
  if (-not $b -or -not $b.lanes) { throw [System.IO.IOException]::new($why) }
  $keys = @{}
  foreach ($l in $b.lanes) { $keys[$l.id] = $l.key }
  foreach ($c in $b.cards) { [pscustomobject]@{ Ticket = [int]$c.ticket; Lane = $keys[$c.lane_id]; Title = $c.title } }
}

function New-Report($m, $cards, [double]$active) {
  $mine = @($cards | Where-Object { $m.tickets -contains $_.Ticket })
  $count = { param($k) @($mine | Where-Object Lane -eq $k).Count }
  $report = [ordered]@{
    agent        = 'claude'
    project      = $Project
    milestone    = $m.name
    active_hours = [Math]::Min([Math]::Max([Math]::Round($active, 2), 0), 168)
    cap_hours    = $m.cap_hours
    lanes        = [ordered]@{
      ready_for_work   = & $count 'ready_for_work'
      in_progress      = & $count 'in_progress'
      needs_terry      = & $count 'needs_terry_action'
      ready_for_review = & $count 'ready_for_review'
      completed        = & $count 'completed'
    }
  }
  $waiting = @($mine | Where-Object Lane -eq 'needs_terry_action' | Sort-Object Ticket)
  if ($waiting) {
    # swimcoach's titles carry no story ID before a colon, as agentspace's do, so the ask names the
    # card by its ticket: short, exact, and always inside the CLI's 200-character limit.
    $label = 'Card #{0:D4}' -f $waiting[0].Ticket
    $more = if ($waiting.Count -gt 1) { " and $($waiting.Count - 1) more" } else { '' }
    $report.needs_me = "$label$more on the swimcoach board waits on you; see its card."
  }
  $report
}

function Send-Report($report) {
  $json = $report | ConvertTo-Json -Depth 5 -Compress
  $out = if ($DryRun) { $json | & $Swimcoach report --dry-run --file - 2>&1 | Out-String }
         else { $json | & $Swimcoach report --file - 2>&1 | Out-String }
  [pscustomobject]@{ Code = $LASTEXITCODE; Out = $out.Trim() }
}

# Per milestone, kept across runs under the profile, never AppData, in swimcoach's own file (never
# agentspace's, whose milestones share none of these names' history):
# - when it was last reported, and its lanes then, so a restart never reports again inside
#   swimcoach's 5-minute limit;
# - its active hours, and when they were last counted. The clock runs only while at least one of
#   the milestone's cards is In Progress (Terry, 2026-11-17); a card waiting on Terry sits in
#   Needs Terry, which pauses it. Each poll adds at most 2 minutes, so time this script was not
#   running is never counted.
$StateFile = Join-Path $env:USERPROFILE '.swimcoach\milestones-state.json'
$state = @{}
if (Test-Path $StateFile) {
  # A state file that is empty or not JSON MUST NOT stop every later start: the reporter starts
  # afresh, which at worst reports once more and recounts active hours from each milestone's start.
  try { $loaded = Get-Content $StateFile -Raw | ConvertFrom-Json -AsHashtable } catch { $loaded = $null }
  if ($loaded -is [hashtable]) { $state = $loaded }
  else { Write-Output "The state file $StateFile could not be read; starting afresh." }
}
function Save-State {
  # Written beside the file and moved into place, so a reporter killed mid-write (a Monitor that
  # expires, for one) never leaves a truncated state file.
  New-Item -ItemType Directory -Force (Split-Path $StateFile) | Out-Null
  $temp = "$StateFile.tmp"
  $state | ConvertTo-Json -Compress | Set-Content -NoNewline $temp
  Move-Item -Force $temp $StateFile
}
# The laptop's clock time, h:mmam, in the zone the system has now. .NET caches the local zone for the
# life of a process, so a reporter started before Terry's laptop changed zone would otherwise print
# the old zone's times (found 2026-11-22 by agentspace, Pacific to Mountain); the cache MUST be
# cleared each time.
function Get-ClockStamp {
  [TimeZoneInfo]::ClearCachedData()
  (Get-Date).ToString('h:mmtt', [Globalization.CultureInfo]::InvariantCulture).ToLowerInvariant()
}
function Get-Time($v) { if ($v -is [DateTime]) { $v.ToUniversalTime() } else { ([DateTimeOffset]::Parse("$v")).UtcDateTime } }
while ($true) {
  # The file can be half-written for a moment while the keeper pulls it. A pass that cannot read it
  # MUST NOT end a watching reporter, as a pass that cannot read the board does not.
  # An empty file (git truncates before it writes), `{}` or a null list is a failed read too: @() of
  # $null is one $null, which would end the reporter at the first milestone.
  try {
    $parsed = Get-Content $Config -Raw -ErrorAction Stop | ConvertFrom-Json
    if ($null -eq $parsed -or $null -eq $parsed.milestones) { throw 'it holds no milestones list' }
    $milestones = @($parsed.milestones)
  }
  catch {
    $stamp = Get-ClockStamp
    Write-Output "$stamp The milestone file could not be read ($($_.Exception.Message)); no report this pass."
    if (-not $Watch) { exit 1 }
    Start-Sleep -Seconds 60
    continue
  }
  try { $cards = @(Get-Cards) }
  catch [System.IO.IOException] {
    $stamp = Get-ClockStamp
    Write-Output "$stamp The board could not be read ($($_.Exception.Message)); no report this pass."
    if (-not $Watch) { exit 1 }
    Start-Sleep -Seconds 60
    continue
  }
  $now = [DateTime]::UtcNow
  foreach ($m in $milestones) {
    $st = $state[$m.name]
    if (-not $st) { $st = @{}; $state[$m.name] = $st }
    if ($null -eq $st.active) {
      # First run for this milestone: start from the wall-clock time since it began.
      $st.active = [Math]::Max(([DateTime]::UtcNow - (Get-Time $m.start)).TotalHours, 0)
    }
    $inProgress = @($cards | Where-Object { $m.tickets -contains $_.Ticket -and $_.Lane -eq 'in_progress' }).Count
    if ($st.polled -and $inProgress -gt 0) {
      $dt = [Math]::Min(($now - (Get-Time $st.polled)).TotalMinutes, 2)
      if ($dt -gt 0) { $st.active = [double]$st.active + $dt / 60 }
    }
    if (-not $DryRun) { $st.polled = $now.ToString('o'); Save-State }

    $report = New-Report $m $cards ([double]$st.active)
    $lanes = $report.lanes | ConvertTo-Json -Compress
    $age = if ($st.at) { ($now - (Get-Time $st.at)).TotalMinutes } else { [double]::MaxValue }
    $changed = $st.lanes -ne $lanes
    if (-not ($age -ge 10 -or ($changed -and $age -ge 5))) { continue }
    $r = Send-Report $report
    $stamp = Get-ClockStamp
    switch ($r.Code) {
      0 {
        if (-not $DryRun) { $st.at = $now.ToString('o'); $st.lanes = $lanes; Save-State }
        Write-Host "$stamp $($m.name): $($r.Out)"
      }
      { $_ -in 5, 6 } { Write-Output "$stamp $($m.name): swimcoach exit $($r.Code), Terry's to fix: $($r.Out)"; exit $r.Code }
      default { if (-not $DryRun) { $st.at = $now.ToString('o'); Save-State }; Write-Output "$stamp $($m.name): swimcoach exit $($r.Code): $($r.Out)" }
    }
  }
  if (-not $Watch) { break }
  Start-Sleep -Seconds 60
}
