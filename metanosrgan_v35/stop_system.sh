#!/bin/bash
# MetanoSRGAN Elite v3.5 — Script de Parada
echo "Deteniendo MetanoSRGAN Elite v3.5..."
pkill -f "api_server_v35" 2>/dev/null && echo "  ✓ API Server detenido" || echo "  API Server no estaba corriendo"
pkill -f "scheduler_24_7" 2>/dev/null && echo "  ✓ Scheduler detenido" || echo "  Scheduler no estaba corriendo"
echo "Sistema detenido."
