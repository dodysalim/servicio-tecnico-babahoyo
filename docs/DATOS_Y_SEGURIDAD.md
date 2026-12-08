# Arquitectura de datos y seguridad

## Flujo
Sitio estático HTTPS → función Edge pública con validación y control de origen → RPC restringida a service_role → PostgreSQL (tablas de negocio protegidas por RLS y esquema privado de control). WhatsApp es la alternativa si el registro digital no está configurado o no se puede confirmar. El usuario confirma personalmente el envío en WhatsApp.

Modelo operacional:
- servicios, clientes, ordenes: catálogo de tarifas, CRM y órdenes de trabajo existentes.
- solicitudes: UUID de idempotencia, contacto, estado, consentimiento y fechas.
- historial_estado: eventos de cambio de estado, enlazados a cada solicitud.
- limites: identificadores HMAC, ventana temporal y contador atómico.
- bi_diario: vista agregada por fecha de Ecuador y categoría, sin datos de contacto, para BI privado.

## Controles
No existe acceso directo de visitantes a datos de clientes. El acceso de administración se limita a usuarios autorizados por las políticas RLS. RLS, revocación de permisos y RPC con SECURITY INVOKER y search_path vacío. Límites en bytes, campos, formatos, HMAC para claves antiabuso, cuotas por ventana con upsert atómico, transacción e idempotencia. Los errores no revelan datos internos. No se registra el cuerpo en los logs. El sitio no lleva contraseñas ni service_role. CSP sin scripts externos (JSON-LD no ejecutable), enlaces seguros y sin rastreadores.

CORS no es autenticación. Las cabeceras de IP dependen de la infraestructura y deben verificarse. Ante tráfico abusivo, activar CAPTCHA validado en servidor o WAF delante de la función. No hay garantía de invulnerabilidad. GitHub Pages no aplica _headers; para las cabeceras HTTP completas se necesita un frontend compatible, por ejemplo Cloudflare Pages. Revisar periódicamente avisos, sesiones, copias de seguridad y activar 2FA.

## Operación y privacidad
Desde Table Editor o SQL Editor con dueño del proyecto: consultar las solicitudes con acceso restringido, actualizar estado, revisar historial y agregar métricas a Power BI con conexión de solo lectura separada; no conectar el navegador con service_role.
Eliminar las claves de límites con más de 48 horas mediante una tarea programada de administración: DELETE FROM tecnico_private.limites WHERE ventana < now() - interval '48 hours';
Definir y aplicar retención de datos de clientes según finalidad y obligaciones legales. Exportar únicamente información agregada al analizar. Probar recuperación de backups. No publicar registros ni archivos CSV de clientes en GitHub.

## Validación previa a producción
Probar migración en proyecto vacío no productivo; confirmar que anon y authenticated no pueden consultar ni insertar en tablas ni ejecutar la RPC. Probar método/origen inválido, payload excesivo, datos malformados, doble solicitud y límite concurrente, auditoría de estados y restauración del servicio. Activar endpoint únicamente después de que estas pruebas pasen. No subir credenciales ni .env.
