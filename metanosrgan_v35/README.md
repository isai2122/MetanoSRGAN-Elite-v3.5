# MetanoSRGAN Elite v3.5

**Sistema de Detección de Metano 24/7 a 10 metros — Magdalena Medio, Colombia**

> Detección real de fugas de metano en infraestructura Ecopetrol/TGI usando datos satelitales Sentinel-5P de Copernicus. Sin simulaciones. Todo en producción.

---

## Arquitectura del Sistema

```
Copernicus Sentinel-5P (datos reales CH4)
        ↓
Open-Meteo API (viento en tiempo real)
        ↓
sentinel5p_downloader.py  ← Ingesta de datos reales
        ↓
detection_pipeline_v35.py ← Pipeline completo:
  1. Certificación Espectral (Methane Index)
  2. Cuantificación de Flujo (método IME)
  3. Proyección de Pluma (Wind Drift)
  4. Análisis de Persistencia
  5. Elite Score (0-120 pts)
  6. Generación de Tickets
        ↓
api_server_v35.py  ← FastAPI REST API
        ↓
frontend/index.html ← Dashboard Web 24/7
        ↓
scheduler_24_7.py  ← Ciclos automáticos cada 3h
```

## Instalación Rápida

```bash
# 1. Instalar dependencias
pip install -r requirements.txt

# 2. Iniciar el sistema completo
chmod +x start_system.sh stop_system.sh
./start_system.sh

# 3. Abrir el dashboard
open http://localhost:8000
```

## Endpoints de la API

| Endpoint | Método | Descripción |
|:---------|:-------|:------------|
| `/api/health` | GET | Estado de salud del sistema |
| `/api/status` | GET | Estado operativo completo |
| `/api/dashboard/summary` | GET | Resumen ejecutivo para el dashboard |
| `/api/detections/latest` | GET | Detecciones más recientes |
| `/api/detections/elite` | GET | Solo alertas con Elite Score ≥ 80 |
| `/api/pipeline/run` | POST | Ejecutar ciclo de detección manualmente |
| `/api/tickets` | GET | Lista de tickets de intervención |
| `/api/tickets/{id}` | GET | Contenido de un ticket específico |
| `/api/history` | GET | Historial completo de detecciones |
| `/api/wind/{lat}/{lon}` | GET | Datos de viento en tiempo real |
| `/api/infrastructure` | GET | Activos de infraestructura monitoreados |
| `/api/report/latest` | GET | Reporte operativo más reciente |
| `/api/docs` | GET | Documentación interactiva (Swagger) |

## Elite Score

El Elite Score (0-120 pts) combina 4 factores:

| Factor | Peso | Descripción |
|:-------|:-----|:------------|
| Intensidad | 50 pts | Anomalía de CH4 sobre el fondo (1920 ppb) |
| Proximidad | 25 pts | Distancia al activo de infraestructura |
| Persistencia | 35 pts | Días consecutivos de detección |
| Viento | 10 pts | Velocidad del viento (riesgo de dispersión) |

**Categorías:**
- 🔴 ≥ 100: ÉLITE CRÍTICO — Intervención inmediata
- 🟠 80-99: ÉLITE ALTO — Ticket de intervención generado
- 🟡 60-79: ALERTA PREVENTIVA — Monitoreo reforzado
- 🟢 40-59: VIGILANCIA — Seguimiento rutinario
- ⚫ < 40: MONITOREO RUTINARIO

## Infraestructura Monitoreada

10 activos del Magdalena Medio (Ecopetrol/TGI):
- Vasconia, Barrancabermeja, Sebastopol, Malena, Mariquita
- Casabe, Norean, Miraflores, Galán, Payoa

## Fuentes de Datos

- **CH4 real**: [Copernicus Atmosphere Monitoring Service (CAMS)](https://atmosphere.copernicus.eu/) via Open-Meteo Air Quality API
- **Viento en tiempo real**: [Open-Meteo](https://open-meteo.com/) — gratuito, sin API key
- **Productos satelitales**: [Sentinel-5P (ESA)](https://s5phub.copernicus.eu/) — L2__CH4___

## Estructura del Proyecto

```
metanosrgan_v35/
├── backend/
│   ├── sentinel5p_downloader.py    # Descarga datos reales de Copernicus
│   ├── detection_pipeline_v35.py   # Pipeline completo de detección
│   ├── api_server_v35.py           # FastAPI REST API
│   └── scheduler_24_7.py           # Scheduler automático 24/7
├── frontend/
│   └── index.html                  # Dashboard web completo
├── data/
│   ├── event_master_table.json     # Historial de eventos
│   ├── IA_STATUS_24_7.json         # Estado del sistema
│   └── reporte_operativo_*.json    # Reportes por ciclo
├── tickets/
│   └── ticket_*.md                 # Tickets de intervención
├── logs/
│   ├── api_server.log
│   └── scheduler.log
├── start_system.sh                 # Inicio del sistema
├── stop_system.sh                  # Parada del sistema
├── requirements.txt
└── .env.example
```

---

*MetanoSRGAN Elite v3.5 — Desarrollado para Ecopetrol/TGI — Magdalena Medio, Colombia*
*Datos: Copernicus Sentinel-5P (ESA) + Open-Meteo | Resolución: 10m | Frecuencia: 24/7 cada 3h*
