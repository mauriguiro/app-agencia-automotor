# Changelog

Todos los cambios notables de **AutoControl Agencia Automotor** se documentan en este archivo.
El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto sigue [Versionado Semántico](https://semver.org/lang/es/).

## [1.2.1] - 2026-12-30

### Corregido
- **Subida múltiple de fotos sin error HTTP 413 (Vercel 4.5 MB):**
  - Se agregó optimización y compresión automática en el navegador (`src/utils/imageCompress.ts`, máx. 1600px JPEG) antes de subir cada imagen, reduciendo fotos de cámara móvil de 4–12 MB a ~200–400 KB.
  - La subida de fotos ahora se realiza de forma secuencial (una por petición) con indicador de progreso en vivo (*"Subiendo foto X de Y..."*) tanto al dar de alta/editar un vehículo como desde el botón **Agregar fotos** de la ficha.
- **Fotos perdidas al dar de alta un vehículo:**
  - Corregido el guardado en `handleSaveVehicle` para registrar el vehículo inmediatamente en estado y subir todas sus fotos pendientes de manera segura e incremental.
  - Corregido el ciclo de vida de las miniaturas de vista previa en `VehicleFormModal` (evitando revocar URLs activas al sumar más fotos).
  - Ampliado el filtro de archivos de imagen en frontend y backend (`server/app.js`) para aceptar fotos de celulares cuyo MIME type viene vacío pero tienen extensión de imagen válida.

## [1.2.0] - 2026-12-30

### Agregado
- **Tarjetas KPI interactivas con lista rápida de 1 renglón** (`KpiSectionList`):
  - Al tocar cualquiera de las 4 tarjetas principales (**En Stock Disponibles**, **En Preparación**, **Vendidos**, **Capital en Stock / Unidades Activas**) se despliega una lista compacta mostrando únicamente **Marca + Modelo**, **Año** y **Precio** (respetando la moneda seleccionada: Original, ARS o USD).
  - Al tocar cualquier renglón de la lista se despliega in-situ la ficha completa de la unidad (`VehicleCard` completa con fotos, documentación, gastos y acciones).

### Mejorado
- **Versión del vehículo siempre en mayúsculas:** normalización automática en vivo al escribir, editar y guardar en el formulario (`VehicleFormModal`) y en la sanitización del servidor (`server/store.js`).
- **Precios con separadores de miles:** los campos **Precio de Compra / Toma**, **Precio de Venta Publicado** y **Precio final de venta** formatean automáticamente separadores de miles al escribir o pegar (ej. `6.800.000`, `8.900.000`) manteniendo teclado numérico en celular (`inputMode="numeric"`).

## [1.1.0] - 2026-12-30

### Agregado
- **Modo Oscuro completo** para toda la aplicación:
  - Selector de tema Claro/Oscuro en la barra superior, menú lateral, pantalla de inicio de sesión/configuración inicial (`AuthScreen`) y en la sección **Configuración → Apariencia**.
  - Persistencia automática de la preferencia en `localStorage` (`autocontrol_theme`), detección automática del tema del sistema (`prefers-color-scheme`) cuando no hay preferencia previa, y script de inicialización temprana en `index.html` para evitar destellos blancos al cargar.
  - Actualización dinámica de `<meta name="theme-color">` y `color-scheme` para integración nativa en celulares (PWA) y controles de formulario.
  - Cobertura de superficies, bordes, textos, formularios, modales, badges semánticos, scrollbars y botones activos en todos los módulos (Stock, Clientes, Señas y Reservas, Agenda, Caja, Boletos y Recibos, Conversor ARS/USD, Configuración y Login).
  - Preservación de la apariencia real de patentes Mercosur (`.keep-light`) y de la hoja blanca imprimible en la vista previa y salida de impresión/PDF de Boletos y Recibos (`.print-document`).
- Indicador visible de versión (`v1.1.0`) en el menú lateral y en el panel de estado de infraestructura en Configuración.
- Archivo `CHANGELOG.md` con historial de versiones.

### Infraestructura
- Configuración completa de variables de entorno en Vercel Producción y Preview: Neon PostgreSQL (`DATABASE_URL`), sesiones JWT seguras (`JWT_SECRET`) y almacenamiento de fotos en la nube con Cloudinary (`CLOUDINARY_*`).

## [1.0.0] - 2026-12-14

### Agregado
- Lanzamiento inicial de **AutoControl Agencia Automotor**.
- Gestión integral de stock de vehículos por patente con fotos, checklist de documentación, gastos internos y cálculo de margen.
- Módulos completos de Clientes/Interesados, Señas y Reservas sincronizadas con Stock y Caja, Agenda/Turnos, Caja y Gastos, Boletos y Recibos imprimibles, y Conversor ARS/USD con dólar en vivo.
- Sistema de autenticación con roles (**Administrador** y **Vendedor**), Modo Cliente y soporte híbrido Local JSON + Nube (Neon PostgreSQL + Cloudinary + Vercel PWA).
