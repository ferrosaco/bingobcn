import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de privacidad · Bingo Barcelona",
  description: "Política de privacidad de Bingo Barcelona, en la web y en las apps.",
  robots: { index: false, follow: false },
};

export default function PrivacidadPage() {
  return (
    <main className="bingo-page">
      <article className="page-column legal-page">
        <header className="intro">
          <h1>Política de privacidad</h1>
          <p>Última actualización: 28 de diciembre de 2026.</p>
        </header>

        <p>
          Esta política explica qué datos personales trata Bingo Barcelona, para qué se usan y qué derechos tienes.
          Se aplica a la web <a href="https://bingobcn.eu">https://bingobcn.eu</a> y a las apps de iOS y Android con
          identificador <code>app.bingobcn</code>.
        </p>

        <h2>1. Responsable</h2>
        <p>
          El responsable del tratamiento es Darío Camaño Barreiro, NIF 35600299W, con domicilio en Rúa Castelao 154,
          O Grove, 36980 Pontevedra, España.
        </p>
        <p>
          Para ejercer tus derechos o preguntar por tus datos, escribe a{" "}
          <a href="mailto:bingobcn@pauta.gal">bingobcn@pauta.gal</a>. Para asuntos de protección de datos, el contacto
          es <a href="mailto:dpd@pauta.gal">dpd@pauta.gal</a>.
        </p>
        <p>
          El buzón <a href="mailto:dpd@pauta.gal">dpd@pauta.gal</a> atiende las consultas de protección de datos.
        </p>

        <h2>2. Edad mínima</h2>
        <p>
          Para crear una cuenta hay que tener 14 años o más. Al crear la cuenta se pide confirmarlo. Si detectamos
          una cuenta de una persona menor de 14 años, la eliminaremos.
        </p>

        <h2>3. Qué datos tratamos</h2>
        <p>La cuenta no pide correo electrónico. Según cómo uses el servicio, tratamos estos datos:</p>
        <ul>
          <li>
            Cuenta con usuario y contraseña: nombre de usuario, nombre visible, idioma y la contraseña guardada de
            forma cifrada. La contraseña en claro no se almacena.
          </li>
          <li>
            Cuenta con Bluesky: el identificador de la cuenta de Bluesky y el nombre de usuario de Bluesky.
          </li>
          <li>Idioma elegido, guardado en la cuenta si hay sesión y también en el navegador.</li>
          <li>
            Bingo y lista de deseos: títulos, editoriales, identificadores y portadas de AniList, puntuación y año.
            Las fotos que subes desde tu dispositivo se quedan en ese dispositivo. No las guardamos en el servidor.
          </li>
          <li>Si publicas, el bingo o la lista publicados, con tu nombre de usuario, pasan a ser visibles en el feed.</li>
          <li>Amigos, seguimientos, likes, aciertos y avisos relacionados con esa actividad.</li>
          <li>
            Avisos: si los activas, guardamos la suscripción del navegador o el identificador del móvil y la
            plataforma, iOS o Android. El móvil puede registrarse aunque no hayas iniciado sesión, para avisos
            generales.
          </li>
          <li>
            Red social e insignia: si pides vincular X, Instagram o TikTok, o pedir la insignia de verificación, usamos
            el nombre de usuario, la red, el nombre de esa red y, si aplica, la editorial. Esa vinculación se hace a
            mano.
          </li>
          <li>
            Datos técnicos: la dirección IP, la fecha y datos del navegador o de la app que el servidor y el
            alojamiento necesitan para prestar el servicio y mantenerlo seguro.
          </li>
          <li>
            Sesión: una cookie técnica mantiene la sesión iniciada hasta que cierres sesión, borres la cuenta o borres
            los datos del sitio. Al usar la app, la cookie se renueva. Cada renovación dura como máximo 400 días.
          </li>
        </ul>

        <h2>4. Para qué usamos los datos y con qué base legal</h2>
        <ul>
          <li>
            Crear la cuenta, iniciar sesión y guardar tu bingo y tu lista: ejecución del servicio que pides, artículo
            6.1.b del RGPD.
          </li>
          <li>
            Publicar en el feed, seguir a otras personas, dar likes y mostrar aciertos: ejecución de ese servicio,
            porque esas acciones las haces tú.
          </li>
          <li>
            Enviar avisos de likes, seguimientos, aciertos y anuncios: tu consentimiento, cuando activas las
            notificaciones. Puedes retirar ese permiso en el navegador o en el sistema del móvil.
          </li>
          <li>
            Vincular una red social o conceder la insignia: tu consentimiento, porque lo pides tú.
          </li>
          <li>
            Mantener la seguridad, evitar abusos y diagnosticar fallos: interés legítimo en que el servicio funcione
            y esté protegido.
          </li>
          <li>
            Atender una solicitud de derechos o un borrado pedido por correo: obligación legal y, cuando hace falta
            comprobar que la cuenta es tuya, interés legítimo en no entregar ni borrar datos de otra persona.
          </li>
          <li>Comprobar la edad mínima: obligación de diligencia al ofrecer un servicio a partir de 14 años.</li>
        </ul>

        <h2>5. Qué se ve en público</h2>
        <p>
          Sin publicar, tu bingo y tu lista quedan asociados a tu cuenta para abrirlos en otro dispositivo. Si
          publicas, otras personas pueden ver tu nombre de usuario, el bingo o la lista publicados, los likes y, si
          las hay, la red social vinculada y la insignia. Los seguidores y las personas a las que sigues se muestran
          dentro del servicio a quien consulta ese perfil.
        </p>

        <h2>6. Quién más trata datos</h2>
        <p>Usamos estos proveedores para prestar el servicio:</p>
        <ul>
          <li>Vercel, para alojar la web y el servidor. El servidor de la aplicación se ejecuta en Estados Unidos.</li>
          <li>Neon, para la base de datos. La base de datos está en la Unión Europea, en Fráncfort.</li>
          <li>Google, para enviar avisos a móviles Android mediante Firebase Cloud Messaging.</li>
          <li>Apple, para enviar avisos a móviles iPhone mediante el servicio de notificaciones de Apple.</li>
          <li>Bluesky, si entras con Bluesky.</li>
          <li>
            AniList, para buscar fichas de manga. Nuestro servidor consulta AniList. Al mostrar portadas, el
            navegador o la app pueden pedir la imagen al servicio de imágenes de AniList.
          </li>
        </ul>
        <p>
          Esos proveedores tratan los datos solo para prestarnos su servicio. No vendemos datos personales. No usamos
          publicidad ni herramientas de analítica.
        </p>
        <p>
          Si escribes por X para vincular una red o pedir la insignia, ese mensaje lo trata también X, según sus
          propias condiciones.
        </p>

        <h2>7. Transferencias fuera del Espacio Económico Europeo</h2>
        <p>
          La base de datos está en la Unión Europea. El alojamiento de la aplicación se ejecuta en Estados Unidos, y
          Google, Apple, Bluesky y AniList pueden tratar datos fuera del Espacio Económico Europeo. Cuando hay una
          transferencia, se apoya en una decisión de adecuación, como el marco de privacidad de datos aplicable, o en
          las cláusulas contractuales tipo de la Comisión Europea, u otra garantía prevista por el RGPD.
        </p>

        <h2>8. Cuánto tiempo se conservan</h2>
        <ul>
          <li>Los datos de la cuenta se conservan mientras la cuenta exista.</li>
          <li>
            Lo que publicas sigue visible mientras no lo borres o no borres la cuenta. El responsable se reserva el
            derecho de borrar los posts en cualquier momento para liberar espacio de los servidores.
          </li>
          <li>La sesión se mantiene hasta que cierres sesión o borres la cuenta. Al usar la app, la cookie se renueva.</li>
          <li>
            Si borras la cuenta, borramos de la base de datos activa la cuenta, el bingo, la lista, los amigos, los
            likes, los aciertos, las sesiones y los avisos asociados a esa cuenta.
          </li>
          <li>
            Las copias de seguridad y los registros técnicos se conservan solo el tiempo que el proveedor necesita
            para restaurar el servicio o investigar un incidente, y después se sobrescriben o se eliminan.
          </li>
          <li>
            Un identificador de móvil que se registró sin cuenta puede seguir usándose para avisos generales hasta
            que el propio servicio de avisos lo dé de baja o deje de ser válido.
          </li>
          <li>
            Si pedimos datos para comprobar una solicitud por correo, los usamos solo para atender esa solicitud y
            después los borramos, salvo que haga falta conservarlos para demostrar que la atendimos.
          </li>
        </ul>

        <h2>9. Cookies y almacenamiento en el dispositivo</h2>
        <p>Usamos solo almacenamiento necesario para el servicio:</p>
        <ul>
          <li>
            <code>bingobcn_session</code>: cookie técnica de sesión. Dura como máximo 400 días y se renueva al usar la app.
          </li>
          <li>
            <code>bingo-lang</code>: cookie e idioma guardado en el navegador, para recordar el idioma.
          </li>
          <li>Una cookie breve, de unos 15 minutos, durante el acceso con Bluesky desde la app.</li>
          <li>
            El navegador guarda el cartón y las fotos propias en el dispositivo. Eso no se envía al servidor.
          </li>
        </ul>
        <p>No usamos cookies de publicidad ni de medición de audiencia.</p>

        <h2>10. Tus derechos</h2>
        <p>Puedes pedir:</p>
        <ul>
          <li>acceso a tus datos;</li>
          <li>rectificación de datos inexactos;</li>
          <li>supresión de algunos datos o de todos, también sin borrar la cuenta;</li>
          <li>limitación del tratamiento;</li>
          <li>oposición, cuando la base sea el interés legítimo;</li>
          <li>portabilidad de los datos que nos diste, cuando el tratamiento se base en el contrato o el consentimiento;</li>
          <li>retirar el consentimiento, sin que eso afecte a lo ya hecho antes de retirarlo.</li>
        </ul>
        <p>
          Para borrar la cuenta desde el servicio, o para pedir el borrado por correo, está{" "}
          <a href="/borrarcuenta">https://bingobcn.eu/borrarcuenta</a>. También puedes escribir a{" "}
          <a href="mailto:bingobcn@pauta.gal">bingobcn@pauta.gal</a> o a{" "}
          <a href="mailto:dpd@pauta.gal">dpd@pauta.gal</a>. Responderemos en el plazo de un mes. Si la solicitud es
          compleja, ese plazo puede ampliarse y te lo diremos.
        </p>
        <p>
          Si consideras que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección
          de Datos, <a href="https://www.aepd.es">https://www.aepd.es</a>.
        </p>

        <h2>11. Seguridad</h2>
        <p>
          La contraseña se guarda cifrada. La sesión usa una cookie que el navegador no deja leer a los scripts de la
          página. El acceso al servidor y a la base de datos está limitado a lo necesario para operar el servicio.
          Ningún sistema es infalible. Si ocurriera una brecha que afecte a tus derechos, actuaremos según el RGPD.
        </p>

        <h2>12. Cambios</h2>
        <p>
          Si cambia esta política, publicaremos la nueva versión en esta misma dirección y actualizaremos la fecha.
        </p>
      </article>
    </main>
  );
}
