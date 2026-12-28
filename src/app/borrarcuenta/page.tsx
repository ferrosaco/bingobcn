import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Borrar cuenta · Bingo Barcelona",
  description: "Cómo borrar la cuenta de Bingo Barcelona o pedir que se eliminen datos.",
  robots: { index: false, follow: false },
};

export default function BorrarCuentaPage() {
  return (
    <main className="bingo-page">
      <article className="page-column legal-page">
        <header className="intro">
          <h1>Borrar la cuenta</h1>
          <p>Puedes borrar la cuenta desde Bingo Barcelona o pedirlo por correo.</p>
        </header>

        <h2>Borrar la cuenta desde la web o la app</h2>
        <ol>
          <li>Abre <a href="https://bingobcn.eu">https://bingobcn.eu</a> o la app de Bingo Barcelona.</li>
          <li>Entra en tu cuenta.</li>
          <li>Abre Mi cuenta, desde la foto de perfil en el móvil o desde la barra lateral en el ordenador.</li>
          <li>Pulsa Borrar toda mi cuenta.</li>
          <li>Confirma el borrado.</li>
        </ol>
        <p>
          Al confirmar, se borran la cuenta, el bingo publicado, la lista de deseos, los amigos, los likes, los
          aciertos, la sesión y los avisos asociados a esa cuenta. Las fotos propias que estuvieran solo en tu
          dispositivo no se suben al servidor. Si quieres quitarlas también de ese dispositivo, borra los datos del
          sitio en el navegador o desinstala la app.
        </p>
        <p>
          Desde Mi cuenta también puedes borrar solo el bingo publicado o solo la lista de deseos, sin borrar la
          cuenta.
        </p>

        <h2>Borrar solo algunos datos, sin borrar la cuenta</h2>
        <p>
          Puedes pedir que eliminemos algunos de tus datos, o todos ellos, y conservar la cuenta. Por ejemplo, un
          bingo publicado, una lista, los likes, los seguimientos, una red social vinculada o la insignia de
          verificación. Escríbenos a <a href="mailto:bingobcn@pauta.gal">bingobcn@pauta.gal</a> e indica el nombre de
          usuario y qué datos quieres que borremos.
        </p>

        <h2>Si no puedes seguir esos pasos</h2>
        <p>
          Si no puedes entrar o no puedes completar el borrado, escribe a{" "}
          <a href="mailto:bingobcn@pauta.gal">bingobcn@pauta.gal</a> y pide que borremos la cuenta. Incluye:
        </p>
        <ul>
          <li>el nombre de usuario;</li>
          <li>si entras con contraseña o con Bluesky;</li>
          <li>la fecha de creación de la cuenta, o la fecha de una publicación, si la recuerdas;</li>
          <li>
            si la cuenta es de Bluesky, una prueba de que esa cuenta de Bluesky es tuya, por ejemplo un mensaje
            enviado desde esa misma cuenta.
          </li>
        </ul>
        <p>
          No envíes la contraseña por correo. Si hace falta, te pediremos otra prueba de que la cuenta es tuya antes
          de borrarla.
        </p>
        <p>
          Atenderemos la solicitud en el plazo de un mes. La información sobre el tratamiento de datos está en{" "}
          <a href="/privacidad">https://bingobcn.eu/privacidad</a>.
        </p>
      </article>
    </main>
  );
}
