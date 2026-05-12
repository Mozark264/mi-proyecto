# Vella - App de Encuentros Premium (PRD v4 — FINAL)

## Visión
Plataforma móvil +18 internacional (11 idiomas) que conecta creadores adultos con suscriptores. Verificación de encuentros con check-in GPS dual + reseñas mutuas. Sistema económico que premia diversidad sobre repetición.

## Stack
- Frontend: React Native + Expo Router (SDK 54), 5 tabs
- Backend: FastAPI + MongoDB
- Auth: JWT (bcrypt), registro 3 pasos con SELFIE OBLIGATORIO (cámara frontal)
- AI: Claude haiku-4-5 vía Emergent Universal Key — moderación + censura
- i18n: 11 idiomas (en, es, fr, de, nl, ar, zh, ja, hi, ko, ru), default EN, persistido en AsyncStorage
- Pagos: MOCKEADOS

## Tabs (5)
1. **Descubrir** — feed grid de creadores. Botón filtros (icon options) top-right con badge contador. Panel desplegable inline con filtros (ciudad, edad min-max, pelo, piel, complexión, switches disponibilidad/sitio/verificados) → botón "Buscar" aplica.
2. **Encuentros** — historial y próximos
3. **Ranking** — leaderboard ordenable por: rating, encuentros, parejas únicas (diversidad)
4. **Chat** — conversaciones
5. **Perfil** — propio + wallet + icono engranaje top-right → /settings

## Pantallas adicionales
- **/settings** — selector 11 idiomas, editar perfil, notificaciones, términos, privacidad, sobre, ayuda, admin, logout
- **/edit-profile** — editar todos los campos + galería fotos + avatar
- **/admin** — lista pendientes con selfie + aprobar/rechazar
- **/terms**, **/privacy**, **/about** — legal y descripción
- **/creator/[id]** — perfil público con reseñas
- **/encounter/[id]** — detalle con check-in GPS y reseña
- **/post/create** — creador publica
- **/chat/[id]** — conversación 1:1

## Sistema económico (final)
| Caso | Sobre base | Quién |
|---|---|---|
| Encuentro NUEVO compañero | +20% | 100% creador |
| Encuentro REPETIDO | +10% | 100% creador |
| Sitio aportado por creador | +15% | 100% creador |
| Plataforma | 20% del base | Plataforma |
| Descuento fidelidad (sólo repetidos) | -5% por encuentro previo (máx -25%) | Suscriptor |

## Verificación de identidad (3 capas)
1. Confirmación +18 al registro
2. Selfie obligatorio con cámara frontal (no galería)
3. DNI + revisión manual del admin (`/admin` UI funcional)
- Status: pending → verified / rejected
- Demos auto-verified

## Reseñas
- Tras encuentro verificado: 1-5★ + comentario
- **Doble censura**: regex local (palabras vulgares ES/EN/FR/DE) + Claude haiku-4-5
- Visibles en perfil del creador

## Verificación de encuentros
1. Reserva con tipo de sitio (hotel/motel/casa/coche/lugar libre) + quién aporta
2. Check-in GPS dual (<100m verifica)
3. Fallback: reseñas mutuas verifican

## Nuevos endpoints v4
- `GET /api/admin/pending` — lista usuarios pendientes
- `POST /api/admin/users/{id}/approve` — verifica
- `POST /api/admin/users/{id}/reject` — rechaza

## Limitaciones MVP (no bloqueantes)
- Pagos reales requieren CCBill/Segpay/Verotel
- OCR DNI manual (selfie+DNI mostrados en /admin para review humano)
- Detección menores en imágenes (PhotoDNA/AWS Rekognition)
- Bluetooth proximity (build nativo)
- OTP SMS / Google OAuth
- Push notifications (Firebase/APNs)
- Admin endpoints SIN role check (cualquier user autenticado puede aprobar — añadir `is_admin` flag para producción)
- 9 de 11 idiomas tienen subset de traducciones (tabs+settings); EN/ES completos. Resto fallback a EN

## Smart business enhancement
- **Diversidad económica**: creadores ganan +20% bonus por nuevo compañero vs solo +10% por repetido → fomenta variedad de encuentros, mejora pool de suscriptores activos, multiplica LTV de plataforma
- **Loyalty descuento exponencial** suscriptor: hasta -25% acumulado por fidelidad → lock-in
- **Internacionalización 11 idiomas** desde MVP → expansión global inmediata
- **Ranking gamificado** con 3 modos (mejor valorados, más encuentros, más diversos) → engagement creadores

## Diseño
"Jewel & Luxury" — Onyx (#0A0A0A) + Ruby (#8B0000) + Gold (#D4AF37). Glassmorphism.
