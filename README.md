# Servicio Técnico Dody Dueñas | Babahoyo
[Español](#español) · [English](#english)

## Español
Portal comercial y operaciones para servicio técnico exclusivamente en Babahoyo, Ecuador.

- **Web:** [Servicio técnico Babahoyo](https://dodysalim.github.io/servicio-tecnico-babahoyo/)
- **Administración privada:** [Panel](https://dodysalim.github.io/servicio-tecnico-babahoyo/admin.html)
- HTML/CSS/JS, Supabase PostgreSQL, Auth, RLS, índices y métricas SQL.
- Las imágenes son ilustraciones promocionales generadas; no representan trabajos reales.

### Arquitectura
Web pública → API de Supabase → solicitudes. Panel → Auth → RLS → clientes, servicios, órdenes y métricas. La clave publicable no concede permisos administrativos. No guardar secretos ni datos de clientes en GitHub.
### Administración inicial
En Supabase Auth, crear un usuario con correo del propietario y contraseña propia. En SQL Editor, conceder acceso únicamente a su UUID:
```sql
insert into privado.administradores(id)
select id from auth.users where email = 'CORREO_CONFIRMADO_DEL_PROPIETARIO';
```
Activar MFA y limitar nuevos registros en el proyecto. El panel conserva el token en memoria y requiere volver a iniciar sesión cuando expire.

## English
Local technical service website and operations portal for Babahoyo, Ecuador. Public lead intake, private authenticated administration, PostgreSQL relational data model, RLS, indexes and business metrics. Promotional images are illustrative.
The owner must create their own verified Auth account and explicitly authorize its UUID in the private allowlist. Never commit secret keys or customer records.
