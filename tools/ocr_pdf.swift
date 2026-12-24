import Foundation
import PDFKit
import Vision
import AppKit

let arguments = CommandLine.arguments
guard arguments.count >= 4,
      let document = PDFDocument(url: URL(fileURLWithPath: arguments[1])) else {
    fputs("Usage: swift ocr_pdf.swift input.pdf output prefix firstPage [lastPage] [json|text]\n", stderr)
    exit(1)
}
let firstPage = max(1, Int(arguments[3]) ?? 1)
let lastPage = arguments.count > 4 ? min(document.pageCount, Int(arguments[4]) ?? document.pageCount) : document.pageCount
let jsonMode = arguments.count > 5 && arguments[5] == "json"
let outputURL = URL(fileURLWithPath: arguments[2])
try "".write(to: outputURL, atomically: true, encoding: .utf8)
let handle = try FileHandle(forWritingTo: outputURL)
defer { try? handle.close() }
if jsonMode, let data = "[\n".data(using: .utf8) { try handle.write(contentsOf: data) }

for pageNumber in firstPage...lastPage {
    try autoreleasepool {
        guard let page = document.page(at: pageNumber - 1) else { return }
        let bounds = page.bounds(for: .mediaBox)
        let scale: CGFloat = 2.0
        let size = NSSize(width: max(1, Int(bounds.width * scale)), height: max(1, Int(bounds.height * scale)))
        let image = NSImage(size: size)
        image.lockFocus()
        guard let context = NSGraphicsContext.current?.cgContext else { image.unlockFocus(); return }
        context.setFillColor(NSColor.white.cgColor)
        context.fill(CGRect(origin: .zero, size: size))
        context.scaleBy(x: scale, y: scale)
        page.draw(with: .mediaBox, to: context)
        image.unlockFocus()
        var proposedRect = CGRect.zero
        guard let cgImage = image.cgImage(forProposedRect: &proposedRect, context: nil, hints: nil) else { return }
        let request = VNRecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.recognitionLanguages = ["zh-Hans", "en-US"]
        request.usesLanguageCorrection = true
        try VNImageRequestHandler(cgImage: cgImage, options: [:]).perform([request])
        let observations = (request.results ?? []).sorted { left, right in
            if abs(left.boundingBox.origin.y - right.boundingBox.origin.y) > 0.012 { return left.boundingBox.origin.y > right.boundingBox.origin.y }
            return left.boundingBox.origin.x < right.boundingBox.origin.x
        }
        if jsonMode {
            let rows: [[String: Any]] = observations.compactMap { observation in
                guard let text = observation.topCandidates(1).first?.string else { return nil }
                let box = observation.boundingBox
                return ["text": text, "x": box.origin.x, "y": box.origin.y, "w": box.width, "h": box.height]
            }
            let object: [String: Any] = ["page": pageNumber, "rows": rows]
            let data = try JSONSerialization.data(withJSONObject: object, options: [])
            try handle.write(contentsOf: data)
            if pageNumber < lastPage, let comma = ",\n".data(using: .utf8) { try handle.write(contentsOf: comma) }
        } else {
            let lines = observations.compactMap { $0.topCandidates(1).first?.string }
            let text = "\n\n===== PAGE \(pageNumber) =====\n" + lines.joined(separator: "\n") + "\n"
            if let data = text.data(using: .utf8) { try handle.write(contentsOf: data) }
        }
        print("OCR \(pageNumber)/\(lastPage)")
        if pageNumber % 10 == 0 { try handle.synchronize() }
    }
}
if jsonMode, let data = "\n]\n".data(using: .utf8) { try handle.write(contentsOf: data) }
print("Completed: \(arguments[2])")
