import AuthenticationServices
import SwiftUI
import UserNotifications

struct FeedScreen: View {
    @EnvironmentObject private var model: AppModel
    @State private var scope = "world"
    @State private var items: [FeedItem] = []
    @State private var message = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text("Licencias nuevas y los cartones que la gente decide publicar.")
                        .font(BingoFont.body(16))
                    Picker("Ámbito", selection: $scope) {
                        Text("Todo el mundo").tag("world")
                        Text("Amistades").tag("friends")
                    }
                    .pickerStyle(.segmented)
                    if !message.isEmpty { Text(message).font(BingoFont.body(14)).foregroundStyle(BingoColor.muted) }
                    ForEach(items) { item in
                        feedCard(item)
                    }
                }
                .padding(16)
            }
            .background(BingoColor.sky)
            .navigationTitle("Feed")
            .task(id: scope) { await reload() }
        }
    }

    @ViewBuilder
    private func feedCard(_ item: FeedItem) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            switch item {
            case .license(let license, let at):
                Text(at.isEmpty ? "Licencia anunciada" : "Licencia · \(at.prefix(10))").font(BingoFont.body(13)).foregroundStyle(BingoColor.muted)
                Text(license.title).font(BingoFont.body(20))
                Text("\(license.publisher) · \(license.kind == "reedicion" ? "Reedición" : "Nueva")").font(BingoFont.body(15))
            case .post(let post):
                Text("\(post.kind == "hit" ? "Acierto" : "Cartón") · @\(post.handle)")
                    .font(BingoFont.body(13)).foregroundStyle(BingoColor.muted)
                if post.kind == "hit" { Text(post.title ?? "").font(BingoFont.body(20)) }
                if let titles = post.titles {
                    ForEach(Array(titles.enumerated()), id: \.offset) { index, title in
                        if !title.trimmingCharacters(in: .whitespaces).isEmpty {
                            Text("\(index + 1). \(title)").font(BingoFont.body(15))
                        }
                    }
                }
                if post.mine {
                    Button("Borrar") { Task { await model.deletePost(post.id); await reload() } }
                        .font(BingoFont.body(15))
                }
            }
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.white, in: RoundedRectangle(cornerRadius: 12))
    }

    private func reload() async {
        if scope == "friends" && model.me == nil {
            message = "Entra para ver el feed de amistades."
            items = []
            return
        }
        do {
            items = try await model.loadFeed(scope: scope)
            message = items.isEmpty ? "Cuando se publique una licencia o un cartón, aparecerá aquí." : ""
        } catch {
            guard scope == "world" else {
                message = error.localizedDescription
                return
            }
            do {
                let licenses = try await WebCatalog.licenses()
                items = licenses.map { .license($0, at: "") }
                message = "Licencias anunciadas en la web."
            } catch {
                message = error.localizedDescription
            }
        }
    }
}

struct LicensesScreen: View {
    @EnvironmentObject private var model: AppModel
    @State private var licenses: [LicenseItem] = []
    @State private var visibility = "world"
    @State private var message = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text("Lo que se ha anunciado. Si el título está en tu cartón, cuenta como acierto.")
                        .font(BingoFont.body(16))
                    Picker("Quién lo ve", selection: $visibility) {
                        Text("Mundo").tag("world")
                        Text("Amistades").tag("friends")
                    }
                    .pickerStyle(.segmented)
                    if !message.isEmpty { Text(message).font(BingoFont.body(14)) }
                    if licenses.isEmpty { Text("Todavía no hay licencias. El cartón se puede preparar igual.").font(BingoFont.body(15)) }
                    ForEach(licenses) { license in
                        let cells = matches(license.title)
                        VStack(alignment: .leading, spacing: 6) {
                            Text(license.announcedAt.isEmpty
                                     ? (license.kind == "reedicion" ? "Reedición" : "Nueva")
                                     : "\(license.announcedAt) · \(license.kind == "reedicion" ? "Reedición" : "Nueva")")
                                .font(BingoFont.body(13)).foregroundStyle(BingoColor.muted)
                            Text(license.title).font(BingoFont.body(20))
                            Text(license.publisher).font(BingoFont.body(15))
                            if cells.isEmpty {
                                Text("No está en los títulos de este iPhone.").font(BingoFont.body(13)).foregroundStyle(BingoColor.muted)
                            } else {
                                Text("Acierto en \(cells.map { "la casilla \($0 + 1)" }.joined(separator: ", ")).")
                                    .font(BingoFont.body(15)).foregroundStyle(BingoColor.blue)
                                Button(model.me == nil ? "Entra para publicarlo" : "Publicar acierto") {
                                    Task { await model.publishHit(license, visibility: visibility); message = model.notice ?? "" }
                                }
                                .buttonStyle(BingoButtonStyle())
                            }
                        }
                        .padding(12)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(.white, in: RoundedRectangle(cornerRadius: 12))
                    }
                }
                .padding(16)
            }
            .background(BingoColor.sky)
            .navigationTitle("Licencias")
            .task { await load() }
        }
    }

    private func matches(_ title: String) -> [Int] {
        let target = BoardRules.normalize(title)
        return model.titles.enumerated().compactMap { index, value in
            BoardRules.normalize(value) == target && !target.isEmpty ? index : nil
        }
    }

    private func load() async {
        do {
            licenses = try await model.loadLicenses()
            message = ""
        } catch {
            do {
                licenses = try await WebCatalog.licenses()
                message = "Licencias anunciadas en la web."
            } catch {
                message = error.localizedDescription
            }
        }
    }
}

