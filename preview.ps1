# Dependency-free preview for Windows. Stop with Ctrl+C.
param([int] $Port = 8080, [switch] $Lan)
$types = @{
    '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
    '.css' = 'text/css'; '.webmanifest' = 'application/manifest+json'
    '.jpg' = 'image/jpeg'; '.png' = 'image/png'; '.woff2' = 'font/woff2'
}
$address = if ($Lan) { [Net.IPAddress]::Any } else { [Net.IPAddress]::Loopback }
$listener = [Net.Sockets.TcpListener]::new($address, $Port)
$listener.Start()
Write-Host "Sugar Swipe: http://127.0.0.1:$Port/"
if ($Lan) {
    Write-Host "Serving app files on all IPv4 interfaces. Use only on a trusted network."
    [Net.Dns]::GetHostAddresses([Net.Dns]::GetHostName()) |
        Where-Object AddressFamily -eq InterNetwork |
        ForEach-Object { Write-Host "Phone preview: http://$($_.IPAddressToString):$Port/" }
}
try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $client.ReceiveTimeout = 2500
            $stream = $client.GetStream()
            $reader = [IO.StreamReader]::new($stream)
            $request = $reader.ReadLine()
            if (!$request) { continue }
            while ($reader.ReadLine()) {}
            $url = $request.Split(' ')[1].Split('?')[0]
            if ($url -eq '/') { $url = '/index.html' }
            $file = "$PSScriptRoot$url"
            $allowed = '^/(index\.html|app\.webmanifest|style\.css|(app|sugar|sw)\.js|assets/((walnut|oak|marble|slate|linen)\.jpg|icon\.png|(dm-sans|fraunces)\.woff2))$'
            if ($url -match $allowed -and [IO.File]::Exists($file)) {
                $type = $types[[IO.Path]::GetExtension($url)]
                $status = '200 OK'
                $data = [IO.File]::ReadAllBytes($file)
            } else {
                $status = '404 Not Found'
                $type = 'text/plain'
                $data = @()
            }
            $header = "HTTP/1.1 $status`r`nContent-Type: $type`r`nContent-Length: $($data.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
            $bytes = [Text.Encoding]::ASCII.GetBytes($header)
            $stream.Write($bytes,0,$bytes.Length)
            if ($data.Length) { $stream.Write($data,0,$data.Length) }
        } catch [IO.IOException] {
            # Browsers may close idle or speculative connections.
        } finally { $client.Dispose() }
    }
} finally { $listener.Stop() }
