# RNGmas: pruebas y publicación manual

Esta guía describe acciones del operador. Nada de esto se ejecuta automáticamente al guardar cambios localmente. No compartas claves, tokens, archivos de cuenta de servicio ni partidas privadas en el chat.

## 1. Revisa y guarda el trabajo

1. Comprueba la rama activa con `git branch --show-current` y revisa los cambios antes de publicarlos.
2. Haz una copia exportada de una partida real desde Settings antes de probar o publicar. No borres almacenamiento del navegador de producción. Los perfiles de sandbox son independientes y no son copias de seguridad.
3. Si decides publicar estos cambios, confirma primero que el diff solo contiene lo esperado. En la terminal del repositorio, después de revisarlo:

   ```sh
   git status
   git diff --stat
   git diff
   git add -A
   git commit -m "Improve RNGmas progression and gift cabin"
   git push origin HEAD
   ```

   Si hay archivos que no quieres publicar, no uses `git add -A`: añádelos explícitamente. Si GitHub rechaza la autenticación, revisa la conexión configurada; no compartas credenciales.

4. Abre y revisa un pull request desde esa rama hacia `main`. Comprueba las pruebas y, cuando lo apruebes, fusiónalo mediante el flujo normal del repositorio. El push o la fusión no equivalen a un despliegue del Worker.

## 2. Prueba el evento sin tocar partidas reales

1. En una copia local del repositorio con Node.js y npm, instala con `npm ci`.
2. Inicia cada fecha en una terminal distinta con `npm run sandbox:winter -- N`. Abre la URL que indique Vite. Seis fechas están disponibles:

   | N   | Fecha inicial UTC | Puerto |
   | --- | ----------------- | -----: |
   | 1   | 2 diciembre       |   5175 |
   | 2   | 10 diciembre      |   5176 |
   | 3   | 17 diciembre      |   5177 |
   | 4   | 24 diciembre      |   5178 |
   | 5   | 30 diciembre      |   5179 |
   | 6   | 25 diciembre      |   5180 |

3. El perfil es local y separado por origen/puerto. Empieza con EP y Snowcoins de prueba. Firebase está desactivado; no sirve para verificar Cloud ni CL316. El reloj comienza en la fecha indicada y avanza; al recargar vuelve al instante inicial pero mantiene la partida de ese origen.
4. En cada sandbox abre **Tasks → RNGmas → Weekly chapters**. La semana 1 permite pagar y tirar contra el gólem sin abandonar Tasks; comprueba estadísticas y que un resultado pendiente se liquida una sola vez. En semanas 2–5 comprueba que la regla utiliza el resultado de los rolls normales, que el progreso aumenta solo con un resultado válido y que sobrevive a una recarga. Los progresos y recompensas ya obtenidos con las actividades anteriores se respetan sin permitir un segundo cobro.
5. En **Shop → RNGmas → Rewards**, comprueba el estado Locked/Unlocked y el porcentaje. Las skins necesitan también el compañero base para equiparse. Las auras del Pass no forman parte del denominador de la colección RNGmas.
6. En **Market & exchange**, comprueba que la tienda abre el 1 de diciembre y que nuevos puestos se desbloquean durante las semanas siguientes sin retirar los anteriores. Cada compra es única. El cambio de EP a Snowcoins abre el 15 de diciembre y sigue limitado a 200 Snowcoins por temporada.
7. En el sandbox 4 abre **Gift cabin**: está cerrada el 24. En el sandbox 6 abre la cabaña, selecciona y reclama cada uno de los tres regalos; recarga y confirma que cada uno figura como recogido y no paga dos veces. El lote es 100.000 EP, 25 Snowcoins y una carga Surge Capacitor. Está disponible del 25 de diciembre a las 00:00 UTC al 2 de enero a las 00:00 UTC, exclusivo (en España peninsular, de la 01:00 del 25 a la 01:00 del 2). Si el almacenamiento de cargas Surge está lleno (99), utiliza una antes de reclamar. Si la cartera alcanza su límite, hay que liberar espacio antes de abrir.
8. El árbol de Adviento sigue exigiendo reclamar cada adorno en su día UTC; la estrella solo está abierta el 25 de diciembre UTC. Las actividades semanales y temporales deben reclamarse en sus ventanas: no hay recuperación posterior.
9. Prueba **History** con dos rolls del mismo número. El filtro **Déjà Vu** aparece cuando existe al menos una repetición en el historial conservado y muestra únicamente las entradas repetidas. Al borrar o perder la entrada anterior por el límite del historial puede dejar de identificarse la repetición.

