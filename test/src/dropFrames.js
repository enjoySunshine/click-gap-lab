/*
 * Copyright (c) 2024 Rafael da Silva Rocha.
 */

/**
 * @fileoverview Test the dropFrames method of the WaveFile class.
 */

var assert = assert || require('assert');
var WaveFile = WaveFile || require('../loader.js');

describe('dropFrames() on a stereo 16-bit footstep file', function() {

    var wav = new WaveFile();
    wav.fromScratch(2, 8000, '16', [
        [100, 200, 300, 400, 500, 600, 700, 800],
        [1, 2, 3, 4, 5, 6, 7, 8]
    ]);
    wav.setCuePoint({position: 0.125, label: "门"});
    wav.setCuePoint({position: 0.375, label: "咔"});
    wav.setCuePoint({position: 0.75, label: "尾", end: 1});
    wav.smpl.chunkId = 'smpl';
    wav.smpl.dwSamplePeriod = 125000;
    wav.smpl.dwNumSampleLoops = 2;
    wav.smpl.loops = [
        {dwName: 1, dwType: 0, dwStart: 2, dwEnd: 3,
            dwFraction: 0, dwPlayCount: 0},
        {dwName: 2, dwType: 0, dwStart: 6, dwEnd: 7,
            dwFraction: 0, dwPlayCount: 0}
    ];
    wav.dropFrames(2, 3);
    var reread = new WaveFile(wav.toBuffer());
    var cues = reread.listCuePoints();

    it('should splice the interleaved samples back together', function() {
        assert.deepEqual(
            Array.from(reread.getSamples(true)),
            [100, 1, 200, 2, 600, 6, 700, 7, 800, 8]);
    });
    it('should keep the fmt chunk values', function() {
        assert.equal(reread.fmt.sampleRate, 8000);
        assert.equal(reread.fmt.numChannels, 2);
        assert.equal(reread.fmt.bitsPerSample, 16);
        assert.equal(reread.fmt.blockAlign, 4);
        assert.equal(reread.fmt.byteRate, 32000);
    });
    it('should shrink the data chunk to 20 bytes', function() {
        assert.equal(reread.data.chunkSize, 20);
    });
    it('should delete the cue point inside the removed range', function() {
        assert.equal(cues.length, 2);
        assert.equal(cues[0].label, "门");
        assert.equal(cues[1].label, "尾");
    });
    it('should leave cue points before the range untouched', function() {
        assert.equal(cues[0].position, 0.125);
        assert.equal(cues[0].dwSampleOffset, 1);
        assert.equal(cues[0].end, null);
    });
    it('should shift cue points after the range', function() {
        assert.equal(cues[1].position, 0.375);
        assert.equal(cues[1].dwSampleOffset, 3);
        assert.equal(cues[1].dwSampleLength, 2);
        assert.equal(cues[1].end, 0.625);
    });
    it('should adjust the smpl loops', function() {
        assert.equal(reread.smpl.dwNumSampleLoops, 1);
        assert.equal(reread.smpl.dwSamplePeriod, 125000);
        assert.equal(reread.smpl.loops[0].dwStart, 3);
        assert.equal(reread.smpl.loops[0].dwEnd, 4);
    });
});

describe('dropFrames() on a stereo 32-bit float file', function() {

    var wav = new WaveFile();
    wav.fromScratch(2, 8000, '32f', [
        [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8],
        [0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08]
    ]);
    wav.setCuePoint({position: 0.75, label: "浮"});
    wav.dropFrames(2, 3);
    var reread = new WaveFile(wav.toBuffer());
    var samples = Array.from(reread.getSamples(true));
    var cues = reread.listCuePoints();

    it('should keep the float values bit for bit', function() {
        assert.deepEqual(samples.slice(0, 6), [
            0.10000000149011612,
            0.009999999776482582,
            0.20000000298023224,
            0.019999999552965164,
            0.6000000238418579,
            0.05999999865889549
        ]);
    });
    it('should keep 64000 byte rate and 40 data bytes', function() {
        assert.equal(reread.fmt.byteRate, 64000);
        assert.equal(reread.fmt.blockAlign, 8);
        assert.equal(reread.data.chunkSize, 40);
    });
    it('should move the surviving cue point to sample 3', function() {
        assert.equal(cues.length, 1);
        assert.equal(cues[0].label, "浮");
        assert.equal(cues[0].position, 0.375);
        assert.equal(cues[0].dwSampleOffset, 3);
    });
});

describe('dropFrames() on a mono file', function() {

    it('should remove frames and update the chunk size', function() {
        var wav = new WaveFile();
        wav.fromScratch(1, 8000, '16', [10, 20, 30, 40, 50, 60]);
        wav.dropFrames(1, 2);
        var reread = new WaveFile(wav.toBuffer());
        assert.deepEqual(Array.from(reread.getSamples(true)),
            [10, 40, 50, 60]);
        assert.equal(reread.data.chunkSize, 8);
        assert.equal(reread.fmt.byteRate, 16000);
    });
    it('should throw when the range is out of bounds', function() {
        var wav = new WaveFile();
        wav.fromScratch(1, 8000, '16', [1, 2, 3, 4]);
        assert.throws(function() { wav.dropFrames(3, 2); });
        assert.throws(function() { wav.dropFrames(-1, 1); });
    });
    it('should be a no-op when count is zero', function() {
        var wav = new WaveFile();
        wav.fromScratch(1, 8000, '16', [1, 2, 3, 4]);
        wav.setCuePoint({position: 0.25, label: "x"});
        wav.dropFrames(1, 0);
        assert.deepEqual(Array.from(wav.getSamples(true)), [1, 2, 3, 4]);
        assert.equal(wav.listCuePoints().length, 1);
    });
    it('should clear the cue chunk when every marker is removed',
        function() {
        var wav = new WaveFile();
        wav.fromScratch(1, 8000, '16', [0, 1, 2, 3, 4, 5]);
        wav.setCuePoint({position: 0.25, label: "a"});
        wav.setCuePoint({position: 0.375, label: "b", end: 0.5});
        wav.dropFrames(2, 2);
        var reread = new WaveFile(wav.toBuffer());
        assert.equal(reread.cue.chunkId, "");
        assert.equal(reread.listCuePoints().length, 0);
    });
});
