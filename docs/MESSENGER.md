# Conectar el asistente a Messenger (página de Facebook)

Cuando alguien escribe a la página **Servicio Técnico Dody Dueñas**, Meta avisa a la función `messenger` de Supabase y el asistente responde con Claude o ChatGPT, con las mismas reglas y precios que el chat de la web.

- El primer mensaje de cada conversación dice que responde una IA y que puede escribir "Dody" para hablar contigo.
- Si el cliente escribe "Dody", "quiero hablar con una persona" o algo parecido, el bot deja de responder en esa conversación por 12 horas y le pasa tu WhatsApp.
- Si tú respondes a mano desde la bandeja de la página (Meta Business Suite), el bot también se calla en esa conversación por 12 horas (cámbialo con `MESSENGER_PAUSA_HORAS`, máximo 48).
- Fotos y audios: el bot pide que lo cuenten en texto o que manden la foto por WhatsApp.
- Recuerda unos 8 mensajes por conversación durante 30 minutos. Si la función se reinicia, empieza de cero.

Todo lo que pide Meta (crear la app, aceptar sus condiciones, conectar tu página, la revisión de la app) lo haces tú desde tu cuenta. Guía oficial: https://developers.facebook.com/docs/messenger-platform/getting-started/quick-start

## Antes de empezar

Completa los pasos 1 a 4 de `docs/ASISTENTE_IA.md` (claves de IA, SQL de cuotas, secretos y `functions deploy messenger`). La dirección del webhook es:

```
https://puwdbjejjdhcywbykprf.supabase.co/functions/v1/messenger
```

## 1. Crear la app de Meta

1. Entra a https://developers.facebook.com con la cuenta que administra la página y abre **Mis apps** → **Crear app**.
2. Elige el caso de uso de **Messenger** (atender a clientes por Messenger). Nombre sugerido: `Asistente Dody Dueñas`.
3. En la configuración básica de la app copia el **identificador de la app** y la **clave secreta de la app**.
4. En la misma página pon la política de privacidad: `https://dodysalim.github.io/servicio-tecnico-babahoyo/privacidad.html` (ya explica el asistente).

## 2. Conectar la página y sacar el token

1. En la configuración de Messenger de la app, en **Tokens de acceso**, conecta la página **Servicio Técnico Dody Dueñas**.
2. Genera el **token de acceso de la página** y cópialo. Copia también el **identificador de la página**.

## 3. Guardar los secretos en Supabase

*Edge Functions* → *Secrets*:

| Nombre | Valor |
|---|---|
| `META_APP_SECRET` | clave secreta de la app |
| `META_APP_ID` | identificador de la app (sirve para saber cuándo respondes tú a mano) |
| `MESSENGER_PAGE_TOKEN` | token de acceso de la página |
| `MESSENGER_PAGE_ID` | identificador de la página (opcional, filtra eventos de otras páginas) |
| `MESSENGER_VERIFY_TOKEN` | una frase larga que inventes tú, de al menos 16 caracteres, por ejemplo la salida de `openssl rand -hex 24` |

Opcionales: `MESSENGER_LIMITE_HORA` (mensajes por hora por cliente, 30), `MESSENGER_PAUSA_HORAS` (12) y `META_GRAPH_VERSION` (`v27.0`).

Después de guardar secretos nuevos, vuelve a publicar: `npx supabase functions deploy messenger --no-verify-jwt --use-api`.

## 4. Configurar el webhook

1. En la configuración de Messenger de la app, en **Webhooks**, pon:
   - **URL de devolución de llamada:** la dirección de arriba.
   - **Token de verificación:** el mismo valor de `MESSENGER_VERIFY_TOKEN`.
2. Pulsa **Verificar y guardar**. Si falla, revisa en Supabase *Edge Functions* → *messenger* → *Logs*.
3. Suscribe la página a los campos **messages** y **message_echoes**. El segundo es el que permite que el bot se calle cuando respondes tú.

## 5. Probar

Mientras la app está en modo de desarrollo, Meta solo entrega mensajes de personas con un rol en la app (tú). Escribe a tu página desde tu perfil personal: debe responder en unos segundos.

## 6. Abrirlo al público

Para que responda a cualquier cliente, Meta exige **acceso avanzado** al permiso `pages_messaging`, que pasa por la **revisión de la app** (App Review). Normalmente piden:

- La URL de la política de privacidad (la de arriba).
- Un video corto de pantalla donde se ve a alguien escribir a la página y al bot responder.
- Explicar el uso: "Responder preguntas de clientes sobre servicios técnicos y precios, y derivarlos a WhatsApp para agendar".
- Puede que pidan verificar el negocio.

Cuando la aprueben, cambia la app a modo **en vivo**.

Mientras tanto, Meta Business Suite trae respuestas automáticas básicas (respuesta instantánea y preguntas frecuentes) sin programar nada. Puedes poner ahí el horario, el WhatsApp y el precio del diagnóstico.

## Reglas de Meta que ya respeta

- Solo responde a mensajes que el cliente envió (ventana de 24 horas). No manda promociones ni mensajes por su cuenta.
- Verifica la firma `X-Hub-Signature-256` de cada aviso con tu clave secreta y rechaza los que no la tienen.
- Responde a Meta en menos de 5 segundos y prepara la respuesta en segundo plano.
