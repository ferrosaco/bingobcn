import Foundation

struct AnilistWork: Identifiable, Equatable {
    var id: Int
    var title: String
    var romaji: String
    var coverUrl: String
    var year: Int?
    var format: String?

    var detail: String {
        let names = ["MANGA": "manga", "NOVEL": "novela", "ONE_SHOT": "one-shot"]
        let formatLabel = format.flatMap { names[$0] ?? $0.lowercased() } ?? ""
        let romajiLabel = romaji == title ? "" : romaji
        return [romajiLabel, formatLabel, year.map(String.init)].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · ")
    }
}

enum Anilist {
    private static let endpoint = URL(string: "https://graphql.anilist.co")!

    static func id(from text: String) -> Int? {
        guard let match = text.range(of: #"anilist\.co/(?:manga|anime)/(\d+)"#, options: .regularExpression) else { return nil }
        let digits = text[match].split(separator: "/").last
        return digits.flatMap { Int($0) }
    }

    static func search(_ text: String) async throws -> [AnilistWork] {
        if let id = id(from: text) {
            return try await manga(id: id).map { [$0] } ?? []
        }
        let data = try await ask(query: """
        query ($texto: String) {
          Page(perPage: 8) {
            media(search: $texto, type: MANGA, sort: SEARCH_MATCH) {
              id
              format
              startDate { year }
              title { romaji english }
              coverImage { extraLarge }
            }
          }
        }
        """, variables: ["texto": text])
        let page = data["Page"] as? [String: Any]
        let media = page?["media"] as? [[String: Any]] ?? []
        return media.compactMap(work)
    }

    static func manga(id: Int) async throws -> AnilistWork? {
        let data = try await ask(query: """
        query ($id: Int) {
          Media(id: $id) {
            id
            format
            startDate { year }
            title { romaji english }
            coverImage { extraLarge }
          }
        }
        """, variables: ["id": id])
        guard let media = data["Media"] as? [String: Any] else { return nil }
        return work(media)
    }

    static func downloadCover(_ work: AnilistWork) async throws -> Data {
        guard let url = URL(string: work.coverUrl) else { throw APIFailure("Esa portada no tiene dirección.") }
        var request = URLRequest(url: url)
        request.setValue("BingoBarcelona", forHTTPHeaderField: "User-Agent")
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200, !data.isEmpty else {
            throw APIFailure("No se ha podido descargar la portada.")
        }
        return data
    }

    private static func ask(query: String, variables: [String: Any]) async throws -> [String: Any] {
        var request = URLRequest(url: endpoint)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue("BingoBarcelona", forHTTPHeaderField: "User-Agent")
        request.httpBody = try JSONSerialization.data(withJSONObject: ["query": query, "variables": variables])
        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await URLSession.shared.data(for: request)
        } catch {
            throw APIFailure("No hay conexión con AniList.")
        }
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        if status == 429 { throw APIFailure("AniList pide un respiro. Espera un minuto y vuelve a probar.") }
        if !(200..<300).contains(status) { throw APIFailure("AniList no responde ahora mismo.") }
        let payload = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        guard let result = payload?["data"] as? [String: Any] else {
            throw APIFailure("AniList no ha devuelto resultados.")
        }
        return result
    }

    private static func work(_ media: [String: Any]) -> AnilistWork? {
        let cover = (media["coverImage"] as? [String: Any])?["extraLarge"] as? String
        guard let cover, let id = media["id"] as? Int else { return nil }
        let title = media["title"] as? [String: Any]
        let romaji = (title?["romaji"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines)
        let english = (title?["english"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines)
        let year = ((media["startDate"] as? [String: Any])?["year"] as? Int)
        return AnilistWork(
            id: id,
            title: (english?.isEmpty == false ? english : romaji) ?? "Sin título",
            romaji: romaji?.isEmpty == false ? romaji! : "Sin título",
            coverUrl: cover,
            year: year,
            format: media["format"] as? String
        )
    }
}
