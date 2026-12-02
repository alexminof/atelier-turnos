# Atelier Turnos — SaaS de Gestión de Turnos para Peluquerías & Barberías

Aplicación web **Frontend / SaaS interactiva** construida con **React, TypeScript y Tailwind CSS** que combina un **portal de reservas online para clientes** con un **dashboard administrativo completo** para la gestión diaria de un salón.

> Pensada como proyecto de portafolio orientado a demostrar arquitectura modular, lógica de dominio pura, manejo de estado complejo, validaciones, visualización de datos y UX/UI moderna.

## Demo en vivo

- **Portal de reservas:** https://alexminof.github.io/atelier-turnos/#/reservar
- **Panel de administración:** https://alexminof.github.io/atelier-turnos/#/admin — contraseña demo `atelier2026`

> Los datos que se ven son **sintéticos** (se generan al vuelo) y persisten solo en tu navegador (`localStorage`). No hay datos reales de clientes ni backend.

---

## Funcionalidades principales

### 1. Portal Público de Reservas (`#/reservar`)
- **Wizard en 4 pasos con resumen en vivo:** Selección de servicio por categoría → elección de profesional (o *"Cualquier profesional disponible"*) → selector de fecha y horarios libres → formulario validado de cliente.
- **Cálculo inteligente de horarios:** Verifica duración real del servicio, días laborales, pausas de almuerzo y evita superposiciones con turnos existentes.
- **Asignación automática balanceada:** Al elegir *"Cualquier profesional"*, prioriza estilistas con especialidad en esa categoría y menor carga diaria.
- **Autogestión ("Mis Turnos"):** Consulta por código de reserva (ej. `AT-1044`), teléfono o nombre, con posibilidad de cancelar el turno y liberar el horario al instante.

### 2. Dashboard Administrativo SaaS (`#/admin` — con acceso protegido)
- **Pantalla de login y sesión (`sessionStorage`):** Al ingresar a `#/admin` sin sesión activa solicita contraseña de administrador, con botón de **Cerrar sesión** para bloquear el acceso en cualquier momento.
  - Contraseña demo por defecto: `atelier2026` (puedes personalizarla con la variable de entorno `VITE_ADMIN_PASSWORD` en un archivo `.env.local`; al definirla, el acceso demo deja de mostrarse en pantalla).
  - *Nota técnica:* en esta demo frontend la validación protege la navegación en el navegador; en un entorno productivo con datos reales debe respaldarse con autenticación en el servidor (JWT / cookies `HttpOnly`).
- **Resumen & Métricas:** KPIs del día (turnos, ingresos estimados vs. cobrados, tasa de ocupación, comparación semanal), gráfico de barras interactivo de los últimos 7 días y distribución por categoría de servicio.
- **Agenda Diaria y Tabla Avanzada:**
  - **Grilla visual por estilista** con bloques proporcionales a la duración del servicio y franjas de almuerzo.
  - **Vista tabla** con búsqueda por cliente/código y filtros por estado y profesional.
  - **Alta rápida desde recepción** y modal de detalle para cambiar estado (`Pendiente → Confirmado → En atención → Completado / Cancelado / No asistió`) o reprogramar sin conflictos.
- **CRM de Clientes:** Base de clientes vinculada automáticamente por teléfono con conteo de visitas, última fecha y gasto acumulado.
- **Catálogo de Servicios y Equipo:** Alta/edición de servicios (duración, precio, categoría, pausa) y gestión de disponibilidad de estilistas.
- **Persistencia local + Reset Demo:** Almacena cambios en `localStorage` con datos iniciales generados dinámicamente respecto a la fecha actual y botón para restaurar los datos demo en 1 clic.

---

## Stack Tecnológico

- **React 18** + **TypeScript** (modo estricto)
- **Vite** (entorno de desarrollo y build)
- **Tailwind CSS** (diseño responsivo mobile-first)
- **Lucide React** (iconografía)
- **Vitest** + **Testing Library** (tests unitarios de lógica de negocio)

---

## Arquitectura del Proyecto

```text
src/
├── components/
│   ├── admin/          # Dashboard, gráfico 7 días, grilla agenda, CRM y catálogo
│   ├── booking/        # Portal público de reservas en 4 pasos + consulta de turnos
│   └── ui/             # Modal accesible, StatusBadge, ToastContainer
├── context/            # Estado global reactivo y acciones de negocio (SalonContext)
├── data/               # Seed dinámico relativo a hoy + capa de persistencia localStorage
├── domain/             # Funciones puras (disponibilidad, analíticas, validadores, formatos)
│   └── __tests__/      # Tests unitarios con Vitest
└── types/              # Contratos TypeScript del dominio
```

La lógica crítica (detección de superposición de intervalos, disponibilidad de slots, cálculo de ocupación e ingresos) está desacoplada de React dentro de `src/domain/`, lo que facilita testearla de forma aislada o migrarla a un backend REST/GraphQL.

---

## Cómo ejecutarlo localmente

### Requisitos previos
- [Node.js](https://nodejs.org/) (v18 LTS o superior) y `npm`.

### Instalación y uso

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar servidor de desarrollo
npm run dev

# 3. Ejecutar tests unitarios
npm test

# 4. Verificar tipos y generar build de producción
npm run build
```

---

## Próximos pasos sugeridos (para seguir escalándolo)
- Conectar `SalonContext` a una API REST (Node/Express, NestJS o Spring Boot) + PostgreSQL/Prisma.
- Agregar recordatorios automáticos por WhatsApp/Email mediante webhooks o cron jobs.
- Integrar seña/pago anticipado con Mercado Pago Checkout Pro o Stripe.
