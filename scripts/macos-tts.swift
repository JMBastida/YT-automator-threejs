import AVFoundation
import Foundation

struct CliOptions {
    var listOnly = false
    var voiceQuery = "Ava (Premium)"
    var langPrefix: String? = nil
    var wpm: Double = 195.0
    var explicitRate: Float? = nil
    var pitch: Float = 1.08
    var sentencePauseSec: Double = 1.0
    var text = ""
    var outPath = ""
}

func parseArgs() -> CliOptions {
    var opts = CliOptions()
    let args = Array(CommandLine.arguments.dropFirst())
    var i = 0
    while i < args.count {
        let arg = args[i]
        func nextVal() -> String {
            i += 1
            return i < args.count ? args[i] : ""
        }
        switch arg {
        case "--list":
            opts.listOnly = true
        case "--voice":
            opts.voiceQuery = nextVal()
        case "--lang":
            opts.langPrefix = nextVal().lowercased()
        case "--wpm":
            opts.wpm = Double(nextVal()) ?? 195.0
        case "--rate":
            opts.explicitRate = Float(nextVal())
        case "--pitch":
            opts.pitch = Float(nextVal()) ?? 1.08
        case "--sentence-pause":
            opts.sentencePauseSec = Double(nextVal()) ?? 1.0
        case "--text":
            opts.text = nextVal()
        case "--out":
            opts.outPath = nextVal()
        default:
            break
        }
        i += 1
    }
    return opts
}

func qualityName(_ q: AVSpeechSynthesisVoiceQuality) -> String {
    switch q {
    case .premium: return "premium"
    case .enhanced: return "enhanced"
    case .default: return "default"
    @unknown default: return "unknown(\(q.rawValue))"
    }
}

func normalizeVoiceName(_ raw: String) -> String {
    var s = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
    for suffix in [" (premium)", " (enhanced)", " (compact)"] {
        if s.hasSuffix(suffix) {
            s = String(s.dropLast(suffix.count))
        }
    }
    return s.trimmingCharacters(in: .whitespacesAndNewlines)
}

func resolveVoice(query: String, langPrefix: String?) -> AVSpeechSynthesisVoice? {
    let voices = AVSpeechSynthesisVoice.speechVoices()

    // 1. Exact identifier match (e.g. com.apple.voice.premium.en-US.Ava)
    if let exactId = voices.first(where: { $0.identifier.lowercased() == query.lowercased() }) {
        return exactId
    }

    // 2. Name match (case-insensitive, stripping "(Premium)"/"(Enhanced)"),
    //    strictly ranking quality: premium (3) > enhanced (2) > default (1)
    let targetName = normalizeVoiceName(query)
    let candidates = voices.filter { v in
        let nameMatch = normalizeVoiceName(v.name) == targetName
        let langMatch = langPrefix == nil || v.language.lowercased().hasPrefix(langPrefix!)
        return nameMatch && langMatch
    }

    if !candidates.isEmpty {
        return candidates.sorted { a, b in
            if a.quality.rawValue != b.quality.rawValue {
                return a.quality.rawValue > b.quality.rawValue
            }
            return a.identifier.contains("premium") && !b.identifier.contains("premium")
        }.first
    }

    // 3. Fallback: substring match on identifier/name preferring premium
    let loose = voices.filter { v in
        let hit = v.name.lowercased().contains(targetName) || v.identifier.lowercased().contains(targetName)
        let langMatch = langPrefix == nil || v.language.lowercased().hasPrefix(langPrefix!)
        return hit && langMatch
    }
    return loose.sorted { $0.quality.rawValue > $1.quality.rawValue }.first
}

/// Splits narration into natural sentences while preserving terminal punctuation.
func splitSentences(_ text: String) -> [String] {
    let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
    if trimmed.isEmpty { return [] }

    var results: [String] = []
    var current = ""
    let chars = Array(trimmed)
    for idx in 0..<chars.count {
        let ch = chars[idx]
        current.append(ch)
        let isTerminal = (ch == "." || ch == "!" || ch == "?")
        let nextIsSpaceOrEnd = (idx + 1 == chars.count) || chars[idx + 1].isWhitespace
        if isTerminal && nextIsSpaceOrEnd {
            let piece = current.trimmingCharacters(in: .whitespacesAndNewlines)
            if !piece.isEmpty {
                results.append(piece)
            }
            current = ""
        }
    }
    let leftover = current.trimmingCharacters(in: .whitespacesAndNewlines)
    if !leftover.isEmpty {
        results.append(leftover)
    }
    return results
}

