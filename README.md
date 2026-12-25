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
- **Exportar** descarga el cartón en PNG. Si hay algún título, el listado sale a la derecha; si no, la imagen es solo el cartón. En 2027, **Subir** se activa cuando las 25 casillas tienen portada. En 2026 no hay botón de subir: Exportar ocupa ese hueco.
- El cartón se almacena en el navegador. La pestaña Bingo muestra el año más reciente.
- Aciertos, Stats y Mi lista tienen botones para ver años anteriores. El bingo también deja cambiar de año, pero solo se publica el bingo y la lista del año más reciente. En 2027 hay diez aciertos provisionales para probar. En Stats de 2027 hay tres tops: más pedidas, más acertadas y en más listas. En más listas cuenta los títulos de las listas publicadas en el feed. Cada uno enseña diez títulos y un botón para ver el listado completo. Las portadas del top también salen primero como esqueleto. Debajo, Editoriales favoritas compara cuántos títulos de cada editorial hay en las listas públicas.
- En Aciertos, al tocar un título se abre la misma ficha de AniList que en el feed.
- Mi lista se guarda en la cuenta. **Listo** cierra la edición. Mientras se edita, **Vaciar** quita todos los títulos y **Subir** no se muestra. **Exportar** descarga la imagen. En 2027, **Subir** pone en el feed la lista completa, sustituyendo la publicación anterior de ese año.
- El feed no filtra por año. Las fotos propias no se publican. El feed enseña primero el esqueleto de cada casilla con título y luego carga las portadas de AniList poco a poco. El feed de amigos incluye tus propias publicaciones. Entre amigos se puede dar like, y puedes borrar tus posts desde cualquiera de los dos feeds.
- La cuenta es opcional y se abre desde la foto de perfil. A su izquierda está Notificaciones: likes, gente que te sigue, anuncios de aciertos y aciertos de tus amigos. El usuario solo admite minúsculas sin tilde, números y puntos. Las cuentas de Bluesky conservan el mango, incluido `.bsky.social`, y no guardan el nombre visible. Con la cuenta se puede publicar o borrar el bingo, borrar la cuenta, ver el feed de amigos y seguir a otros jugadores.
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
