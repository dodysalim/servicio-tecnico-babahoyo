# Asistente de IA (web y Messenger) con Claude y ChatGPT

El asistente responde preguntas de precios y fallas, y lleva al cliente a WhatsApp o al formulario para pedir la visita. Funciona con **Claude** (Anthropic) y **ChatGPT** (OpenAI): usa el principal y, si falla, pasa al otro. En la web el cliente también puede elegir cuál responde.

```
Web (chat)  ──►  función asistente  ─┐
                                     ├─►  Claude o ChatGPT  (claves solo en Supabase)
Messenger   ──►  función messenger  ─┘
                         │
                         └─►  cuotas antiabuso en tecnico_private.limites
```

- Las claves de Anthropic y OpenAI **nunca** van en la página ni en este repositorio (es público). Viven en los secretos de Supabase.
- El botón del chat aparece solo cuando la función `asistente` está publicada y tiene al menos una clave. Antes de eso la página se ve igual que hoy.
- No se guarda el texto de las conversaciones. Solo contadores con identificadores HMAC para limitar el abuso y el gasto.
- Si las dos IA fallan, o una rechaza la conversación por seguridad, el cliente recibe el enlace de WhatsApp.

Archivos:

| Archivo | Qué hace |
|---|---|
| `supabase/functions/_shared/asistente.ts` | Instrucciones del negocio, validación, cuotas y llamadas a Claude y ChatGPT |
| `supabase/functions/asistente/index.ts` | Chat de la web |
| `supabase/functions/messenger/index.ts` | Webhook de Messenger (ver `docs/MESSENGER.md`) |
| `supabase/migrations/202612240001_asistente_ia.sql` | Funciones de cuota y de pausa |
| `supabase/functions/tests/asistente_test.ts` | Pruebas sin red |

Si cambian los precios o el horario, edita `INSTRUCCIONES` en `_shared/asistente.ts` y vuelve a publicar las funciones.

## 1. Crear las claves y ponerles límite de gasto

Haz esto tú, en las páginas oficiales. No pegues las claves en ningún chat, correo ni archivo del repositorio.

1. **Claude:** entra a la consola de Anthropic (https://platform.claude.com), crea una clave de API y pon un límite de gasto mensual bajo (por ejemplo 10 USD). La API de Anthropic no tiene plan gratuito: se paga por adelantado con créditos, desde 5 USD.
2. **ChatGPT:** entra a la plataforma de OpenAI (https://platform.openai.com), crea una clave de API y pon un presupuesto mensual bajo. La API de OpenAI también se paga aparte de una suscripción a ChatGPT.

Puedes usar solo una de las dos: el asistente trabaja con la que tenga clave.

## 2. Crear las funciones de cuota en la base

En Supabase, proyecto **servicio-tecnico-babahoyo**: *SQL Editor* → *New query* → pega el contenido de `supabase/migrations/202612240001_asistente_ia.sql` → *Run*. Solo agrega dos funciones; no toca tus tablas.

## 3. Guardar los secretos

*Edge Functions* → *Secrets* → *Add new secret*:

| Nombre | Valor |
|---|---|
| `ANTHROPIC_API_KEY` | tu clave de Anthropic |
| `OPENAI_API_KEY` | tu clave de OpenAI |

Opcionales (si no los pones, se usa el valor de la derecha):

| Nombre | Para qué | Valor por defecto |
|---|---|---|
| `ASISTENTE_PROVEEDOR` | IA principal: `claude` o `chatgpt` | `claude` |
| `ANTHROPIC_MODELO` | Modelo de Claude | `claude-opus-5-6` |
| `ANTHROPIC_ESFUERZO` | `low`, `medium` o `high` (más alto, más lento y caro) | `low` |
| `OPENAI_MODELO` | Modelo de ChatGPT | `gpt-6.3-astra` |
| `OPENAI_ESFUERZO` | `low`, `medium`, `high`, o `ninguno` para modelos sin razonamiento | `low` |
| `ASISTENTE_LIMITE_HORA` | Mensajes por hora desde una misma conexión | `30` |
| `ASISTENTE_LIMITE_DIARIO` | Mensajes por día en total (web y Messenger juntos) | `300` |

Para gastar mucho menos, usa `ANTHROPIC_MODELO=claude-haiku-5-5` y `OPENAI_MODELO=gpt-6-luna` (con `OPENAI_ESFUERZO=ninguno` si ese modelo no acepta razonamiento). Responden más simple, pero cuestan unas 40 veces menos.

Claude Opus 5.6 requiere que la cuenta de Anthropic tenga la retención de datos normal de 30 días (las cuentas nuevas la tienen).

## 4. Publicar las funciones

En tu computadora, dentro de la carpeta del repositorio:

```bash
npx supabase login
npx supabase link --project-ref puwdbjejjdhcywbykprf
npx supabase functions deploy asistente --no-verify-jwt --use-api
npx supabase functions deploy messenger --no-verify-jwt --use-api   # solo si vas a conectar Messenger
```

`--no-verify-jwt` es necesario: los visitantes no inician sesión. La función valida el origen, la clave publicable, el tamaño del mensaje y las cuotas.

## 5. Probar

1. Abre https://dodysalim.github.io/servicio-tecnico-babahoyo/ y recarga. Abajo a la izquierda aparece **Asistente IA**.
2. Pregunta, por ejemplo, "¿cuánto cuesta el mantenimiento de un split?". Debajo de la respuesta dice qué IA respondió.
3. Si no aparece el botón: revisa que la función esté publicada, que haya al menos una clave y mira *Edge Functions* → *asistente* → *Logs*.

Pruebas locales (no gastan nada, todo simulado):

```bash
cd supabase/functions
deno test --allow-env --allow-read --allow-net=127.0.0.1 tests/
```

## Costos aproximados

Precios oficiales por millón de tokens (diciembre de 2026): Claude Opus 5.6, 4 USD de entrada y 20 USD de salida; Claude Haiku 5.5, 0,10 y 0,50; GPT-6.3 Astra, 8 y 40; GPT-6 Luna, 0,10 y 0,50.

Cada mensaje del cliente manda las instrucciones del negocio y la conversación (unos 1.000 a 2.000 tokens) y recibe una respuesta corta con su razonamiento (unos 300 a 500 tokens). Estimación por mensaje:

| Modelo | Por mensaje | Conversación de 4 preguntas | Tope diario de 300 mensajes |
|---|---|---|---|
| Claude Opus 5.6 | ~0,01 USD | ~0,05 USD | ~4 USD |
| GPT-6.3 Astra | ~0,02 USD | ~0,09 USD | ~7 USD |
| Claude Haiku 5.5 o GPT-6 Luna | ~0,0003 USD | ~0,001 USD | ~0,10 USD |

Son estimaciones: el gasto real se ve en la consola de cada proveedor. El respaldo solo gasta en el segundo proveedor cuando el primero falla.

Fuentes: https://platform.claude.com/docs/en/about-claude/pricing y https://developers.openai.com/api/docs/pricing
