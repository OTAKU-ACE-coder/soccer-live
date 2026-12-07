param([string]$OutputFile = 'assets/news/publisher-news.json')
$ErrorActionPreference = 'Stop'

function Get-PublisherUrl([string]$value, [string[]]$hosts) {
    $url = $null
    if ([Uri]::TryCreate($value, [UriKind]::Absolute, [ref]$url) -and
        $url.Scheme -in @('http','https') -and $url.IsDefaultPort -and
        $hosts -contains $url.DnsSafeHost -and !$url.UserInfo) {
        return 'https://' + $url.DnsSafeHost + $url.AbsolutePath
    }
    return ''
}
function New-Headline($publisher, $url, $title, $published, $image, $providerId) {
    if (!$url -or !$title -or !$published) { return }
    $date = [DateTimeOffset]::MinValue
    if ($published -is [datetime]) { $date = [datetimeoffset]$published }
    elseif (![DateTimeOffset]::TryParse([string]$published, [cultureinfo]::InvariantCulture,
            [Globalization.DateTimeStyles]::AssumeUniversal, [ref]$date)) { return }
    $hash = [Security.Cryptography.SHA256]::Create()
    try { $bytes = $hash.ComputeHash([Text.Encoding]::UTF8.GetBytes("$publisher/$providerId")) }
    finally { $hash.Dispose() }
    $id = [BitConverter]::ToString($bytes).Replace('-','').Substring(0,20).ToLowerInvariant()
    [ordered]@{
        id = "wire-$id"
        publisher = $publisher
        title = [Net.WebUtility]::HtmlDecode([string]$title).Trim()
        published = $date.UtcDateTime.ToString('yyyy-MM-ddTHH:mm:ssZ')
        sourceUrl = $url
        image = [string]$image
        summary = ''
    }
}
function Read-Espn {
    $feed = Invoke-RestMethod 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/news?limit=35' -TimeoutSec 25
    foreach ($item in $feed.articles) {
        $url = Get-PublisherUrl $item.links.web.href @('www.espn.com','www.espn.co.uk','www.espn.in')
        if ($url -notmatch '/(soccer|football)/' -or [string]$item.id -notmatch '^\d+$') { continue }
        $image = if ($item.images) { Get-PublisherUrl $item.images[0].url @('a.espncdn.com','a1.espncdn.com','a2.espncdn.com') }
        New-Headline 'ESPN' $url $item.headline $item.published $image $item.id
    }
}
function Read-Sky {
    $response = Invoke-WebRequest -UseBasicParsing -Uri 'https://www.skysports.com/rss/11095' -TimeoutSec 25
    $doc = New-Object System.Xml.XmlDocument
    $doc.XmlResolver = $null
    $settings = New-Object System.Xml.XmlReaderSettings
    $settings.DtdProcessing = 'Prohibit'
    $reader = [System.Xml.XmlReader]::Create([IO.StringReader]::new([string]$response.Content), $settings)
    try { $doc.Load($reader) } finally { $reader.Dispose() }
    foreach ($item in $doc.SelectNodes('/rss/channel/item')) {
        $url = Get-PublisherUrl $item.SelectSingleNode('link').InnerText @('www.skysports.com')
        if ($url -notmatch '/football/') { continue }
        $providerId = if ($url -match '/(\d{7,})(?:/|$)') { $Matches[1] } else { $url }
        $image = Get-PublisherUrl $item.enclosure.url @('e0.365dm.com','e1.365dm.com','images.skysports.com')
        New-Headline 'Sky Sports' $url $item.SelectSingleNode('title').InnerText $item.pubDate $image $providerId
    }
}
$now = [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ')
$old = if (Test-Path -LiteralPath $OutputFile) { Get-Content -LiteralPath $OutputFile -Raw -Encoding UTF8 | ConvertFrom-Json }
$articles = @()
$sourceTimes = [ordered]@{}
$succeeded = 0
foreach ($publisher in @('ESPN','Sky Sports')) {
    try {
        $fresh = @(if ($publisher -eq 'ESPN') { Read-Espn } else { Read-Sky })
        if (!$fresh.Count) { throw 'No football headlines returned' }
        $articles += $fresh | Select-Object -First 35
        $sourceTimes[$publisher] = $now
        $succeeded++
    } catch {
        Write-Warning "$publisher update failed: $_"
        $sourceTimes[$publisher] = $old.sourceTimes.$publisher
        $articles += @($old.articles | Where-Object { $_.publisher -eq $publisher })
    }
}
if (!$succeeded) { throw 'Both publishers unavailable. Previous headlines were preserved.' }
$articles = @($articles | Sort-Object { $_.published } -Descending | Group-Object { $_.id } |
    ForEach-Object { $_.Group[0] } | Sort-Object @{ Expression={ $_.published }; Descending=$true }, @{ Expression={ $_.id } })
$payload = [ordered]@{ updatedAt=$now; sourceTimes=$sourceTimes; articles=$articles }
$dest = [IO.Path]::GetFullPath($OutputFile)
[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
[IO.File]::WriteAllText("$dest.tmp", (ConvertTo-Json $payload -Depth 5) + [Environment]::NewLine, [Text.UTF8Encoding]::new($false))
Move-Item -LiteralPath "$dest.tmp" -Destination $dest -Force
$articles | Group-Object { $_.publisher } | Select-Object Name,Count
