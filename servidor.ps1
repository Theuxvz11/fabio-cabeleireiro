# ============================================================================
#  Servidor local do site Fábio Cabeleireiro
#  Serve a pasta do projeto em http://localhost:8000
#  Sem instalar nada: usa apenas o PowerShell do Windows.
#  Para parar, feche esta janela ou pressione Ctrl+C.
# ============================================================================

$ErrorActionPreference = 'Stop'

$raiz = Split-Path -Parent $MyInvocation.MyCommand.Path
$porta = 8000

# Endereços IPv4 desta máquina na rede local (para abrir no celular)
$enderecos = @()
try {
  $enderecos = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction Stop |
    Where-Object {
      $_.IPAddress -notlike '127.*' -and
      $_.IPAddress -notlike '169.254.*' -and
      $_.InterfaceAlias -notlike '*Loopback*'
    } |
    ForEach-Object { $_.IPAddress }
} catch {
  $enderecos = @()
}

$tipos = @{
  '.html'  = 'text/html; charset=utf-8'
  '.htm'   = 'text/html; charset=utf-8'
  '.css'   = 'text/css; charset=utf-8'
  '.js'    = 'text/javascript; charset=utf-8'
  '.json'  = 'application/json; charset=utf-8'
  '.svg'   = 'image/svg+xml'
  '.png'   = 'image/png'
  '.jpg'   = 'image/jpeg'
  '.jpeg'  = 'image/jpeg'
  '.webp'  = 'image/webp'
  '.gif'   = 'image/gif'
  '.ico'   = 'image/x-icon'
  '.woff'  = 'font/woff'
  '.woff2' = 'font/woff2'
  '.ttf'   = 'font/ttf'
  '.txt'   = 'text/plain; charset=utf-8'
  '.md'    = 'text/plain; charset=utf-8'
}

function Responder {
  param($stream, [int]$codigo, [string]$motivo, [string]$tipo, [byte[]]$corpo, [switch]$semCorpo)

  $cabecalho = "HTTP/1.1 $codigo $motivo`r`n" +
               "Content-Type: $tipo`r`n" +
               "Content-Length: $($corpo.Length)`r`n" +
               "Cache-Control: no-store`r`n" +
               "Connection: close`r`n`r`n"

  $bytesCabecalho = [System.Text.Encoding]::ASCII.GetBytes($cabecalho)
  $stream.Write($bytesCabecalho, 0, $bytesCabecalho.Length)
  if (-not $semCorpo -and $corpo.Length -gt 0) {
    $stream.Write($corpo, 0, $corpo.Length)
  }
  $stream.Flush()
}

