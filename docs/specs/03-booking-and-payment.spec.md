# Spec TDD 03 — Reserva, Cálculo de Precios, Pago Simulado y Confirmación Atómica (`CAP-04`)

**Requisitos cubiertos:** `RF-015`..`RF-018`, `RF-021`..`RF-027`, `RF-040`..`RF-043`, `RF-050`, `RF-051`, `RF-055`, `RF-058`..`RF-060`, `RC-005`, `RC-007`, `RC-015`, `RC-016`, `RC-029`, `RES-006`.  
**Archivos de prueba destino (Vitest + Playwright):**
- `tests/unit/pricing.test.ts`
- `tests/integration/booking-confirmation.test.ts`
- `tests/api/payment-and-confirmation.test.ts`
- `tests/e2e/checkout-and-payment.spec.ts`

---

## 1. Casos TDD — Cálculo determinista de importes y comprobantes (Unit)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-BOOK-001` | `RF-016`, `RF-060`, `RN-005`, `RN-015` | Función `2D` (`basePriceCents=1000`, `formatSurchargeCents=0`), `F7` (`ESTANDAR`, `0`), `F8` (`PREFERENCIAL`, `250`), `A1` (`VIP`, `500`) | Se calcula desglose y formato `USD` de `[F7, F8, A1]` | Precios exactos `[1000, 1250, 1500]`, `totalCents === 3750` y formato `"$37.50"` sin errores de punto flotante. |
| `TC-BOOK-002` | `RF-016`, `RN-005` | Función `IMAX` (`basePriceCents=1200`, `formatSurchargeCents=400`), 2 asientos `VIP` (`500`) | Se calcula desglose | Cada asiento vale `2100` centavos (`"$21.00"`) y `totalCents === 4200` (`"$42.00"`). |
| `TC-BOOK-003` | `RF-021`, `RN-019` | Generador de código de confirmación | Se generan `1.000` códigos | El `100 %` cumple `^CS-[A-Z2-9]{8}$` (sin `0/O/1/I`) y registra `0` colisiones. |

---

## 2. Casos TDD — Transacciones atómicas de confirmación e idempotencia (Integration)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-BOOK-004` | `RF-027`, `RF-021`, `RN-004` | Hold vigente de A sobre `[F7, F8]` con modalidad `DIGITAL` | Confirma con `Idempotency-Key: "k-001"` y `APPROVE` en `t < expiresAt` | `bookings.status === 'CONFIRMADA'`, `confirmation_code` cumple `RN-019`, `booking_seats` congela precios de `F7, F8`, `seat_holds` vacío y sala reporta `OCUPADO`. |
| `TC-BOOK-005` | `RF-024`, `RF-027`, `RF-021`, `DP-05` | Hold vigente de A sobre `[F7]` con modalidad `EN_CAJA` | Confirma con `Idempotency-Key: "k-002"` y `ISSUE_BOX_OFFICE` | `bookings.status === 'CONFIRMADA_EN_CAJA'`, `confirmation_code` emitido, `F7` queda permanentemente `OCUPADO` en `booking_seats`. |
| `TC-BOOK-006` | `RF-041`, `RN-006` | Hold vigente de A sobre `[F7, F8]` (`DIGITAL`) en `t0 + 60s` (`expiresAt = t0 + 300s`) | Confirma con `DECLINE` (y en caso paralelo `ERROR`), luego reintenta con `APPROVE` y nueva clave en `t0 + 90s` | `422` (`PAYMENT_DECLINED`) o `502` (`PAYMENT_SIMULATION_ERROR`), `status` sigue `RETENIDA`, `0` filas en `booking_seats`; reintento posterior con `APPROVE` confirma exitosamente `[F7, F8]`. |
| `TC-BOOK-007` | `RF-042`, `EP-01`, `RN-008` | Hold de A sobre `[F7, F8]` con `expiresAt = t0 + 300s` | Reloj avanza a `t0 + 300s` (borde exacto) y A confirma con `APPROVE` | `410 Gone` (`HOLD_EXPIRED`), `status = 'EXPIRADA'`, `0` filas en `booking_seats` y `seat_holds`. |
| `TC-BOOK-008` | `RF-043`, `RN-012`, `EP-02` | Hold vigente de A sobre `[F7]` (`DIGITAL`) | A dispara 5 solicitudes concurrentes (`Promise.all`) con la misma `Idempotency-Key: "k-same"` y `APPROVE` | Las 5 devuelven `200 OK` con idéntico `confirmationCode` y `bookingId`; existe exactamente `1` fila en `booking_seats`. |
| `TC-BOOK-009` | `RF-027`, `RC-007` | Inyección de fallo de escritura antes de `COMMIT` | Se ejecuta confirmación de `[F7, F8]` | `BEGIN IMMEDIATE` ejecuta `ROLLBACK` total: ni `bookings` queda `CONFIRMADA` ni `booking_seats` tiene registros parciales. |
| `TC-BOOK-021` | `RF-058`, `RN-012` | Sesión A ya usó `Idempotency-Key: "k-used"` sobre `hold-1` | Sesión A envía `k-used` sobre `hold-2` (caso 1) o reintenta sobre `hold-1` cambiando `simulatedOutcome` (caso 2) | Ambos devuelven `409 Conflict` (`IDEMPOTENCY_KEY_CONFLICT`) sin confirmar `hold-2` ni alterar `hold-1`. |

