# Tlachia

Trazabilidad de ganado bovino **del arete al anaquel**, con integridad anclada en **Solana**.
*Tlachia* — "observar" en náhuatl.

```
Next.js 16 (App Router) · tRPC 11 · Prisma 7 (driver adapter `pg`) + PostgreSQL · Auth.js v5 · Zod 4 · Node 26 · pnpm 12
next-intl (es/en) · Tailwind 4 · motion · three.js (r3f) · Anchor 0.31 (Rust) · @solana/web3.js
```

## Arquitectura

```
UI (RSC + client)  →  tRPC (envelope ok/fail)  →  servicios de dominio  →  Prisma/Postgres
                               ↘ src/lib/trace (puro: formularios, flujo, reglas, hash) ↙
outbox (TraceEvent.anchorStatus) → anchor-worker → programa Anchor `tlachia` en Solana
```

- **Ledger off-chain**: cada `TraceEvent` es inmutable, validado por el registro de formularios
  (`src/lib/trace/forms.ts`), evaluado por reglas de cumplimiento (`rules.ts`) y encadenado con sha256.
- **Anclaje on-chain**: una PDA `Asset` por animal guarda solo el *head* de la cadena. Costo constante,
  sin PII on-chain. El worker ancla fuera de cualquier transacción de BD (`/api/cron/anchor` + `after()`).
- **Verificación pública**: `/trace/<arete|TL-XXXX-XXXX>` recalcula la cadena en el navegador y la compara
  con la cuenta en Solana.

## Módulos (etapas)

| Módulo | Eventos | Reglas |
|---|---|---|
| Registro | Alta (génesis), características | Arete SINIIGA normalizado y único |
| Crianza | Alimentación, pesaje | Periodo válido |
| Sanidad | Vacunación, tratamiento | El retiro de fármacos **bloquea** el sacrificio |
| Transporte | Recolección, entrega (traspaso de custodia) | Muerto a la llegada no entra a la cadena alimentaria; estrés térmico |
| Rastro | Sacrificio TIF, canal (NMX), almacenamiento, salida | Sacrificio único; canal ≤ peso vivo; cadena de frío ≤ 4 °C |
| Empaquetado | Recepción, corte, deshuese, rendimiento, inyección, empaque (genera QR) | Salida ≤ entrada; rendimiento bajo |
| Exhibición | Recepción, vitrina, venta (cierra la historia) | Sello violado, cadena de frío |

Custodia multi-organización: rancho → (transportista) → rastro → empacadora → retail. Cada organización
ve los animales que tuvo en custodia; sólo el custodio actual escribe. Autoridades (`REGULATOR`) leen todo.

## Desarrollo

```bash
cp .env.example .env               # completa AUTH_SECRET
docker compose up -d db            # PostgreSQL 17
pnpm install                       # ejecuta prisma generate
pnpm db:migrate                    # crea el esquema (migración inicial)
pnpm db:seed                       # datos demo · contraseña: tlachia-demo
pnpm dev
```

Usuarios demo: `rancho@`, `rastro@`, `empaque@`, `tienda@`, `auditor@tlachia.dev`. QR demo: `TL-DEMO-0001`.

Sin `SOLANA_RELAYER_SECRET` la app funciona completa; los eventos quedan `PENDING` hasta configurar la cadena.
Ver [`blockchain/README.md`](blockchain/README.md) para compilar, probar y desplegar el programa.

## Estructura

```
blockchain/                   Anchor workspace (programa Rust, tests, scripts de despliegue)
prisma/                       schema.prisma · seed.ts
messages/{es,en}.json         i18n con paridad de claves
spec/trace/                   arquitectura, modelo de datos, decisiones, verificación
src/app/[locale]/(marketing)  landing (hero 3D con shader topográfico)
src/app/[locale]/(auth)       login · registro (usuario + organización)
src/app/[locale]/(app)        panel: dashboard · animales · eventos · organización
src/app/[locale]/trace/[code] vista pública verificable
src/app/[locale]/scan         escáner QR (BarcodeDetector nativo)
src/lib/trace                 formularios, flujo, reglas, hash (puro, isomórfico)
src/server/trace              acceso por fila, ledger, servicios, serializadores
src/server/chain              cliente del programa, relayer, worker de anclaje
```

## Licencia
MIT
