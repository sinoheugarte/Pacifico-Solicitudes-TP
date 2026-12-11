# Instrucciones del proyecto

## Idioma
Siempre responder y explicar los cambios realizados en **español**.

## Arquitectura
Misma base que *control-unidades-sal-chancay*: web estática en `web/` (GitHub Pages), módulos ES en `web/js`,
inicio de sesión Microsoft 365 (PKCE) en `graph.js`, app nativa Capacitor en `movil/` (APK por GitHub Actions).
Los correos de aviso y Orden de Servicio los envía Power Automate; la app registra decisiones y asignaciones
en la lista de SharePoint **Acciones**.
