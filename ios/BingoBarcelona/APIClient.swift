import Foundation
import Security

enum SecretStore {
    static func set(_ value: String, key: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
            kSecAttrService as String: "app.bingobcn",
        ]
        SecItemDelete(query as CFDictionary)
        guard !value.isEmpty else { return }
        var add = query
        add[kSecValueData as String] = Data(value.utf8)
        SecItemAdd(add as CFDictionary, nil)
    }

    static func get(_ key: String) -> String {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
            kSecAttrService as String: "app.bingobcn",
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess, let data = item as? Data else {
            return ""
        }
        return String(decoding: data, as: UTF8.self)
    }
}

enum APIClient {
    static func endpoint(_ site: String, _ path: String) -> URL? {
        guard var components = URLComponents(string: site.trimmingCharacters(in: .whitespacesAndNewlines)) else { return nil }
        let pieces = path.split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false)
        let extra = pieces.first.map(String.init) ?? ""
        let current = components.path == "/" ? "" : components.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        components.path = "/" + [current, extra].filter { !$0.isEmpty }.joined(separator: "/")
        if pieces.count == 2 { components.percentEncodedQuery = String(pieces[1]) }
        return components.url
    }

    static func siteURL(from raw: String) -> URL? {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines).trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let url = URL(string: trimmed), let scheme = url.scheme, scheme == "https" || scheme == "http", url.host != nil else {
            return nil
        }
        return url
    }

    static func send<T: Decodable>(_ path: String, method: String = "GET", body: Data? = nil, site: String, token: String) async throws -> T {
        guard let url = endpoint(site, path) else { throw APIFailure("Escribe la dirección https de la web.") }
        var request = URLRequest(url: url)
        request.httpMethod = method
        if let body {
            request.httpBody = body
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        }
        if !token.isEmpty {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        let (data, response) = try await URLSession.shared.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        if !(200..<300).contains(status) {
            let message = (try? JSONDecoder().decode(APIErrorBody.self, from: data))?.error
            throw APIFailure(message ?? "No se ha podido completar.")
        }
        if T.self == EmptyJSON.self { return EmptyJSON() as! T }
        return try JSONDecoder().decode(T.self, from: data)
    }
}

struct EmptyJSON: Decodable {}

struct APIFailure: LocalizedError {
    var message: String
    init(_ message: String) { self.message = message }
    var errorDescription: String? { message }
}
