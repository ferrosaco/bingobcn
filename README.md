# Bingo Barcelona

<p align="center">
  <img src="public/bingo-barcelona.png" alt="Ejemplo de bingo" width="700" />
</p>

Generador de cartones de bingo para el Manga BCN. La web publicada está en [https://bingobcn.eu](https://bingobcn.eu). El icono de la pestaña, de favoritos y de la pantalla de inicio es la B roja sobre fondo azul.

## Qué hace

- Bingo de 5×5 con proporción 2:3, que sigue las reglas del Bingo Barcelona de Onumachi.
- Cada casilla abre la galería (o acepta una foto arrastrada) para poner una portada.
- Un listado del 1 al 25 para anotar el título de cada obra. Si se elige la portada desde AniList el título se rellena automáticamente. Junto a **Con respuestas** hay **Copiar listado**, que copia las obras marcadas numeradas, y **Copiar con ID**, que añade el identificador de AniList.
- Un desplegable para elegir la editorial en las casillas rojas. Se ofrecen las editoriales que presentan licencias durante el Manga Barcelona, con sus logos.
- **Exportar** descarga el cartón en PNG, con el logo de Bingo Barcelona. Si hay algún título, el listado sale a la derecha; si no, la imagen es solo el cartón. Con la sesión iniciada, el PNG pone el usuario junto al hashtag. **Subir** se activa cuando las 25 casillas tienen portada y título.
- El cartón se almacena en el navegador. Con la cuenta también se guarda, sin las fotos propias, y aparece en otro dispositivo. Si una casilla conserva el título y pierde la portada, se vuelve a buscar. La pestaña Bingo muestra el año más reciente.
- Aciertos, Stats y Mi lista tienen botones para ver años anteriores. El bingo usa siempre el año más reciente, y **Con respuestas** marca según esas licencias. En 2027 hay aciertos provisionales para probar, entre ellos 23 de Ediciones Tomodomo, 2 de Sekai Editorial y 2 de Ivrea. En Stats de 2027, Editoriales favoritas compara cuántos títulos de cada editorial hay en las listas públicas, con un subtítulo que explica ese orden. Debajo hay tres tops: más pedidas, más acertadas y en más listas. Más acertadas cuenta los títulos de los bingos publicados que coinciden con las licencias actuales. En más listas cuenta los títulos de las listas publicadas en el feed. Cada uno enseña diez títulos y un botón Ver todo para el listado completo. El título ocupa como máximo dos líneas, y el logo de la editorial, si lo hay, queda a la izquierda del número con el mismo ancho. Las portadas del top también salen primero como esqueleto. Al tocar una licencia del top se abre su ficha de AniList.
- En Aciertos, el encabezado de cada editorial usa su color. Entre el recuento de licencias y los aciertos salen en fila los logos de las editoriales que han anunciado; al pulsar uno, la página baja hasta esa editorial y deja un hueco arriba para que en el móvil los iconos de cuenta y notificaciones no tapen el número. En la esquina hay un botón para volver arriba. Junto al número de licencias, un triángulo y la diferencia indican si hay más o menos que el año pasado. Al tocar un título se abre la ficha del manga, no la del anime. Si AniList no trae el número de tomos, se completa cuando hay un recuento. Debajo de los tomos, en la misma línea, salen la demografía con más peso y el estado, separados por un punto: Josei · Cerrada. La demografía no lleva porcentaje y se escribe igual en todos los idiomas: Shônen, Shôjo, Seinen, Josei o Kodomo. Si AniList trae Boys' Love o Yuri con peso 70 o más, la línea queda Josei · BL · Cerrada o Josei · Yuri · Cerrada. Si no es BL ni Yuri, queda Josei · Cerrada.
- Mi lista se guarda en el navegador y, con la cuenta, también en el servidor para abrirla en otro dispositivo. **Listo** cierra la edición. Mientras se edita, **Vaciar** quita todos los títulos y **Subir** no se muestra. **Exportar** descarga la imagen. En 2027, **Subir** pone en el feed la lista completa, sustituyendo la publicación anterior de ese año.
- El feed solo enseña lo de 2027. En un post de lista de deseos, las portadas van por orden alfabético del título. Las portadas de AniList se piden al CDN de AniList y se cargan al acercarse a la pantalla; la exportación del PNG sigue pasando por el servidor. La ficha de AniList se guarda una semana desde la primera consulta. El feed público se guarda unos segundos y se sirve por tandas al bajar. Todos y Amigos van en la misma fila. Un bingo publicado dice Ha publicado un bingo., y una lista dice Ha editado su lista de deseos. Las fotos propias no se publican. El feed enseña primero el esqueleto de cada casilla con título y luego carga las portadas de AniList poco a poco. Las portadas y las editoriales marcadas en el bingo publicado son las mismas que en el cartón. Si una portada guardada es de anime, el bingo y el feed la cambian por la del manga. En el móvil, cada editorial con licencias anunciadas sale como un post, con hasta cinco portadas; el + despliega el resto, igual que en una lista de deseos. En el ordenador las carátulas son más pequeñas y caben diez en cada línea; un bingo enseña el cartón de 5×5 y, al lado, los títulos, y al pulsar un título se abre la ficha. Un solo like se escribe 1 like. Si una licencia ya está en algún bingo, la portada lleva un check verde con ese número. En el feed Amigos, cada amigo tiene un post por editorial con las licencias que ha acertado. Los posts de anuncios también salen en Amigos. El feed de amigos incluye tus propias publicaciones. Entre amigos se puede dar like, y puedes borrar tus posts desde cualquiera de los dos feeds.
- La cuenta es opcional. En el móvil se abre desde la foto de perfil, y a su izquierda está Notificaciones. En el ordenador las dos están en la barra lateral: Notificaciones justo después de Mi lista, y la cuenta fijada abajo. Si hay sesión, la cuenta muestra el usuario con sus insignias. Notificaciones incluye likes, gente que te sigue, tus aciertos y anuncios de licencias de cada editorial del año más reciente, en orden cronológico. En los anuncios, el color de la editorial va de fondo con mucha transparencia y, junto al logo blanco, se difumina hacia la derecha. El logo ocupa el 75% del alto de la caja. Los likes dicen ¡A @usuario le gusta tu bingo! o ¡A @usuario le gusta tu lista! La ficha usa el título de la licencia. La campanita abre esa página y, si ya estás ahí, la cierra. El usuario solo admite minúsculas sin tilde, números y puntos. Un usuario manual no puede acabar en `.social`; esos mangos solo se crean con Bluesky. En el feed, en las notificaciones y en Amigos, un mango acabado en `.[algo].social` se enseña sin ese sufijo y con la mariposa azul de Bluesky, y al tocarlo se abre el perfil en Bluesky. Si una cuenta tiene una red social enlazada, junto al nombre sale el logo de X, Instagram o TikTok y el nombre abre ese perfil. Solo puede haber una red por cuenta. Si tiene insignia de verificación, el check azul relleno con el tic blanco va después del logo de la red, pegado a él. Con la cuenta, Mi cuenta tiene Amigos, Vincular redes sociales, Conseguir insignia de verificación, Cerrar sesión, Borrar mi bingo, Borrar mi lista de deseos y Borrar toda mi cuenta. Amigos abre a quien sigues y a quien te sigue, con Seguir o Dejar de seguir. Redes sociales muestra un código de seis cifras para mandar una captura.
- En el móvil la navegación sigue abajo, con Bingo en el centro. En el ordenador, a partir de 960 px, pasa a una columna fija a la izquierda, con el logo arriba, Bingo primero y cada sección en una fila, como en X. Encima de Mi cuenta, en esa barra, está Idioma. El mismo menú se abre desde Mi cuenta con Elegir idioma. El idioma se guarda en este navegador. Español es el texto de partida. Inglés y galego tienen un borrador para revisar; català, euskara y 日本語 se quedan en español hasta que se rellenen.
- Las apps de Android e iOS abren la misma web.

## Arrancar en local

```bash
npm install
npm run dev
```

Abre [http://localhost:3847](http://localhost:3847). En local las cuentas se guardan en `data/runtime-store.json`.

## Cuentas, feed y avisos

En producción hace falta `DATABASE_URL` (Postgres). Sin esa variable la web sigue funcionando y las cuentas quedan cerradas.

- Usuario y contraseña: no necesita más claves.
- Bluesky: el cliente OAuth usa `https://bingobcn.eu/oauth/client-metadata.json`.
- Google: `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`, con retorno en `https://bingobcn.eu/api/auth/google/callback`.
- Avisos de la web: `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY`.
- Avisos de las apps: en iOS, `APNS_KEY_ID`, `APNS_TEAM_ID` y `APNS_PRIVATE_KEY`. El envío usa el identificador `app.bingobcn`, o `APNS_BUNDLE_ID` si está definido. En Android, `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL` y `FCM_PRIVATE_KEY`. La app de Android solo obtiene el token de FCM si su compilación incluye `google-services.json`.
- La app registra el móvil con `POST /api/push/device` y `{ "token", "platform": "ios" | "android" }`. Si hay sesión, la petición lleva la cookie. Sin sesión, el móvil queda registrado para anuncios y avisos masivos.
- Para avisar de que una editorial ha anunciado licencias, `POST /api/admin/announce` con `Authorization: Bearer ADMIN_TOKEN` y `{ "editorial": "Nombre" }`. Ese aviso también recalcula los bingos publicados y notifica solo los aciertos de las licencias de esa editorial, a quien las haya acertado y a quien le sigue.
- Para un aviso con tu propio texto, el mismo envío con `{ "text": "El texto" }`. Si quieres otro título, añade `"title"`.

## Apps

La app de iOS y Android es nativa, con identificador `app.bingobcn`, y abre [https://bingobcn.eu](https://bingobcn.eu) dentro de un visor. Esa app pide el permiso de notificaciones y registra el móvil en el servidor. Las notificaciones push de seguidores, likes, aciertos propios, aciertos de quien sigues y anuncios salen solo en las apps. La web no las pide.
