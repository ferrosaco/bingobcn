import SwiftUI

enum BingoColor {
    static let sky = Color(red: 231 / 255, green: 247 / 255, blue: 252 / 255)
    static let sheet = Color(red: 212 / 255, green: 242 / 255, blue: 251 / 255)
    static let blue = Color(red: 14 / 255, green: 134 / 255, blue: 174 / 255)
    static let ink = Color(red: 23 / 255, green: 50 / 255, blue: 76 / 255)
    static let red = Color(red: 255 / 255, green: 36 / 255, blue: 56 / 255)
    static let word = Color(red: 255 / 255, green: 49 / 255, blue: 64 / 255)
    static let heart = Color(red: 255 / 255, green: 142 / 255, blue: 174 / 255)
    static let star = Color(red: 247 / 255, green: 213 / 255, blue: 226 / 255)
    static let pink = Color(red: 247 / 255, green: 192 / 255, blue: 208 / 255)
    static let muted = Color(red: 62 / 255, green: 98 / 255, blue: 120 / 255)
}

enum BingoFont {
    static func body(_ size: CGFloat) -> Font {
        Font.custom("Nunito", size: size).weight(.heavy)
    }

    static func display(_ size: CGFloat) -> Font {
        Font.custom("Lilita One", size: size)
    }
}

enum BoardRules {
    static let count = 25
    static let red: Set<Int> = [2, 10, 14, 22]
    static let hearts: Set<Int> = [0, 4, 20, 24]
    static let star = 12

    static func normalize(_ value: String) -> String {
        value.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "es"))
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
    }
}
