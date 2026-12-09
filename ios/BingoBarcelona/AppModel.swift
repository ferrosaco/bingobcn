import CryptoKit
import Foundation
import Security
import UIKit
import UserNotifications

@MainActor
final class AppModel: ObservableObject {
    @Published var site = ""
    @Published var accountsReady = false
    static let publicSite = "https://bingobcn.vercel.app"
    @Published var token = ""
    @Published var me: Me?
    @Published var notice: String?
    @Published var images: [Data?] = Array(repeating: nil, count: BoardRules.count)
    @Published var titles: [String] = Array(repeating: "", count: BoardRules.count)
    @Published var score = ""
    @Published var publishing = false

    private var directory: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let folder = base.appendingPathComponent("bingo", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder
    }

    func load() {
        if let data = try? Data(contentsOf: directory.appendingPathComponent("site.txt")) {
            site = String(decoding: data, as: UTF8.self)
        }
        if site.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            site = Self.publicSite
        }
        token = SecretStore.get("token")
        if let data = try? Data(contentsOf: directory.appendingPathComponent("board.json")),
           let saved = try? JSONDecoder().decode(SavedBoard.self, from: data) {
            titles = saved.titles.count == BoardRules.count ? saved.titles : titles
            score = saved.score
        }
        for index in 0..<BoardRules.count {
            images[index] = try? Data(contentsOf: directory.appendingPathComponent("cell-\(index).jpg"))
        }
        if !token.isEmpty { Task { await refreshMe() } }
    }

    func saveSite() {
        let value = site.trimmingCharacters(in: .whitespacesAndNewlines)
        site = value
        try? Data(value.utf8).write(to: directory.appendingPathComponent("site.txt"))
    }

    func saveBoard() {
        let saved = SavedBoard(titles: titles, score: score)
        if let data = try? JSONEncoder().encode(saved) {
            try? data.write(to: directory.appendingPathComponent("board.json"))
        }
        for index in 0..<BoardRules.count {
            let url = directory.appendingPathComponent("cell-\(index).jpg")
            if let data = images[index] {
                try? data.write(to: url)
            } else {
                try? FileManager.default.removeItem(at: url)
            }
        }
    }

    func setImage(_ data: Data?, at index: Int) {
        if let data, let image = UIImage(data: data), let jpeg = image.jpegData(compressionQuality: 0.86) {
            images[index] = jpeg
        } else {
            images[index] = nil
        }
        saveBoard()
    }

    func shuffle() {
        var order = Array(0..<BoardRules.count)
        for index in stride(from: order.count - 1, through: 1, by: -1) {
            let swap = Int.random(in: 0...index)
            order.swapAt(index, swap)
        }
        images = order.map { images[$0] }
        titles = order.map { titles[$0] }
        saveBoard()
        notice = "Portadas y títulos mezclados. Corazones, estrella y casillas rojas siguen en su sitio."
    }

    func clearBoard() {
        images = Array(repeating: nil, count: BoardRules.count)
        saveBoard()
        notice = "Cartón vacío."
    }

    func refreshMe() async {
        guard !token.isEmpty else {
            me = nil
            return
        }
        do {
            let body: MeResponse = try await APIClient.send("api/v1/me", site: site, token: token)
            me = body.user
        } catch {
            me = nil
        }
    }

    func exchange(_ code: String) async {
        do {
            let body: AuthResponse = try await APIClient.send(
                "api/v1/auth/exchange",
                method: "POST",
                body: try JSONEncoder().encode(["code": code]),
                site: site,
                token: ""
            )
            token = body.token
            SecretStore.set(body.token, key: "token")
            me = body.user
            notice = "Cuenta lista. Puedes usarla o seguir sin ella."
        } catch {
            notice = error.localizedDescription
        }
    }

    func signInWithApple(identityToken: String, nonce: String, name: String) async {
        struct Body: Encodable {
            var identityToken: String
            var nonce: String
            var name: String
            var ageConfirmed = true
            var acceptPolicy = true
        }
        do {
            let payload = try JSONEncoder().encode(Body(identityToken: identityToken, nonce: nonce, name: name))
            let body: AuthResponse = try await APIClient.send("api/v1/auth/apple/native", method: "POST", body: payload, site: site, token: "")
            token = body.token
            SecretStore.set(body.token, key: "token")
            me = body.user
            notice = "Cuenta lista. Puedes usarla o seguir sin ella."
        } catch {
            notice = error.localizedDescription
        }
    }

    func logout() {
        token = ""
        me = nil
        SecretStore.set("", key: "token")
        notice = "Sesión cerrada en este iPhone."
    }

    func publish(visibility: String) async {
        publishing = true
        defer { publishing = false }
        struct Body: Encodable {
            var kind = "bingo"
            var titles: [String]
            var score: String
            var visibility: String
        }
        do {
            let payload = try JSONEncoder().encode(Body(titles: titles, score: score, visibility: visibility))
            let _: EmptyJSON = try await APIClient.send("api/v1/posts", method: "POST", body: payload, site: site, token: token)
            notice = visibility == "friends" ? "Cartón publicado para tus amistades." : "Cartón publicado."
        } catch {
            notice = error.localizedDescription
        }
    }

    func publishHit(_ license: LicenseItem, visibility: String) async {
        struct Body: Encodable {
            var kind = "hit"
            var licenseId: String
            var visibility: String
        }
        do {
            let payload = try JSONEncoder().encode(Body(licenseId: license.id, visibility: visibility))
            let _: EmptyJSON = try await APIClient.send("api/v1/posts", method: "POST", body: payload, site: site, token: token)
            notice = "Acierto publicado: \(license.title)."
        } catch {
            notice = error.localizedDescription
        }
    }

    func deletePost(_ id: String) async {
        let _: EmptyJSON = (try? await APIClient.send("api/v1/posts/\(id)", method: "DELETE", site: site, token: token)) ?? EmptyJSON()
    }

    func registerPush(tokenData: Data) async {
        let hex = tokenData.map { String(format: "%02x", $0) }.joined()
        struct Body: Encodable { var platform = "ios"; var token: String; var consent = true }
        do {
            let payload = try JSONEncoder().encode(Body(token: hex))
            let _: EmptyJSON = try await APIClient.send("api/v1/devices", method: "POST", body: payload, site: site, token: token)
            notice = "Avisos activados. Solo llegan licencias nuevas."
        } catch {
            notice = error.localizedDescription
        }
    }

    func checkAccounts() async {
        do {
            let config: AppConfig = try await APIClient.send("api/v1/config", site: site, token: "")
            accountsReady = config.accountsEnabled
        } catch {
            accountsReady = false
        }
    }

    func loadFeed(scope: String) async throws -> [FeedItem] {
        let body: FeedResponse = try await APIClient.send("api/v1/feed?scope=\(scope)", site: site, token: token)
        return body.items
    }

    func loadLicenses() async throws -> [LicenseItem] {
        let body: LicenseResponse = try await APIClient.send("api/v1/licenses", site: site, token: token)
        return body.licenses
    }

    func loadStats(scope: String) async throws -> Stats {
        try await APIClient.send("api/v1/stats?scope=\(scope)", site: site, token: token)
    }

    func loadFriends() async throws -> FriendLists {
        try await APIClient.send("api/v1/friends", site: site, token: token)
    }

    func addFriend(_ handle: String) async throws {
        struct Body: Encodable { var handle: String }
        let _: EmptyJSON = try await APIClient.send(
            "api/v1/friends",
            method: "POST",
            body: try JSONEncoder().encode(Body(handle: handle)),
            site: site,
            token: token
        )
    }

    func answerFriend(_ id: String, accept: Bool) async {
        struct Body: Encodable { var requestId: String }
        let path = accept ? "api/v1/friends/accept" : "api/v1/friends/decline"
        let _: EmptyJSON = (try? await APIClient.send(path, method: "POST", body: try JSONEncoder().encode(Body(requestId: id)), site: site, token: token)) ?? EmptyJSON()
    }

    func deleteAccount() async {
        let _: EmptyJSON = (try? await APIClient.send("api/v1/me", method: "DELETE", site: site, token: token)) ?? EmptyJSON()
        logout()
        notice = "Cuenta borrada. El cartón sigue en este iPhone."
    }
}

struct SavedBoard: Codable {
    var titles: [String]
    var score: String
}

struct MeResponse: Decodable { var user: Me }
struct AuthResponse: Decodable { var token: String; var user: Me }
struct FeedResponse: Decodable { var items: [FeedItem] }
struct LicenseResponse: Decodable { var licenses: [LicenseItem] }
struct FriendLists: Decodable {
    var friends: [FriendPerson]
    var incoming: [FriendRequestItem]
    var outgoing: [FriendRequestItem]
}
struct FriendPerson: Codable, Identifiable { var id: String; var handle: String; var displayName: String }
struct FriendRequestItem: Codable, Identifiable { var id: String; var handle: String; var displayName: String }

enum Nonce {
    static func random() -> String {
        var bytes = [UInt8](repeating: 0, count: 32)
        _ = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
        return Data(bytes).base64EncodedString()
    }

    static func sha256(_ value: String) -> String {
        SHA256.hash(data: Data(value.utf8)).map { String(format: "%02x", $0) }.joined()
    }
}

extension Notification.Name {
    static let apnsToken = Notification.Name("apnsToken")
}
