# Publicación y configuración

Frontend: https://dodysalim.github.io/servicio-tecnico-babahoyo/
El formulario funciona sin base de datos preparando el mensaje de WhatsApp.

## Supabase
Proyecto dedicado servicio-tecnico-babahoyo, región São Paulo. Se conserva la migración inicial servicio_tecnico_initial (clientes, servicios, solicitudes, ordenes y métricas); la migración versionada de este repositorio es una extensión. La función solicitud verifica la clave pública de aplicación y permite únicamente el origen de la web (ALLOWED_ORIGINS, valor predeterminado https://dodysalim.github.io). SUPABASE_SECRET_KEYS, SUPABASE_PUBLISHABLE_KEYS y SUPABASE_URL se mantienen en el entorno administrado. RATE_LIMIT_SECRET es opcional: por defecto se deriva la cuota con HMAC usando la clave secreta del entorno. Nunca exponer claves secretas. La función pública no exige autenticación de usuario; no usar la clave pública como autorización para datos privados. El frontend usa exclusivamente endpoint y clave publicable. No publicar datos de clientes ni pruebas reales.

## SEO local
La página tiene canonical, descripción, HTML semántico, datos estructurados LocalBusiness y sitemap de su ruta. Para indexar: registrar la propiedad en Google Search Console, verificar propiedad por método permitido, enviar sitemap.xml y solicitar indexación de la URL. No se puede garantizar la clasificación de Google. Crear/verificar perfil de empresa Google con área de servicio Babahoyo, sin inventar dirección pública. Subir fotos reales del negocio y responder reseñas auténticas.

## Dominio propio
Se requiere un dominio comprado o controlado por el propietario y verificación DNS. No modificar el dominio del portafolio existente sin autorización. Para un dominio exclusivo se recomienda separar el negocio en su propio repositorio y configurar HTTPS en el alojamiento. Actualizar URLs canónicas, sitemap, metadatos sociales y orígenes permitidos de la función.
