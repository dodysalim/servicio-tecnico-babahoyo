# Servicio Técnico Dody Dueñas · Babahoyo

Sitio comercial responsive, con precios visibles, contacto directo, SEO local, aviso de privacidad y backend de ingesta de solicitudes para Supabase. Las fotos de la sección Trabajos y de las tarjetas de servicio son reales, sin datos de clientes. El dibujo de la portada y las imágenes de los proyectos de datos son ilustraciones.

El sitio es estático. Los directorios supabase/, docs/ y tests/ contienen infraestructura y documentación sin secretos. GitHub Pages no aplica el archivo _headers; la CSP se declara también en el HTML.
Ver docs/DESPLIEGUE.md y docs/DATOS_Y_SEGURIDAD.md.


## Páginas
- `index.html`: servicio técnico (estilos en `css/sitio.css`, funciones en `js/sitio.js`).
- `aires-acondicionados-babahoyo/`, `refrigeradoras-babahoyo/`, `computadoras-babahoyo/`: una página por servicio para Google.
- `datos/index.html`: datos y software.
- `gestion.html`: panel privado (`js/gestion.js`). Los enlaces antiguos `/#panel` y los de recuperar contraseña redirigen aquí.

Publicar siempre la carpeta completa: las fotos, tipografías y videos son archivos aparte.

Asistente de IA con Claude y ChatGPT para la web y Messenger: ver docs/ASISTENTE_IA.md y docs/MESSENGER.md. Las claves de IA van solo en los secretos de Supabase.
