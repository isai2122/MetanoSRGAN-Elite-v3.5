#!/bin/bash
# ============================================================
# MetanoSRGAN Elite v3.5 — Script de Inicio del Sistema
# Arranca el API server + Scheduler 24/7 en background
# ============================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
LOGS_DIR="$SCRIPT_DIR/logs"
PID_DIR="$SCRIPT_DIR/logs"

mkdir -p "$LOGS_DIR"

echo "============================================"
echo "  MetanoSRGAN Elite v3.5 — Iniciando..."
echo "  $(date '+%Y-%m-%d %H:%M:%S')"
echo "============================================"

# ── Verificar Python ──────────────────────────────────────────
PYTHON=$(which python3.11 || which python3 || echo "")
if [ -z "$PYTHON" ]; then
    echo "ERROR: Python 3.11 no encontrado"
    exit 1
fi
echo "Python: $PYTHON ($($PYTHON --version))"

# ── Verificar dependencias ────────────────────────────────────
$PYTHON -c "import fastapi, uvicorn, schedule, requests, numpy" 2>/dev/null || {
    echo "Instalando dependencias..."
    pip3 install fastapi uvicorn schedule requests numpy aiohttp python-dotenv 2>/dev/null
}

# ── Detener procesos anteriores ───────────────────────────────
echo "Deteniendo procesos anteriores..."
pkill -f "api_server_v35" 2>/dev/null || true
pkill -f "scheduler_24_7" 2>/dev/null || true
sleep 2

# ── Iniciar API Server ────────────────────────────────────────
echo "Iniciando API Server en puerto 8000..."
cd "$BACKEND_DIR"
nohup $PYTHON api_server_v35.py > "$LOGS_DIR/api_server.log" 2>&1 &
API_PID=$!
echo "$API_PID" > "$PID_DIR/api_server.pid"
echo "  API Server PID: $API_PID"

# Esperar a que el servidor arranque
sleep 4
if curl -s http://localhost:8000/api/health > /dev/null 2>&1; then
    echo "  ✓ API Server OPERATIVO en http://localhost:8000"
else
    echo "  ⚠ API Server tardando en arrancar (revisar logs)"
fi

# ── Iniciar Scheduler 24/7 ────────────────────────────────────
echo "Iniciando Scheduler 24/7..."
nohup $PYTHON scheduler_24_7.py > "$LOGS_DIR/scheduler.log" 2>&1 &
SCHED_PID=$!
echo "$SCHED_PID" > "$PID_DIR/scheduler.pid"
echo "  Scheduler PID: $SCHED_PID"

echo ""
echo "============================================"
echo "  SISTEMA OPERATIVO"
echo "  Dashboard: http://localhost:8000"
echo "  API Docs:  http://localhost:8000/api/docs"
echo "  Logs:      $LOGS_DIR/"
echo "============================================"
echo ""
echo "Para detener: ./stop_system.sh"
echo "Para ver logs: tail -f $LOGS_DIR/api_server.log"
