import PhotosUI
import SwiftUI

struct RootView: View {
    @EnvironmentObject private var model: AppModel
    @State private var tab = 1

    var body: some View {
        TabView(selection: $tab) {
            FeedScreen().tabItem { Label("Feed", systemImage: "newspaper") }.tag(0)
            BingoScreen().tabItem { Label("Bingo", systemImage: "square.grid.3x3") }.tag(1)
            LicensesScreen().tabItem { Label("Licencias", systemImage: "book") }.tag(2)
            StatsScreen().tabItem { Label("Datos", systemImage: "chart.bar") }.tag(3)
        }
        .tint(BingoColor.blue)
        .background(BingoColor.sky)
        .onAppear { model.load() }
        .onReceive(NotificationCenter.default.publisher(for: .apnsToken)) { note in
            guard let data = note.object as? Data else { return }
            Task { await model.registerPush(tokenData: data) }
        }
    }
}

struct BingoScreen: View {
    @EnvironmentObject private var model: AppModel
    @State private var askPublish = false
    @State private var visibility = "world"
    @State private var exportImage: UIImage?
    @State private var showShare = false
    @State private var picking: Int?

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text("Toca una casilla, busca la portada en AniList o elige una foto de tu galería.")
                        .font(BingoFont.body(16))
                        .foregroundStyle(BingoColor.ink)
                    HStack {
                        action("Aleatorio", "dice") { model.shuffle() }
                        action("Exportar", "square.and.arrow.down") { export() }
                    }
                    HStack {
                        action("Publicar", "paperplane") {
                            guard model.titles.contains(where: { !$0.trimmingCharacters(in: .whitespaces).isEmpty }) else {
                                model.notice = "Escribe algún título antes de publicar."
                                return
                            }
                            if model.me == nil {
                                model.notice = "Entra desde Cuenta, dentro de Datos, para publicar. El cartón sigue siendo solo tuyo."
                                return
                            }
                            askPublish = true
                        }
                        action("Vaciar", "trash") { model.clearBoard() }
                    }
                    if askPublish {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Se publican los títulos y la puntuación. Las portadas no salen de este iPhone.")
                                .font(BingoFont.body(15))
                            Picker("Quién lo ve", selection: $visibility) {
                                Text("Todo el mundo").tag("world")
                                Text("Solo amistades").tag("friends")
                            }
                            .pickerStyle(.segmented)
                            Button(model.publishing ? "Publicando…" : "Publicar ahora") {
                                Task { await model.publish(visibility: visibility) }
                                askPublish = false
                            }
                            .buttonStyle(BingoButtonStyle())
                        }
                        .padding(12)
                        .background(.white, in: RoundedRectangle(cornerRadius: 12))
                    }
                    if let notice = model.notice {
                        Text(notice).font(BingoFont.body(15)).padding(10).frame(maxWidth: .infinity, alignment: .leading).background(.white, in: RoundedRectangle(cornerRadius: 10))
                    }
                    CardFace(images: model.images, score: $model.score, editable: true) { index in
                        picking = index
                    }
                    TitleList(titles: $model.titles)
                    Text("Las portadas se quedan en este iPhone. Si publicas el cartón, solo se envían los títulos y la puntuación.")
                        .font(BingoFont.body(13))
                        .foregroundStyle(BingoColor.muted)
                }
                .padding(16)
            }
            .background(BingoColor.sky)
            .navigationTitle("Bingo")
            .onChange(of: model.titles) { _, _ in model.saveBoard() }
            .onChange(of: model.score) { _, _ in model.saveBoard() }
            .sheet(isPresented: $showShare) {
                if let exportImage {
                    ShareView(items: [exportImage])
                }
            }
            .sheet(item: Binding(
                get: { picking.map(PickerIndex.init(value:)) },
                set: { picking = $0?.value }
            )) { item in
                CellPickerSheet(index: item.value) { work in
                    let data = try await Anilist.downloadCover(work)
                    model.setImage(data, at: item.value)
                    model.titles[item.value] = work.title
                } onPhoto: { data in
                    model.setImage(data, at: item.value)
                }
            }
        }
    }

    private func action(_ title: String, _ icon: String, run: @escaping () -> Void) -> some View {
        Button(action: run) {
            Label(title, systemImage: icon).font(BingoFont.body(15)).frame(maxWidth: .infinity).frame(height: 44)
        }
        .buttonStyle(BingoButtonStyle())
    }

    @MainActor
    private func export() {
        let card = CardFace(images: model.images, score: .constant(model.score), editable: false) { _ in }
            .frame(width: 620)
        let renderer = ImageRenderer(content: card)
        renderer.scale = 3
        renderer.proposedSize = ProposedViewSize(width: 620, height: nil)
        if let image = renderer.uiImage {
            exportImage = image
            showShare = true
            model.notice = "Imagen lista para guardar o compartir."
        }
    }
}