## 3. Verificaciones técnicas antes de publicar

En la copia revisada, ejecuta:

```sh
npm ci
npm run test:render
npm run verify:cloud
npm run audit:winter
npm run release:check
npm run build
npm run deploy:worker -- --dry-run
```

El dry-run construye y valida, pero **no despliega**. Para repetir las pruebas de navegador, instala Chromium y sus dependencias de Playwright para tu sistema (`npx playwright install --with-deps chromium` en Linux compatible; puede pedir permisos de administrador) y ejecuta los tests de RNGmas, winter y déjà vu. Las simulaciones de Cloud no sustituyen una prueba real con Firebase.

## 4. Resolver CL316 si los logs confirman que falta el secreto

1. En Cloudflare, abre **Workers & Pages → rngdle-infinite → Logs** y reproduce un fallo con una cuenta de prueba. Busca `cloud-game-service-account-missing`. CL316 es una referencia de configuración general: confirma el mensaje interno antes de cambiar nada. Con el muestreo actual del 25% un log ausente no demuestra que todo esté bien.
2. Confirma que la cuenta de servicio pertenece al proyecto Firebase `rngdle-infinite-jg` y dispone de acceso de servidor a los documentos `cloud_security_status` en Firestore. Concede únicamente los permisos necesarios según tus políticas. La clave es privada y no va en `VITE_*`, el código, GitHub, capturas ni chat.
3. Para validar el formato del JSON local sin imprimirlo, ejecuta `npm run check:service-account < /ruta/privada/a/la-clave.json`. Esto no comprueba el secreto desplegado ni los permisos.
4. Desde una terminal **tuya** autenticada con la cuenta de Cloudflare correcta, en el repositorio, comprueba la identidad con `npx wrangler whoami`. Crea/obtén la clave JSON de la cuenta de servicio en la consola de Google Cloud solo si no existe una clave válida de uso seguro. Guarda el archivo temporal fuera del repositorio con permisos restringidos.
5. Carga el contenido completo como secreto del Worker, sin escribirlo en el historial de comandos:

   ```sh
   npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON < /ruta/privada/a/la-clave.json
   ```

   Sustituye la ruta por la real. No imprimas el archivo en terminales compartidas ni lo envíes por chat. Si la organización no permite claves de cuenta de servicio, consulta al administrador antes de continuar. Conserva o elimina la copia temporal según tu política de seguridad; revoca claves expuestas.

6. Comprueba el nombre del secreto, no su valor, mediante `npx wrangler secret list`. Revisa además `FIREBASE_PROJECT_ID` y los bindings/migraciones del Worker si el log señala otro componente. El secreto por sí solo no demuestra que Firebase, permisos o el Worker funcionen.

## 5. Comprobar alertas de incident.io

