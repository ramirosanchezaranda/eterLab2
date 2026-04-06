<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>ETER • Web 3D Editor</title>
  <style>
    :root {
      --bg: #f6f4ef;
      --fg: #111;
      --muted: #666;
      --line: #1a1a1a22;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    * { box-sizing: border-box; }
    html, body {
      height: 100%;
      margin: 0;
      background: var(--bg);
      color: var(--fg);
      font-family: var(--mono);
    }
    .container {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
    }
    .brand {
      font-size: 14px;
      margin-bottom: 8px;
    }
    .brand b {
      font-weight: 900;
      letter-spacing: 1px;
    }
    .sub {
      font-size: 12px;
      color: var(--muted);
      margin-bottom: 32px;
      text-align: center;
      max-width: 500px;
    }
    .card {
      border: 1px solid var(--line);
      background: #fff;
      border-radius: 16px;
      padding: 24px;
      max-width: 400px;
      width: 100%;
      text-align: center;
    }
    .card-title {
      font-size: 16px;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .card-desc {
      font-size: 12px;
      color: var(--muted);
      margin-bottom: 20px;
      line-height: 1.5;
    }
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      justify-content: center;
      margin-bottom: 20px;
    }
    .tag {
      font-size: 10px;
      color: var(--muted);
      border: 1px solid var(--line);
      border-radius: 999px;
      padding: 4px 10px;
    }
    .btn {
      display: inline-block;
      background: #111;
      color: #fff;
      padding: 12px 24px;
      border-radius: 10px;
      font-family: var(--mono);
      font-size: 13px;
      text-decoration: none;
      transition: transform 0.1s;
    }
    .btn:hover {
      transform: translateY(-1px);
    }
    .btn:active {
      transform: translateY(1px);
    }
    .info {
      margin-top: 24px;
      font-size: 11px;
      color: var(--muted);
      max-width: 400px;
      text-align: center;
      line-height: 1.5;
    }
    .info code {
      background: #fff;
      border: 1px solid var(--line);
      padding: 2px 6px;
      border-radius: 4px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="brand">[*] <b>ETER.TOOLS</b></div>
    <div class="sub">
      Editor 3D con sistema de calidad configurable.
      Inicia en LOW para carga rápida.
    </div>
    
    <div class="card">
      <div class="card-title">ETER • Web3D Editor</div>
      <div class="card-desc">
        Editor 3D estilo Spline con primitivas, metaballs, materiales PBR y post-procesamiento.
      </div>
      <div class="tags">
        <span class="tag">Metaballs</span>
        <span class="tag">Glass/Chrome</span>
        <span class="tag">Bloom</span>
        <span class="tag">Export GLB</span>
      </div>
      <a class="btn" href="apps/eter-web3d-editor/index.html">Abrir Editor</a>
    </div>
    
    <div class="info">
      <strong>Atajos de calidad:</strong><br>
      <code>Ctrl+1</code> Low · 
      <code>Ctrl+2</code> Med · 
      <code>Ctrl+3</code> High · 
      <code>Ctrl+4</code> Ultra
    </div>
  </div>
</body>
</html>
