import Foundation

struct Me: Codable, Equatable {
    var id: String
    var handle: String
    var displayName: String
    var provider: String
    var providerLabel: String
}

struct LicenseItem: Codable, Identifiable, Equatable {
    var id: String
    var title: String
    var publisher: String
    var announcedAt: String
    var kind: String
    var note: String?
    var coverUrl: String?
}

struct PublicPost: Codable, Identifiable, Equatable {
    var id: String
    var at: String
    var kind: String
    var visibility: String
    var handle: String
    var displayName: String
    var titles: [String]?
    var score: String?
    var title: String?
    var licenseId: String?
    var mine: Bool
}

enum FeedItem: Identifiable, Equatable {
    case license(LicenseItem, at: String)
    case post(PublicPost)

    var id: String {
        switch self {
        case .license(let license, _): return "lic-\(license.id)"
        case .post(let post): return post.id
        }
    }
}

struct Stats: Codable, Equatable {
    var licenses: Int
    var nuevas: Int
    var reediciones: Int
    var publishers: [NamedCount]
    var months: [MonthCount]
    var bingos: Int
    var hits: Int
    var topTitles: [NamedCount]
}

struct NamedCount: Codable, Equatable {
    var name: String?
    var title: String?
    var count: Int
    var label: String { name ?? title ?? "" }
}

struct MonthCount: Codable, Equatable {
    var month: String
    var count: Int
}

struct AppConfig: Codable {
    var policyVersion: String
    var accountsEnabled: Bool
    var accountsClosedReason: String?
    var providers: Providers
    struct Providers: Codable {
        var apple: Bool
        var google: Bool
        var bluesky: Bool
    }
}

struct APIErrorBody: Codable {
    var error: String?
}

extension FeedItem: Decodable {
    private enum CodingKeys: String, CodingKey { case type, at, license, post }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        let type = try container.decode(String.self, forKey: .type)
        let at = try container.decode(String.self, forKey: .at)
        switch type {
        case "license":
            self = .license(try container.decode(LicenseItem.self, forKey: .license), at: at)
        case "bingo", "hit":
            self = .post(try container.decode(PublicPost.self, forKey: .post))
        default:
            throw DecodingError.dataCorruptedError(forKey: .type, in: container, debugDescription: type)
        }
    }
}