1. En incident.io, revisa la fuente HTTP y selecciona el formato **Default**. Comprueba que exista una ruta de alertas activa y que notifique al destino esperado.
2. En Cloudflare → Worker → Settings → Variables and Secrets, comprueba que la URL de la fuente y la autenticación estén configuradas como secretos, nunca en el código del navegador. Con autenticación por cabecera se usan `INCIDENT_IO_ALERT_EVENTS_URL` y `INCIDENT_IO_ALERT_EVENTS_TOKEN`. Con autenticación por query, el token debe estar dentro de la URL secreta. Copia los valores directamente desde incident.io al panel o a las solicitudes interactivas de `npx wrangler secret put`; no los pegues aquí ni en comandos registrados.
3. Despliega la versión aprobada y confirma que existe el binding `INCIDENT_RATE_LIMIT` y su migración `v2`. Luego genera un error operativo controlado con una cuenta de prueba y revisa la petición `/api/client-errors` en Network, los logs del Worker, el historial de la fuente y la ruta de alertas. No compartas cabeceras, URL con token ni datos de cuenta.
4. `not-configured` indica URL/autenticación ausente o no válida; `budget-unavailable-or-exhausted` indica limitador inaccesible o cuota agotada; `throttled` indica espera temporal. Un HTTP 502 indica rechazo o fallo de conexión con incident.io; consulta el estado HTTP en los logs sin mostrar credenciales. Los fallos consumen el límite de 20 intentos diarios, pero ahora permiten un nuevo intento de ese código a los cinco minutos; un envío correcto mantiene seis horas de espera. Que la API acepte el evento no demuestra por sí solo que haya notificado a nadie.

## 6. Reglas, despliegue y comprobación real

1. Verifica en `.firebaserc` que el proyecto seleccionado es `rngdle-infinite-jg` y revisa `firestore.rules`. El código incluye reglas preparadas para hasta 25 marcadores públicos; las pruebas locales no prueban que estén desplegadas. Si quieres publicar esas reglas y tienes autorización, ejecuta en tu entorno autenticado:

   ```sh
   npm run deploy:rules -- --project rngdle-infinite-jg
   ```

   Confirma la salida. Esta operación publica reglas de Firestore, no la web. No la ejecutes si no has revisado las reglas o si se gestionan por otro proceso de producción.

2. Tras aprobar y fusionar el PR, actualiza tu copia de producción según vuestro flujo. Verifica que la rama y el commit son los aprobados y que no has configurado `VITE_GAME_PREVIEW_AT` ni las variables del sandbox para producción.
3. El despliegue real modifica el Worker y su dominio. Solo cuando estés listo, desde la copia de `main` aprobada y con Cloudflare autenticado, ejecuta:

   ```sh
   CF_ALLOW_PRODUCTION=true npm run deploy:worker
   ```

   En PowerShell, usa `$env:CF_ALLOW_PRODUCTION="true"; npm run deploy:worker` y después elimina la variable de la sesión. El script compila antes de desplegar; lee todo su resultado y la comprobación de salud. Las opciones de logging reducidas se activan solo tras un despliegue que las incluya; el muestreo no garantiza un límite de 0,5 GB/día y también puede ocultar errores.

4. En el dominio real `https://rngdle-infinite.jaime-gaming.com`, abre una sesión limpia de prueba. Comprueba la web, una tirada local, el acceso al evento y, con una cuenta Cloud de prueba, una tirada autenticada y una recarga/sincronización. Comprueba también desde un segundo dispositivo que se conserva el regalo o progreso sin duplicarse. No confundas la fecha simulada del sandbox con producción.
5. Si publicaste las reglas, prueba compartir un perfil de prueba con 25 marcadores, verifica que se ven y vuelve a desactivar el perfil público. Confirma que la partida privada sigue intacta.
6. Revisa Cloudflare → Observability y la cuota después de desplegar. Una respuesta no autenticada 401 o un dry-run correcto no verifica una tirada Cloud real. Si sigue CL316, utiliza el tag de logs; no sigas reintentando ni expongas credenciales. Conserva el commit anterior y sigue el procedimiento habitual de rollback de tu equipo si hay problemas.

## Límites de las pruebas

Los tests y simulaciones detectan regresiones, pero no garantizan ausencia de errores ni prueban credenciales, reglas o estado desplegado. Las decisiones sobre premios, dificultad y experiencia requieren también una prueba humana: presta especial atención al ritmo de los rolls y a las ventanas con vencimiento.