function PaginaErro {
  param([int]$codigo, [string]$motivo, [string]$detalhe)
  return @"
<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>$codigo — $motivo</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a0b;color:#f5f2ec;
       font-family:system-ui,sans-serif;text-align:center;padding:2rem}
  h1{font-size:3rem;color:#c6a056;margin:0 0 .5rem}
  p{color:#a9a39a;margin:.25rem 0}
  a{color:#e0c084}
</style></head>
<body><main>
  <h1>$codigo</h1>
  <p>$motivo</p>
  <p>$detalhe</p>
  <p><a href="/">Voltar para o início</a></p>
</main></body></html>
"@
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $porta)

try {
  $listener.Start()
} catch {
  Write-Host ""
  Write-Host "  Nao foi possivel abrir a porta $porta." -ForegroundColor Red
  Write-Host "  Ela pode estar em uso. Feche o outro servidor ou mude a porta em servidor.ps1." -ForegroundColor Yellow
  Write-Host ""
  Read-Host "  Pressione Enter para sair"
  exit 1
}

Write-Host ""
Write-Host "  FABIO CABELEIREIRO" -ForegroundColor Yellow
Write-Host "  Servidor local ativo" -ForegroundColor Green
Write-Host ""
Write-Host "  Neste computador:" -ForegroundColor DarkGray
Write-Host "  http://localhost:$porta" -ForegroundColor Cyan
Write-Host ""
Write-Host "  No celular (mesma rede Wi-Fi):" -ForegroundColor DarkGray
if ($enderecos.Count -gt 0) {
  foreach ($ip in $enderecos) {
    Write-Host "  http://${ip}:$porta" -ForegroundColor Cyan
  }
} else {
  Write-Host "  (nenhum endereco de rede encontrado)" -ForegroundColor Yellow
}
Write-Host ""
Write-Host "  Pastas: /servicos.html  /agendamento.html  /contato.html" -ForegroundColor DarkGray
Write-Host "  Pasta do site: $raiz" -ForegroundColor DarkGray
Write-Host "  Para parar: Ctrl+C ou feche esta janela." -ForegroundColor DarkGray
Write-Host ""

try {
  while ($true) {
    $cliente = $listener.AcceptTcpClient()

    try {
      $cliente.ReceiveTimeout = 5000
      $stream = $cliente.GetStream()
      $leitor = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)

      $linhaRequisicao = $leitor.ReadLine()

      # Descarta os cabeçalhos
      while ($true) {
        $linha = $leitor.ReadLine()
        if ($null -eq $linha -or $linha -eq '') { break }
      }

      if ([string]::IsNullOrWhiteSpace($linhaRequisicao)) {
        Responder $stream 400 'Bad Request' 'text/html; charset=utf-8' ([System.Text.Encoding]::UTF8.GetBytes((PaginaErro 400 'Requisição inválida' '')))
        continue
      }

      $partes = $linhaRequisicao.Split(' ')
      $metodo = $partes[0]
      $alvo = if ($partes.Length -gt 1) { $partes[1] } else { '/' }

      # Remove query string e decodifica
      $caminho = $alvo.Split('?')[0]
      $caminho = [System.Uri]::UnescapeDataString($caminho)
      if ($caminho -eq '/' -or $caminho -eq '') { $caminho = '/index.html' }

      $relativo = $caminho.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
      $completo = [System.IO.Path]::GetFullPath((Join-Path $raiz $relativo))

      $dentro = $completo.StartsWith($raiz, [System.StringComparison]::OrdinalIgnoreCase)

      if (-not $dentro) {
        $corpo = [System.Text.Encoding]::UTF8.GetBytes((PaginaErro 403 'Acesso negado' 'Caminho fora da pasta do site.'))
        Responder $stream 403 'Forbidden' 'text/html; charset=utf-8' $corpo
        Write-Host ("  {0} {1} -> 403" -f $metodo, $caminho) -ForegroundColor Yellow
        continue
      }

      if (-not (Test-Path -LiteralPath $completo -PathType Leaf)) {
        $corpo = [System.Text.Encoding]::UTF8.GetBytes((PaginaErro 404 'Página não encontrada' "Nada em <code>$caminho</code>."))
        Responder $stream 404 'Not Found' 'text/html; charset=utf-8' $corpo
        Write-Host ("  {0} {1} -> 404" -f $metodo, $caminho) -ForegroundColor Yellow
        continue
      }

      $extensao = [System.IO.Path]::GetExtension($completo).ToLowerInvariant()
      $tipo = if ($tipos.ContainsKey($extensao)) { $tipos[$extensao] } else { 'application/octet-stream' }
      $conteudo = [System.IO.File]::ReadAllBytes($completo)

      Responder $stream 200 'OK' $tipo $conteudo -semCorpo:($metodo -eq 'HEAD')
      Write-Host ("  {0} {1} -> 200 ({2} KB)" -f $metodo, $caminho, [math]::Round($conteudo.Length / 1KB, 1)) -ForegroundColor DarkGray
    } catch {
      # Cliente desconectou no meio — ignora e segue
    } finally {
      $cliente.Close()
    }
  }
} finally {
  $listener.Stop()
  Write-Host ""
  Write-Host "  Servidor encerrado." -ForegroundColor Yellow
}