/// Maps macOS speaking rate in WPM (e.g. 175-240 wpm) to AVSpeechUtterance rate (0.0..1.0).
/// On macOS Accessibility Spoken Content, default (50%) is ~180 wpm (rate ~0.50),
/// and ~195 wpm maps to ~0.53.
func wpmToUtteranceRate(_ wpm: Double) -> Float {
    let baseDefault = Double(AVSpeechUtteranceDefaultSpeechRate) // 0.50 on macOS
    let delta = (wpm - 180.0) / 200.0 * 0.40
    let mapped = baseDefault + delta
    let clamped = max(Double(AVSpeechUtteranceMinimumSpeechRate) + 0.1,
                      min(Double(AVSpeechUtteranceMaximumSpeechRate) - 0.1, mapped))
    return Float(clamped)
}

func synthesizeSentence(
    synthesizer: AVSpeechSynthesizer,
    text: String,
    voice: AVSpeechSynthesisVoice,
    rate: Float,
    pitch: Float
) -> (format: AVAudioFormat?, buffers: [AVAudioPCMBuffer]) {
    let utterance = AVSpeechUtterance(string: text)
    utterance.voice = voice
    utterance.rate = rate
    utterance.pitchMultiplier = pitch
    utterance.volume = 1.0
    utterance.preUtteranceDelay = 0.0
    utterance.postUtteranceDelay = 0.0

    var capturedFormat: AVAudioFormat? = nil
    var capturedBuffers: [AVAudioPCMBuffer] = []
    var finished = false
    let lock = NSLock()

    synthesizer.write(utterance) { buffer in
        lock.lock()
        defer { lock.unlock() }
        guard let pcmBuffer = buffer as? AVAudioPCMBuffer else {
            finished = true
            return
        }
        if pcmBuffer.frameLength == 0 {
            finished = true
            return
        }
        if capturedFormat == nil {
            capturedFormat = pcmBuffer.format
        }
        // Deep copy buffer frames since AVSpeechSynthesizer may reuse internal buffers
        if let copy = AVAudioPCMBuffer(pcmFormat: pcmBuffer.format, frameCapacity: pcmBuffer.frameLength) {
            copy.frameLength = pcmBuffer.frameLength
            let channels = Int(pcmBuffer.format.channelCount)
            let frames = Int(pcmBuffer.frameLength)
            if let srcF = pcmBuffer.floatChannelData, let dstF = copy.floatChannelData {
                for ch in 0..<channels {
                    memcpy(dstF[ch], srcF[ch], frames * MemoryLayout<Float>.size)
                }
            } else if let srcI16 = pcmBuffer.int16ChannelData, let dstI16 = copy.int16ChannelData {
                for ch in 0..<channels {
                    memcpy(dstI16[ch], srcI16[ch], frames * MemoryLayout<Int16>.size)
                }
            } else if let srcI32 = pcmBuffer.int32ChannelData, let dstI32 = copy.int32ChannelData {
                for ch in 0..<channels {
                    memcpy(dstI32[ch], srcI32[ch], frames * MemoryLayout<Int32>.size)
                }
            }
            capturedBuffers.append(copy)
        }
    }

    let deadline = Date().addingTimeInterval(30.0)
    while true {
        lock.lock()
        let isDone = finished
        lock.unlock()
        if isDone || Date() > deadline {
            break
        }
        RunLoop.current.run(mode: .default, before: Date().addingTimeInterval(0.015))
    }

    return (capturedFormat, capturedBuffers)
}

func writeSilence(to audioFile: AVAudioFile, format: AVAudioFormat, seconds: Double) throws {
    let totalFrames = AVAudioFrameCount(max(0, Int(round(seconds * format.sampleRate))))
    if totalFrames == 0 { return }
    let chunkSize: AVAudioFrameCount = 4096
    var remaining = totalFrames
    while remaining > 0 {
        let count = min(remaining, chunkSize)
        guard let buf = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: count) else { break }
        buf.frameLength = count
        // Newly allocated AVAudioPCMBuffer is zero-initialized, zero explicitly for safety
        let channels = Int(format.channelCount)
        let frames = Int(count)
        if let f = buf.floatChannelData {
            for ch in 0..<channels { memset(f[ch], 0, frames * MemoryLayout<Float>.size) }
        } else if let i16 = buf.int16ChannelData {
            for ch in 0..<channels { memset(i16[ch], 0, frames * MemoryLayout<Int16>.size) }
        } else if let i32 = buf.int32ChannelData {
            for ch in 0..<channels { memset(i32[ch], 0, frames * MemoryLayout<Int32>.size) }
        }
        try audioFile.write(from: buf)
        remaining -= count
    }
}

