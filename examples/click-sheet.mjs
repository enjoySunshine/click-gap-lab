import { WaveFile } from "../index.js"

function dump(label, wav) {
  const samples = Array.from(wav.getSamples(true))
  console.log(label, "samples", samples.join(","))
  console.log(
    label,
    "fmt",
    wav.fmt.sampleRate,
    wav.fmt.numChannels,
    wav.fmt.bitsPerSample,
    wav.fmt.blockAlign,
    wav.fmt.byteRate,
    wav.data.chunkSize
  )
  const cues = wav.listCuePoints()
  console.log(label, "cues", cues.length)
  for (const c of cues) {
    console.log(label, "cue", c.label, c.position, c.dwSampleOffset, c.dwSampleLength, c.end)
  }
  console.log(label, "loops", wav.smpl.dwNumSampleLoops, wav.smpl.dwSamplePeriod)
  for (const loop of wav.smpl.loops) {
    console.log(label, "loop", loop.dwStart, loop.dwEnd)
  }
}

function maybeDrop(wav) {
  if (typeof wav.dropFrames === "function") {
    wav.dropFrames(2, 3)
  } else {
    console.log("drop missing")
  }
}

const step = new WaveFile()
step.fromScratch(2, 8000, "16", [
  [100, 200, 300, 400, 500, 600, 700, 800],
  [1, 2, 3, 4, 5, 6, 7, 8],
])
step.setCuePoint({ position: 0.125, label: "门" })
step.setCuePoint({ position: 0.375, label: "咔" })
step.setCuePoint({ position: 0.75, label: "尾", end: 1 })
step.smpl.chunkId = "smpl"
step.smpl.dwSamplePeriod = 125000
step.smpl.dwNumSampleLoops = 2
step.smpl.loops = [
  { dwName: 1, dwType: 0, dwStart: 2, dwEnd: 3, dwFraction: 0, dwPlayCount: 0 },
  { dwName: 2, dwType: 0, dwStart: 6, dwEnd: 7, dwFraction: 0, dwPlayCount: 0 },
]
maybeDrop(step)
dump("step", new WaveFile(step.toBuffer()))

const floated = new WaveFile()
floated.fromScratch(2, 8000, "32f", [
  [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8],
  [0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08],
])
floated.setCuePoint({ position: 0.75, label: "浮" })
maybeDrop(floated)
dump("float", new WaveFile(floated.toBuffer()))

const room = new WaveFile()
room.fromScratch(1, 8000, "16", [1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000])
room.toSampleRate(4000)
dump("room", new WaveFile(room.toBuffer()))