---

## 3. Casos TDD — Contratos HTTP y Validaciones de Seguridad (API)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-BOOK-010` | `RF-016`, `RC-016` | Asiento `F7` con precio servidor `1500` centavos | Cliente envía `POST /api/holds` con `totalCents: 1`, `unitPriceCents: 0` | Servidor rechaza campos no permitidos (`400`) o recalcula `1500` centavos ignorando precios del cliente. |
| `TC-BOOK-011` | `RF-050` | Hold vigente sin modalidad seleccionada | `POST /api/holds/{holdId}/confirm` con `Idempotency-Key: "k-1"` | `400 Bad Request` (`PAYMENT_METHOD_REQUIRED`). |
| `TC-BOOK-012` | `RF-024` | Hold vigente | `PATCH /api/holds/{holdId}/payment-method` con `{ paymentMethod: "CRYPTO" }` o `{}` | `400 Bad Request` (`INVALID_PAYMENT_METHOD`). |
| `TC-BOOK-013` | `RF-025`, `RF-043` | Hold vigente con `DIGITAL` | `POST /api/holds/{holdId}/confirm` sin `Idempotency-Key` | `400 Bad Request` (`IDEMPOTENCY_KEY_REQUIRED`). |
| `TC-BOOK-014` | `RF-025`, `RES-006` | Hold vigente con `EN_CAJA` | `POST /api/holds/{holdId}/confirm` con `simulatedOutcome: "DECLINE"` | `400 Bad Request` (`INVALID_PAYMENT_METHOD`); `0` llamadas HTTP salientes. |
| `TC-BOOK-015` | `RF-040`, `RF-051`, `RF-039`, `RF-055` | Reserva confirmada `bk-001` de sesión A | 1) A llama `GET /api/bookings/bk-001`; 2) A llama `PUT /seats`, `PATCH /payment-method`, `DELETE` sobre `bk-001`; 3) B llama `GET /api/bookings/bk-001`; 4) A llama `GET /api/bookings/bk-404` | 1) `200 OK` inmutable; 2) `409` (`BOOKING_ALREADY_CONFIRMED`); 3) `403` (`HOLD_FORBIDDEN`); 4) `404` (`BOOKING_NOT_FOUND`). |
| `TC-BOOK-016` | `RF-022`, `RC-015` | Ruta de BD inaccesible o corrupta | `GET /api/movies` o `POST /api/holds` | `503 Service Unavailable` (`DATABASE_UNAVAILABLE`), `Cache-Control: no-store`, sin rutas ni trazas `SQLITE_*`. |
| `TC-BOOK-022` | `RF-055` | `hold-404` inexistente | `GET /api/holds/hold-404` | `404 Not Found` (`HOLD_NOT_FOUND`). |

---

## 4. Casos TDD — Flujo de Checkout, Pago Simulado y Red (E2E Playwright)

| ID | Requisito | Dado (Precondición) | Cuando (Acción) | Entonces (Aserciones exactas) |
| --- | --- | --- | --- | --- |
| `TC-BOOK-017` | `RF-015`, `RF-017`, `RF-023`, `RF-024`, `RF-026`, `RF-021`, `RF-060` | Sesión A seleccionó `[F7, F8]` en `sh-001` | Avanza a resumen → verifica precios `$X.XX` y hora en `America/Guayaquil` → elige `DIGITAL` → confirma `APPROVE` | Muestra comprobante con código `^CS-[A-Z2-9]{8}$`, fecha UTC + local y estado `CONFIRMADA`; al recargar persiste (`RF-040`). |
| `TC-BOOK-018` | `RF-023`, `RF-024`, `RF-026`, `RF-027` | Sesión A seleccionó `[F7]` en `sh-001` | Elige `EN_CAJA` y confirma emisión | Muestra comprobante `CONFIRMADA_EN_CAJA` con total `$X.XX`; otra sesión ve `F7` como `OCUPADO`. |
| `TC-BOOK-019` | `RF-026`, `RF-041`, `RF-022` | Sesión A en pago `DIGITAL` con hold vigente sobre `[F7]` | Ejecuta `DECLINE` → observa alerta → reintenta con `APPROVE` antes de `expires_at` | Alerta `role="alert"` con «Reintentar pago» y «Cambiar modalidad» sin perder `[F7]`; reintento confirma exitosamente. |
| `TC-BOOK-020` | `RF-018` | Sesión A en pago con `[F7, F8]` y `DIGITAL` | Pulsa «Modificar asientos», agrega `F9` y vuelve al pago | Conserva `holdId`, actualiza resumen a `[F7, F8, F9]` con total en servidor y mantiene `DIGITAL`. |
| `TC-BOOK-023` | `RF-059`, `RC-029` | Sesión A lista para confirmar compra | Se provoca doble clic rápido (`< 300 ms`) en «Confirmar compra» | El botón se deshabilita durante la mutación y se dispara exactamente `1` petición `POST /api/holds/{id}/confirm`. |
| `TC-BOOK-024` | `RF-059`, `RF-043` | Sesión A lista para confirmar compra | Se aborta la primera petición de red en `POST /api/holds/{id}/confirm`, se restaura la red y el usuario pulsa «Reintentar» | La UI muestra aviso de fallo de conexión con «Reintentar» y al reintentar envía exactamente la **misma** `Idempotency-Key`, completando `1` sola confirmación. |