let opts = parseArgs()

if opts.listOnly {
    let voices = AVSpeechSynthesisVoice.speechVoices()
        .filter { v in
            v.quality == .premium || v.quality == .enhanced ||
            v.name.lowercased().contains("ava") || v.name.lowercased().contains("marisol")
        }
        .sorted { ($0.language, $0.name, -$0.quality.rawValue) < ($1.language, $1.name, -$1.quality.rawValue) }
    for v in voices {
        print("\(v.identifier) | \(qualityName(v.quality)) | \(v.language) | \(v.name)")
    }
    exit(0)
}

guard !opts.text.isEmpty, !opts.outPath.isEmpty else {
    fputs("Usage: macos-tts.swift --voice <name> --text <text> --out <path.caf> [--wpm 195] [--pitch 1.08] [--sentence-pause 1.0]\n", stderr)
    exit(1)
}

guard let voice = resolveVoice(query: opts.voiceQuery, langPrefix: opts.langPrefix) else {
    fputs("Error: Could not find macOS voice matching '\(opts.voiceQuery)'\n", stderr)
    exit(2)
}

let rate = opts.explicitRate ?? wpmToUtteranceRate(opts.wpm)
fputs("[AVSpeechSynthesizer] voice=\"\(voice.name)\" id=\(voice.identifier) quality=\(qualityName(voice.quality)) lang=\(voice.language) rate=\(String(format: "%.3f", rate)) pitch=\(String(format: "%.2f", opts.pitch)) pause=\(String(format: "%.2fs", opts.sentencePauseSec))\n", stderr)

let sentences = splitSentences(opts.text)
let synthesizer = AVSpeechSynthesizer()

var outFormat: AVAudioFormat? = nil
var sentenceBuffers: [[AVAudioPCMBuffer]] = []

for sentence in sentences {
    let (fmt, bufs) = synthesizeSentence(
        synthesizer: synthesizer,
        text: sentence,
        voice: voice,
        rate: rate,
        pitch: opts.pitch
    )
    if outFormat == nil { outFormat = fmt }
    sentenceBuffers.append(bufs)
}

guard let format = outFormat else {
    fputs("Error: AVSpeechSynthesizer produced zero audio frames.\n", stderr)
    exit(3)
}

let outUrl = URL(fileURLWithPath: opts.outPath)
try? FileManager.default.removeItem(at: outUrl)

do {
    let audioFile = try AVAudioFile(
        forWriting: outUrl,
        settings: format.settings,
        commonFormat: format.commonFormat,
        interleaved: format.isInterleaved
    )

    var cursorSec = 0.0
    var sentenceTimings: [[String: Any]] = []

    for (idx, bufs) in sentenceBuffers.enumerated() {
        var sentenceFrames: AVAudioFrameCount = 0
        for buf in bufs {
            try audioFile.write(from: buf)
            sentenceFrames += buf.frameLength
        }
        let durationSec = Double(sentenceFrames) / format.sampleRate
        sentenceTimings.append([
            "text": sentences[idx],
            "startSec": (cursorSec * 1000).rounded() / 1000,
            "endSec": ((cursorSec + durationSec) * 1000).rounded() / 1000,
        ])
        cursorSec += durationSec

        if idx < sentenceBuffers.count - 1 && opts.sentencePauseSec > 0 {
            try writeSilence(to: audioFile, format: format, seconds: opts.sentencePauseSec)
            cursorSec += opts.sentencePauseSec
        }
    }

    let summary: [String: Any] = [
        "voiceName": voice.name,
        "voiceIdentifier": voice.identifier,
        "quality": qualityName(voice.quality),
        "language": voice.language,
        "rate": rate,
        "pitch": opts.pitch,
        "sentencePauseSec": opts.sentencePauseSec,
        "totalDurationSec": (cursorSec * 1000).rounded() / 1000,
        "sentences": sentenceTimings,
    ]
    if let jsonData = try? JSONSerialization.data(withJSONObject: summary),
       let jsonStr = String(data: jsonData, encoding: .utf8) {
        print(jsonStr)
    }
} catch {
    fputs("Error writing audio file: \(error)\n", stderr)
    exit(4)
}