struct StatsScreen: View {
    @EnvironmentObject private var model: AppModel
    @State private var scope = "world"
    @State private var stats: Stats?
    @State private var message = ""
    @State private var showAccount = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text("Cifras de las licencias publicadas y de los cartones visibles.")
                        .font(BingoFont.body(16))
                    Picker("Ámbito", selection: $scope) {
                        Text("Todo el mundo").tag("world")
                        Text("Amistades").tag("friends")
                    }
                    .pickerStyle(.segmented)
                    if let stats {
                        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 8) {
                            stat("\(stats.licenses)", "licencias")
                            stat("\(stats.nuevas)", "nuevas")
                            stat("\(stats.reediciones)", "reediciones")
                            stat("\(stats.bingos)", "cartones")
                            stat("\(stats.hits)", "aciertos")
                        }
                        Text("Por editorial").font(BingoFont.body(18)).foregroundStyle(BingoColor.blue)
                        ForEach(stats.publishers, id: \.label) { item in
                            bar(item.label, item.count, max(1, stats.publishers.map(\.count).max() ?? 1))
                        }
                        Text("Títulos que se repiten").font(BingoFont.body(18)).foregroundStyle(BingoColor.blue)
                        if stats.topTitles.isEmpty {
                            Text("Hacen falta al menos dos cartones con el mismo título.").font(BingoFont.body(14)).foregroundStyle(BingoColor.muted)
                        }
                        ForEach(stats.topTitles, id: \.label) { item in
                            bar(item.label, item.count, max(1, stats.topTitles.first?.count ?? 1))
                        }
                    } else if !message.isEmpty {
                        Text(message).font(BingoFont.body(14))
                    }
                    Button("Cuenta y avisos") { showAccount = true }.buttonStyle(BingoButtonStyle())
                }
                .padding(16)
            }
            .background(BingoColor.sky)
            .navigationTitle("Datos")
            .task(id: scope) { await load() }
            .sheet(isPresented: $showAccount) { AccountScreen() }
        }
    }

    private func stat(_ value: String, _ label: String) -> some View {
        VStack(alignment: .leading) {
            Text(value).font(BingoFont.body(28)).foregroundStyle(BingoColor.blue)
            Text(label).font(BingoFont.body(14))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(.white, in: RoundedRectangle(cornerRadius: 12))
    }

    private func bar(_ label: String, _ count: Int, _ maxCount: Int) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack { Text(label); Spacer(); Text("\(count)") }.font(BingoFont.body(14))
            GeometryReader { geo in
                Capsule().fill(BingoColor.sheet).overlay(alignment: .leading) {
                    Capsule().fill(BingoColor.blue).frame(width: geo.size.width * CGFloat(count) / CGFloat(maxCount))
                }
            }
            .frame(height: 10)
        }
    }

    private func load() async {
        if scope == "friends" && model.me == nil {
            message = "Entra para ver los datos de amistades."
            stats = nil
            return
        }
        do {
            stats = try await model.loadStats(scope: scope)
            message = ""
        } catch {
            guard scope == "world" else {
                message = error.localizedDescription
                return
            }
            do {
                let licenses = try await WebCatalog.licenses()
                stats = WebCatalog.stats(from: licenses)
                message = "Editoriales de las licencias anunciadas en la web."
            } catch {
                message = error.localizedDescription
            }
        }
    }
}

