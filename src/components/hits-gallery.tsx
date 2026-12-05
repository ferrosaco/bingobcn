import { NO_NEWS, licensesByPublisher } from "@/data/answers";
import { publisherLogo } from "@/data/publishers";

function coverSrc(url: string): string {
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

export function HitsGallery() {
  const groups = licensesByPublisher();
  if (groups.length === 0) return null;

  return (
    <section className="hits" id="aciertos" aria-label="Aciertos">
      <h2>Aciertos</h2>
      {groups.map((group) => {
        const logo = publisherLogo(group.editorial);
        return (
          <article className="hits-group" key={group.editorial}>
            <header className="hits-band">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt={group.editorial} />
              ) : (
                <span>{group.editorial}</span>
              )}
            </header>
            {group.quiet ? (
              <p className="hits-quiet">{NO_NEWS}</p>
            ) : (
              <ul className="hits-covers">
                {group.items.map((item) => (
                  <li key={`${group.editorial}-${item.title}`}>
                    {item.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={coverSrc(item.coverUrl)} alt="" />
                    ) : (
                      <span className="hits-missing" aria-hidden="true" />
                    )}
                    <p>{item.title}</p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
    </section>
  );
}
