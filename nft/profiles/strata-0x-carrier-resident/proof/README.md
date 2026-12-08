# Resident carrier study
Two founder traces from Trenches Founder Reader 02 are frozen in founders.json. ID 1 is Graft and ID 2 is Lobo. Each root holds 512 stereo frames interleaved left/right, quantized from the specimen envelope coordinates with JavaScript Math.round(x * 32767). The ground already contains the specimen's birth geometry.

The study deploys a small Solidity contract on a local EVM. The curator can append one practice per founder. At depth 1 add sine[(5*i)%512] to the left and sine[(7*i+128)%512] to the right at frame i. Both tables use signed little-endian 16-bit words on the wire. The sine table carries the practice amplitude. The output is stereo PCM16 at 48000 Hz, with a 44-byte RIFF header. hashes.json gives SHA-256 over each entire file.

With Node and Python 3 installed, run npm install followed by npm test. To export the four WAVs, set PROOF_OUT to an output directory. The test compares Solidity output with a separate Python encoder using inputs read at the practice transaction block. It also checks historical birth stability, unavailable future depth, unauthorized practice and repeated practice. Open index.html offline to compare and audition the exported traces.

This study exercises the lite expression only. It uses local test accounts and a fixed practice. The production Matrix, game witnesses, full spectral carrier and independent blind implementation remain separate conformance gates.
