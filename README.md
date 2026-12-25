# Bingo Barcelona

<p align="center">
  <img src="public/bingo-barcelona.png" alt="Ejemplo de bingo" width="700" />
</p>

Generador de cartones de bingo para el Manga BCN. La web publicada está en [https://bingobcn.eu](https://bingobcn.eu).

## Qué hace

- Bingo de 5×5 con proporción 2:3, que sigue las reglas del Bingo Barcelona de Onumachi.
- Cada casilla abre la galería (o acepta una foto arrastrada) para poner una portada.
- **Aleatorio** mezcla las portadas y, si las hay, sus títulos. Se mantiene la ubicación de las casillas especiales (pero no de su contenido).
- Un listado del 1 al 25 para anotar el título de cada obra. Si se elige la portada desde AniList el título se rellena automáticamente.
- Un desplegable para elegir la editorial en las casillas rojas. Se ofrecen las editoriales que presentan licencias durante el Manga Barcelona, con sus logos.
- **Exportar** descarga el cartón en PNG. Si hay algún título, el listado sale a la derecha; si no, la imagen es solo el cartón. Con la sesión iniciada, el PNG pone el usuario junto al hashtag. En 2027, **Subir** se activa cuando las 25 casillas tienen portada. En 2026 no hay botón de subir: Exportar ocupa ese hueco.
- El cartón se almacena en el navegador. Con la cuenta también se guarda, sin las fotos propias, y aparece en otro dispositivo. Si una casilla conserva el título y pierde la portada, se vuelve a buscar. La pestaña Bingo muestra el año más reciente.
- Aciertos, Stats y Mi lista tienen botones para ver años anteriores. El bingo también deja cambiar de año, pero solo se publica el bingo y la lista del año más reciente. En 2027 hay diez aciertos provisionales para probar. En Stats de 2027 hay tres tops: más pedidas, más acertadas y en más listas. En más listas cuenta los títulos de las listas publicadas en el feed. Cada uno enseña diez títulos y un botón Ver todo para el listado completo. El título ocupa como máximo dos líneas, y el logo de la editorial, si lo hay, queda a la izquierda del número con el mismo ancho. Las portadas del top también salen primero como esqueleto. Debajo, Editoriales favoritas compara cuántos títulos de cada editorial hay en las listas públicas, con un subtítulo que explica ese orden.
- En Aciertos, el encabezado de cada editorial usa su color. Junto al número de licencias, un triángulo y la diferencia indican si hay más o menos que el año pasado. Al tocar un título se abre la ficha del manga, no la del anime. Si AniList no trae el número de tomos, se completa cuando hay un recuento.
- Mi lista se guarda en el navegador y, con la cuenta, también en el servidor para abrirla en otro dispositivo. **Listo** cierra la edición. Mientras se edita, **Vaciar** quita todos los títulos y **Subir** no se muestra. **Exportar** descarga la imagen. En 2027, **Subir** pone en el feed la lista completa, sustituyendo la publicación anterior de ese año.
- El feed solo enseña lo de 2027. Las portadas se guardan una semana en el navegador, y la ficha de AniList se guarda una semana desde la primera consulta. Todos y Amigos van en la misma fila. Un bingo publicado dice Ha publicado un bingo., y una lista dice Ha editado su lista de deseos. Las fotos propias no se publican. El feed enseña primero el esqueleto de cada casilla con título y luego carga las portadas de AniList poco a poco. Las portadas y las editoriales marcadas en el bingo publicado son las mismas que en el cartón. Si una portada guardada es de anime, el bingo y el feed la cambian por la del manga. Cada editorial con licencias anunciadas sale como un post, con hasta cinco portadas; el + lleva a esa editorial en Aciertos. Si una licencia ya está en algún bingo, la portada lleva un check verde con ese número. En el feed Amigos, cada amigo tiene un post por editorial con las licencias que ha acertado. Los posts de anuncios también salen en Amigos. El feed de amigos incluye tus propias publicaciones. Entre amigos se puede dar like, y puedes borrar tus posts desde cualquiera de los dos feeds.
- La cuenta es opcional y se abre desde la foto de perfil. A su izquierda está Notificaciones: likes, gente que te sigue y anuncios de licencias de cada editorial, en orden cronológico. En los anuncios, el color de la editorial va de fondo con mucha transparencia y, junto al logo blanco, se difumina hacia la derecha. El logo ocupa el 75% del alto de la caja. Los likes dicen ¡A @usuario le gusta tu bingo! o ¡A @usuario le gusta tu lista! La ficha usa el título de la licencia. La campanita abre esa página y, si ya estás ahí, la cierra. El usuario solo admite minúsculas sin tilde, números y puntos. Las cuentas de Bluesky conservan el mango, incluido `.bsky.social`, y no guardan el nombre visible. Con la cuenta se puede publicar o borrar el bingo, borrar la cuenta, ver el feed de amigos y seguir a otros jugadores.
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
- Avisos: `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY`. Para avisar de una licencia nueva, `POST /api/admin/announce` con `Authorization: Bearer ADMIN_TOKEN`.

## Apps

Las carpetas `android/` e `ios/` envuelven [https://bingobcn.eu](https://bingobcn.eu).

```bash
npx cap sync
npx cap open android
npx cap open ios
```

La publicación en Play Store o App Store necesita las cuentas de desarrollador de cada tienda.