struct AccountScreen: View {
    @EnvironmentObject private var model: AppModel
    @Environment(\.dismiss) private var dismiss
    @StateObject private var webAuth = WebAuthContext()
    @State private var age = false
    @State private var policy = false
    @State private var friend = ""
    @State private var friends = FriendLists(friends: [], incoming: [], outgoing: [])
    @State private var nonce = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text("La cuenta es opcional. Las portadas no se suben.")
                        .font(BingoFont.body(16))
                    TextField("Dirección de la web", text: $model.site)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.URL)
                        .padding(10)
                        .background(.white, in: RoundedRectangle(cornerRadius: 8))
                        .onSubmit { model.saveSite() }
                    Button("Guardar dirección") {
                        model.saveSite()
                        Task { await model.checkAccounts() }
                    }.buttonStyle(BingoButtonStyle())
                    if let me = model.me {
                        Text("@\(me.handle) · \(me.providerLabel)").font(BingoFont.body(16))
                        TextField("Identificador de una amistad", text: $friend)
                            .padding(10)
                            .background(.white, in: RoundedRectangle(cornerRadius: 8))
                        Button("Añadir amistad") {
                            Task {
                                try? await model.addFriend(friend)
                                friend = ""
                                friends = (try? await model.loadFriends()) ?? friends
                            }
                        }.buttonStyle(BingoButtonStyle())
                        ForEach(friends.incoming) { item in
                            HStack {
                                Text("@\(item.handle)")
                                Button("Aceptar") { Task { await model.answerFriend(item.id, accept: true); await reloadFriends() } }
                                Button("Rechazar") { Task { await model.answerFriend(item.id, accept: false); await reloadFriends() } }
                            }.font(BingoFont.body(15))
                        }
                        ForEach(friends.friends) { item in
                            Text("\(item.displayName) · @\(item.handle)").font(BingoFont.body(15))
                        }
                        Button("Avisarme de licencias nuevas") { askPush() }.buttonStyle(BingoButtonStyle())
                        if let url = APIClient.siteURL(from: model.site)?.appending(path: "privacidad") {
                            Link("Privacidad y descarga de datos", destination: url).font(BingoFont.body(15))
                        }
                        Button("Cerrar sesión") { model.logout() }
                        Button("Borrar cuenta") { Task { await model.deleteAccount(); dismiss() } }.foregroundStyle(BingoColor.red)
                    } else if !model.accountsReady {
                        Text("La web publicada todavía no tiene el alta de cuentas. AniList y las licencias sí funcionan. Cuando el servidor tenga cuentas, guarda aquí su dirección.")
                            .font(BingoFont.body(15))
                    } else {
                        Toggle("Tengo 14 años o más.", isOn: $age).font(BingoFont.body(15))
                        Toggle("Acepto la privacidad.", isOn: $policy).font(BingoFont.body(15))
                        if let url = APIClient.siteURL(from: model.site)?.appending(path: "privacidad") {
                            Link("Leer la privacidad", destination: url)
                        }
                        SignInWithAppleButton(.continue) { request in
                            nonce = Nonce.random()
                            request.requestedScopes = [.fullName]
                            request.nonce = Nonce.sha256(nonce)
                        } onCompletion: { result in
                            guard age && policy else {
                                model.notice = "Para crear la cuenta hay que confirmar la edad y aceptar la privacidad."
                                return
                            }
                            guard case .success(let auth) = result,
                                  let credential = auth.credential as? ASAuthorizationAppleIDCredential,
                                  let data = credential.identityToken,
                                  let identity = String(data: data, encoding: .utf8) else { return }
                            let name = [credential.fullName?.givenName, credential.fullName?.familyName].compactMap { $0 }.joined(separator: " ")
                            Task { await model.signInWithApple(identityToken: identity, nonce: nonce, name: name) }
                        }
                        .signInWithAppleButtonStyle(.black)
                        .frame(height: 44)
                        .disabled(!age || !policy)
                        Button("Google o Bluesky en la web") { openWeb() }
                            .buttonStyle(BingoButtonStyle())
                            .disabled(!age || !policy)
                        Text("Apple entra en el iPhone. Google y Bluesky se confirman en la web y vuelven a la app.")
                            .font(BingoFont.body(13)).foregroundStyle(BingoColor.muted)
                    }
                    if let notice = model.notice { Text(notice).font(BingoFont.body(14)) }
                }
                .padding(16)
            }
            .background(BingoColor.sky)
            .navigationTitle("Cuenta")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cerrar") { dismiss() } } }
            .task {
                    await model.checkAccounts()
                    if model.me != nil { await reloadFriends() }
                }
        }
    }

    private func reloadFriends() async {
        friends = (try? await model.loadFriends()) ?? friends
    }

    private func askPush() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { ok, _ in
            DispatchQueue.main.async {
                if ok {
                    UIApplication.shared.registerForRemoteNotifications()
                } else {
                    model.notice = "Sin permiso, no hay avisos. Puedes activarlo en Ajustes."
                }
            }
        }
    }

    private func openWeb() {
        guard let url = APIClient.siteURL(from: model.site)?.appending(path: "entrar").appending(queryItems: [URLQueryItem(name: "return", value: "app")]) else {
            model.notice = "Escribe la dirección https de la web."
            return
        }
        webAuth.start(url: url) { callback in
            let items = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems ?? []
            Task { @MainActor in
                if let code = items.first(where: { $0.name == "code" })?.value {
                    await model.exchange(code)
                } else if let message = items.first(where: { $0.name == "error" })?.value {
                    model.notice = message
                }
            }
        }
    }
}

final class WebAuthContext: NSObject, ObservableObject, ASWebAuthenticationPresentationContextProviding {
    private var session: ASWebAuthenticationSession?

    func start(url: URL, done: @escaping (URL) -> Void) {
        let session = ASWebAuthenticationSession(url: url, callbackURLScheme: "bingobcn") { callback, _ in
            if let callback { done(callback) }
        }
        session.presentationContextProvider = self
        session.prefersEphemeralWebBrowserSession = false
        self.session = session
        session.start()
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap(\.windows)
            .first { $0.isKeyWindow } ?? ASPresentationAnchor()
    }
}
