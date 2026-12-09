import Foundation

enum WebCatalog {
    private static let source = URL(string: "https://raw.githubusercontent.com/ferrosaco/bingobcn/main/src/data/answers.ts")!

    static func licenses() async throws -> [LicenseItem] {
        let (data, response) = try await URLSession.shared.data(from: source)
        guard (response as? HTTPURLResponse)?.statusCode == 200, let text = String(data: data, encoding: .utf8) else {
            throw APIFailure("No se han podido leer las licencias de la web.")
        }
        guard let start = text.range(of: "export const LICENSES"),
              let end = text.range(of: "export const ZERO_LICENSES") else {
            throw APIFailure("La web ha cambiado el formato de las licencias.")
        }
        let body = text[start.lowerBound..<end.lowerBound]
        var items: [LicenseItem] = []
        for block in body.split(separator: "{").dropFirst() {
            guard let title = string("title", in: block) else { continue }
            let editorial = string("editorial", in: block) ?? ""
            let cover = string("coverUrl", in: block)
            let slug = BoardRules.normalize(title).replacingOccurrences(of: " ", with: "-")
            items.append(LicenseItem(id: slug.isEmpty ? title : slug, title: title, publisher: editorial, announcedAt: "", kind: "nueva", note: nil, coverUrl: cover))
        }
        if items.isEmpty { throw APIFailure("La web no ha devuelto licencias.") }
        return items
    }

    static func stats(from licenses: [LicenseItem]) -> Stats {
        let grouped = Dictionary(grouping: licenses, by: \.publisher).map { name, rows in
            NamedCount(name: name.isEmpty ? "Sin editorial" : name, title: nil, count: rows.count)
        }.sorted { $0.count > $1.count }
        return Stats(
            licenses: licenses.count,
            nuevas: licenses.count,
            reediciones: 0,
            publishers: grouped,
            months: [],
            bingos: 0,
            hits: 0,
            topTitles: []
        )
    }

    private static func string(_ key: String, in block: Substring) -> String? {
        let pattern = "\(key):\\s*\"((?:\\\\.|[^\"\\\\])*)\""
        guard let match = block.range(of: pattern, options: .regularExpression) else { return nil }
        let raw = block[match]
        guard let open = raw.firstIndex(of: "\""), let close = raw.lastIndex(of: "\""), open < close else { return nil }
        let value = raw[raw.index(after: open)..<close]
        return value.replacingOccurrences(of: "\\\"", with: "\"").replacingOccurrences(of: "\\n", with: "\n")
    }
}
