# Solicitudes de Transporte – Pacífico

Aplicación web y móvil para **aprobar o rechazar solicitudes de servicio de transporte** y **asignar transportistas**,
con dashboard, reportes y exportación. Sigue la misma base que *Control de Unidades Sal* y *Pacifico TP Reporte*.

**Enlace:** https://sinoheugarte.github.io/Pacifico-Solicitudes-TP/

## Cómo funciona
```
Forms → Power Automate → Excel (Control: POR REVISAR)
           │
App (GitHub Pages · web, celular, APK) — inicio de sesión Microsoft 365
  · Bandeja: por aprobar / por asignar / enviadas / rechazadas
  · Detalle de los 26 campos → Aprobar / Rechazar (con motivo)
  · Asignar transportista(s) con instrucciones por cada uno
  · Dashboard interactivo y reportes (Excel, PowerPoint, PDF, HTML · correo · WhatsApp)
           │  registra la acción en la lista de SharePoint "Acciones" (con el usuario real)
Power Automate → Procesar decisión / Procesar Asignacion → mismos correos de hoy + Excel
```
Durante el período de prueba la aprobación también sigue llegando por correo.

## Funcionalidades
- Presentación de entrada animada con banda sonora (se salta con un toque).
- Modo **demostración** con datos de ejemplo, y modo **real** con el Excel y SharePoint.
- **Panel de programación**: calendario fechas × horario con N° orden, cliente y CS/CT, color por cliente, leyenda, totales y proyección de 14 días; programación manual guardada en SharePoint (`Solicitudes Transporte/programacion.json`).
- Bandeja con pestañas y buscador; detalle con línea de tiempo (solicitud → aprobación → transportista).
- Dashboard: indicadores, solicitudes por día, estado, tipo de carga, clientes, transportistas, autorizados; rangos 7/30/90/365 días.
- Reportes: general, por transportista, por cliente, tiempos de atención y rechazadas.
- Exportar a **Excel, PowerPoint, PDF y HTML**; enviar por **correo** (desde la cuenta del usuario o Outlook) y **WhatsApp**.
- Solo los autorizados aprueban y asignan; los demás usuarios ven en modo lectura.

## Configuración
1. **Entra ID:** registro propio *Solicitudes TP – Pacífico* (`7538bb04-0cf2-438a-8a63-8ae25a91dd9a`), plataforma *Aplicación de página única* con
   `https://sinoheugarte.github.io/Pacifico-Solicitudes-TP/`.
2. **GitHub Pages:** *Settings → Pages → Source: GitHub Actions*.
3. **SharePoint:** lista **Acciones** (Título, TipoAccion, Decision, Motivo, Items, EstadoAccion) en el sitio PacificoTP.
4. En la app, *Ajustes* permite indicar el archivo Excel y los nombres de las tablas.

## App nativa
`movil/` (Capacitor). Cada cambio en `movil/` compila el APK en GitHub Actions y lo publica en
**Releases → android → `SolicitudesTP.apk`**. En iPhone: Safari → Compartir → *Agregar a inicio*.

## Desarrollo
```bash
npm start   # http://localhost:8080
npm test
```