struct CardFace: View {
    var images: [Data?]
    @Binding var score: String
    var editable: Bool
    var onTap: (Int) -> Void

    var body: some View {
        VStack(spacing: 0) {
            VStack(spacing: 2) {
                Text("BINGO").font(BingoFont.display(64)).foregroundStyle(BingoColor.word).minimumScaleFactor(0.5)
                Text("BARCELONA").font(BingoFont.body(18)).tracking(6).foregroundStyle(.white)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .background(BingoColor.blue)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: 5), spacing: 6) {
                ForEach(0..<BoardRules.count, id: \.self) { index in
                    CellView(index: index, data: images[index], editable: editable, onTap: onTap)
                }
            }
            .padding(10)
            .background(BingoColor.sheet)
            VStack(alignment: .leading, spacing: 4) {
                Text("PUNTOS").font(BingoFont.body(13))
                Text("ROJA (x3 con ed.)")
                Text("LÍNEA (puntos x2)")
                Label("MILAGRITOS (2 puntos)", systemImage: "heart.fill")
                Label("LIC. ESTRELLA (3 puntos)", systemImage: "star.fill")
                Text("#BINGObcn26")
                HStack {
                    Text("Puntuación:")
                    if editable {
                        TextField("", text: $score).textFieldStyle(.plain).frame(width: 64)
                    } else if !score.isEmpty {
                        Text(score)
                    }
                }
            }
            .font(BingoFont.body(13))
            .foregroundStyle(BingoColor.ink)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(12)
            .background(BingoColor.sheet)
        }
        .clipShape(RoundedRectangle(cornerRadius: 4))
        .shadow(color: .black.opacity(0.12), radius: 12, y: 6)
    }
}

struct CellView: View {
    var index: Int
    var data: Data?
    var editable: Bool
    var onTap: (Int) -> Void

