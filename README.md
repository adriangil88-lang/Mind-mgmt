# MIND MGMT digital

Digitalización jugable de *Mind MGMT* (Off the Page Games): humano vs humano y humano vs IA autoadaptativa, con los 14 módulos SHIFT.

- **Jugar:** abre `index.html` (archivo único, funciona en iPhone, iPad y PC).
- **Reglas dentro del juego:** botón 📖 (búsqueda y salto a la regla actual).
- **Motor:** `src/engine.js` (reglas), `src/ai1-3.js` (IA: creencia, Agentes, Reclutador). El perfil entrenado está en `tools/profile_trained.json`.
- **Reconstruir:** `python3 build.py` genera `mindmgmt.html` a partir de `src/`, `web/` y `assets/`.
- **Entrenar la IA:** `node tools/train.js <partidas> <segundos>`.
- Las FAQ del diseñador mandan sobre el reglamento; ver la sección «Aclaraciones» del reglamento integrado.

Proyecto de aficionado sin afiliación con Off the Page Games. Las imágenes del juego pertenecen a sus propietarios.

## Modo sin conexión
Tras `python3 build.py` y copiar mindmgmt.html a index.html, ejecutar `python3 tools/mk_offline.py` (regenera sw.js con versión nueva, offline-files.json e inyecta el aviso «Instalación completa» de offline.js).
