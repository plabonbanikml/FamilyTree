$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$VenvPython = Join-Path $ScriptDir ".venv\Scripts\python.exe"
$ServerPy = Join-Path $ScriptDir "server.py"

if (-not (Test-Path $VenvPython)) {
  Write-Error "Virtual environment not found at $VenvPython. Run: python -m venv .venv and install requirements.txt."
  exit 1
}

if (-not $env:LOCAL_PHOTO_ID_MODEL_DIR) {
  $env:LOCAL_PHOTO_ID_MODEL_DIR = Join-Path $ScriptDir "models\buffalo_l"
}
if (-not $env:LOCAL_PHOTO_ID_PORT) {
  $env:LOCAL_PHOTO_ID_PORT = "8091"
}

Write-Host "Starting FamilyTree local InsightFace buffalo_l service on 127.0.0.1:$env:LOCAL_PHOTO_ID_PORT ..."
& $VenvPython $ServerPy