    var body: some View {
        ZStack {
            Rectangle().fill(BoardRules.red.contains(index) ? BingoColor.pink : .white)
            if let data, let image = UIImage(data: data) {
                Image(uiImage: image).resizable().scaledToFill()
            } else if !BoardRules.hearts.contains(index) && index != BoardRules.star {
                Text("+").font(BingoFont.body(22)).foregroundStyle(BingoColor.blue.opacity(0.45))
            }
            if BoardRules.hearts.contains(index) {
                Image(systemName: "heart.fill").font(.title2).foregroundStyle(BingoColor.heart).shadow(color: .white, radius: 1)
            }
            if index == BoardRules.star {
                Image(systemName: "star.fill").font(.title2).foregroundStyle(BingoColor.star).shadow(color: .white, radius: 1)
            }
        }
        .aspectRatio(2 / 3, contentMode: .fit)
        .clipped()
        .overlay {
            if BoardRules.red.contains(index) {
                Rectangle().stroke(BingoColor.red, lineWidth: 3)
            }
        }
        .overlay {
            if editable {
                Button { onTap(index) } label: {
                    Color.clear.contentShape(Rectangle())
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
    }
}

struct TitleList: View {
    @Binding var titles: [String]

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Títulos").font(BingoFont.body(18)).foregroundStyle(BingoColor.blue)
            ForEach(0..<BoardRules.count, id: \.self) { index in
                HStack {
                    Text("\(index + 1)").frame(width: 24, alignment: .trailing).foregroundStyle(BingoColor.blue)
                    TextField("Casilla \(index + 1)", text: $titles[index])
                        .textFieldStyle(.plain)
                        .padding(8)
                        .background(.white, in: RoundedRectangle(cornerRadius: 6))
                }
                .font(BingoFont.body(16))
            }
        }
        .padding(12)
        .background(BingoColor.sheet)
    }
}

struct PickerIndex: Identifiable {
    var value: Int
    var id: Int { value }
}

struct CellPickerSheet: View {
    var index: Int
    var onWork: (AnilistWork) async throws -> Void
    var onPhoto: (Data) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var query = ""
    @State private var results: [AnilistWork] = []
    @State private var status = ""
    @State private var busy = false
    @State private var photo: PhotosPickerItem?
    @State private var search: Task<Void, Never>?

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 12) {
                TextField("Título o enlace de anilist.co", text: $query)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .padding(10)
                    .background(.white, in: RoundedRectangle(cornerRadius: 8))
                if !status.isEmpty {
                    Text(status).font(BingoFont.body(14)).foregroundStyle(BingoColor.muted)
                }
                ScrollView {
                    LazyVStack(spacing: 8) {
                        ForEach(results) { work in
                            Button {
                                Task { await choose(work) }
                            } label: {
                                HStack(spacing: 10) {
                                    AsyncImage(url: URL(string: work.coverUrl)) { image in
                                        image.resizable().scaledToFill()
                                    } placeholder: {
                                        Rectangle().fill(BingoColor.sheet)
                                    }
                                    .frame(width: 42, height: 63)
                                    .clipped()
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(work.title).font(BingoFont.body(16)).foregroundStyle(BingoColor.ink)
                                        if !work.detail.isEmpty {
                                            Text(work.detail).font(BingoFont.body(13)).foregroundStyle(BingoColor.muted)
                                        }
                                    }
                                    Spacer()
                                }
                            }
                            .disabled(busy)
                        }
                    }
                }
                PhotosPicker(selection: $photo, matching: .images) {
                    Text("Elegir foto de la galería")
                        .font(BingoFont.body(16))
                        .frame(maxWidth: .infinity)
                        .frame(height: 44)
                }
                .buttonStyle(BingoQuietStyle())
            }
            .padding(16)
            .background(BingoColor.sky)
            .navigationTitle("Casilla \(index + 1)")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cerrar") { dismiss() } } }
            .onChange(of: query) { _, _ in schedule() }
            .onChange(of: photo) { _, item in
                guard let item else { return }
                Task {
                    if let data = try? await item.loadTransferable(type: Data.self) {
                        onPhoto(data)
                        dismiss()
                    }
                }
            }
        }
    }

    private func schedule() {
        search?.cancel()
        let text = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard text.count >= 2 else {
            results = []
            status = ""
            return
        }
        search = Task {
            let delay: UInt64 = Anilist.id(from: text) == nil ? 400_000_000 : 200_000_000
            try? await Task.sleep(nanoseconds: delay)
            if Task.isCancelled { return }
            status = "Buscando en AniList…"
            do {
                let found = try await Anilist.search(text)
                if Task.isCancelled { return }
                results = found
                status = found.isEmpty ? "Sin resultados." : ""
            } catch {
                if Task.isCancelled { return }
                results = []
                status = error.localizedDescription
            }
        }
    }

    private func choose(_ work: AnilistWork) async {
        busy = true
        status = "Descargando la portada…"
        do {
            try await onWork(work)
            dismiss()
        } catch {
            status = error.localizedDescription
            busy = false
        }
    }
}

struct BingoQuietStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(BingoColor.blue)
            .background(.white.opacity(configuration.isPressed ? 0.7 : 1), in: RoundedRectangle(cornerRadius: 10))
    }
}

struct BingoButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(.white)
            .background(BingoColor.blue.opacity(configuration.isPressed ? 0.8 : 1), in: RoundedRectangle(cornerRadius: 10))
    }
}

struct ShareView: UIViewControllerRepresentable {
    var items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }
    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}
